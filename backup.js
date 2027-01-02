// Shared by the team command line and the standalone server export.
async function databaseTool(kind,live,args=process.argv.slice(2)){
  const [command,file,...extra]=args;
  if(command==='schedule'&&args.length!==1)throw Error('schedule parametre almaz.');
  if(command==='rotate'||command==='schedule'){
    const scheduled=command==='schedule';
    const folder=scheduled?process.env.FORMA_AUTO_BACKUP_DIR:file;
    if(scheduled&&!folder)return false;
    const {isAbsolute,join,resolve}=await import('node:path');
    const {mkdirSync,lstatSync,realpathSync,readdirSync,unlinkSync,existsSync}=await import('node:fs');
    const {createHash}=await import('node:crypto');
    const keep=process.env.FORMA_BACKUP_KEEP||'14';
    if(!folder||!isAbsolute(folder)||extra.length||!/^\d{1,3}$/.test(keep)||Number(keep)<2||Number(keep)>365)
      throw Error('Mutlak bir yedek dizini ve 2–365 arasında FORMA_BACKUP_KEEP seç.');
    const source=realpathSync(live);
    const parent=realpathSync(resolve(process.argv[1],'..'));
    const publicDir=join(parent,kind==='site'?'public':'home');
    function checkPath(path){
      if(path===publicDir||path.startsWith(publicDir+(process.platform==='win32'?'\\':'/')))
        throw Error('Yedek dizini yayın klasörü içinde olamaz.');
    }
    checkPath(resolve(folder));
    mkdirSync(folder,{recursive:true,mode:0o700});
    const dir=realpathSync(folder);
    checkPath(dir);
    function privateDirectory(){
      const stat=lstatSync(dir);
      if(!stat.isDirectory()||realpathSync(folder)!==dir||process.platform!=='win32'&&(stat.mode&0o077))
        throw Error('Otomatik yedekler için yalnız sahibine açık bir dizin kullan (0700).');
    }
    privateDirectory();
    const prefix='forma-'+kind+'-'+createHash('sha256').update(source).digest('hex').slice(0,16)+'-';
    const list=()=>readdirSync(dir,{withFileTypes:true})
      .filter(entry=>entry.isFile()&&entry.name.startsWith(prefix)&&/^\d{13}\.sqlite$/.test(entry.name.slice(prefix.length)))
      .map(entry=>entry.name).sort();
    async function rotate(){
      privateDirectory();
      const now=Date.now();
      const latest=list().at(-1);
      if(scheduled&&latest){
        const age=now-Number(latest.slice(prefix.length,-7));
        if(age>=0&&age<86400000)return;
      }
      const name=prefix+now+'.sqlite';
      await databaseTool(kind,live,['backup',join(dir,name)]);
      // Önce yeni kopyayı açıp doğrula. Başarısızlıkta önceki nesillere dokunma.
      await databaseTool(kind,live,['verify',join(dir,name)]);
      privateDirectory();
      const files=list();
      if(files.at(-1)!==name)return;
      for(const old of files.slice(0,-Number(keep))){
        const path=join(dir,old);
        if(path===source||['-wal','-shm','-journal'].some(ext=>existsSync(path+ext)))continue;
        unlinkSync(path);
      }
    }
    if(!scheduled){await rotate();return true;}
    const tick=async()=>{
      try{await rotate();}
      catch(error){console.error('Otomatik yedekleme başarısız. Bir saat içinde tekrar denenecek.',error.code||'');}
      finally{setTimeout(tick,3600000).unref();}
    };
    setImmediate(tick);
    return true;
  }
  if(!['backup','verify','restore'].includes(command))return false;
  if(!file||extra.length)throw Error('backup DOSYA | verify DOSYA | restore DOSYA');
  const {DatabaseSync,backup}=await import('node:sqlite');
  const {existsSync,linkSync,mkdtempSync,rmSync,chmodSync}=await import('node:fs');
  const {join,dirname}=await import('node:path');
  const source=command==='backup'?live:file;
  const target=command==='backup'?file:live;
  const expected=kind==='team'?
    ['members','revisions']:['requests','inventory','payments','durations','shipments'];
  function validate(db){
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=5000');
    const tables=db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all().map(r=>r.name);
    if(expected.some(t=>!tables.includes(t)))throw Error('Yedek türü veya sürümü uyumsuz.');
    if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Veritabanı bütünlük hatası.');
  }
  const db=new DatabaseSync(source,{readOnly:true});
  try{
    validate(db);
    if(command==='verify'){console.log('Doğrulandı · '+kind);return true;}
    if(['','-wal','-shm','-journal'].some(ext=>existsSync(target+ext)))
      throw Error('Hedef dolu. Yeni bir dosya adı seç.');
    const dir=mkdtempSync(join(dirname(target),'.forma-'));
    try{
      const tmp=join(dir,'copy.sqlite');
      await backup(db,tmp);
      chmodSync(tmp,0o600);
      const copy=new DatabaseSync(tmp);
      try{
        validate(copy);
        // Ortak model anahtarı ekip yedeğiyle başka bir kurulumda etkinleşmemeli.
        if(kind==='team'&&copy.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='assistant_settings'").get())
          copy.exec('PRAGMA secure_delete=ON; DELETE FROM assistant_settings');
        // Never re-enable keys revoked after a snapshot was taken.
        if(command==='restore'){
          if(kind==='team')copy.exec('DELETE FROM members');
          const has=copy.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name=?");
          for(const table of ['account_members','session','verification','staff_keys','bulletin_pending']){
            if(has.get(table))copy.exec('DELETE FROM "'+table+'"');
          }
        }
      }finally{copy.close();}
      linkSync(tmp,target);
      console.log('Doğrulandı · '+target);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }finally{db.close();}
  return true;
}
if(typeof module!=='undefined')module.exports=databaseTool;
