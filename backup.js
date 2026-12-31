// Shared by the team command line and the standalone server export.
async function databaseTool(kind,live,args=process.argv.slice(2)){
  const [command,file,...extra]=args;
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
