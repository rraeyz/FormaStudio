// Functions in this file are also serialized into the optional server ZIP.
// They must be self-contained and must never embed the editor's project state.
function panelRoles(config){
  const roles=[];
  if(config.posts?.length)roles.push('content','publisher');
  if(config.orders&&config.products.some(product=>product.stock!=null))roles.push('inventory');
  if(config.orders||config.inbox||config.book||config.lodging)roles.push('operations');
  return [...roles,'admin'];
}

// Only the local installer can provision an owner. No public registration route.
async function ownerService(live,origin,secret,command,roles,posts){
  const initialize=command==='init',recover=command==='owner-reset';
  const {DatabaseSync}=await import('node:sqlite');
  const {readFileSync,existsSync}=await import('node:fs');
  const {createHash,randomBytes}=await import('node:crypto');
  const {betterAuth}=await import('better-auth');
  const {getMigrations}=await import('better-auth/db/migration');
  const {fromNodeHeaders,toNodeHandler}=await import('better-auth/node');
  if(!origin||new URL(origin).origin!==origin||
    !/^https:\/\//.test(origin)&&!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin))
    throw Error('Site sahibi için yerel HTTP veya HTTPS adresi gerekli.');
  if(secret.length<32||secret===process.env.FORMA_CUSTOMER_SECRET||secret===process.env.FORMA_ADMIN_KEY)
    throw Error('Site sahibi için bağımsız bir oturum sırrı gerekli.');
  const path=live+'.owner.sqlite';
  if(!initialize&&!existsSync(path))throw Error('Site sahibi veritabanı bulunamadı.');
  const db=new DatabaseSync(path);
  const prefix='forma-owner-'+createHash('sha256').update(secret).digest('hex').slice(0,16);
  const options={database:db,baseURL:origin,basePath:'/api/owner',secret,appName:'Site sahibi',
    telemetry:{enabled:false},emailAndPassword:{enabled:true,minPasswordLength:12,maxPasswordLength:128,
      disableSignUp:!initialize,autoSignIn:false,revokeSessionsOnPasswordReset:true,
      resetPasswordTokenExpiresIn:900,
      onPasswordReset:async({user})=>{
        db.prepare("UPDATE panel_accounts SET state='active' WHERE id=? AND role IN ('admin','content','publisher','inventory','operations') AND state='pending'").run(user.id);
      },
      ...(recover?{sendResetPassword:async({token})=>{link=origin+'/panel.html#yenile='+encodeURIComponent(token);}}:{})},
    databaseHooks:{session:{create:{before:async session=>{
      if(!identity({id:session.userId}))return false;
    }}}},
    session:{expiresIn:8*3600,disableSessionRefresh:true},
    advanced:{cookiePrefix:prefix,useSecureCookies:origin.startsWith('https:'),
      defaultCookieAttributes:{httpOnly:true,sameSite:'strict',path:'/api'},
      ipAddress:{ipAddressHeaders:['x-panel-address']}},
    rateLimit:{enabled:true,window:60,max:30,customRules:{'/sign-in/email':{window:60,max:5}}}};
  await (await getMigrations(options)).runMigrations();
  const previousSchema=db.prepare("SELECT sql FROM sqlite_schema WHERE type='table' AND name='panel_accounts'").get();
  const migrate=previousSchema&&!previousSchema.sql.includes("'publisher'");
  db.exec(`BEGIN IMMEDIATE;
    ${migrate?'ALTER TABLE panel_accounts RENAME TO panel_accounts_old;':''}
    CREATE TABLE IF NOT EXISTS panel_accounts (
    id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('owner','admin','content','publisher','inventory','operations')),
    state TEXT NOT NULL CHECK(state IN ('pending','active','disabled')));
    ${migrate?'INSERT INTO panel_accounts SELECT id,role,state FROM panel_accounts_old; DROP TABLE panel_accounts_old;':''}
    CREATE UNIQUE INDEX IF NOT EXISTS panel_single_owner ON panel_accounts(role) WHERE role='owner';
    CREATE TABLE IF NOT EXISTS post_access (
      id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE, path TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS account_history (
      seq INTEGER PRIMARY KEY, changed INTEGER NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL);
    CREATE TRIGGER IF NOT EXISTS account_role_change AFTER UPDATE OF role ON panel_accounts
    WHEN NEW.role!=OLD.role
    BEGIN
      INSERT INTO account_history(changed,action,target)
        SELECT CAST(unixepoch('subsec')*1000 AS INTEGER),'role:' || OLD.role || ':' || NEW.role,
          name || ' · ' || substr(id,1,8) FROM user WHERE id=NEW.id;
      DELETE FROM account_history WHERE seq<=(SELECT max(seq)-500 FROM account_history);
    END;
    CREATE TRIGGER IF NOT EXISTS account_change AFTER UPDATE OF state ON panel_accounts
    WHEN NEW.role IN ('admin','content','publisher','inventory','operations')
    BEGIN
      INSERT INTO account_history(changed,action,target)
        SELECT CAST(unixepoch('subsec')*1000 AS INTEGER),
          NEW.role || CASE NEW.state WHEN 'active' THEN '-activate' WHEN 'disabled' THEN '-disable' ELSE '-pending' END,
          name || ' · ' || substr(id,1,8) FROM user WHERE id=NEW.id;
      DELETE FROM account_history WHERE seq<=(SELECT max(seq)-500 FROM account_history);
    END;
    COMMIT;`);
  const auth=betterAuth(options),handle=toNodeHandler(auth);
  if(initialize){
    if(db.prepare('SELECT 1 FROM user').get())throw Error('Site sahibi zaten var.');
    const {email,password}=JSON.parse(readFileSync(0,'utf8'));
    const {user}=await auth.api.signUpEmail({body:{name:'Site sahibi',email,password}});
    db.prepare("INSERT INTO panel_accounts VALUES(?,'owner','active')").run(user.id);
    db.close();
    return;
  }
  if(!db.prepare('SELECT 1 FROM panel_accounts').get()){
    const previous=db.prepare('SELECT id FROM user').all();
    if(previous.length!==1)throw Error('Eski site sahibi kaydı doğrulanamadı.');
    db.prepare("INSERT INTO panel_accounts VALUES(?,'owner','active')").run(previous[0].id);
  }
  const accounts=db.prepare("SELECT u.id,u.email FROM user u JOIN panel_accounts a ON a.id=u.id WHERE a.role='owner' AND a.state='active'").all();
  const clearReset=db.prepare("DELETE FROM verification WHERE identifier LIKE 'reset-password:%' AND value=?");
  if(accounts.length!==1)throw Error('Tek bir site sahibi gerekli.');
  let link;
  if(recover){
    if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))throw Error('Bu işlem yalnızca yerel kurulumda kullanılabilir.');
    clearReset.run(accounts[0].id);
    await auth.api.requestPasswordReset({body:{email:accounts[0].email}});
    db.close();
    if(!link)throw Error('Yenileme bağlantısı oluşturulamadı.');
    console.log(link);
    return;
  }
  const member=db.prepare("SELECT role,path FROM panel_accounts LEFT JOIN post_access USING(id) WHERE id=? AND state='active'");
  function identity(user){
    if(!user)return null;
    const {role,path}=member.get(user.id)||{};
    if(path)return ['content','publisher'].includes(role)&&posts?.has(path)?{role,id:user.id,name:user.name,path}:null;
    if(role==='owner')return {role};
    if(roles.includes(role))return {role,id:user.id,name:user.name};
    return null;
  }
  async function active(req){
    const result=await auth.api.getSession({headers:fromNodeHeaders(req.headers)});
    return identity(result?.user);
  }
  let updating=false;
  async function administrators(req,json){
    if(req.headers.authorization)return json(403,{error:'Site sahibi oturumu gerekli.'});
    let payload;
    if(req.method==='POST'){
      if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')
        return json(403,{error:'Site adresi doğrulanamadı.'});
      const chunks=[];
      let size=0;
      for await(const part of req){
        if((size+=part.length)>2048)return json(413,{error:'İstek çok büyük.'});
        chunks.push(part);
      }
      try{payload=JSON.parse(Buffer.concat(chunks).toString());}
      catch{return json(400,{error:'Geçersiz istek.'});}
    }else if(req.method!=='GET')return json(405,{error:'Geçersiz yöntem.'});
    if((await active(req))?.role!=='owner')return json(403,{error:'Site sahibi oturumu gerekli.'});
    const list=()=>db.prepare(`SELECT u.id,u.name,u.email,a.state,a.role,p.path FROM panel_accounts a LEFT JOIN post_access p ON p.id=a.id
      JOIN user u ON u.id=a.id WHERE a.role IN ('admin','content','publisher','inventory','operations') ORDER BY u.name,u.email`).all();
    if(req.method==='GET')return json(200,{members:list(),posts:posts?[...posts.keys()]:[]});
    if(updating)return json(409,{error:'Bir güncelleme sürüyor. Tekrar dene.'});
    updating=true;
    try{
      const action=payload?.action;
      if(payload?.path!=null&&typeof payload.path!=='string')return json(422,{error:'Geçersiz yazı.'});
      const scope=payload?.path||null;
      if(scope&&(!['invite','reassign'].includes(action)||!['content','publisher'].includes(payload.role)||!posts?.has(scope)))
        return json(422,{error:'Yazı seçimini kontrol et.'});
      let target;
      if(action==='invite'){
        const role=payload.role===undefined?'admin':payload.role;
        if(!roles.includes(role))return json(422,{error:'Bu rol kullanılamıyor.'});
        const name=typeof payload.name==='string'?payload.name.trim():'';
        const email=typeof payload.email==='string'?payload.email.trim().toLowerCase():'';
        if(!name||name.length>80||email.length>254||!/^\S+@\S+\.\S+$/.test(email))
          return json(422,{error:'Adı ve e-posta adresini kontrol et.'});
        if(db.prepare('SELECT 1 FROM user WHERE email=? COLLATE NOCASE').get(email))
          return json(409,{error:'Bu hesap zaten var. Hesap listesini kontrol et.'});
        // This instance is only used by the authenticated provisioning path.
        const provision=betterAuth({...options,emailAndPassword:{...options.emailAndPassword,disableSignUp:false}});
        const {user}=await provision.api.signUpEmail({body:{name,email,password:randomBytes(32).toString('base64url')}});
        db.prepare("INSERT INTO panel_accounts VALUES(?,?,'pending')").run(user.id,role);
        target=user;
      }else if(['disable','renew','reassign'].includes(action)&&typeof payload.id==='string'){
        target=list().find(row=>row.id===payload.id);
      }
      if(!target)return json(422,{error:'Davetli hesap seç.'});
      if(action==='reassign'){
        if(!roles.includes(payload.role)||(target.role===payload.role&&target.path===scope))
          return json(422,{error:'Farklı ve etkin bir rol seç.'});
        if(target.role!==payload.previous||target.state!==payload.state||target.path!==(payload.previousPath||null))
          return json(409,{error:'Hesap değişti. Hesapları yenile ve tekrar dene.'});
      }
      if(action==='renew'&&(!roles.includes(target.role)||target.path&&!posts?.has(target.path)))
        return json(422,{error:'Bu rol için ilgili hizmeti etkinleştir.'});
      db.exec('BEGIN IMMEDIATE');
      try{
        const updated=action==='reassign'
          ?db.prepare("UPDATE panel_accounts SET role=?,state='pending' WHERE id=? AND role=? AND state=? AND role!='owner'")
            .run(payload.role,target.id,payload.previous,payload.state)
          :db.prepare("UPDATE panel_accounts SET state=? WHERE id=? AND role!='owner'")
            .run(action==='disable'?'disabled':'pending',target.id);
        if(updated.changes!==1){db.exec('ROLLBACK');return json(409,{error:'Hesap değişti. Listeyi yenile.'});}
        if(action==='invite'||action==='reassign'){
          db.prepare('DELETE FROM post_access WHERE id=?').run(target.id);
          if(scope)db.prepare('INSERT INTO post_access VALUES(?,?)').run(target.id,scope);
          if(scope||target.path){
            const detail=(target.path||'Tümü')+' → '+(scope||'Tümü');
            db.prepare("INSERT INTO account_history(changed,action,target) VALUES(?,'scope',?)")
              .run(Date.now(),target.name+' · '+target.id.slice(0,8)+' · '+detail);
            db.exec('DELETE FROM account_history WHERE seq<=(SELECT max(seq)-500 FROM account_history)');
          }
        }
        db.prepare('DELETE FROM session WHERE userId=?').run(target.id);
        clearReset.run(target.id);
        db.exec('COMMIT');
      }catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error;}
      if(action==='disable')return json(200,{members:list()});
      let invitation;
      const inviteAuth=betterAuth({...options,emailAndPassword:{...options.emailAndPassword,
        sendResetPassword:async({user,token})=>{
          if(user.id===target.id)invitation=origin+'/panel.html#davet='+encodeURIComponent(token);
        }}});
      await inviteAuth.api.requestPasswordReset({body:{email:target.email}});
      if(!invitation)throw Error();
      return json(200,{members:list(),invitation});
    }catch{return json(422,{error:'İşlem tamamlanamadı. Listeyi yenile ve hesap bilgilerini kontrol et.'});}
    finally{updating=false;}
  }
  async function manageSessions(req,json){
    if(req.headers.authorization)return json(403,{error:'Site sahibi oturumu gerekli.'});
    let id;
    if(req.method==='POST'){
      if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')
        return json(403,{error:'Site adresi doğrulanamadı.'});
      let raw='';
      for await(const part of req){
        raw+=part;
        if(raw.length>512)return json(413,{error:'İstek çok büyük.'});
      }
      try{id=JSON.parse(raw)?.id;}catch{}
      if(typeof id!=='string'||!id)return json(422,{error:'Oturum seç.'});
    }else if(req.method!=='GET')return json(405,{error:'Geçersiz yöntem.'});
    const headers=fromNodeHeaders(req.headers);
    const current=await auth.api.getSession({headers});
    if(!identity(current?.user))return json(401,{error:'Yeniden giriş yap.'});
    const sessions=await auth.api.listSessions({headers});
    if(id){
      const record=sessions.find(row=>row.id===id);
      if(!record||record.id===current.session.id)return json(409,{error:'Başka bir açık oturum seç.'});
      await auth.api.revokeSession({headers,body:{token:record.token}});
      return json(200,{ok:true});
    }
    return json(200,sessions.map(row=>({
      id:row.id,current:row.id===current.session.id,created:row.createdAt,expires:row.expiresAt,
      browser:/Edg\//.test(row.userAgent)?'Edge':/Firefox|FxiOS/.test(row.userAgent)?'Firefox':
        /Chrome|CriOS/.test(row.userAgent)?'Chrome':/Safari/.test(row.userAgent)?'Safari':'Tarayıcı'
    })));
  }
  async function route(req,res,json){
    if(req.url==='/api/owner/administrators')return administrators(req,json);
    if(req.url==='/api/owner/sessions')return manageSessions(req,json);
    if(req.method!=='POST'||!['/api/owner/sign-in/email','/api/owner/sign-out','/api/owner/change-password','/api/owner/reset-password'].includes(req.url))
      return json(404,{error:'Bulunamadı.'});
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')
      return json(403,{error:'Site adresi doğrulanamadı.'});
    req.headers['x-panel-address']=req.socket.remoteAddress;
    res.setHeader('Cache-Control','no-store');
    return handle(req,res);
  }
  const history=()=>db.prepare(`SELECT changed,action,target,
    CASE action WHEN 'publisher-activate' THEN 'Yayıncı' WHEN 'admin-activate' THEN 'Davet edilen yönetici' WHEN 'content-activate' THEN 'İçerik görevlisi' WHEN 'inventory-activate' THEN 'Stok görevlisi' WHEN 'operations-activate' THEN 'İşletme görevlisi' ELSE 'Site sahibi' END actor,
    CASE action WHEN 'publisher-activate' THEN 'publisher' WHEN 'admin-activate' THEN 'admin' WHEN 'content-activate' THEN 'content' WHEN 'inventory-activate' THEN 'inventory' WHEN 'operations-activate' THEN 'operations' ELSE 'owner' END role,NULL staff_id
    FROM account_history ORDER BY seq DESC LIMIT 50`).all();
  return {active,route,history};
}

// Revisions belong to the installed site. Only the public version is rendered.
function blogService(db,config,transaction){
  const posts=new Map(config.posts.map(item=>[item.path,item]));
  db.exec(`CREATE TABLE IF NOT EXISTS blog_entries (
    path TEXT PRIMARY KEY, version INTEGER NOT NULL, live INTEGER NOT NULL,
    scheduled INTEGER, publish_at INTEGER);
    CREATE TABLE IF NOT EXISTS blog_extra (
    path TEXT PRIMARY KEY, back TEXT NOT NULL, source TEXT);
    CREATE TABLE IF NOT EXISTS blog_reviews (
    path TEXT NOT NULL, version INTEGER NOT NULL, note TEXT NOT NULL, PRIMARY KEY(path,version));
    CREATE TABLE IF NOT EXISTS blog_revisions (
    path TEXT NOT NULL, version INTEGER NOT NULL, changed INTEGER NOT NULL,
    content TEXT NOT NULL, PRIMARY KEY(path,version));`);
  const insert=db.prepare('INSERT INTO blog_revisions VALUES(?,?,?,?)');
  transaction(()=>{
    const create=db.prepare('INSERT OR IGNORE INTO blog_entries(path,version,live) VALUES(?,1,1)');
    for(const {path,row} of posts.values()){
      if(create.run(path).changes)insert.run(path,1,Date.now(),JSON.stringify(row));
    }
  });
  const reserved=new Set(config.files);
  transaction(()=>{
    if(!db.prepare('PRAGMA table_info(blog_extra)').all().some(column=>column.name==='source'))
      db.exec('ALTER TABLE blog_extra ADD COLUMN source TEXT');
    const attach=db.prepare('UPDATE blog_extra SET back=?,source=? WHERE path=?');
    for(const {path,back,source} of db.prepare('SELECT * FROM blog_extra').all()){
      if(reserved.has(path))throw Error('Panel yazısıyla çakışan adresi Studio içinde değiştir: '+path);
      // Eski paketlerde yalnızca bölümün dönüş bağlantısı kayıtlıdır.
      const anchor=config.posts.find(item=>source?item.path===source:item.back===back);
      if(!anchor){
        console.warn('Kaynak yazısı bulunamadığı için gösterilmeyen panel yazısı: '+path);
        continue;
      }
      if(!source||back!==anchor.back)attach.run(anchor.back,anchor.path,path);
      posts.set(path,{path,back:anchor.back,section:anchor.section,source:anchor.path,extra:true});
    }
  });
  const extra=db.prepare('SELECT path,back FROM blog_extra ORDER BY rowid DESC');
  const entry=db.prepare('SELECT * FROM blog_entries WHERE path=?');
  const revision=db.prepare('SELECT content FROM blog_revisions WHERE path=? AND version=?');
  const history=db.prepare('SELECT version,changed FROM blog_revisions WHERE path=? ORDER BY version DESC LIMIT 50');
  function state(path,now){
    const rec=entry.get(path);
    if(rec.scheduled&&rec.publish_at<=now){
      rec.live=rec.scheduled;
      rec.publish_at=rec.scheduled=null;
    }
    return rec;
  }
  function rowAt(path,version){
    const value=revision.get(path,version);
    return value&&JSON.parse(value.content);
  }
  const feedback=db.prepare('SELECT note FROM blog_reviews WHERE path=? AND version=?');
  function reviews(scope){
    return db.prepare(`SELECT path, length(note)>0 AS returned FROM blog_reviews
      JOIN blog_entries USING(path,version)`).all().filter(item=>posts.has(item.path)&&(!scope||scope===item.path));
  }
  function read(path,version,scope){
    const rec=state(path,Date.now());
    const selected=version||rec.version;
    const row=rowAt(path,selected);
    if(!row)return null;
    return {...rec,selected,row,extra:!!posts.get(path)?.extra,section:posts.get(path)?.section,history:history.all(path),review:feedback.get(path,selected),reviews:reviews(scope)};
  }
  function create(source,data,user){
    const {back,section,source:anchor=source}=posts.get(source);
    const title=typeof data.title==='string'?data.title.trim():'';
    const tag=data.tag===undefined?'':data.tag;
    if(typeof tag!=='string'||tag.length>120)return [422,{error:'Kategori en fazla 120 karakter olabilir.'}];
    const articleBody=typeof data.articleBody==='string'?data.articleBody.trim():'';
    if(!title||title.length>240||!articleBody||articleBody.length>60000)
      return [422,{error:'Yeni yazının başlığını ve tam metnini kontrol et.'}];
    const path=transaction(()=>{
      const used=new Set([...reserved,...db.prepare('SELECT path FROM blog_entries').all().map(r=>r.path)]
        .map(file=>file.replace(/\.html$/,'')));
      const path=allocateFile('yazi-'+title,used);
      const now=Date.now();
      db.prepare('INSERT INTO blog_extra(path,back,source) VALUES(?,?,?)').run(path,back,anchor);
      db.prepare('INSERT INTO blog_entries(path,version,live) VALUES(?,1,0)').run(path);
      insert.run(path,1,now,JSON.stringify({title,articleBody,body:'',tag:tag.trim(),alt:''}));
      if(user.role==='content')db.prepare("INSERT INTO blog_reviews VALUES(?,1,'')").run(path);
      db.prepare("INSERT INTO panel_history(changed,actor,role,staff_id,action,target) VALUES(?,?,?,?,'blog-create',?)")
        .run(now,user.name||'Site sahibi',user.role,user.id||null,path);
      db.exec('DELETE FROM panel_history WHERE seq<=(SELECT max(seq)-500 FROM panel_history)');
      return path;
    });
    posts.set(path,{path,back,section,source:anchor,extra:true});
    return [201,read(path)];
  }
  function save(path,data,user){
    if(data?.action==='create')return create(path,data,user);
    return transaction(()=>{
      const now=Date.now(),rec=state(path,now);
      if(data?.version!==rec.version)return [409,{error:'Yazı başka bir sekmede değişti. Metnini kopyala ve yazıyı yenile.'}];
      const {action}=data;
      let {live,scheduled,publish_at}=rec;
      const version=rec.version+1;
      const row=rowAt(path,rec.version);
      let note;
      if(action==='revise'){
        if(feedback.get(path,rec.version)?.note!=='')return [409,{error:'İnceleme bekleyen bir taslak seç.'}];
        note=typeof data.note==='string'?data.note.trim():'';
        if(!note||note.length>1000)return [422,{error:'En fazla 1000 karakterlik bir düzeltme notu yaz.'}];
      }else if(action==='draft'){
        if(user.role==='content')note='';
        for(const [key,limit] of Object.entries({title:240,body:2000,articleAuthor:120,articleTags:500,articleBody:60000})){
          const value=data.row?.[key];
          if(typeof value!=='string'||value.length>limit)return [422,{error:'Yazı alanlarını ve uzunluklarını kontrol et.'}];
          row[key]=value.trim();
        }
        // Önceki panel sürümleri kategori göndermez. Var olan değer korunur.
        if(data.row.tag!==undefined){
          if(typeof data.row.tag!=='string'||data.row.tag.length>120)return [422,{error:'Kategori en fazla 120 karakter olabilir.'}];
          row.tag=data.row.tag.trim();
        }
        if(!row.title||!row.articleBody)return [422,{error:'Başlık ve tam metin gerekli.'}];
      }else if(action==='publish'){
        live=version;
        scheduled=publish_at=null;
      }else if(action==='schedule'){
        if(!Number.isSafeInteger(data.time)||data.time<=now||data.time>now+366*86400000)
          return [422,{error:'Önümüzdeki bir yıl içinde bir yayın zamanı seç.'}];
        scheduled=version;publish_at=data.time;
      }else if(action==='unpublish'&&live){
        live=0;
        scheduled=publish_at=null;
        note=feedback.get(path,rec.version)?.note;
      }else if(action==='cancel'&&scheduled){
        note=feedback.get(path,rec.version)?.note;
        scheduled=publish_at=null;
      }else return [422,{error:'Yayın işlemini kontrol et.'}];
      if(note!==undefined)db.prepare('INSERT INTO blog_reviews VALUES(?,?,?)').run(path,version,note);
      insert.run(path,version,now,JSON.stringify(row));
      db.prepare('UPDATE blog_entries SET version=?,live=?,scheduled=?,publish_at=? WHERE path=?')
        .run(version,live,scheduled,publish_at,path);
      db.prepare('INSERT INTO panel_history(changed,actor,role,staff_id,action,target) VALUES(?,?,?,?,?,?)')
        .run(now,user.name||'Site sahibi',user.role,user.id||null,'blog-'+action,path);
      db.exec('DELETE FROM panel_history WHERE seq<=(SELECT max(seq)-500 FROM panel_history)');
      return [200,read(path,undefined,user.path)];
    });
  }
  function render(path,file){
    const now=Date.now();
    if(posts.has(path)){
      const live=state(path,now).live;
      if(!live)return null;
      const post=posts.get(path),row=rowAt(path,live);
      return articleDocument(config.blogStyle,{...post,row},post.asset);
    }
    const sitemap=path==='sitemap.xml';
    if(!sitemap&&!config.blogPages.includes(path))return file;
    const cards=new Map(),urls=[];
    for(const {path:slug,back} of extra.all()){
      if(!posts.has(slug)||(!sitemap&&!back.startsWith(path+'#')))continue;
      const live=state(slug,now).live;
      if(!live)continue;
      if(sitemap)urls.push('<url><loc>'+esc(baseURL(config.blogStyle)+slug)+'</loc></url>');
      else{
        const id=back.split('#')[1];
        if(!cards.has(id))cards.set(id,[]);
        cards.get(id).push('<article><div>'+publishedCard(rowAt(slug,live),slug)+'</div></article>');
      }
    }
    if(sitemap){
      const base=baseURL(config.blogStyle);
      const hidden=new Set(config.posts.filter(post=>!state(post.path,now).live).map(post=>esc(base+post.path)));
      return file.toString().replace(/<url><loc>([^<]+)<\/loc><\/url>/g,(line,url)=>hidden.has(url)?'':line)
        .replace('</urlset>',()=>urls.join('\n')+'</urlset>');
    }
    return file.toString().replace(/<!--feed:(part-\d+)-->/g,(_,id)=>cards.get(id)?.join('')||'')
      .replace(/<!--entry:([a-z0-9-]+\.html)-->([\s\S]*?)<!--end-entry-->/g,(_,slug,card)=>{
        if(!posts.has(slug))return '';
        const live=state(slug,now).live;
        if(!live)return '';
        return card.replace(/<!--blog:[a-z0-9-]+\.html-->[\s\S]*?<!--end-blog-->/,
          ()=>publishedCard(rowAt(slug,live),slug));
      });
  }
  return {posts,read,save,render,reviews,live:path=>!!state(path,Date.now()).live};
}

function includedVat(goods,shipping,policy,lines=[]){
  if(!policy||policy.goodsRate==null)return null;
  function split(gross,rate){
    const divisor=100+rate;
    return Math.floor((gross*rate+Math.floor(divisor/2))/divisor);
  }
  const {goodsRate,shippingRate}=policy;
  const result={goodsRate,shippingRate,goodsVat:split(goods,goodsRate),shippingVat:split(shipping||0,shippingRate)};
  if(lines.some(row=>row.rate!=null&&row.rate!==goodsRate)){
    const sums=new Map();
    for(const line of lines){
      const rate=line.rate??goodsRate;
      sums.set(rate,(sums.get(rate)||0)+(line.netMinor??line.minor)*line.qty);
    }
    result.groups=[...sums].sort(([a],[b])=>a-b).map(([rate,gross])=>({rate,gross,amount:split(gross,rate)}));
    result.goodsVat=result.groups.reduce((sum,g)=>sum+g.amount,0);
  }
  return result;
}
// Sıra, Türkiye il plaka kodlarına karşılık gelir.
const provinces='Adana|Adıyaman|Afyonkarahisar|Ağrı|Amasya|Ankara|Antalya|Artvin|Aydın|Balıkesir|Bilecik|Bingöl|Bitlis|Bolu|Burdur|Bursa|Çanakkale|Çankırı|Çorum|Denizli|Diyarbakır|Edirne|Elazığ|Erzincan|Erzurum|Eskişehir|Gaziantep|Giresun|Gümüşhane|Hakkâri|Hatay|Isparta|Mersin|İstanbul|İzmir|Kars|Kastamonu|Kayseri|Kırklareli|Kırşehir|Kocaeli|Konya|Kütahya|Malatya|Manisa|Kahramanmaraş|Mardin|Muğla|Muş|Nevşehir|Niğde|Ordu|Rize|Sakarya|Samsun|Siirt|Sinop|Sivas|Tekirdağ|Tokat|Trabzon|Tunceli|Şanlıurfa|Uşak|Van|Yozgat|Zonguldak|Aksaray|Bayburt|Karaman|Kırıkkale|Batman|Şırnak|Bartın|Ardahan|Iğdır|Yalova|Karabük|Kilis|Osmaniye|Düzce'.split('|');
function provinceOptions(){
  return provinces.map((name,i)=>({name,id:i+1})).sort((a,b)=>a.name.localeCompare(b.name,'tr'))
    .map(({name,id})=>'<option value="'+id+'">'+name+'</option>').join('');
}
function roomCalendar(db,config){
  const types=[{id:'standard',name:'Standart oda',rooms:config.rooms,roomSize:config.roomSize},...(config.roomTypes||[])];
  const lookup=(id='standard')=>types.find(type=>type.id===id);
  db.exec('CREATE TABLE IF NOT EXISTS room_stays(ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,arrival TEXT NOT NULL,departure TEXT NOT NULL,guests INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS room_dates ON room_stays(departure,arrival)');
  if(!db.prepare('PRAGMA table_info(room_stays)').all().some(col=>col.name==='roomType'))
    db.exec("ALTER TABLE room_stays ADD COLUMN roomType TEXT NOT NULL DEFAULT 'standard'; ALTER TABLE room_stays ADD COLUMN roomName TEXT NOT NULL DEFAULT ''");
  const active=db.prepare("SELECT arrival,departure FROM room_stays JOIN requests ON ref=requests.id WHERE status!='cancel' AND departure>? AND arrival<? AND roomType=?");
  const read=db.prepare('SELECT arrival,departure,guests,roomName FROM room_stays WHERE ref=?');
  const add=db.prepare('INSERT INTO room_stays(ref,arrival,departure,guests,roomType,roomName) VALUES(?,?,?,?,?,?)');
  const day=86400000;
  function date(value){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN;
    const ms=Date.parse(value);
    return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms/day:NaN;
  }
  if(db.prepare('PRAGMA table_info(room_maintenance)').all().some(col=>col.name==='night'&&col.pk===1))
    db.exec('ALTER TABLE room_maintenance RENAME TO room_maintenance_old');
  db.exec('CREATE TABLE IF NOT EXISTS room_maintenance(roomType TEXT NOT NULL,night TEXT NOT NULL,units INTEGER NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(roomType,night))');
  if(db.prepare('PRAGMA table_info(room_maintenance_old)').get())
    db.exec("INSERT INTO room_maintenance SELECT 'standard',night,units,revision FROM room_maintenance_old; DROP TABLE room_maintenance_old");
  const holds=db.prepare('SELECT night,units,revision FROM room_maintenance WHERE roomType=? AND night>=? AND night<? ORDER BY night');
  const put=db.prepare('INSERT INTO room_maintenance VALUES(?,?,?,?) ON CONFLICT(roomType,night) DO UPDATE SET units=excluded.units,revision=excluded.revision');
  const today=()=>Math.floor((Date.now()+10800000)/day);
  const iso=n=>new Date(n*day).toISOString().slice(0,10);
  function calendar(){
    const start=today(),min=iso(start),max=iso(start+394);
    const rows=types.map(({id,name,rooms})=>({id,name,rooms,nights:holds.all(id,min,iso(start+395))}));
    return {min,max,...rows[0],extra:rows.slice(1)};
  }
  function maintain({id,revision,units,roomType}){
    const type=lookup(roomType);
    if(!type)return [422,{error:'Oda tipini kontrol et.'}];
    const n=date(id),start=today();
    if(!(n>=start&&n<=start+394)||!Number.isInteger(units)||units<0||units>type.rooms)
      return [422,{error:'Bakım tarihini ve oda sayısını kontrol et.'}];
    const end=iso(n+1);
    if(revision!==(holds.get(type.id,id,end)?.revision??0))return [409,{error:'Bakım kaydı değişti. Paneli yenile.'}];
    if(units&&active.all(id,end,type.id).length+units>type.rooms)
      return [409,{error:'Bu gece için alınmış rezervasyonlar var. Daha az oda seç.'}];
    put.run(type.id,id,units,revision+1);
  }
  function check({arrival,departure,guests,roomType}){
    const type=lookup(roomType);
    if(!type)return {error:'Oda tipini kontrol edin.'};
    const start=date(arrival),end=date(departure),now=today();
    if(!Number.isInteger(guests)||guests<1||guests>type.roomSize)return {error:'Oda için konuk sayısını kontrol edin.'};
    if(!(start>=now&&start<=now+365&&end>start&&end-start<=30))
      return {error:'Giriş gelecek 365 gün içinde, konaklama 1–30 gece olmalı.'};
    const used=new Uint32Array(end-start);
    for(const row of holds.all(type.id,arrival,departure))used[date(row.night)-start]=row.units;
    for(const row of active.all(arrival,departure,type.id)){
      const until=Math.min(end,date(row.departure));
      for(let i=Math.max(start,date(row.arrival));i<until;i++)used[i-start]++;
    }
    return {nights:used.length,remaining:Math.max(0,type.rooms-Math.max(...used))};
  }
  function get(ref){
    const stay=read.get(ref);
    if(stay&&!stay.roomName)delete stay.roomName;
    return stay;
  }
  function save(ref,data){
    const type=lookup(data.roomType);
    add.run(ref,data.arrival,data.departure,data.guests,type.id,types.length>1?type.name:'');
  }
  return {check,calendar,maintain,get,save};
}

function siteRecords(db,rows,style,library){
  db.exec('CREATE TABLE IF NOT EXISTS site_records(id TEXT PRIMARY KEY,revision INTEGER NOT NULL,changes TEXT NOT NULL)');
  const base=new Map(rows.map(row=>[row.id,row]));
  const read=db.prepare('SELECT revision,changes FROM site_records WHERE id=?');
  const write=db.prepare('INSERT INTO site_records VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,changes=excluded.changes');
  db.exec('CREATE TABLE IF NOT EXISTS site_schemas(collection TEXT PRIMARY KEY,revision INTEGER NOT NULL,fields TEXT NOT NULL)');
  db.exec("CREATE TABLE IF NOT EXISTS site_cards(id INTEGER PRIMARY KEY,collection TEXT NOT NULL,title TEXT NOT NULL,tag TEXT NOT NULL DEFAULT '',body TEXT NOT NULL DEFAULT '',published INTEGER NOT NULL DEFAULT 0)");
  const columns=new Set(db.prepare('PRAGMA table_info(site_cards)').all().map(col=>col.name));
  for(const name of ['recordBody','image','alt'])if(!columns.has(name))
    db.exec("ALTER TABLE site_cards ADD COLUMN "+name+" TEXT NOT NULL DEFAULT ''");
  const hosts=new Map(rows.map(row=>[row.collection,row]));
  const cards=db.prepare('SELECT * FROM site_cards ORDER BY id');
  const find=db.prepare('SELECT * FROM site_cards WHERE id=?');
  const insert=db.prepare('INSERT INTO site_cards(collection,title) VALUES(?,?)');
  const edit=db.prepare('UPDATE site_cards SET title=?,tag=?,body=?,recordBody=?,image=?,alt=?,published=? WHERE id=?');
  const supported=row=>!['tabs','modal','drawer','newsletter'].includes(row.kind);
  function asRow(card){
    const host=hosts.get(card?.collection);
    if(!host||!supported(host))return null;
    const {collection,kind,section,back}=host;
    const image=card.image&&library?.known(card.image)?card.image:'';
    return {...card,image,id:'d'+card.id,created:true,collection,kind,section,back,detail:card.recordBody?'kart.d'+card.id+'.html':'',fields:host.fields.map(f=>({...f,value:''}))};
  }
  function create({id,title}){
    const host=hosts.get(id);
    if(!host||!supported(host))return [404,{error:'Koleksiyon bulunamadı.'}];
    if(typeof title!=='string'||!title.trim()||title.length>160)return [422,{error:'En fazla 160 karakterlik bir başlık gir.'}];
    if(db.prepare('SELECT count(*) AS n FROM site_cards WHERE collection=?').get(id).n>=100)
      return [422,{error:'Bir koleksiyona en fazla 100 panel kartı eklenebilir.'}];
    return {createdRecord:'d'+insert.run(id,title.trim()).lastInsertRowid};
  }
  const load=db.prepare('SELECT revision,fields FROM site_schemas WHERE collection=?');
  const save=db.prepare('INSERT INTO site_schemas VALUES(?,?,?) ON CONFLICT(collection) DO UPDATE SET revision=excluded.revision,fields=excluded.fields');
  function schema(row){
    const saved=load.get(row.collection);
    const extra=saved?JSON.parse(saved.fields):[];
    return {...row,canCreate:supported(row),schemaRevision:saved?.revision||0,fields:row.fields.concat(extra)};
  }
  function changeSchema(row,{action,label,type,fieldId}){
    const extra=row.fields.filter(field=>field.id.startsWith('c'));
    const field=extra.find(item=>item.id===fieldId);
    const revision=row.schemaRevision+1;
    if(action==='add'||action==='rename'){
      const name=typeof label==='string'?label.trim().normalize('NFC'):'';
      if(!name||name.length>80||row.fields.some(f=>f.id!==field?.id&&f.label.normalize('NFC').toLocaleLowerCase('tr')===name.toLocaleLowerCase('tr')))
        return [422,{error:'En fazla 80 karakterlik benzersiz bir alan adı gir.'}];
      if(action==='add'){
        if(fieldId!==undefined||row.fields.length>=24||!['text','date','number'].includes(type))
          return [422,{error:'Alan türünü kontrol et. En fazla 24 alan kullanılabilir.'}];
        extra.push({id:'c'+revision,label:name,type,value:''});
      }else if(field)field.label=name;
      else return [404,{error:'Panel alanı bulunamadı.'}];
    }else if(field&&['hide','show'].includes(action)){
      field.hidden=action==='hide';
    }else return [422,{error:'Panel alanını ve işlemi kontrol et.'}];
    save.run(row.collection,revision,JSON.stringify(extra));
  }
  function current(source){
    const row=schema(source),saved=read.get(row.id);
    if(!saved)return {...row,revision:0};
    const edits=JSON.parse(saved.changes);
    const fields=row.fields.map(field=>{
      const edit=edits[field.id];
      return edit&&edit.type===field.type&&(field.id.startsWith('c')||edit.label===field.label)?{...field,value:edit.value}:field;
    });
    return {...row,fields,revision:saved.revision,custom:!!Object.keys(edits).length};
  }
  function update(payload){
    const {id,revision,values,reset}=payload;
    const source=base.get(id)||(/^d[1-9]\d{0,9}$/.test(id)&&asRow(find.get(id.slice(1))));
    if(!source)return [404,{error:'Kayıt bulunamadı.'}];
    const row=schema(source);
    if((payload.schemaRevision??0)!==row.schemaRevision)return [409,{error:'Alan listesi değişti. Güncel değerleri yükle.'}];
    if(payload.command==='record-schema')return changeSchema(row,payload);
    if(revision!==(read.get(id)?.revision??0))return [409,{error:'Kayıt başka bir oturumda değişti. Güncel değerleri yükle.'}];
    const changes={};
    if(reset!==true){
      if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).length!==row.fields.length||
        !row.fields.every(f=>typeof values[f.id]==='string'))return [422,{error:'Alan listesini kontrol et.'}];
      try{recordData(row.fields,{recordValues:values});}
      catch{return [422,{error:'Metin, sayı ve tarih değerlerini kontrol et.'}];}
      for(const {id,label,type,value} of row.fields){
        if(values[id]!==value)changes[id]={label,type,value:values[id]};
      }
    }
    if(row.created){
      const {title,tag,body,published,recordBody=row.recordBody}=payload;
      if(reset||typeof title!=='string'||!title.trim()||title.length>160||typeof tag!=='string'||tag.length>120||
        typeof recordBody!=='string'||recordBody.length>20000||typeof body!=='string'||body.length>2000||typeof published!=='boolean')return [422,{error:'Başlığı ve kart bilgilerini kontrol et.'}];
      const {image=row.image,alt=row.alt}=payload;
      if(typeof image!=='string'||typeof alt!=='string'||alt.length>300||image&&(!library.known(image)||!alt.trim()))
        return [422,{error:'Kütüphaneden bir görsel seç ve alternatif metin gir.'}];
      edit.run(title.trim(),tag.trim(),body.trim(),recordBody.trim(),image,image?alt.trim():'',Number(published),id.slice(1));
    }
    write.run(id,revision+1,JSON.stringify(changes));
  }
  const details=new Map(rows.filter(row=>row.detail).map(row=>[row.detail,row]));
  const visibleFields=row=>current(row).fields.filter(field=>!field.hidden&&field.value.trim());
  const facts=row=>recordFacts(visibleFields(row));
  function page(path){
    const match=/^kart\.d([1-9]\d{0,9})\.html$/.exec(path);
    if(!match)return null;
    const row=asRow(find.get(match[1]));
    if(!row?.published||row.detail!==path)return null;
    return articleDocument(style,{row,path,section:row.section,back:row.back,record:true,facts:visibleFields(row)},row.image);
  }
  const links=db.prepare("SELECT id,collection FROM site_cards WHERE published=1 AND recordBody<>'' ORDER BY id");
  function sitemap(content){
    const base=baseURL(style);
    if(!base)return content;
    const urls=links.all().filter(asRow).map(({id})=>'<url><loc>'+esc(base)+'kart.d'+id+'.html</loc></url>');
    return urls.length?content.toString().replace('</urlset>',()=>urls.join('\n')+'\n</urlset>'):content;
  }
  function cardHTML(row){
    const title=esc(row.title),tag=esc(row.tag),body=esc(row.body);
    const image=row.image?'<img src="'+esc(row.image)+'" alt="'+esc(row.alt)+'" loading="lazy" decoding="async">':'';
    const data=facts(row)+(row.detail?'<a class="record-more" href="'+row.detail+'" aria-label="Ayrıntıları incele · '+title+'">Ayrıntıları incele →</a>':'');
    const head='<h3>'+title+'</h3><p>'+body+'</p>'+data;
    const small='<small>'+tag+'</small>';
    function markup(){
      switch(row.kind){
      case 'faq':case 'courses':return '<details><summary>'+small+' '+title+'</summary>'+image+'<p>'+body+'</p>'+data+'</details>';
      case 'menu':return '<article>'+image+'<div>'+head+'</div><b>'+tag+'</b></article>';
      case 'story':return '<article>'+image+'<div>'+small+head+'</div></article>';
      case 'schedule':return '<article><strong>'+tag+'</strong><div>'+image+head+'</div></article>';
      case 'quotes':return '<figure>'+image+'<blockquote>“'+body+'”</blockquote><figcaption>'+title+' · '+tag+'</figcaption>'+data+'</figure>';
      default:return '<article>'+image+small+head+'</article>';
      }
    }
    return markup().replace(/^<(article|details|figure)>/,(_,tag)=>'<'+tag+' data-row="'+row.id+'">');
  }
  const published=db.prepare('SELECT * FROM site_cards WHERE collection=? AND published=1 ORDER BY id');
  function render(path,file){
    const html=file.toString(),detail=details.get(path);
    if(detail){
      if(!read.get(detail.id))return file;
      const data=facts(detail);
      if(html.includes('<dl class="record-fields">'))
        return html.replace(/<dl class="record-fields">[\s\S]*?<\/dl>/,()=>data);
      return html.replace(/(<\/h1>\s*(?:<p class="lead">[^<]*<\/p>)?(?:<img [^>]+>)?)/,(_,head)=>head+data);
    }
    return html.replace(/<template data-facts="(l\d+)"><\/template>(?:<dl class="record-fields">[\s\S]*?<\/dl>)?/g,(_,id)=>{
      const row=base.get(id);
      return row?facts(row):'';
    }).replace(/<template data-collection="(l\d+)"><\/template>/g,(_,id)=>
      published.all(id).map(asRow).filter(Boolean).map(cardHTML).join(''));
  }
  return {list:()=>rows.concat(cards.all().map(asRow).filter(Boolean)).map(current),create,update,render,details,page,sitemap};
}

const recordsHTML=`<details id="collectionPanel" hidden><summary>Koleksiyon kayıtları</summary>
<p>Yayımlanan alanları değiştir. Aynı kaydı kullanan kartlar ve ayrıntı sayfası birlikte güncellenir.</p>
<label>Kayıt seç<select id="recordPicker"></select></label>
<form id="editRecord">
<div id="recordMeta" hidden><label>Kart başlığı<input id="cardTitle" maxlength="160"></label>
<label>Kart etiketi<input id="cardTag" maxlength="120"></label>
<label>Kart görseli<select id="cardImage"></select></label>
<img id="cardPreview" hidden alt="Kart görseli önizlemesi">
<label id="cardAltLabel">Alternatif metin<input id="cardAlt" maxlength="300"></label>
<label>Kart açıklaması<textarea id="cardBody" maxlength="2000"></textarea></label>
<label>Ayrıntı metni (isteğe bağlı)<textarea id="cardDetail" maxlength="20000" rows="6" aria-describedby="detailHint"></textarea></label>
<p id="detailHint">Metin girip kartı yayımladığında ayrı bir sayfa açılır. Metni silip yeniden yayımlarsan adres kapanır.</p>
<a id="cardLink" target="_blank" rel="noopener" hidden>Ayrıntı sayfasını aç ↗</a></div>
<div id="recordFields"></div><button id="recordSubmit">Alanları yayımla</button>
<button id="recordDraft" type="button" hidden>Taslağı kaydet</button>
<button type="button" id="recordReload">Güncel değerleri yükle</button>
<button type="button" id="recordReset">Paket değerlerine dön</button></form>
<details id="addCard"><summary>Yeni kart oluştur</summary>
<form id="createCard"><label>Koleksiyon<select id="cardCollection"></select></label>
<label>Yeni kart başlığı<input id="newCardTitle" maxlength="160" required></label>
<button>Taslak oluştur</button></form></details>
<details id="recordSchema"><summary>Koleksiyon alanlarını yönet</summary>
<p>Buradaki değişiklikler seçili koleksiyondaki tüm kartlara uygulanır. Gizli alanların değerleri sunucuda saklanır.</p>
<form id="schemaForm"><label>Panel alanı<select id="schemaField"></select></label>
<label>Alan adı<input id="schemaName" required maxlength="80"></label>
<label>Veri türü<select id="schemaType"><option value="text">Metin</option><option value="number">Sayı</option><option value="date">Tarih</option></select></label>
<button id="schemaSubmit">Alan ekle</button><button type="button" id="schemaToggle">Alanı gizle</button></form></details>
<p role="status" id="recordNotice"></p></details>`;

function collectionPanelUI(rows,posted,refresh,media=[]){
  const $=id=>document.getElementById(id);
  const panel=$('collectionPanel'),select=$('recordPicker'),form=$('editRecord'),status=$('recordNotice');
  panel.hidden=!rows?.length;
  if(!rows?.length)return;
  const picker=$('schemaField'),name=$('schemaName'),type=$('schemaType'),toggle=$('schemaToggle');
  function editField(){
    const field=selected().fields.find(f=>f.id===picker.value);
    name.value=field?.label||'';
    type.value=field?.type||'text';
    type.disabled=!!field;
    toggle.hidden=!field;
    toggle.textContent=field?.hidden?'Alanı göster':'Alanı gizle';
    $('schemaSubmit').textContent=field?'Alan adını değiştir':'Alan ekle';
  }
  picker.onchange=editField;
  const destination=$('cardCollection'),old=destination.value;
  const targets=rows.filter(row=>row.canCreate);
  $('addCard').hidden=!targets.length;
  destination.replaceChildren(...Array.from(new Map(targets.map(r=>[r.collection,r.section])),([id,name])=>new Option(name,id)));
  if(targets.some(row=>row.collection===old))destination.value=old;
  const previous=posted?.createdRecord||form.dataset.id;
  if(posted?.createdRecord){$('newCardTitle').value='';$('addCard').open=false;}
  select.replaceChildren(...rows.map(row=>new Option(row.section+' · '+row.title+(row.created&&!row.published?' (taslak)':''),row.id)));
  if(rows.some(row=>row.id===previous))select.value=previous;
  const image=$('cardImage'),alt=$('cardAlt'),preview=$('cardPreview');
  const previousImage=image.value;
  image.replaceChildren(new Option('Görsel yok',''),...media.map(({path,name},index)=>new Option(name||'Görsel '+(index+1),path)));
  image.value=previousImage;
  function previewImage(){
    const visible=!!image.value;
    $('cardAltLabel').hidden=preview.hidden=!visible;
    alt.disabled=!visible;
    alt.required=visible;
    if(visible)preview.src='/'+image.value;
    else preview.removeAttribute('src');
  }
  image.onchange=previewImage;
  previewImage();
  const selected=()=>rows.find(row=>row.id===select.value);
  function show(){
    const row=selected();
    form.dataset.id=row.id;
    form.dataset.schema=row.schemaRevision;
    picker.replaceChildren(new Option('Yeni alan',''),...row.fields.filter(f=>f.id.startsWith('c')).map(f=>new Option(f.label,f.id)));
    editField();
    form.dataset.revision=row.revision;
    form.dataset.dirty='';
    $('recordMeta').hidden=$('recordDraft').hidden=!row.created;
    $('recordReset').hidden=!!row.created;
    $('recordReset').disabled=!row.custom;
    $('cardTitle').required=!!row.created;
    $('cardTitle').value=row.created?row.title:'';
    $('cardTag').value=row.tag||'';
    image.value=row.image||'';
    alt.value=row.alt||'';
    previewImage();
    $('cardBody').value=row.body||'';
    $('cardDetail').value=row.recordBody||'';
    $('cardLink').hidden=!(row.created&&row.published&&row.detail);
    if($('cardLink').hidden)$('cardLink').removeAttribute('href');
    else $('cardLink').href=row.detail;
    $('recordSubmit').textContent=row.created?'Kartı yayımla':'Alanları yayımla';
    $('recordDraft').textContent=row.published?'Yayından kaldır ve kaydet':'Taslağı kaydet';
    $('recordFields').replaceChildren(...row.fields.map(field=>{
      const label=document.createElement('label');
      label.textContent=field.label+(field.hidden?' (gizli)':'');
      const input=document.createElement(field.type==='text'?'textarea':'input');
      if(field.type==='text'){input.rows=2;input.maxLength=2000;}
      else{input.type=field.type;if(field.type==='number')input.step='any';}
      input.name=field.id;
      input.value=field.value;
      if(field.value&&!input.value){input.type='text';input.value=field.value;}
      label.append(input);
      return label;
    }));
    status.textContent=row.created?(row.published?'Kart yayında.':'Kart taslak olarak saklanıyor.'):row.custom?'Panelde düzenlendi.':'Paket değerleri kullanılıyor.';
  }
  if(posted||!form.dataset.dirty)show();
  else if(Number(form.dataset.revision)!==selected().revision||Number(form.dataset.schema)!==selected().schemaRevision)status.textContent='Kayıt değişti. Güncel değerleri yükle.';
  if(posted)status.textContent=posted.createdRecord?'Kart taslağı oluşturuldu.':posted.published===false?'Taslak kaydedildi.':posted.published===true?'Kart yayımlandı.':posted.command==='record-schema'?'Koleksiyon alanları güncellendi.':posted.reset?'Paket değerlerine dönüldü.':'Koleksiyon alanları yayımlandı.';
  const discard=()=>!form.dataset.dirty||confirm('Yayımlanmamış kayıt değişiklikleri bırakılsın mı?');
  select.onchange=()=>{if(discard())show();else select.value=form.dataset.id;};
  form.oninput=()=>{form.dataset.dirty='yes';status.textContent='Henüz yayımlanmadı.';};
  const command=()=>({command:'record',id:form.dataset.id,schemaRevision:Number(form.dataset.schema),revision:Number(form.dataset.revision)});
  function sendSchema(action){
    if(form.dataset.dirty){status.textContent='Önce kayıt değerlerini yayımla veya güncel değerleri yükle.';return;}
    refresh({...command(),command:'record-schema',action,fieldId:picker.value||undefined,label:name.value,type:type.value});
  }
  $('schemaForm').onsubmit=e=>{e.preventDefault();sendSchema(picker.value?'rename':'add');};
  toggle.onclick=()=>{
    const field=selected().fields.find(f=>f.id===picker.value);
    if(field&&confirm(field.hidden?'Bu alan tüm kartlarda yayımlansın mı?':'Bu alan tüm kartlarda gizlensin mi?'))sendSchema(field.hidden?'show':'hide');
  };
  $('createCard').onsubmit=e=>{
    e.preventDefault();
    if(discard())refresh({command:'record-create',id:destination.value,title:$('newCardTitle').value});
  };
  function submit(published){
    if(!form.reportValidity())return;
    const meta=selected().created?{published,image:image.value,alt:alt.value,title:$('cardTitle').value,tag:$('cardTag').value,body:$('cardBody').value,recordBody:$('cardDetail').value}:{};
    refresh({...command(),...meta,values:Object.fromEntries(new FormData(form))});
  }
  form.onsubmit=e=>{e.preventDefault();submit(true);};
  $('recordDraft').onclick=()=>{if(!selected().published||confirm('Kart yayından kaldırılıp taslak olarak kaydedilsin mi?'))submit(false);};
  $('recordReload').onclick=()=>{if(discard()){form.dataset.dirty='';refresh();}};
  $('recordReset').onclick=()=>{if(confirm('Bu kaydın paket değerleri yayımlansın mı?'))refresh({...command(),reset:true});};
}

function productDescriptions(db,items,library,config,products,campaignSkus){
  const hosts=new Map(items.map(item=>[item.id,item]));
  db.exec('CREATE TABLE IF NOT EXISTS site_products(sku TEXT PRIMARY KEY, name TEXT NOT NULL, minor INTEGER NOT NULL, body TEXT NOT NULL)');
  if(!db.prepare('PRAGMA table_info(site_products)').all().some(field=>field.name==='host'))
    db.exec('ALTER TABLE site_products ADD COLUMN host TEXT');
  const placements=new Map();
  const added=[];
  let lastProduct=0;
  function register({sku:id,name,minor,body,host:target}){
    const host=hosts.get(target)||items[0];
    if(products.has(id))throw Error('Paneldeki ürün kodu paketle çakışıyor · '+id);
    const price=(minor/100).toFixed(2).replace('.',',')+' ₺';
    const product={id,name,minor,price,stock:0};
    const item={id,sku:id,name,path:host.path,price,minor,body,specs:'',care:'',dispatch:'',
      focus:'center center',phoneWidth:host.phoneWidth,created:true,host:host.id,showcase:host.showcase};
    if(!placements.has(host.id))placements.set(host.id,[]);
    placements.get(host.id).push(item);
    added.push(item);
    items.push(item);
    base.set(id,item);
    config.products.push(product);
    products.set(id,product);
    campaignSkus.add(id);
    if(config.customers)config.favorites.push({id,name,price,path:'/'+host.path+'#favori-'+id});
  }
  function create({id,name,minor,units,body,host=items[0].id}){
    if(!hosts.has(host))return [422,{error:'Vitrindeki mevcut bir ürünü seç.'}];
    if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(id)||typeof name!=='string'||!name.trim()||name.length>100||
       typeof body!=='string'||body.length>1000||!Number.isInteger(minor)||minor<1||minor>999999999||
       !Number.isInteger(units)||units<0||units>9999999)return [422,{error:'Ürün kodunu, adını, TL fiyatını, açıklamayı ve stok miktarını kontrol et.'}];
    if(products.has(id)||db.prepare('SELECT 1 FROM inventory WHERE sku=?').get(id)||get.get(id))
      return [409,{error:'Bu ürün kodu kullanılıyor.'}];
    if(added.length>=500)return [409,{error:'Panelde en fazla 500 ürün oluşturulabilir.'}];
    db.prepare('INSERT INTO site_products(sku,name,minor,body,host) VALUES(?,?,?,?,?)').run(id,name.trim(),minor,body.trim(),host);
    db.prepare('INSERT INTO inventory VALUES(?,?)').run(id,units);
  }
  function load(){
    for(const row of db.prepare('SELECT rowid,* FROM site_products WHERE rowid>? ORDER BY rowid').iterate(lastProduct)){
      register(row);
      lastProduct=row.rowid;
    }
  }
  function cards(rows,tone){
    return rows.filter(row=>!archived(row.id)).map(({id,name,minor,price,body})=>{
      const favorite=config.customers?'<button type="button" data-favorite="'+id+'" hidden>Favorilere ekle</button><span id="favorite-status-'+id+'" role="status"></span>':'';
      return '<article class="'+tone+'" data-row="site-'+id+'" data-sku="site-'+id+'" data-product-key="'+id+
        '" data-minor="'+minor+'" data-category="" data-subcategory="" data-shade="" data-size="" style="--x:1;--w:1">'+
        '<h3>'+esc(name)+'</h3><strong>'+esc(price)+'</strong><p>'+esc(body)+'</p>'+
        '<button type="button" data-buy="'+id+'" id="favori-'+id+'" data-product="'+esc(name+' · '+price)+'">Sepete ekle</button>'+favorite+'</article>';
    }).join('');
  }
  function visitorScript(file){
    const visible=added.filter(row=>!archived(row.id));
    return visible.length?file.toString().replace('/*site-products*/',()=>JSON.stringify(visible.map(p=>[p.id,p.name+' · '+p.price])).slice(1,-1)+','):file;
  }
  db.exec('CREATE TABLE IF NOT EXISTS product_copy(sku TEXT PRIMARY KEY, revision INTEGER NOT NULL, changes TEXT NOT NULL)');
  const base=new Map(items.map(item=>[item.id,item]));
  load();
  const all=db.prepare('SELECT sku,revision,changes FROM product_copy');
  const get=db.prepare('SELECT revision,changes FROM product_copy WHERE sku=?');
  function archived(id){
    if(!base.get(id)?.created)return false;
    const row=get.get(id);
    return !!row&&JSON.parse(row.changes).archived===true;
  }
  function price(id){
    const item=base.get(id);
    if(!item?.minor)return;
    const row=get.get(id);
    if(!row)return;
    const changes=JSON.parse(row.changes);
    if(!changes.priceRevision)return;
    const minor=changes.minor??item.minor;
    const label=changes.minor==null?item.price:(minor/100).toFixed(2).replace('.',',')+' ₺';
    return {minor,price:label,priceRevision:changes.priceRevision};
  }
  function selection(changes){
    if(['image','phoneImage'].some(key=>changes[key]&&!library.known(changes[key]))){
      delete changes.image;delete changes.phoneImage;delete changes.alt;
      changes.missing=true;
    }
    return changes;
  }
  const save=db.prepare('INSERT INTO product_copy VALUES(?,?,?) ON CONFLICT(sku) DO UPDATE SET revision=excluded.revision,changes=excluded.changes');
  function list(){
    const rows=new Map(all.all().map(row=>[row.sku,row]));
    return items.map(item=>{
      const row=rows.get(item.id),changes=row?selection(JSON.parse(row.changes)):{};
      return {...item,...changes,revision:row?.revision??0,custom:Object.keys(changes).some(key=>key!=='priceRevision'&&key!=='archived')};
    });
  }
  function update(data){
    const item=base.get(data.id);
    if(!item)return [404,{error:'Ürün kodu bulunamadı.'}];
    const previous=get.get(item.id);
    const revision=previous?.revision??0;
    if(revision!==data.revision)return [409,{error:'Ürün değişti. Güncel ürün bilgilerini yükle.'}];
    const old=previous?JSON.parse(previous.changes):{};
    if(data.command==='product-archive'||data.command==='product-restore'){
      if(!item.created)return [422,{error:'Yalnız panelden eklenen ürünler arşivlenebilir.'}];
      const hide=data.command==='product-archive';
      if(hide===!!old.archived)return [409,{error:'Ürünün yayın durumu değişti. Listeyi yenile.'}];
      if(hide)old.archived=true;
      else delete old.archived;
      save.run(item.id,revision+1,JSON.stringify(old));
      return;
    }
    if(old.archived)return [409,{error:'Düzenlemeden önce ürünü arşivden çıkar.'}];
    const changes={};
    if(data.reset!==true){
      const {image='',phoneImage='',alt=''}=data;
      if(typeof image!=='string'||typeof phoneImage!=='string'||typeof alt!=='string'||alt.length>300||
        image&&!library.known(image)||phoneImage&&(!image||!library.known(phoneImage)))
        return [422,{error:'Ürün görsellerini ve alternatif metni kontrol et.'}];
      if(image)Object.assign(changes,{image,phoneImage,alt:alt.trim()});
      for(const field of ['body','specs','care','dispatch']){
        const value=data[field];
        if(value===item[field])continue;
        if(typeof value!=='string'||value.length>1000)return [422,{error:'Her metin en fazla 1000 karakter olabilir.'}];
        if(value.trim()!==item[field])changes[field]=value.trim();
      }
    }
    if(data.reset!==true&&item.minor&&data.minor!==undefined&&data.minor!==item.minor){
      if(!Number.isInteger(data.minor)||data.minor<1||data.minor>999999999)
        return [422,{error:'Geçerli bir TL fiyatı gir.'}];
      changes.minor=data.minor;
    }
    if(data.reset!==true&&data.minor===undefined&&old.minor!=null)changes.minor=old.minor;
    if(data.reset!==true&&data.image===undefined&&old.image){
      for(const key of ['image','phoneImage','alt'])changes[key]=old[key];
    }
    if(old.minor!==changes.minor)changes.priceRevision=revision+1;
    else if(old.priceRevision)changes.priceRevision=old.priceRevision;
    save.run(item.id,revision+1,JSON.stringify(changes));
  }
  function render(path,content){
    const edits=new Map();
    for(const {sku,changes} of all.iterate()){
      const item=base.get(sku);
      if(item?.path===path&&changes!=='{}')edits.set(sku,{...item,...selection(JSON.parse(changes))});
    }
    if(added.some(item=>item.path===path)){
      const anchor=/<article class="([^"]*)" [^>]*data-product-key="([^"]+)"[^>]*>[\s\S]*?<\/article>/g;
      content=content.toString().replace(anchor,(card,tone,key)=>{
        const rows=placements.get(key.trim());
        return rows?card+cards(rows,tone):card;
      });
    }
    if(!edits.size)return content;
    const anchors=new Map();
    const html=content.toString().replace(/<article [^>]*data-product-key="([^"]+)"[^>]*>[\s\S]*?<\/article>/g,(card,key)=>{
      const item=edits.get(key.trim());
      if(!item)return card;
      if(item.image){
        const img='<img loading="lazy" src="'+esc(item.image)+'" alt="'+esc(item.alt)+'" style="object-position:'+item.focus+'">';
        const picture=item.phoneImage?'<picture style="display:contents"><source media="(max-width:'+item.phoneWidth+
          'px)" srcset="'+esc(item.phoneImage)+'">'+img+'</picture>':img;
        card=card.replace(/^(<article [^>]*>(?:<span class="product-label">[^<]*<\/span>)?)[\s\S]*?(?=<h3>)/,(_,start)=>start+picture);
      }
      const current=price(item.id);
      if(current){
        const title=esc(item.name+' · '+current.price);
        anchors.set(item.anchor,title);
        card=card.replace(/data-minor="[^"]*"/,'data-minor="'+current.minor+'"')
          .replace(/<strong>[^<]*<\/strong>/,()=>'<strong>'+esc(current.price)+'</strong>')
          .replace(/data-product="[^"]*"/,()=>'data-product="'+title+'"');
      }
      return card.replace(/<\/strong><p>[^<]*<\/p>(?:<details class="product-info">[\s\S]*?<\/details>)?/,
        ()=>'</strong><p>'+esc(item.body)+'</p>'+productDetailsHTML(item));
    });
    return html.replace(/<a href="#(related-part-\d+-\d+)">[^<]*<\/a>/g,(tag,id)=>
      anchors.has(id)?'<a href="#'+id+'">'+anchors.get(id)+'</a>':tag);
  }
  return {list,update,render,price,create,load,visitorScript,archived};
}

function mediaStore(db,zlib,hash,media){
  const paths=new Set(media.map(item=>item.path));
  db.exec('CREATE TABLE IF NOT EXISTS site_media(path TEXT PRIMARY KEY, name TEXT NOT NULL, image BLOB NOT NULL)');
  const list=db.prepare('SELECT path,name,length(image) AS bytes FROM site_media ORDER BY rowid DESC');
  const file=db.prepare('SELECT image FROM site_media WHERE path=?');
  const find=db.prepare('SELECT 1 FROM site_media WHERE path=?');
  // Tarayıcıdan gelen sınırlı RGBA pikselleri dışında dosya içeriği saklanmaz.
  function png(width,height,data){
    function chunk(type,bytes){
      const out=Buffer.alloc(12+bytes.length);
      out.writeUInt32BE(bytes.length);
      out.write(type,4);
      bytes.copy(out,8);
      out.writeUInt32BE(zlib.crc32(out.subarray(4,-4)),out.length-4);
      return out;
    }
    const header=Buffer.alloc(13);
    header.writeUInt32BE(width);header.writeUInt32BE(height,4);
    header[8]=8;header[9]=6;
    const stride=width*4,raw=Buffer.alloc((stride+1)*height);
    for(let y=0;y<height;y++){
      const offset=y*(stride+1);
      raw[offset]=1;
      for(let x=0;x<stride;x++){
        const i=y*stride+x;
        raw[offset+1+x]=data[i]-(x>=4?data[i-4]:0);
      }
    }
    return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
      chunk('IDAT',zlib.deflateSync(raw,{level:3})),chunk('IEND',Buffer.alloc(0))]);
  }
  function prepare({width,height,pixels,name}){
    if(![width,height].every(n=>Number.isInteger(n)&&n>0&&n<=1600)||width*height>1600000||
       typeof name!=='string'||!name.trim()||name.length>80||typeof pixels!=='string'||
       pixels.length!==Math.ceil(width*height*4/3)*4)return null;
    const data=Buffer.from(pixels,'base64');
    if(data.length!==width*height*4)return null;
    const image=png(width,height,data);
    const path='media/'+hash('sha256').update(image).digest('hex')+'.png';
    return {path,image,name:name.trim()};
  }
  function save({path,image,name}){
    if(find.get(path))return [409,{error:'Bu görsel zaten kütüphanede.'}];
    const usage=db.prepare('SELECT count(*) AS count,coalesce(sum(length(image)),0) AS bytes FROM site_media').get();
    if(usage.count>=100||usage.bytes+image.length>100*1024*1024)
      return [409,{error:'100 görsel veya 100 MiB sınırı doldu. Kullanılmayan yüklemeleri sil.'}];
    db.prepare('INSERT INTO site_media VALUES(?,?,?)').run(path,name,image);
  }
  function remove(path){
    if(!find.get(path))return [404,{error:'Yüklenen görsel bulunamadı.'}];
    if(db.prepare("SELECT 1 FROM pragma_table_info('site_cards') WHERE name='image'").get()&&
       db.prepare('SELECT 1 FROM site_cards WHERE image=?').get(path))
      return [409,{error:'Önce bu görseli kullanan koleksiyon kartını güncelle.'}];
    for(const row of db.prepare('SELECT changes FROM site_pages').iterate()){
      const {cover,mobile}=JSON.parse(row.changes);
      if([cover,mobile].includes(path))return [409,{error:'Önce bu görseli kullanan sayfanın kapağını değiştir.'}];
    }
    if(db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='product_copy'").get()){
      for(const row of db.prepare('SELECT changes FROM product_copy').iterate()){
        const {image,phoneImage}=JSON.parse(row.changes);
        if([image,phoneImage].includes(path))return [409,{error:'Önce bu görseli kullanan ürünün görselini değiştir.'}];
      }
    }
    db.prepare('DELETE FROM site_media WHERE path=?').run(path);
  }
  return {list:()=>list.all(),known:path=>paths.has(path)||!!find.get(path),get:path=>file.get(path)?.image,prepare,save,remove};
}

function publishedPages(db,source,baseURL,library,now=Date.now){
  const active=changes=>changes.published===true||
    (Number.isSafeInteger(changes.publishAt)&&changes.publishAt>0&&changes.publishAt<=now());
  const {known}=library;
  db.exec('CREATE TABLE IF NOT EXISTS site_pages(path TEXT PRIMARY KEY, revision INTEGER NOT NULL, changes TEXT NOT NULL)');
  const defaults=new Map(source.map(page=>[page.id,page]));
  const records=db.prepare('SELECT path,revision,changes FROM site_pages');
  const read=db.prepare('SELECT revision,changes FROM site_pages WHERE path=?');
  const extra=path=>/^sayfa\.[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(path);
  const empty=id=>({id,extra:true,name:'',heading:'',intro:'',body:'',title:'',description:'',
    visible:true,rank:Math.min(999,source.length+1),cover:'',mobile:'',alt:'',focus:'center center',phoneFocus:'center center',published:false});
  function create(data){
    if(typeof data.name!=='string'||!data.name.trim()||data.name.length>80||data.id.length>71||!extra(data.id))
      return [422,{error:'Sayfa adı ve adresini kontrol et.'}];
    if(read.get(data.id)||defaults.has(data.id))return [409,{error:'Bu sayfa adresi kullanılıyor.'}];
    if(db.prepare("SELECT count(*) AS n FROM site_pages WHERE path LIKE 'sayfa.%'").get().n>=100)
      return [409,{error:'Panelde en fazla 100 sayfa oluşturulabilir.'}];
    const name=data.name.trim();
    put.run(data.id,1,JSON.stringify({name,heading:name,title:name,published:false}));
  }
  const put=db.prepare('INSERT INTO site_pages VALUES(?,?,?) ON CONFLICT(path) DO UPDATE SET revision=excluded.revision,changes=excluded.changes');
  function list(){
    const edits=new Map(records.all().map(row=>[row.path,row]));
    const extras=[...edits.keys()].filter(extra).map(empty);
    return [...source,...extras].map(page=>{
      const row=edits.get(page.id);
      const changes=row?JSON.parse(row.changes):{};
      const custom=Object.keys(changes).length>0;
      if(page.extra){
        changes.published=active(changes);
        if(changes.published)delete changes.publishAt;
      }
      const missing=['cover','mobile'].some(key=>changes[key]&&!known(changes[key]));
      if(missing){
        delete changes.cover;delete changes.mobile;delete changes.alt;
      }
      return {...page,...changes,originalCover:!!page.cover,revision:row?.revision??0,custom,missing};
    });
  }
  function update(data){
    const base=extra(data.id)&&read.get(data.id)?empty(data.id):defaults.get(data.id);
    if(!base)return [404,{error:'Sayfa bulunamadı.'}];
    const current=read.get(data.id);
    const revision=current?.revision??0;
    if(data.revision!==revision)return [409,{error:'Sayfa başka bir oturumda değişti. Güncel ayarları yükle.'}];
    const changes={};
    if(data.expectedPublishAt!==undefined){
      const previous=JSON.parse(current?.changes||'{}');
      if(previous.publishAt!==data.expectedPublishAt||active(previous))
        return [409,{error:'Yayın durumu değişti. Güncel ayarları yükle.'}];
    }
    if(data.publishAt!==undefined){
      if(!base.extra||data.published!==false||!Number.isSafeInteger(data.publishAt)||
         data.publishAt<=now()||data.publishAt>now()+366*86400000)
        return [422,{error:'Taslak için gelecek 366 gün içinde bir yayın zamanı seç.'}];
      if(active(JSON.parse(current.changes)))return [409,{error:'Sayfa zaten yayında. Güncel ayarları yükle.'}];
      changes.publishAt=data.publishAt;
    }
    if(base.extra){
      if(data.reset||typeof data.published!=='boolean'||typeof data.body!=='string'||data.body.length>4000||
         ![data.name,data.title,data.heading].every(value=>typeof value==='string'&&value.trim()))
        return [422,{error:'Sayfa adı, kapak başlığı ve sekme başlığı gerekli. İçerik en fazla 4000 karakter olabilir.'}];
      changes.published=data.published;
      changes.body=data.body.trim();
    }
    if(data.reset!==true){
      for(const [key,max] of Object.entries({name:80,title:180,description:500,heading:180,intro:1200})){
        const raw=data[key];
        if(raw===base[key])continue;
        if(typeof raw!=='string'||raw.length>max||(!raw.trim()&&!['description','intro'].includes(key)))
          return [422,{error:'Menü adını, başlıkları ve açıklama uzunluğunu kontrol et.'}];
        if(raw.trim()!==base[key])changes[key]=raw.trim();
      }
      if(typeof data.cover!=='string'||(data.cover?!known(data.cover):!!base.cover)||
         typeof data.mobile!=='string'||(data.mobile&&(!data.cover||!known(data.mobile)))||
         typeof data.alt!=='string'||(data.alt!==base.alt&&data.alt.length>300))
        return [422,{error:'Kapak görsellerini ve alternatif metni kontrol et.'}];
      for(const key of ['cover','mobile','alt'])if(data[key]!==base[key])changes[key]=data[key];
      if(typeof data.visible!=='boolean'||!Number.isInteger(data.rank)||data.rank<1||data.rank>999)
        return [422,{error:'Menü sırası 1 ile 999 arasında olmalı.'}];
      if(data.visible!==base.visible)changes.visible=data.visible;
      if(data.rank!==base.rank)changes.rank=data.rank;
    }
    put.run(data.id,revision+1,JSON.stringify(changes));
  }
  function render(path,file){
    const pages=list().filter(page=>!page.extra||page.published);
    if(!pages.some(page=>page.custom))return file;
    const page=pages.find(item=>item.id===path);
    let html=file.toString();
    if(page.extra){
      const contact=html.match(/<section id="contact">[\s\S]*?<\/section>/)?.[0]||'';
      const requests=html.match(/<section class="requests" id="requests">[\s\S]*?(?=<\/main>)/)?.[0]||'';
      const body=page.body.split(/\n\s*\n/).filter(Boolean).map(text=>'<p>'+esc(text)+'</p>').join('');
      const cover='<section id="intro"><div class="visual"></div><div class="copy"><small></small><h1></h1><p></p></div></section>';
      html=html.replace(/(<main id="content"[^>]*>)[\s\S]*?<\/main>/,
          (_,start)=>start+cover+'<div class="page-text">'+body+'</div>'+contact+requests+'</main>')
        .replace('<header><a href="#top"','<header><a href="index.html"')
        .replace(/<meta (?:property="og:image(?::alt)?"|name="twitter:(?:card|image)") content="[^"]*">/g,'')
        .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*"/g,
          (_,start)=>start+esc(baseURL+path)+'"')
        .replace('</style>','body #content>#intro:has(.visual:empty){display:block;min-height:0;padding:6%}#content>#intro .visual:empty{display:none}#content>#intro:has(.visual:empty) .copy{width:auto;max-width:75ch;padding:0;margin:auto}#content .page-text{max-width:75ch;margin:auto;padding:5% 6%;font-size:clamp(17px,1.35vw,21px)}#content .page-text p{margin-bottom:1.2em;max-width:none;opacity:1}</style>');
    }
    if(page.custom){
      const {title,description,cover,mobile,alt}=page;
      if(cover){
        const phone=mobile?'<source media="(max-width:680px)" srcset="'+esc(mobile)+'">':'';
        const picture='<picture style="--focus:'+page.focus+';--phone:'+page.phoneFocus+'">'+phone+
          '<img src="'+esc(cover)+'" alt="'+esc(alt)+'" fetchpriority="high"></picture>';
        html=html.replace(/(<section id="intro"><div class="visual">)[\s\S]*?(<\/div><div class="copy">)/,
          (_,start,end)=>start+picture+end);
        if(baseURL){
          const url=esc(baseURL+cover);
          html=html.replace(/<meta (?:property="og:image(?::alt)?"|name="twitter:(?:card|image)") content="[^"]*">/g,'')
            .replace('</head>',()=>'<meta property="og:image" content="'+url+'"><meta property="og:image:alt" content="'+
              esc(alt)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+url+'"></head>');
        }
      }
      html=html.replace(/(<div class="copy"><small>[^<]*<\/small><h1(?: lang="[a-z]{2}" dir="auto")?>)[^<]*(<\/h1><p(?: lang="[a-z]{2}" dir="auto")?>)[^<]*<\/p>/,
          (_,start,middle)=>start+esc(page.heading)+middle+esc(page.intro)+'</p>')
        .replace(/<title>[^<]*<\/title>/,()=>'<title>'+esc(title)+'</title>')
        .replace(/(<meta (?:name|property)="(?:twitter:|og:)?(title|description)" content=")[^"]*"/g,
          (_,start,key)=>start+esc(page[key])+'"')
        .replace(/<script type="application\/ld\+json">([^<]*)<\/script>/, (tag,data)=>{
          const schema=JSON.parse(data);
          if(schema['@type']!=='WebPage')return tag;
          schema.name=title;schema.description=description;
          if(page.extra)schema.url=baseURL+path;
          return '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';
        });
    }
    if(pages.length>1){
      const links=pages.filter(p=>p.visible).sort((a,b)=>a.rank-b.rank).map(p=>
        '<a href="'+esc(p.id)+'"'+(p.id===path?' aria-current="page"':'')+'>'+esc(p.name)+'</a>').join('');
      const keepSections=source.length===1&&!page.extra;
      const navigation=(_tag,start,previous)=>start+(keepSections?previous:'')+links;
      html=html.replace(/(<nav(?: [^>]*)?>)((?:<a [^>]+>[^<]*<\/a>)*?)(?=<a href="#contact">|<a (?:id="cart-count" [^>]+ )?href="#requests">|<\/nav>)/,navigation)
        .replace(/(<div role="navigation" aria-label="Alt bilgi" class="foot-links">)((?:<a [^>]+>[^<]*<\/a>)*)(?=<\/div>)/,navigation);
    }
    return html;
  }
  function sitemap(content){
    const urls=list().filter(page=>page.extra&&page.published).map(page=>'<url><loc>'+esc(baseURL+page.id)+'</loc></url>');
    return urls.length?content.toString().replace('</urlset>',()=>urls.join('\n')+'\n</urlset>'):content;
  }
  return {list,create,update,render,extra,sitemap,has:path=>defaults.has(path)||extra(path),
    live:path=>active(JSON.parse(read.get(path)?.changes||'{}'))};
}

async function newsletterStore(db,topics,origin,transaction){
  const mode=process.env.FORMA_NEWSLETTER_MODE;
  if(!mode||mode==='off')return null;
  if(!origin||new URL(origin).origin!==origin)throw Error('Bülten için PUBLIC_ORIGIN gerekli.');
  const mail=await setupMail(origin,'/bulten.onay.html',undefined,mode);
  const {randomBytes,createHash}=await import('node:crypto');
  const digest=value=>createHash('sha256').update(value).digest('hex');
  const valid=topic=>Object.hasOwn(topics,topic);
  db.exec(`CREATE TABLE IF NOT EXISTS bulletin_pending(
    digest TEXT PRIMARY KEY,topic TEXT NOT NULL,title TEXT NOT NULL,email TEXT NOT NULL,
    choice TEXT NOT NULL,created INTEGER NOT NULL,UNIQUE(topic,title,email,choice));
    CREATE INDEX IF NOT EXISTS bulletin_expiry ON bulletin_pending(created);
    CREATE TABLE IF NOT EXISTS bulletin_members(
      id TEXT PRIMARY KEY,topic TEXT NOT NULL,title TEXT NOT NULL,email TEXT NOT NULL,
      confirmed INTEGER NOT NULL,UNIQUE(topic,title,email));`);
  const clear=db.prepare('DELETE FROM bulletin_pending WHERE topic=? AND title=? AND email=?');
  const prune=db.prepare('DELETE FROM bulletin_pending WHERE created<=?');
  const ttl=30*60*1000;
  prune.run(Date.now()-ttl);
  setInterval(()=>{
    try{prune.run(Date.now()-ttl);}
    catch{console.error('Süresi dolan bülten bağlantıları temizlenemedi.');}
  },ttl).unref();
  return {
    async request({topic,email,choice},json){
      if(typeof email!=='string'||email.length>254||!/^([a-z0-9_+-]+\.)*[a-z0-9_+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(email))
        return json(422,{error:'E-posta adresini kontrol edin.'});
      const address=email.toLowerCase(),now=Date.now(),title=topics[topic];
      prune.run(now-ttl);
      if(db.prepare('SELECT 1 FROM bulletin_pending WHERE email=? AND choice=? AND created>?').get(address,choice,now-60000))
        return json(429,{error:'Yeni bağlantı için bir dakika bekleyin.'});
      const token=randomBytes(32).toString('hex'),hash=digest(token);
      db.prepare('INSERT OR REPLACE INTO bulletin_pending VALUES(?,?,?,?,?,?)').run(hash,topic,title,address,choice,now);
      const subject=choice==='join'?'Bülten aboneliğini onayla':'Bültenden ayrılmayı onayla';
      const link=origin+'/bulten.onay.html#choice='+choice+'&token='+token;
      try{
        await mail({to:address,subject,text:[subject,title,link,'Bağlantı 30 dakika geçerlidir. Bu işlemi siz başlatmadıysanız iletiyi yok sayın.'].join('\n\n')});
      }
      catch{
        db.prepare('DELETE FROM bulletin_pending WHERE digest=?').run(hash);
        return json(503,{error:'Doğrulama e-postası gönderilemedi. Daha sonra tekrar deneyin.'});
      }
      return json(202,{pending:true});
    },
    confirm(token,choice){
      if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return false;
      return transaction(()=>{
        prune.run(Date.now()-ttl);
        const row=db.prepare('SELECT * FROM bulletin_pending WHERE digest=?').get(digest(token));
        if(!row||row.choice!==choice||!valid(row.topic)||topics[row.topic]!==row.title)return false;
        const fields=[row.topic,row.title,row.email];
        clear.run(...fields);
        if(choice==='leave')db.prepare('DELETE FROM bulletin_members WHERE topic=? AND title=? AND email=?').run(...fields);
        else db.prepare('INSERT OR IGNORE INTO bulletin_members VALUES(?,?,?,?,?)').run(randomBytes(16).toString('hex'),...fields,Date.now());
        return true;
      });
    },
    list(){
      return db.prepare('SELECT * FROM bulletin_members ORDER BY confirmed DESC').all()
        .map(row=>({...row,inactive:!valid(row.topic)||topics[row.topic]!==row.title}));
    },
    remove(id){
      const member=db.prepare('DELETE FROM bulletin_members WHERE id=? RETURNING *').get(id);
      if(!member)return false;
      clear.run(member.topic,member.title,member.email);
      return true;
    }
  };
}

function confirmNewsletter(){
  window.onhashchange=()=>location.reload();
  const params=new URLSearchParams(location.hash.slice(1));
  const token=params.get('token'),choice=params.get('choice');
  history.replaceState(null,'',location.pathname);
  const action=document.querySelector('button'),status=document.querySelector('p');
  if(!token||!['join','leave'].includes(choice)){
    status.textContent='E-postanızdaki doğrulama bağlantısını yeniden açın.';
    return;
  }
  action.hidden=false;
  action.textContent=choice==='join'?'Aboneliğimi onayla':'Bültenden ayrıl';
  action.onclick=async()=>{
    action.disabled=true;
    try{
      const result=await fetch('/api/newsletter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,choice})});
      if(result.status===422)status.textContent='Bağlantı geçersiz veya süresi dolmuş. Formdan yeni bir bağlantı isteyin.';
      else if(!result.ok)throw Error();
      else status.textContent=choice==='join'?'Aboneliğiniz onaylandı.':'Bu bültenden ayrıldınız.';
      action.hidden=true;
    }catch{status.textContent='İşlem doğrulanamadı. Lütfen tekrar deneyin.';action.disabled=false;}
  };
}

function newsletterPanel(members,$,el,control,refresh){
  const panel=$('newsletterPanel');
  if(!panel)return;
  panel.hidden=!members;
  const rows=$('subscriberList'),field=$('subscriberSearch');
  $('subscriberMore')?.remove();
  if(!members){
    rows.replaceChildren();
    field.value='';
    field.oninput=$('subscriberExport').onclick=null;
    return;
  }
  const active=members.filter(row=>!row.inactive);
  $('subscriberCount').textContent=active.length+' etkin abonelik';
  $('subscriberExport').disabled=!active.length;
  $('subscriberExport').onclick=()=>{
    const link=el('a','');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(active.map(({title,email,confirmed})=>({title,email,confirmed:new Date(confirmed).toISOString()})),null,2)],{type:'application/json'}));
    link.download='onayli-aboneler.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  field.oninput=()=>{
    const query=field.value.trim().toLocaleLowerCase('tr');
    rows.replaceChildren();
    $('subscriberMore')?.remove();
    const matches=members.filter(row=>[row.email,row.title].some(s=>s.toLocaleLowerCase('tr').includes(query)));
    let offset=0;
    const more=control('Daha fazla göster',()=>appendPage(true));
    more.id='subscriberMore';
    function appendPage(focus=false){
      more.remove();
      const start=offset;
      for(const row of matches.slice(start,start+50)){
        offset++;
        const item=el('li',''),address=el('strong',row.email);
        const remove=control('Aboneliği kaldır',()=>{
          if(confirm(row.email+' adresinin “'+row.title+'” aboneliği kaldırılsın mı?'))refresh({command:'unsubscribe',id:row.id});
        });
        remove.setAttribute('aria-label',row.email+' · '+row.title+' aboneliğini kaldır');
        item.append(address,el('span',row.title+(row.inactive?' · Yayında değil':'')+' · '+new Date(row.confirmed).toLocaleDateString('tr-TR')),remove);
        rows.append(item);
      }
      if(offset<matches.length)rows.after(more);
      if(focus)rows.children[start]?.querySelector('button')?.focus();
    }
    appendPage();
    if(!rows.children.length)rows.append(el('li',query?'Eşleşen abonelik yok.':'Henüz onaylanmış abonelik yok.'));
  };
  field.oninput();
}

async function runService(){
  const {promisify}=await import('node:util');
  const gzip=promisify((await import('node:zlib')).gzip);
  function acceptsGzip(header=''){
    let wildcard=false;
    for(const part of header.toLowerCase().split(',')){
      const [name,quality]=part.trim().split(/\s*;\s*/);
      const enabled=quality===undefined||Number(quality.replace(/^q=/,''))>0;
      if(name==='gzip')return enabled;
      if(name==='*')wildcard=enabled;
    }
    return wildcard;
  }
  const {createServer}=await import('node:http');
  const {readFileSync,existsSync}=await import('node:fs');
  const {DatabaseSync}=await import('node:sqlite');
  const {randomUUID}=await import('node:crypto');
  const {fileURLToPath}=await import('node:url');
  const root=new URL('.',(await import('node:url')).pathToFileURL(process.argv[1]));
  const config=JSON.parse(readFileSync(new URL('config.json',root),'utf8'));
  const live=process.env.FORMA_DB||fileURLToPath(new URL('requests.sqlite',root));
  if(await databaseTool('site',live))return;
  if(!process.env.FORMA_OWNER_SECRET&&existsSync(live+'.owner.sqlite')&&!process.argv[2])
    throw Error('Site sahibinin oturum sırrı eksik. yerel-veri ayarlarını kontrol et.');
  const db=new DatabaseSync(live);
  db.exec("PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, created TEXT, kind TEXT, status TEXT, slot TEXT, name TEXT, email TEXT, message TEXT, items TEXT); CREATE INDEX IF NOT EXISTS slot_index ON requests(slot,status)");
  // Retain observed transitions only. Older imports have no inferred history.
  db.exec(`CREATE TABLE IF NOT EXISTS request_events (
      seq INTEGER PRIMARY KEY, ref TEXT NOT NULL, previous TEXT, status TEXT NOT NULL, changed TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS event_ref ON request_events(ref,seq);
    CREATE TRIGGER IF NOT EXISTS event_created AFTER INSERT ON requests BEGIN
      INSERT INTO request_events(ref,status,changed) VALUES(new.id,new.status,new.created);
    END;
    CREATE TRIGGER IF NOT EXISTS event_changed AFTER UPDATE OF status ON requests
      WHEN old.status IS NOT new.status BEGIN
      INSERT INTO request_events(ref,previous,status,changed)
        VALUES(new.id,old.status,new.status,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
    END;`);
  const {createHash,createHmac,timingSafeEqual}=await import('node:crypto');
  const {isIP}=await import('node:net');
  const {PAYTR_ID:merchant,PAYTR_KEY:secret,PAYTR_SALT:salt,PUBLIC_ORIGIN:origin}=process.env;
  const mode=process.env.PAYTR_MODE==='live'?'0':'1';
  const sign=value=>createHmac('sha256',secret).update(value).digest('base64');
  const ready=()=>merchant&&secret&&salt&&origin&&/^https:\/\/[^/]+$/.test(origin)&&new URL(origin).origin===origin;
  const products=new Map(config.products.map(r=>[r.id,r]));
  db.exec(`CREATE TABLE IF NOT EXISTS durations (ref TEXT PRIMARY KEY, minutes INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS parties (ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,
      guests INTEGER NOT NULL CHECK(guests BETWEEN 1 AND 100));
    CREATE TABLE IF NOT EXISTS booking_moves (
      ref TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE, revision INTEGER NOT NULL,
      previous TEXT NOT NULL, slot TEXT NOT NULL, changed TEXT NOT NULL, PRIMARY KEY(ref,revision));
    CREATE TABLE IF NOT EXISTS delivery (ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,address TEXT NOT NULL,phone TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS shipments (ref TEXT PRIMARY KEY, carrier TEXT, tracking TEXT, shipped TEXT);
    CREATE TABLE IF NOT EXISTS order_returns (
      ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,requested TEXT NOT NULL,decision TEXT CHECK(decision IN ('accept','decline')),
      response TEXT,decided TEXT,received TEXT,receipt TEXT,recorded TEXT);
    CREATE TABLE IF NOT EXISTS refund_entries (
      ref TEXT NOT NULL REFERENCES order_returns(ref) ON DELETE CASCADE,
      receipt TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0),
      recorded TEXT NOT NULL, PRIMARY KEY(ref,receipt));
    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK(percent BETWEEN 1 AND 99),
      active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)));
    CREATE TABLE IF NOT EXISTS coupon_targets (
      code TEXT PRIMARY KEY REFERENCES coupons(code) ON DELETE CASCADE,
      targets TEXT NOT NULL CHECK(json_valid(targets) AND json_array_length(targets)>0));
    CREATE TABLE IF NOT EXISTS coupon_terms (
      code TEXT PRIMARY KEY REFERENCES coupons(code) ON DELETE CASCADE,
      starts INTEGER, ends INTEGER, minimum INTEGER NOT NULL CHECK(minimum>=0),
      CHECK(ends IS NULL OR starts IS NULL OR starts<ends));
    CREATE TABLE IF NOT EXISTS vat_policy (
      id INTEGER PRIMARY KEY CHECK(id=1), goodsRate INTEGER CHECK(goodsRate BETWEEN 0 AND 100),
      shippingRate INTEGER CHECK(shippingRate BETWEEN 0 AND 100), revision INTEGER NOT NULL);
    INSERT OR IGNORE INTO vat_policy VALUES(1,NULL,NULL,0);
    CREATE TABLE IF NOT EXISTS product_vat (
      sku TEXT PRIMARY KEY NOT NULL,rate INTEGER NOT NULL CHECK(rate BETWEEN 0 AND 100));
    CREATE TABLE IF NOT EXISTS order_vat_groups (
      ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE, breakdown TEXT NOT NULL CHECK(json_valid(breakdown)));
    CREATE TABLE IF NOT EXISTS order_vat (
      ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE, goodsRate INTEGER NOT NULL,
      shippingRate INTEGER NOT NULL, goodsVat INTEGER NOT NULL, shippingVat INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS shipping_policy (
      id INTEGER PRIMARY KEY CHECK(id=1), fee INTEGER NOT NULL CHECK(fee>=0),
      threshold INTEGER NOT NULL CHECK(threshold>=0), revision INTEGER NOT NULL);
    INSERT OR IGNORE INTO shipping_policy VALUES(1,0,0,0);
    CREATE TABLE IF NOT EXISTS shipping_regions (
      province INTEGER PRIMARY KEY CHECK(province BETWEEN 1 AND 81),
      fee INTEGER NOT NULL CHECK(fee>=0),threshold INTEGER NOT NULL CHECK(threshold>=0));
    CREATE TABLE IF NOT EXISTS order_regions (
      ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,province TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS order_shipping (
      ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE, fee INTEGER NOT NULL CHECK(fee>=0));
    CREATE TABLE IF NOT EXISTS order_coupon_bases (
      ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,
      eligible INTEGER NOT NULL CHECK(eligible>0));
    CREATE TABLE IF NOT EXISTS order_prices (
      ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,
      subtotal INTEGER NOT NULL, discount INTEGER NOT NULL, total INTEGER NOT NULL,
      code TEXT, percent INTEGER, CHECK(total>0 AND total+discount=subtotal));
    CREATE TABLE IF NOT EXISTS inventory (sku TEXT PRIMARY KEY, units INTEGER NOT NULL CHECK(units>=0));
    CREATE TABLE IF NOT EXISTS panel_history (
      seq INTEGER PRIMARY KEY, changed INTEGER NOT NULL, actor TEXT NOT NULL, role TEXT NOT NULL,
      staff_id TEXT, action TEXT NOT NULL, target TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS stock_alerts (
      sku TEXT PRIMARY KEY REFERENCES inventory(sku) ON DELETE CASCADE,
      threshold INTEGER NOT NULL CHECK(threshold BETWEEN 0 AND 9999999));
    CREATE TABLE IF NOT EXISTS payments (ref TEXT PRIMARY KEY, oid TEXT UNIQUE, amount INTEGER, mode TEXT, state TEXT, expires INTEGER, address TEXT, phone TEXT);`);
  if(!db.prepare('PRAGMA table_info(order_returns)').all().some(column=>column.name==='selection'))
    db.exec('ALTER TABLE order_returns ADD COLUMN selection TEXT');
  for(const product of products.values()){
    if(product.stock!=null)db.prepare('INSERT OR IGNORE INTO inventory VALUES(?,?)').run(product.id,product.stock);
  }
  function transaction(fn){
    // Panel commands reuse their outer transaction so the history entry is atomic.
    if(db.isTransaction)return fn();
    db.exec('BEGIN IMMEDIATE');
    try{const result=fn();db.exec('COMMIT');return result;}
    catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error;}
  }
  transaction(()=>{
    const previous=db.prepare("SELECT sql FROM sqlite_schema WHERE name='staff_keys' AND type='table'").get();
    const migrate=previous&&!previous.sql.includes("'content'");
    if(migrate)db.exec('ALTER TABLE staff_keys RENAME TO staff_keys_previous');
    db.exec(`
    CREATE TABLE IF NOT EXISTS staff_keys (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('operations','inventory','content')),
      digest TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL);`);
    if(migrate)db.exec(`INSERT INTO staff_keys(id,name,role,digest,expires)
      SELECT id,name,role,digest,expires FROM staff_keys_previous;
      DROP TABLE staff_keys_previous;`);
  });
  function release(ref){
    const request=db.prepare('SELECT items,status FROM requests WHERE id=?').get(ref);
    if(!request||request.status==='cancel')return;
    for(const item of JSON.parse(request.items)){
      if(item.stock!=null)db.prepare('UPDATE inventory SET units=units+? WHERE sku=?').run(item.qty,item.id);
    }
    db.prepare("UPDATE requests SET status='cancel' WHERE id=?").run(ref);
  }
  function expire(){
    transaction(()=>{
      for(const {ref} of db.prepare("SELECT ref FROM payments WHERE state='pending' AND expires<=?").all(Date.now())){
        release(ref);
        db.prepare("UPDATE payments SET state='expired' WHERE ref=?").run(ref);
      }
    });
  }
  function finishPayment(row,success,mismatch=false){
    if(['paid','review','test'].includes(row.state))return;
    if(!success&&row.state!=='pending')return;
    const next=!success?'failed':mismatch||row.state!=='pending'?'review':row.mode==='1'?'test':'paid';
    if(next==='failed'||next==='test')release(row.ref);
    db.prepare('UPDATE payments SET state=? WHERE ref=?').run(next,row.ref);
  }
  async function notification(req,res){
    const reply=(code,msg)=>{res.writeHead(code,{'Content-Type':'text/plain'});res.end(msg);};
    if(!ready())return reply(503,'Unavailable');
    if(!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return reply(415,'Invalid');
    const chunks=[];let n=0;
    for await(const chunk of req){
      if((n+=chunk.length)>16384)return reply(413,'Invalid');
      chunks.push(chunk);
    }
    const fields=new URLSearchParams(Buffer.concat(chunks).toString());
    const oid=fields.get('merchant_oid'),status=fields.get('status'),total=fields.get('total_amount');
    if(!/^[a-f0-9]{32}$/.test(oid)||!['success','failed'].includes(status)||!/^\d+$/.test(total))return reply(400,'Invalid');
    const expected=Buffer.from(sign(oid+salt+status+total)),actual=Buffer.from(fields.get('hash')||'');
    if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return reply(403,'Invalid');
    const code=transaction(()=>{
      const row=db.prepare('SELECT * FROM payments WHERE oid=?').get(oid);
      if(!row)return 404;
      const mismatch=Number(total)!==row.amount||!['TL','TRY'].includes(fields.get('currency'))||
        Number(fields.get('payment_amount'))!==row.amount||(fields.get('test_mode')||'0')!==row.mode;
      finishPayment(row,status==='success',mismatch);
      return 200;
    });
    return reply(code,code===200?'OK':'Unknown');
  }
  const savedVat=db.prepare('SELECT goodsRate,shippingRate,goodsVat,shippingVat,breakdown FROM order_vat LEFT JOIN order_vat_groups USING(ref) WHERE ref=?');
  const savedPrice=db.prepare(`SELECT subtotal,discount,total+coalesce(fee,0) AS total,code,percent,eligible,province,fee AS shipping
    FROM order_prices LEFT JOIN order_shipping USING(ref) LEFT JOIN order_coupon_bases USING(ref) LEFT JOIN order_regions USING(ref) WHERE ref=?`);
  function orderPricing(id){
    const pricing=savedPrice.get(id);
    if(pricing){
      if(pricing.province==null)delete pricing.province;
      if(pricing.eligible==null)delete pricing.eligible;
      const vat=savedVat.get(id);
      if(vat){
        const {breakdown,...summary}=vat;
        if(breakdown)summary.groups=JSON.parse(breakdown);
        pricing.vat=summary;
      }
    }
    return pricing;
  }
  const campaignSkus=new Set(config.couponSkus||[]);
  const couponSource=' FROM coupons LEFT JOIN coupon_terms USING(code) LEFT JOIN coupon_targets USING(code) WHERE active=1';
  const eligibleCoupon=db.prepare('SELECT percent,minimum,targets'+couponSource+
    ' AND code=? AND (starts IS NULL OR starts<=?) AND (ends IS NULL OR ends>?)');
  function activeCoupon(code){
    const now=Date.now();
    return eligibleCoupon.get(code,now,now);
  }
  function campaignTime(value){
    if(value===undefined||value==='')return null;
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return NaN;
    const stamp=Date.parse(value+':00+03:00');
    if(!Number.isFinite(stamp)||new Date(stamp+10800000).toISOString().slice(0,16)!==value)return NaN;
    return stamp;
  }
  const vatPolicy=db.prepare('SELECT goodsRate,shippingRate,revision FROM vat_policy WHERE id=1');
  const productVat=db.prepare('SELECT sku AS id,rate FROM product_vat ORDER BY sku');
  function productRates(){
    return productVat.all().filter(row=>campaignSkus.has(row.id));
  }
  const shippingPolicy=db.prepare('SELECT fee,threshold,revision FROM shipping_policy WHERE id=1');
  const regions=db.prepare('SELECT province,fee,threshold FROM shipping_regions ORDER BY province');
  function shippingSettings(){
    const policy=shippingPolicy.get(),rows=regions.all();
    if(rows.length)policy.regions=rows;
    return policy;
  }
  function priceOrder(lines,code,policy,tax,province){
    if(policy.regions&&(!Number.isInteger(province)||province<1||province>81))return null;
    const tariff=policy.regions?.find(row=>row.province===province)||policy;
    if(!lines.length||lines.some(i=>!Number.isSafeInteger(i.minor)||i.minor<1))return null;
    const coupon=code?activeCoupon(code):null;
    const percent=coupon?.percent??0;
    if(code&&!percent)return null;
    const targets=coupon?.targets?new Set(JSON.parse(coupon.targets)):null;
    let subtotal=0,eligible=0,discount=0;
    for(const i of lines){
      subtotal+=i.minor*i.qty;
      // Round the discount per unit so that the payment basket matches the recorded amount.
      const applies=!targets||(campaignSkus.has(i.id)&&targets.has(i.id));
      if(applies)eligible+=i.minor*i.qty;
      const off=applies?Math.min(i.minor-1,Math.floor((i.minor*percent+50)/100)):0;
      discount+=off*i.qty;
      if(code)i.netMinor=i.minor-off;
    }
    if(!Number.isSafeInteger(subtotal)||(code&&(!discount||eligible<coupon.minimum)))return null;
    const net=subtotal-discount;
    const shipping=tariff.threshold&&net>=tariff.threshold?0:tariff.fee|| (policy.regions?0:null);
    let taxable=lines;
    if(tax.goodsRate!=null){
      const rates=new Map(productRates().map(row=>[row.id,row.rate]));
      if(rates.size)taxable=lines.map(row=>({...row,rate:rates.get(row.id)}));
    }
    const vat=includedVat(net,shipping,tax,taxable);
    return {subtotal,discount,shipping,...(policy.regions?{province:config.provinces[province-1]}:{}),...(targets?{eligible}:{}),...(vat?{vat}:{}),total:net+(shipping??0),code:code||null,percent:percent||null};
  }
  async function checkout(ref,ip,lines,data,amount,shipping){
    const oid=ref.replaceAll('-','');
    const entries=lines.map(i=>[i.name,((i.netMinor??i.minor)/100).toFixed(2),i.qty]);
    if(shipping)entries.push(['Kargo',(shipping/100).toFixed(2),1]);
    const basket=Buffer.from(JSON.stringify(entries)).toString('base64');
    const token=sign([merchant,ip,oid,data.email,amount,basket,'1','0','TL',mode,salt].join(''));
    const body=new URLSearchParams({merchant_id:merchant,user_ip:ip,merchant_oid:oid,email:data.email,
      payment_amount:String(amount),user_basket:basket,no_installment:'1',max_installment:'0',currency:'TL',
      test_mode:mode,paytr_token:token,user_name:data.name,user_address:data.address,user_phone:data.phone,
      merchant_ok_url:origin+'/checkout.html',merchant_fail_url:origin+'/checkout.html',timeout_limit:'30',lang:'tr'});
    const response=await fetch('https://www.paytr.com/odeme/api/get-token',{method:'POST',body,signal:AbortSignal.timeout(12000),redirect:'error'});
    const result=await response.json();
    if(!response.ok||result.status!=='success'||typeof result.token!=='string'||!/^[A-Za-z0-9_-]+$/.test(result.token))throw Error('Payment unavailable');
    return result.token;
  }
  expire();
  db.exec('CREATE INDEX IF NOT EXISTS requests_created ON requests(created,id)');
  db.function('tr_lower',{deterministic:true},s=>s.toLocaleLowerCase('tr'));
  const fields='SELECT r.*,(SELECT guests FROM parties WHERE ref=r.id) AS guests,coalesce(d.minutes,60) AS minutes,s.carrier,s.tracking,s.shipped,p.amount,p.state AS payment,coalesce(p.address,a.address) AS address,coalesce(p.phone,a.phone) AS phone';
  const joins=' FROM requests r LEFT JOIN shipments s ON r.id=s.ref LEFT JOIN durations d ON d.ref=r.id LEFT JOIN payments p ON r.id=p.ref LEFT JOIN delivery a ON a.ref=r.id';
  const events=db.prepare('SELECT previous,status,changed FROM request_events WHERE ref=? ORDER BY seq');
  const moves=db.prepare('SELECT revision,previous,slot,changed FROM booking_moves WHERE ref=? ORDER BY revision');
  const appointment=db.prepare(`SELECT r.slot,r.status,(SELECT guests FROM parties WHERE ref=r.id) AS guests,coalesce(d.minutes,60) AS minutes
    FROM requests r LEFT JOIN durations d ON d.ref=r.id WHERE r.kind='book' AND r.id=?`);
  const returnById=db.prepare('SELECT * FROM order_returns WHERE ref=?');
  const refunds=db.prepare('SELECT receipt,amount,recorded FROM refund_entries WHERE ref=? ORDER BY rowid');
  const refunded=db.prepare('SELECT coalesce(sum(amount),0) AS amount FROM refund_entries WHERE ref=?');
  // Each transition requires the preceding state. No payment or inventory operation is performed.
  function updateReturn({id,step,note,amount,remaining}){
    if(!config.customers)return false;
    const now=new Date().toISOString();
    if(step==='accept'||step==='decline'){
      if(typeof note!=='string'||!note.trim()||note.length>300)return false;
      return db.prepare('UPDATE order_returns SET decision=?,response=?,decided=? WHERE ref=? AND decision IS NULL')
        .run(step,note.trim(),now,id).changes===1;
    }
    if(step==='receive')return db.prepare("UPDATE order_returns SET received=? WHERE ref=? AND decision='accept' AND received IS NULL")
      .run(now,id).changes===1;
    if(step==='record'&&typeof note==='string'&&note.trim()&&note.length<=100){
      const request=returnById.get(id);
      if(!request?.received||request.recorded)return false;
      const pricing=orderPricing(id);
      if(pricing){
        const limit=request.selection?JSON.parse(request.selection).limit:pricing.total;
        const balance=limit-refunded.get(id).amount;
        if(!Number.isSafeInteger(amount)||amount<1||amount>balance||remaining!==balance)return false;
        if(!db.prepare('INSERT OR IGNORE INTO refund_entries VALUES(?,?,?,?)').run(id,note.trim(),amount,now).changes)return false;
        if(amount<balance)return true;
      }else if(amount!==undefined||remaining!==undefined)return false;
      db.prepare('UPDATE order_returns SET receipt=?,recorded=? WHERE ref=?').run(note.trim(),now,id);
      return true;
    }
    return false;
  }
  function pageOfRequests(req,manager){
    const pageSize=24,params=new URL(req.url,'http://localhost').searchParams;
    const requested=Number(params.get('page'))||1;
    const filter=params.get('filter')||'all';
    const dir=params.get('sort')==='oldest'?'ASC':'DESC';
    const query=decodeURIComponent(req.headers['x-forma-search']||'').trim().slice(0,254).toLocaleLowerCase('tr');
    const terms=[],args=[];
    if(config.customers&&filter==='returns')terms.push('r.id IN (SELECT ref FROM order_returns)');
    else if(config.customers&&manager&&filter==='ratings')terms.push("r.id IN (SELECT ref FROM product_ratings WHERE state='pending')");
    else if(filter!=='all'){
      const column=['orders','book','inbox','lodging'].includes(filter)?'r.kind':filter==='review'?'p.state':'r.status';
      terms.push(column+'=?');args.push(filter);
    }
    if(query){
      terms.push("instr(tr_lower(concat_ws(' ',r.id,r.name,r.email,s.carrier,s.tracking)),?)>0");
      args.push(query);
    }
    const where=terms.length?' WHERE '+terms.join(' AND '):'';
    const counts=db.prepare(`SELECT count(*) AS "all",count(*) FILTER(WHERE status='new') AS "new",
      count(*) FILTER(WHERE kind='orders') AS orders,count(*) FILTER(WHERE kind='book') AS book,
      count(*) FILTER(WHERE kind='inbox') AS inbox,
      (SELECT count(*) FROM payments WHERE state='review') AS review FROM requests`).get();
    if(config.lodging)counts.lodging=db.prepare("SELECT count(*) AS n FROM requests WHERE kind='lodging'").get().n;
    if(config.customers)counts.returns=db.prepare('SELECT count(*) AS n FROM order_returns').get().n;
    if(config.customers&&manager)counts.ratings=db.prepare("SELECT count(DISTINCT ref) AS n FROM product_ratings WHERE state='pending'").get().n;
    const total=where?db.prepare('SELECT count(*) AS n'+joins+where).get(...args).n:counts.all;
    const pages=Math.max(1,Math.ceil(total/pageSize));
    const page=Math.max(1,Math.min(pages,Math.floor(requested)));
    const requests=db.prepare(fields+joins+where+' ORDER BY r.created '+dir+',r.id '+dir+' LIMIT ? OFFSET ?')
      .all(...args,pageSize,(page-1)*pageSize);
    for(const row of requests){
      row.history=events.all(row.id);
      if(row.kind==='lodging')row.stay=stays?.get(row.id);
      if(row.kind==='orders')row.pricing=orderPricing(row.id);
      if(config.customers&&row.kind==='orders'){
        if(manager)row.ratings=db.prepare('SELECT sku,stars,comment,state,version FROM product_ratings WHERE ref=?').all(row.id);
        row.returnRequest=returnById.get(row.id);
        if(row.returnRequest){
          row.returnRequest.refunds=refunds.all(row.id);
          if(row.returnRequest.selection)row.returnRequest.selection=JSON.parse(row.returnRequest.selection);
        }
      }
      if(row.kind==='book')row.moves=moves.all(row.id);
    }
    return {requests,counts,page,pages,total};
  }
  function manage(command,id,quantity){
    if(command==='list')return db.prepare(fields+joins+' ORDER BY created DESC').all()
      .map(row=>row.kind==='lodging'?{...row,stay:stays?.get(row.id)}:row);
    if(command==='stock'){
      if(id){
        if(!/^\d{1,7}$/.test(quantity)||!db.prepare('UPDATE inventory SET units=? WHERE sku=?').run(Number(quantity),id).changes)throw Error('Ürün kodunu ve miktarı kontrol et.');
      }
      return db.prepare('SELECT * FROM inventory ORDER BY sku').all();
    }
    if(command==='ship'&&id){
      const carrier=quantity?.carrier?.trim(),tracking=quantity?.tracking?.trim();
      if(!carrier||carrier.length>80||!tracking||tracking.length>80)throw Error('Kargo firması ve takip kodu gerekli.');
      transaction(()=>{
        const order=db.prepare("SELECT r.status,p.state FROM requests r LEFT JOIN payments p ON p.ref=r.id WHERE r.id=? AND r.kind='orders'").get(id);
        if(order?.status!=='confirm'||(order.state&&order.state!=='paid'))throw Error('Sipariş gönderime hazır değil.');
        db.prepare('INSERT INTO shipments VALUES(?,?,?,?)').run(id,carrier,tracking,new Date().toISOString());
        db.prepare("UPDATE requests SET status='shipped' WHERE id=?").run(id);
      });
      return {command,id};
    }
    if(command==='reschedule'&&config.book&&id){
      transaction(()=>{
        const record=appointment.get(id);
        const {slot,previous,original,revision}=quantity;
        if(!record||record.status!==previous||!['new','confirm'].includes(record.status)||
           record.slot!==original||moves.all(id).length!==revision||typeof slot!=='string'||original===slot||
           !available(slot.slice(0,10),record.minutes,id,record.guests??1).includes(slot))throw Error('Saat veya kayıt değişti.');
        db.prepare('UPDATE requests SET slot=? WHERE id=?').run(slot,id);
        db.prepare('INSERT INTO booking_moves VALUES(?,?,?,?,?)').run(id,revision+1,original,slot,new Date().toISOString());
      });
      return {command,id};
    }
    if(['confirm','cancel','complete'].includes(command)&&id){
      transaction(()=>{
        const record=db.prepare('SELECT status FROM requests WHERE id=?').get(id);
        const payment=db.prepare('SELECT state FROM payments WHERE ref=?').get(id);
        if(quantity?.revision!==undefined&&moves.all(id).length!==quantity.revision)throw Error('Randevu değişti.');
        if(quantity?.previous!==undefined&&record?.status!==quantity.previous)throw Error('Kayıt değişti.');
        if(!record||!(['new','confirm'].includes(record.status)||(record.status==='shipped'&&command==='complete')))throw Error('Açık kayıt bulunamadı.');
        if(payment&&(payment.state!=='paid'||command==='cancel'))throw Error('Ödeme durumunu mağaza panelinden kontrol et. Bu işlem iade yapmaz.');
        if(command==='cancel')release(id);
        else db.prepare('UPDATE requests SET status=? WHERE id=?').run(command,id);
      });
      return {command,id};
    }
    throw Error('list | stock [SKU ADET] | confirm ID | cancel ID | complete ID');
  }
  const library=mediaStore(db,await import('node:zlib'),(await import('node:crypto')).createHash,config.media||[]);
  const descriptions=config.descriptions?.length?productDescriptions(db,config.descriptions,library,config,products,campaignSkus):null;
  const stays=config.lodging?transaction(()=>roomCalendar(db,config)):null;
  const collections=config.records?.length?transaction(()=>siteRecords(db,config.records,config.blogStyle,library)):null;
  const sitePages=publishedPages(db,config.sitePages||[],config.mediaBase,library);
  const blog=config.posts?.length?blogService(db,config,transaction):null;
  const [, ,command,id]=process.argv;
  if(command==='owner-reset'&&!process.env.FORMA_OWNER_SECRET)throw Error('Parolalı site sahibi tanımlanmamış.');
  if(command&&command!=='init'&&command!=='owner-reset'){
    if(command==='key')console.log(randomUUID()+randomUUID());
    else console.log(JSON.stringify(manage(command,id,process.argv[4]),null,2));
    db.close();return;
  }
  const customers=config.customers?await (await import('./customers.mjs')).default(db,origin,config.favorites,config.products,orderPricing,descriptions?.price,descriptions?.archived):null;
  const owner=process.env.FORMA_OWNER_SECRET?await ownerService(live,origin,process.env.FORMA_OWNER_SECRET,command,panelRoles(config),blog?.posts):null;
  if(command==='init'||command==='owner-reset'){db.close();return;}
  const admin=process.env.FORMA_ADMIN_KEY;
  const staffDigest=key=>createHmac('sha256',admin).update('staff:'+key).digest('hex');
  const staffLookup=db.prepare('SELECT id,name,role FROM staff_keys WHERE digest=? AND expires>?');
  function dashboardUser(header){
    const expected=Buffer.from('Bearer '+admin),auth=Buffer.from(header);
    if(!owner&&auth.length===expected.length&&timingSafeEqual(auth,expected))return {role:'owner'};
    if(!header.startsWith('Bearer staff-'))return;
    const member=staffLookup.get(staffDigest(header.slice(7)),Date.now());
    if(member?.role==='content'&&!blog)return;
    return member;
  }
  function staffChange(payload){
    if(payload.command==='revoke'){
      if(typeof payload.id!=='string'||!db.prepare('DELETE FROM staff_keys WHERE id=?').run(payload.id).changes)return null;
      return {};
    }
    const name=typeof payload.name==='string'?payload.name.trim():'';
    if(!name||name.length>80||!['operations','inventory','content'].includes(payload.role))return null;
    if(payload.role==='content'&&!blog)return null;
    if(payload.role==='operations'&&!config.orders&&!config.inbox&&!config.book&&!config.lodging&&collections)return null;
    if(payload.role==='inventory'&&(!config.orders||!db.prepare('SELECT 1 FROM inventory LIMIT 1').get()))return null;
    return transaction(()=>{
      db.prepare('DELETE FROM staff_keys WHERE expires<=?').run(Date.now());
      if(db.prepare('SELECT count(*) AS total FROM staff_keys').get().total>=50)return null;
      const token='staff-'+randomUUID()+randomUUID();
      db.prepare('INSERT INTO staff_keys VALUES(?,?,?,?,?)').run(randomUUID(),name,payload.role,staffDigest(token),Date.now()+30*86400000);
      return {issued:token};
    });
  }
  let backingUp=false;
  const mayBackup=(req,user)=>user.role==='owner'&&process.env.FORMA_LOCAL_BACKUP==='1'&&
    req.socket.localAddress==='127.0.0.1'&&req.socket.remoteAddress==='127.0.0.1'&&
    origin==='http://127.0.0.1:'+req.socket.localPort&&origin==='http://'+req.headers.host;
  const serverBackups=process.env.FORMA_SERVER_BACKUP==='1'&&!!process.env.FORMA_DB&&
    /^https:\/\/[^/]+$/.test(origin)&&URL.canParse(origin)&&new URL(origin).origin===origin;
  const backupName=/^site-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-[0-9a-f]{8}\.sqlite$/;
  async function backupAction(user,remote,{command,id}){
    if(backingUp)return [409,{error:'Yedekleme zaten sürüyor.'}];
    backingUp=true;
    try{
      const {resolve,dirname,basename}=await import('node:path');
      const {mkdir,lstat,realpath,stat,readdir}=await import('node:fs/promises');
      const directory=resolve(dirname(live),remote?basename(live)+'.yedekler':'yedekler');
      await mkdir(directory,{mode:0o700,recursive:true});
      const info=await lstat(directory);
      const privateEntry=item=>!process.getuid||(item.uid===process.getuid()&&!(item.mode&0o077));
      if(!info.isDirectory()||!privateEntry(info)||await realpath(directory)!==directory)
        return [409,{error:'Yedek dizini yalnızca hizmet kullanıcısına açık, normal bir klasör olmalı.'}];
      const files=(await readdir(directory,{withFileTypes:true})).filter(e=>e.isFile()&&backupName.test(e.name))
        .map(e=>e.name).sort().reverse();
      if(command==='backup-list'||command==='backup-check'){
        if(command==='backup-check'&&!files.includes(id))return [404,{error:'Kayıtlı yedek bulunamadı.'}];
        const snapshots=[];
        for(const name of command==='backup-check'?[id]:files.slice(0,30)){
          const path=resolve(directory,name),details=await lstat(path);
          if(!details.isFile()||!privateEntry(details)||details.nlink!==1)continue;
          snapshots.push({filename:name,bytes:details.size,modified:details.mtimeMs});
        }
        if(command==='backup-list')return [200,{snapshots}];
        if(!snapshots.length)return [409,{error:'Yedek dosyasının izinlerini kontrol et.'}];
        try{await databaseTool('site',live,['verify',resolve(directory,id)]);}
        catch{return [422,{error:'Yedek doğrulanamadı. Bu dosyayla geri yükleme yapma.'}];}
        return [200,{verified:true,filename:id}];
      }
      if(remote&&files.length>=30)return [409,{error:'30 sunucu yedeği var. Eski kopyaları güvenli arşive taşı.'}];
      const filename='site-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8)+'.sqlite';
      const target=resolve(directory,filename);
      await databaseTool('site',live,['backup',target]);
      const bytes=(await stat(target)).size;
      let logged=true;
      try{
        transaction(()=>{
          db.prepare("INSERT INTO panel_history(changed,actor,role,staff_id,action,target) VALUES(?,?,?,?,?,?)")
            .run(Date.now(),user.name||'Site sahibi',user.role,user.id||null,command,filename);
          db.exec('DELETE FROM panel_history WHERE seq<=(SELECT max(seq)-500 FROM panel_history)');
        });
      }catch{logged=false;}
      return [201,{filename,bytes,logged}];
    }catch{
      return [500,{error:'Yedek alınamadı. Boş alanı ve veri klasörünün izinlerini kontrol et.'}];
    }finally{backingUp=false;}
  }
  async function dashboard(req,res,json){
    if(!admin||admin.length<32)return json(404,{error:'Panel etkin değil.'});
    const header=req.headers.authorization||'';
    const bySession=!header&&owner;
    const user=bySession?await owner.active(req):dashboardUser(header);
    if(!user)return json(401,{error:'Yönetim anahtarı geçersiz veya süresi dolmuş.'});
    const query=new URL(req.url,'http://localhost').searchParams;
    const post=query.get('post');
    const writer=user.role==='content',blogOnly=writer||user.role==='publisher',manager=['owner','admin'].includes(user.role);
    if(blogOnly&&post===null){
      if(req.method!=='GET'||query.has('appointment'))return json(403,{error:'Yalnızca yazı taslaklarını düzenleyebilirsin.'});
      return json(200,{brand:config.brand,user,posts:user.path?[user.path]:Array.from(blog.posts.keys()),reviews:blog.reviews(user.path)});
    }
    if(post!==null){
      if((user.path&&post!==user.path)||(!blogOnly&&!manager))return json(403,{error:'Yayın yetkisi gerekli.'});
      if(!blog?.posts.has(post))return json(404,{error:'Yazı bulunamadı.'});
      if(req.method==='GET'){
        const value=blog.read(post,Number(query.get('version')),user.path);
        return value?json(200,value):json(404,{error:'Sürüm bulunamadı.'});
      }
    }
    const stockOnly=user.role==='inventory';
    const denied=()=>json(403,{error:'Bu işlem için yetkin yok.'});
    let changeResult;
    if(req.method==='GET'&&config.book){
      const params=new URL(req.url,'http://localhost').searchParams;
      if(params.has('appointment')){
        if(stockOnly)return denied();
        const id=params.get('appointment'),record=appointment.get(id);
        if(!record||!['new','confirm'].includes(record.status))return json(409,{error:'Randevuyu yenile.'});
        const choices=available(params.get('day')||'',record.minutes,id,record.guests??1);
        return json(200,choices.filter(slot=>slot!==record.slot));
      }
    }
    if(req.method==='POST'){
      const site=origin||'http://127.0.0.1:'+server.address().port;
      if(req.headers.origin!==site||req.headers['content-type']!=='application/json')return json(403,{error:'Site adresi doğrulanamadı.'});
      const upload=manager&&post===null&&query.has('upload');
      const chunks=[];let n=0;
      for await(const data of req){
        if((n+=data.length)>(upload?8600000:post?400000:manager&&collections?300000:manager?32768:2048))return json(413,{error:'İstek çok büyük.'});
        chunks.push(data);
      }
      let payload;
      try{payload=JSON.parse(Buffer.concat(chunks).toString());}catch{return json(400,{error:'Geçersiz istek.'});}
      if(upload&&payload?.command!=='upload')return json(422,{error:'Görsel yüklemesi bekleniyor.'});
      if(!upload&&!post&&n>32768&&payload?.command!=='record')return json(413,{error:'İstek çok büyük.'});
      if(!upload&&!post&&n>16384&&!['page','record'].includes(payload?.command))return json(413,{error:'İstek çok büyük.'});
      if(!upload&&!post&&n>2048&&!['shipping','coupon','vat','page','description','record'].includes(payload?.command))return json(413,{error:'İstek çok büyük.'});
      // Reading the body may have yielded to a revocation request.
      if(stockOnly&&!['stock','threshold'].includes(payload?.command))return denied();
      if(bySession){
        const current=await owner.active(req);
        if(current?.role!==user.role||current.id!==user.id||current.path!==user.path)return denied();
      }
      if(post){
        if(user.path&&payload?.action==='create')return denied();
        if(writer&&(!['draft','create'].includes(payload?.action)||(!bySession&&dashboardUser(header)?.id!==user.id)))return denied();
        return json(...blog.save(post,payload,user));
      }
      if(['local-backup','server-backup','backup-list','backup-check'].includes(payload?.command)){
        const remote=serverBackups&&user.role==='owner';
        if(!remote&&!mayBackup(req,user))return denied();
        if(payload.command===(remote?'local-backup':'server-backup'))return denied();
        return json(...await backupAction(user,remote,payload));
      }
      if(payload?.command==='unsubscribe'&&(!manager||!subscriptions))return denied();
      if(payload?.command==='maintenance'&&(!manager||!stays))return denied();
      const staffAction=['grant','revoke'].includes(payload?.command);
      if(['description','product-create','product-archive','product-restore'].includes(payload?.command)&&(!manager||!descriptions))return denied();
      if(['record','record-schema','record-create'].includes(payload?.command)&&(!manager||!collections))return denied();
      if(['page-create','page','upload','remove-media'].includes(payload?.command)&&!manager)return denied();
      const image=upload?library.prepare(payload):null;
      if(payload?.command==='upload'){
        if(!image)return json(422,{error:'Görsel boyutunu ve adını kontrol et.'});
        payload.id=image.path;
      }
      if(payload?.command==='rating'&&(!manager||!customers))return denied();
      if(staffAction&&user.role!=='owner')return denied();
      if(['vat','shipping','coupon','retire'].includes(payload?.command)&&(!manager||!config.orders))return denied();
      if(!staffAction&&(!['unsubscribe','maintenance','record','record-schema','record-create','product-archive','product-restore','product-create','page-create','description','upload','remove-media','page','vat','shipping','coupon','retire','stock','threshold','confirm','cancel','complete','ship','reschedule','return','rating'].includes(payload?.command)||typeof payload.id!=='string'||!payload.id))
        return json(422,{error:'İşlemi kontrol et.'});
      try{
        const failure=transaction(()=>{
          if(!bySession&&!dashboardUser(header))return [403,{error:'Erişim kaldırıldı.'}];
          const member=payload.command==='revoke'&&typeof payload.id==='string'
            ?db.prepare('SELECT name FROM staff_keys WHERE id=?').get(payload.id):null;
          if(staffAction){
            changeResult=staffChange(payload);
            if(!changeResult)return [422,{error:'Adı, rolü ve erişim listesini kontrol et. En fazla 50 etkin anahtar olabilir.'}];
          }else if(payload.command==='upload'||payload.command==='remove-media'){
            const error=image?library.save(image):library.remove(payload.id);
            if(error)return error;
          }else if(payload.command==='unsubscribe'){
            if(!subscriptions.remove(payload.id))return [409,{error:'Abonelik bulunamadı. Listeyi yenile.'}];
          }else if(payload.command==='maintenance'){
            const error=stays.maintain(payload);
            if(error)return error;
          }else if(payload.command==='record-create'){
            changeResult=collections.create(payload);
            if(Array.isArray(changeResult))return changeResult;
          }else if(['record','record-schema'].includes(payload.command)){
            const error=collections.update(payload);
            if(error)return error;
          }else if(payload.command==='product-create'){
            const error=descriptions.create(payload);
            if(error)return error;
          }else if(['description','product-archive','product-restore'].includes(payload.command)){
            const error=descriptions.update(payload);
            if(error)return error;
          }else if(payload.command==='page-create'){
            const error=sitePages.create(payload);
            if(error)return error;
          }else if(payload.command==='page'){
            const error=sitePages.update(payload);
            if(error)return error;
          }else if(payload.command==='rating'){
            const {id,sku,version,state}=payload;
            if(!['published','hidden'].includes(state)||typeof sku!=='string'||!Number.isSafeInteger(version))
              return [422,{error:'Yorum kararını kontrol et.'}];
            if(!db.prepare('UPDATE product_ratings SET state=?,version=version+1 WHERE ref=? AND sku=? AND version=? AND state<>?')
              .run(state,id,sku,version,state).changes)return [409,{error:'Yorum değişti. Listeyi yenile.'}];
          }else if(payload.command==='return'){
            if(!updateReturn(payload))return [409,{error:payload.step==='record'?'Tutarı, kalan bakiyeyi ve işlem referansını kontrol et. Listeyi yenile.':'İade bilgilerini ve güncel talep durumunu kontrol et.'}];
          }else if(payload.command==='vat'){
            const {goodsRate,shippingRate,revision}=payload;
            if(payload.id!=='KDV'||!Number.isSafeInteger(revision)||revision<0||
              !(goodsRate===null&&shippingRate===null||[goodsRate,shippingRate].every(n=>Number.isInteger(n)&&n>=0&&n<=100)))
              return [422,{error:'İki oranı da 0–100 arasında tam sayı olarak gir veya ikisini de temizle.'}];
            const rates=payload.rates===undefined?(goodsRate==null?[]:productRates()):payload.rates;
            if(!Array.isArray(rates)||rates.length>100||goodsRate==null&&rates.length||
              rates.some(row=>!campaignSkus.has(row?.id)||!Number.isInteger(row.rate)||row.rate<0||row.rate>100)||
              new Set(rates.map(row=>row.id)).size!==rates.length)
              return [422,{error:'En fazla 100 farklı ürün için 0–100 arasında tam sayı gir. Önce genel oranları belirle.'}];
            if(goodsRate!=null&&config.products.some(item=>!item.minor))return [422,{error:'KDV dökümü için tüm ürünlere TL fiyatı gir.'}];
            if(!db.prepare('UPDATE vat_policy SET goodsRate=?,shippingRate=?,revision=revision+1 WHERE id=1 AND revision=?')
              .run(goodsRate,shippingRate,revision).changes)return [409,{error:'KDV ayarı değişti. Sayfayı yenile.'}];
            db.exec('DELETE FROM product_vat');
            const insertRate=db.prepare('INSERT INTO product_vat VALUES(?,?)');
            for(const row of rates)insertRate.run(row.id,row.rate);
          }else if(payload.command==='shipping'){
            const {fee,threshold,revision}=payload;
            if(payload.id!=='Kargo'||![fee,threshold,revision].every(n=>Number.isSafeInteger(n)&&n>=0)||
                fee>999999999||threshold>999999999||(!fee&&threshold))
              return [422,{error:'Kargo tutarlarını kontrol et. Eşik için önce ücret belirle.'}];
            const rows=payload.regions===undefined?regions.all():payload.regions;
            if(!Array.isArray(rows)||rows.length>81||rows.some(r=>!Number.isInteger(r?.province)||r.province<1||r.province>81||
              ![r.fee,r.threshold].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999)||(!r.fee&&r.threshold))||
              new Set(rows.map(r=>r.province)).size!==rows.length)
              return [422,{error:'İl tarifelerini kontrol et. Her il yalnızca bir kez seçilebilir.'}];
            if((fee||rows.length)&&config.products.some(item=>!item.minor))return [422,{error:'Kargo için tüm ürünlere TL fiyatı gir.'}];
            if(!db.prepare('UPDATE shipping_policy SET fee=?,threshold=?,revision=revision+1 WHERE id=1 AND revision=?')
              .run(fee,threshold,revision).changes)return [409,{error:'Kargo ayarı değişti. Sayfayı yenile.'}];
            db.exec('DELETE FROM shipping_regions');
            const insertRegion=db.prepare('INSERT INTO shipping_regions VALUES(?,?,?)');
            for(const row of rows)insertRegion.run(row.province,row.fee,row.threshold);
          }else if(['coupon','retire'].includes(payload.command)){
            if(!/^[A-Z0-9_-]{3,24}$/.test(payload.id))return [422,{error:'Kod için 3–24 büyük Latin harfi, rakam, - veya _ kullan.'}];
            if(payload.command==='coupon'){
              if(!Number.isInteger(payload.percent)||payload.percent<1||payload.percent>99)return [422,{error:'İndirim yüzdesi 1–99 arasında tam sayı olmalı.'}];
              const starts=campaignTime(payload.starts),ends=campaignTime(payload.ends);
              const {minimum=0,skus}=payload;
              if(skus!==undefined&&(!Array.isArray(skus)||!skus.length||skus.length>100||
                new Set(skus).size!==skus.length||skus.some(id=>!campaignSkus.has(id))))
                return [422,{error:'Kampanya için 1 ile 100 arasında farklı, kalıcı kodlu ve TL fiyatlı ürün seç.'}];
              if(!Number.isSafeInteger(minimum)||minimum<0||minimum>999999999)return [422,{error:'Alt sınır için geçerli bir TL tutarı gir.'}];
              const now=Date.now();
              if(Number.isNaN(starts)||Number.isNaN(ends)||ends!=null&&(ends<=now||starts!=null&&starts>=ends))
                return [422,{error:'Tarihleri kontrol et. Bitiş, başlangıçtan ve şu andan sonra olmalı.'}];
              if(db.prepare('SELECT count(*) AS n'+couponSource+' AND (ends IS NULL OR ends>?)').get(now).n>=100)
                return [409,{error:'Önce etkin veya planlanmış bir kodu kapat.'}];
              if(!db.prepare('INSERT OR IGNORE INTO coupons(code,percent) VALUES(?,?)').run(payload.id,payload.percent).changes)
                return [409,{error:'Daha önce kullanılmamış bir kod seç.'}];
              if(skus)db.prepare('INSERT INTO coupon_targets VALUES(?,?)').run(payload.id,JSON.stringify(skus));
              if(starts!=null||ends!=null||minimum)db.prepare('INSERT INTO coupon_terms VALUES(?,?,?,?)').run(payload.id,starts,ends,minimum);
            }else if(!db.prepare('UPDATE coupons SET active=0 WHERE code=? AND active=1').run(payload.id).changes)
              return [409,{error:'Kod artık etkin değil.'}];
          }else if(payload.command==='threshold'){
            const {previous,threshold}=payload;
            if(![previous,threshold].every(n=>Number.isInteger(n)&&n>=0&&n<=9999999))
              return [422,{error:'Uyarı sınırı 0 ile 9999999 arasında bir tam sayı olmalı.'}];
            const result=db.prepare(`INSERT INTO stock_alerts(sku,threshold)
              SELECT sku,? FROM inventory LEFT JOIN stock_alerts USING(sku)
              WHERE sku=? AND coalesce(threshold,0)=?
              ON CONFLICT(sku) DO UPDATE SET threshold=excluded.threshold`).run(threshold,payload.id,previous);
            if(!result.changes)return [409,{error:'Uyarı sınırı değişti. Listeyi yenile.'}];
          }else if(payload.command==='stock'){
            const {units,change}=payload;
            if(!Number.isInteger(units)||!Number.isInteger(change)||Math.abs(change)>9999999||units+change<0||units+change>9999999)
              return [422,{error:'Miktarı kontrol et.'}];
            const r=db.prepare('UPDATE inventory SET units=units+? WHERE sku=? AND units=?').run(change,payload.id,units);
            if(!r.changes)return [409,{error:'Stok değişti. Listeyi yenile.'}];
          }else if(payload.command==='ship'){
            if(![payload.carrier,payload.tracking].every(v=>typeof v==='string'&&v.trim()&&v.length<=80))
              return [422,{error:'Kargo firması ve takip kodu gerekli (en fazla 80 karakter).'}];
            manage('ship',payload.id,payload);
          }else manage(payload.command,payload.id,payload);
          const action=payload.command==='rating'?'rating-'+payload.state:payload.command==='return'?'return-'+payload.step:payload.command;
          const target=payload.command==='grant'?payload.name.trim():member?.name||payload.id;
          db.prepare('INSERT INTO panel_history(changed,actor,role,staff_id,action,target) VALUES(?,?,?,?,?,?)')
            .run(Date.now(),user.name||'Site sahibi',user.role,user.id||null,action,target);
          db.exec('DELETE FROM panel_history WHERE seq<=(SELECT max(seq)-500 FROM panel_history)');
        });
        if(failure)return json(...failure);
        if(payload.command==='product-create'){descriptions.load();customers?.syncProducts();}
      }catch(error){
        if(error?.code==='ERR_SQLITE_ERROR'&&error.errcode===13)throw error;
        return json(409,{error:payload.command==='reschedule'?'Saat doldu veya randevu değişti. Listeyi yenile.':'Listeyi yenile. Kayıt değişmiş, kapanmış veya ödemeyle kısıtlanmış olabilir.'});}
    }else if(req.method!=='GET')return json(405,{error:'Geçersiz yöntem.'});
    const {orders,book,inbox,paytr,brand}=config;
    const stock=db.prepare('SELECT sku,units,coalesce(threshold,0) AS threshold FROM inventory LEFT JOIN stock_alerts USING(sku) ORDER BY sku').all().map(item=>({...item,name:products.get(item.sku)?.name||'Arşiv'}));
    if(stockOnly)return json(200,{brand,user,stock});
    db.exec('BEGIN');
    let result;
    try{result=pageOfRequests(req,manager);db.exec('COMMIT');}
    catch(err){if(db.isTransaction)db.exec('ROLLBACK');throw err;}
    const staff=user.role==='owner'?db.prepare('SELECT id,name,role,expires FROM staff_keys WHERE expires>? ORDER BY expires').all(Date.now()):undefined;
    const activity=user.role==='owner'?db.prepare('SELECT * FROM panel_history ORDER BY seq DESC LIMIT 50').all()
      .concat(owner?.history()||[]).sort((a,b)=>b.changed-a.changed).slice(0,50):undefined;
    const posts=blog&&manager?Array.from(blog.posts.keys()):undefined;
    const now=Date.now();
    const coupons=orders&&manager?db.prepare(`SELECT code,percent,starts,ends,minimum,targets,
      CASE WHEN ends<=? THEN 'expired' WHEN starts>? THEN 'scheduled' ELSE 'active' END AS state`+
      couponSource+` ORDER BY state='expired',ends DESC,code LIMIT 120`).all(now,now).map(({targets,...item})=>targets?{...item,skus:JSON.parse(targets)}:item):undefined;
    const couponProducts=coupons?config.products.filter(p=>campaignSkus.has(p.id)).map(({id,name})=>({id,name})):undefined;
    const shipping=coupons?shippingSettings():undefined;
    const vat=coupons?{...vatPolicy.get(),rates:productRates()}:undefined;
    return json(200,{brand,user,serverBackup:serverBackups&&user.role==='owner'||undefined,subscribers:manager?subscriptions?.list():undefined,localBackup:mayBackup(req,user)||undefined,maintenance:manager?stays?.calendar():undefined,records:manager?collections?.list():undefined,sitePages:manager?sitePages.list():undefined,descriptions:manager?descriptions?.list():undefined,media:manager?[...(config.media||[]),...library.list()]:undefined,vat,shipping,coupons,couponProducts,posts,reviews:posts?blog.reviews():undefined,activity,modules:{orders,book,inbox,paytr,...(config.lodging?{lodging:true}:{}),...(config.tables?{tables:true}:{})},staff,...changeResult,...result,stock});
  }
  if(config.paytr)setInterval(expire,60000).unref();
  const bookings=db.prepare(`SELECT r.id,slot,(SELECT guests FROM parties WHERE ref=r.id) AS guests,coalesce(d.minutes,60) AS minutes
    FROM requests r LEFT JOIN durations d ON d.ref=r.id
    WHERE slot>=? AND slot<? AND status!='cancel'`);
  const insert=db.prepare("INSERT INTO requests VALUES(?,?,?,'new',?,?,?,?,?)");

  const currentDay=()=>new Date(Date.now()+3*3600000).toISOString().slice(0,10);
  function available(day,minutes=config.duration,exclude=null,guests=1){
    if(!Number.isInteger(guests)||guests<1||guests>config.capacity)return [];
    if(!exclude&&config.tables&&guests>(config.partyLimit||config.capacity))return [];
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<currentDay())return [];
    const ms=Date.parse(day+'T00:00:00Z');
    if(!Number.isFinite(ms)||ms>Date.now()+180*86400000||new Date(ms).toISOString().slice(0,10)!==day)return [];
    if(config.closed.includes(new Date(ms).getUTCDay())||config.holidays.includes(day))return [];
    // Retain the original length of earlier bookings when the schedule changes.
    const busy=new Uint32Array(96);
    for(const row of bookings.all(day+'T00:00',day+'T24:00')){
      if(row.id===exclude)continue;
      const start=Number(row.slot.slice(11,13))*4+Number(row.slot.slice(14))/15;
      for(let i=start;i<start+row.minutes/15;i++)busy[i]+=row.guests??1;
    }
    const slots=[];
    for(let m=config.start*60;m+minutes<=config.end*60;m+=config.duration){
      if(busy.subarray(m/15,(m+minutes)/15).some(n=>n+guests>config.capacity))continue;
      const slot=day+'T'+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
      if(Date.parse(slot+':00+03:00')>Date.now())slots.push(slot);
    }
    return slots;
  }
  const subscriptions=config.newsletters?await newsletterStore(db,config.newsletters,origin,transaction):null;
  const allowed=new Set(config.files);
  const limits=new Map();
  const server=createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; font-src 'self' data:; style-src 'unsafe-inline'; img-src 'self' data:; media-src https:; script-src 'self'; connect-src 'self'; frame-src 'self' https://www.paytr.com; base-uri 'none'; frame-ancestors 'self'; form-action 'self'");
    const json=(code,body)=>{
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify(body));
    };
    try{
      const url=new URL(req.url,'http://localhost');
      if(customers&&req.method==='GET'&&url.pathname==='/api/ratings')
        return json(200,customers.published(url.searchParams.get('sku')));
      if(customers&&(url.pathname==='/api/customer'||url.pathname==='/api/customer/rating'||url.pathname==='/api/customer/alerts'||url.pathname==='/api/customer/cart'||url.pathname==='/api/customer/return'||url.pathname==='/api/customer/address'||url.pathname==='/api/customer/favorite'||url.pathname.startsWith('/api/auth/')))
        return await customers.route(req,res,url,json);
      if(url.pathname==='/api/owner'&&req.method==='GET')
        return json(200,{enabled:!!owner,active:!!owner&&!!(await owner.active(req))});
      if(owner&&url.pathname.startsWith('/api/owner/'))return await owner.route(req,res,json);
      if(url.pathname==='/api/admin')return await dashboard(req,res,json);
      if(config.paytr&&req.method==='POST'&&url.pathname==='/api/paytr')return await notification(req,res);
      if(req.method==='GET'){
        if(stays&&url.pathname==='/api/rooms'){
          const {arrival,departure,guests,roomType}=Object.fromEntries(url.searchParams);
          const result=stays.check({arrival,departure,roomType,guests:Number(guests)});
          res.setHeader('Cache-Control','no-store');
          return json(result.error?422:200,result);
        }
        if(config.orders&&url.pathname==='/api/catalog'){
          res.setHeader('X-Forma-Vat',JSON.stringify(vatPolicy.get()));
          res.setHeader('X-Forma-Shipping',JSON.stringify(shippingSettings()));
          const rates=new Map(productRates().map(row=>[row.id,row.rate]));
          const units=db.prepare('SELECT units FROM inventory WHERE sku=?');
          return json(200,config.products.map(p=>{
            if(descriptions?.archived(p.id))return {id:p.id,archived:true,units:0};
            const current=descriptions?.price(p.id);
            return {id:p.id,minor:p.minor,rate:rates.get(p.id),units:p.stock==null?null:units.get(p.id).units,
              ...(current?{...current,title:p.name+' · '+current.price}:{})};
          }));
        }
        const party=config.tables?Number(url.searchParams.get('guests')??1):1;
        if(url.pathname==='/api/next-slot'&&config.book){
          const first=Date.parse(currentDay()+'T00:00:00Z');
          for(let i=0;i<14;i++){
            const day=new Date(first+i*86400000).toISOString().slice(0,10);
            const times=available(day,config.duration,null,party);
            if(times.length)return json(200,times);
          }
          return json(200,[]);
        }
        if(url.pathname==='/api/slots'&&config.book)return json(200,available(url.searchParams.get('day')||'',config.duration,null,party));
        const path=url.pathname==='/'?'index.html':url.pathname.slice(1);
        if(/^media\/[0-9a-f]{64}\.png$/.test(path)){
          const bytes=library.get(path);
          if(!bytes)return json(404,{error:'Görsel bulunamadı.'});
          res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-cache'});
          return res.end(bytes);
        }
        const detail=collections?.page(path);
        if(detail){
          res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
          return res.end(detail);
        }
        if(config.siteSearch&&path==='api/search-pages'){
          const paths=sitePages.list().filter(p=>p.visible&&(!p.extra||p.published)).map(p=>p.id);
          if(blog)for(const [path,item] of blog.posts){
            if(paths.includes(item.back.split('#')[0])&&blog.live(path))paths.push(path);
          }
          return json(200,paths);
        }
        const standalone=sitePages.extra(path);
        if(standalone?!sitePages.live(path):!allowed.has(path)&&!blog?.posts.has(path))return json(404,{error:'Bulunamadı.'});
        const mime={woff2:'font/woff2',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png',jpeg:'image/jpeg',webp:'image/webp',avif:'image/avif',xml:'application/xml',txt:'text/plain'};
        if(path==='hesabim.html'||path==='panel.html'||path==='checkout.html')res.setHeader('Cache-Control','no-store');
        const file=blog?.posts.has(path)?null:readFileSync(new URL('public/'+(standalone?'index.html':path),root));
        const dynamic=blog&&(blog.posts.has(path)||config.blogPages.includes(path)||path==='sitemap.xml');
        let content=dynamic?blog.render(path,file):file;
        if(content===null)return json(404,{error:'Bulunamadı.'});
        if(sitePages.has(path)){
          content=sitePages.render(path,content);
          if(descriptions)content=descriptions.render(path,content);
        }
        if(collections&&path.endsWith('.html')&&(collections.details.has(path)||content.includes('<template data-facts='))){
          content=collections.render(path,content);
          res.setHeader('Cache-Control','no-store');
        }
        if(path.endsWith('.html')&&config.files.includes('product-view.js')&&content.includes('src="product-loader.js"')){
          const policy=res.getHeader('Content-Security-Policy');
          res.setHeader('Content-Security-Policy',policy.replace("img-src 'self' data:","img-src 'self' data: blob:")
            .replace("connect-src 'self';","connect-src 'self' data: blob:;"));
        }
        if(path==='visitor.js'&&descriptions){
          res.setHeader('Cache-Control','no-store');
          content=descriptions.visitorScript(content);
        }
        if(path==='sitemap.xml'){
          content=sitePages.sitemap(content);
          if(collections)content=collections.sitemap(content);
        }
        if(dynamic||sitePages.has(path)||path==='sitemap.xml')res.setHeader('Cache-Control','no-store');
        const ext=path.split('.').pop();
        // Yalnızca yayın dosyalarını sıkıştır. API yanıtları ve ikili varlıklar kapsam dışı.
        if(['html','js','xml','txt'].includes(ext)&&content.length>=1024){
          res.setHeader('Vary','Accept-Encoding');
          if(acceptsGzip(req.headers['accept-encoding'])){
            content=await gzip(content,{level:4});
            res.setHeader('Content-Encoding','gzip');
          }
        }
        res.writeHead(200,{'Content-Type':mime[ext]});return res.end(content);
      }
      if(req.method!=='POST'||!['/api/requests','/api/track',...(subscriptions?['/api/newsletter']:[])].includes(url.pathname))return json(404,{error:'Bulunamadı.'});
      const origin=process.env.PUBLIC_ORIGIN||'http://127.0.0.1:'+server.address().port;
      if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{error:'Site adresi doğrulanamadı.'});
      const ip=process.env.TRUST_PROXY==='1'?req.headers['x-real-ip']:req.socket.remoteAddress;
      const key=isIP(ip)?ip:req.socket.remoteAddress;
      const now=Date.now();
      for(const [ip,entry] of limits)if(entry.until<=now)limits.delete(ip);
      const rate=limits.get(key)||{n:0,until:now+60000};
      limits.set(key,rate);
      if(++rate.n>60)return json(429,{error:'Bir dakika sonra tekrar dene.'});
      let size=0;
      const chunks=[];
      for await(const chunk of req){
        size+=chunk.length;
        if(size>16384)return json(413,{error:'İstek çok büyük.'});
        chunks.push(chunk);
      }
      let data;
      try{data=JSON.parse(Buffer.concat(chunks).toString());}catch{return json(400,{error:'Geçersiz istek.'});}
      const fail=()=>json(422,{error:'Bilgileri kontrol et.'});
      if(url.pathname==='/api/newsletter')return subscriptions.confirm(data?.token,data?.choice)?json(200,{confirmed:true}):fail();
      if(url.pathname==='/api/requests'&&data?.kind==='newsletter'){
        const {topic,choice,email,permission}=data;
        if(!config.inbox||typeof topic!=='string'||!Object.hasOwn(config.newsletters||{},topic)||
           !['join','leave'].includes(choice)||choice==='join'&&permission!==true)return fail();
        if(subscriptions)return await subscriptions.request(data,json);
        const label=choice==='join'?'Bülten kayıt talebi':'Bültenden ayrılma talebi';
        const note=choice==='join'?'Bu adrese bülten gönderilmesini istiyorum.':'Bu adrese bülten gönderilmesini durdurun.';
        data={kind:'inbox',email,name:label,message:config.newsletters[topic]+' · '+note};
      }
      const {kind,email,name,message='',items=[],slot=''}=data||{};
      if(url.pathname==='/api/track'){
        if(typeof data?.ref!=='string'||data.ref.length>48||typeof email!=='string'||email.length>254)return fail();
        const row=db.prepare(`SELECT r.kind,r.status,r.email,r.slot,r.created,(SELECT guests FROM parties WHERE ref=r.id) AS guests,coalesce(d.minutes,60) AS minutes,p.state AS payment,s.carrier,s.tracking
          FROM requests r LEFT JOIN shipments s ON s.ref=r.id LEFT JOIN payments p ON p.ref=r.id LEFT JOIN durations d ON d.ref=r.id
          WHERE r.id=?`).get(data.ref.trim());
        if(!row||row.email.toLowerCase()!==email.trim().toLowerCase())
          return json(404,{error:'Kod ve e-posta eşleşmedi.'});
        const result={kind:row.kind,status:row.status,payment:row.payment,carrier:row.carrier,tracking:row.tracking};
        if(row.guests)result.guests=row.guests;
        if(row.kind==='lodging')result.stay=stays?.get(data.ref.trim());
        if(row.kind==='book'&&row.status==='confirm'){
          const start=Date.parse(row.slot+':00+03:00');
          const utc=time=>new Date(time).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
          // The calendar may be shared. Keep lookup credentials and customer details out.
          const uid=createHash('sha256').update('calendar:'+data.ref.trim()).digest('hex');
          const last=moves.all(data.ref.trim()).at(-1);
          result.calendar=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FormaStudio//TR//TR',
            'BEGIN:VEVENT','UID:'+uid,'SEQUENCE:'+(last?.revision||0),'DTSTAMP:'+utc(last?.changed||row.created),'DTSTART:'+utc(start),
            'DTEND:'+utc(start+row.minutes*60000),row.guests?'SUMMARY:Masa rezervasyonu · '+row.guests+' kişi':'SUMMARY:Randevu','STATUS:CONFIRMED',
            'END:VEVENT','END:VCALENDAR',''].join('\r\n');
          result.slot=row.slot;
          result.minutes=row.minutes;
        }
        return json(200,result);
      }
      if(!['inbox','orders','book','lodging'].includes(kind)||!config[kind])return fail();
      const quote=kind==='orders'&&data.quote===true;
      if(!quote&&(typeof name!=='string'||!name.trim()||name.length>100||typeof email!=='string'||email.length>254||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof message!=='string'||message.length>1500||
        (kind==='inbox'&&!message.trim())))return fail();
      const guests=kind==='book'&&config.tables?data.guests:1;
      if(!Number.isInteger(guests)||guests<1||guests>(config.partyLimit||config.capacity))return fail();
      if(config.clinic&&kind==='book'&&message)return fail();
      const lines=[];
      if(kind==='orders'){
        if(!Array.isArray(items)||!items.length||items.length>100)return fail();
        const ids=new Set();
        for(const item of items){
          if(!products.has(item?.id)||!Number.isInteger(item.qty)||item.qty<1||item.qty>99||ids.has(item.id))return fail();
          if(descriptions?.archived(item.id))return json(409,{error:'Satıştan kaldırılan ürünü sepetten çıkar.'});
          const current=descriptions?.price(item.id);
          if((current?.priceRevision??0)!==(item.priceRevision??0))
            return json(409,{priceChanged:true,error:'Ürün fiyatı değişti. Yeni toplamı kontrol edip siparişi tekrar gönder.'});
          ids.add(item.id);lines.push({...products.get(item.id),...current,qty:item.qty});
        }
      }
      const code=kind==='orders'&&data.coupon!==undefined?data.coupon:'';
      if(typeof code!=='string'||(code&&!/^[A-Z0-9_-]{3,24}$/.test(code)))return fail();
      if(quote){
        const pricing=code&&priceOrder(lines,code,shippingSettings(),vatPolicy.get(),data.province);
        return pricing?json(200,pricing):json(422,{error:'Kod geçersiz veya bu sepete uygulanamıyor.'});
      }
      let customerOwner;
      if(kind==='orders'&&customers&&data.customer){
        customerOwner=await customers.user(req);
        if(!customerOwner||customerOwner.id!==data.customer||customerOwner.email!==email.trim())
          return json(409,{error:'Hesap değişti. Sayfayı yenile ve sipariş bilgilerini kontrol et.'});
      }
      const accountCart=customerOwner&&data.cartVersion!==undefined;
      const pay=config.paytr&&kind==='orders';
      const policy=shippingSettings();
      const tax=vatPolicy.get();
      const pricing=priceOrder(lines,code,policy,tax,data.province);
      const changedVat=()=>json(409,{vatChanged:true,error:'KDV ayarı değişti. Güncel dökümü kontrol et.'});
      if(kind==='orders'&&(tax.goodsRate!=null||data.vatRevision!==undefined)&&data.vatRevision!==tax.revision)return changedVat();
      const changedShipping=()=>json(409,{shippingChanged:true,error:'Kargo veya fiyat değişti. Güncel toplamı kontrol et.'});
      if(kind==='orders'&&(policy.fee||policy.regions||data.shippingRevision!==undefined)&&
        (policy.revision!==data.shippingRevision||(!code&&(!pricing||data.expectedTotal!==pricing.total))))return changedShipping();
      if(code&&(!pricing||data.expectedTotal!==pricing.total||data.expectedDiscount!==pricing.discount))
        return json(409,{couponInvalid:true,error:'Kod veya fiyat değişti. İndirimi yeniden uygula.'});
      const amount=pricing?.total;
      if(pay){
        if(!ready()||!isIP(ip))return json(503,{error:'Ödeme sunucusu yapılandırılmadı.'});
        if(!Number.isSafeInteger(amount)||amount<1||amount>999999999||name.length>60||email.length>100||/[^\x21-\x7e]/.test(email)||
          typeof data.phone!=='string'||!/^\+?[\d ()-]{7,20}$/.test(data.phone)||
          typeof data.address!=='string'||!data.address.trim()||data.address.length>400)return fail();
      }
      const ref=randomUUID();
      db.exec('BEGIN IMMEDIATE');
      try{
        if(lines.some(line=>descriptions?.archived(line.id))){
          db.exec('ROLLBACK');return json(409,{error:'Satıştan kaldırılan ürünü sepetten çıkar.'});
        }
        if(lines.some(line=>(descriptions?.price(line.id)?.priceRevision??0)!==(line.priceRevision??0))){
          db.exec('ROLLBACK');return json(409,{priceChanged:true,error:'Ürün fiyatı değişti. Yeni toplamı kontrol et.'});
        }
        if(kind==='orders'&&vatPolicy.get().revision!==tax.revision){
          db.exec('ROLLBACK');return changedVat();
        }
        if(kind==='orders'&&shippingPolicy.get().revision!==policy.revision){
          db.exec('ROLLBACK');return changedShipping();
        }
        if(code&&activeCoupon(code)?.percent!==pricing.percent){
          db.exec('ROLLBACK');return json(409,{couponInvalid:true,error:'Kod artık etkin değil.'});
        }
        if(accountCart&&!customers.matchesCart(customerOwner.id,data.cartVersion,items)){
          db.exec('ROLLBACK');
          return json(409,{error:'Sepet değişti. Güncel sepeti kontrol edip siparişi tekrar gönder.',cart:customers.readCart(customerOwner.id)});
        }
        if(kind==='lodging'){
          const result=stays.check(data);
          if(!result.remaining){
            db.exec('ROLLBACK');
            return json(result.error?422:409,{error:result.error||'Bu tarihlerde boş oda kalmadı. Başka bir tarih seçin.'});
          }
        }
        if(kind==='book'&&(typeof slot!=='string'||!available(slot.slice(0,10),config.duration,null,guests).includes(slot))){
          db.exec('ROLLBACK');return json(409,{error:'Bu saat uygun değil. Başka bir saat seç.'});
        }
        for(const line of lines){
          if(line.stock!=null&&!db.prepare('UPDATE inventory SET units=units-? WHERE sku=? AND units>=?').run(line.qty,line.id,line.qty).changes){
            db.exec('ROLLBACK');return json(409,{error:'Stok yetersiz · '+line.name});
          }
        }
        if(pay)db.prepare("INSERT INTO payments VALUES(?,?,?,?,'pending',?,?,?)").run(ref,ref.replaceAll('-',''),amount,mode,Date.now()+45*60000,data.address,data.phone);
        if(kind==='book')db.prepare('INSERT INTO durations VALUES(?,?)').run(ref,config.duration);
        insert.run(ref,new Date().toISOString(),kind,kind==='book'?slot:null,name.trim(),email.trim(),message.trim(),JSON.stringify(lines));
        if(pricing)db.prepare('INSERT INTO order_prices VALUES(?,?,?,?,?,?)')
          .run(ref,pricing.subtotal,pricing.discount,pricing.subtotal-pricing.discount,pricing.code,pricing.percent);
        if(pricing?.eligible!=null)db.prepare('INSERT INTO order_coupon_bases VALUES(?,?)').run(ref,pricing.eligible);
        if(pricing?.vat){
          const {goodsRate,shippingRate,goodsVat,shippingVat}=pricing.vat;
          if(pricing.vat.groups)db.prepare('INSERT INTO order_vat_groups VALUES(?,?)').run(ref,JSON.stringify(pricing.vat.groups));
          db.prepare('INSERT INTO order_vat VALUES(?,?,?,?,?)').run(ref,goodsRate,shippingRate,goodsVat,shippingVat);
        }
        if(pricing?.province)db.prepare('INSERT INTO order_regions VALUES(?,?)').run(ref,pricing.province);
        if(pricing?.shipping!=null)db.prepare('INSERT INTO order_shipping VALUES(?,?)').run(ref,pricing.shipping);
        if(kind==='lodging')stays.save(ref,data);
        if(kind==='book'&&config.tables)db.prepare('INSERT INTO parties VALUES(?,?)').run(ref,guests);
        if(!pay&&kind==='orders'&&customers&&data.delivery){
          const [id,version]=typeof data.delivery==='string'?data.delivery.split(':'):[];
          const address=customerOwner&&id&&customers.selected.get(customerOwner.id,id,Number(version));
          if(!address){
            db.exec('ROLLBACK');return json(409,{error:'Teslimat adresi değişti. Sayfayı yenile.'});
          }
          db.prepare('INSERT INTO delivery VALUES(?,?,?)').run(ref,address.address,address.phone);
        }
        if(accountCart&&!customers.saveCart(customerOwner.id,data.cartVersion,[])){
          db.exec('ROLLBACK');return json(409,{error:'Sepeti yenile ve tekrar dene.'});
        }
        if(customerOwner)db.prepare('INSERT INTO customer_orders(ref,customer) VALUES(?,?)').run(ref,customerOwner.id);
        db.exec('COMMIT');
      }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e;}
      if(pay){
        try{
          const token=await checkout(ref,ip,lines,data,amount,pricing.shipping);
          return json(201,{ref,token,test:mode==='1'});
        }
        catch{
          transaction(()=>{
            finishPayment(db.prepare('SELECT * FROM payments WHERE ref=?').get(ref),false);
            if(accountCart)customers.saveCart(customerOwner.id,data.cartVersion+1,items);
          });
          return json(502,{error:'Ödeme başlatılamadı. Sepeti kontrol edip tekrar dene.',
            ...(accountCart?{cart:customers.readCart(customerOwner.id)}:{})});
        }
      }
      return json(201,{ref});
    }catch(error){
      if(res.headersSent)return;
      if(error?.code==='ERR_SQLITE_ERROR'&&error.errcode===13)
        return json(507,{error:'Sunucunun depolama alanı dolu. Lütfen site yöneticisine bildir.'});
      json(500,{error:'İşlem tamamlanamadı.'});
    }
  });
  if(process.env.FORMA_AUTO_BACKUP_DIR)await databaseTool('site',live,['schedule']);
  server.listen(Number(process.env.PORT||3000),process.env.BIND_HOST||'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
}


// Serialized only for shops that opt into customer accounts.
async function customerService(db,origin,catalog=[],allProducts=[],orderPricing,currentPrice,archived=()=>false){
  const secret=process.env.FORMA_CUSTOMER_SECRET;
  if(!origin||new URL(origin).origin!==origin||
    !(/^https:\/\//.test(origin)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))
    throw Error('PUBLIC_ORIGIN için HTTPS veya yerel HTTP adresi gerekli.');
  if(!secret||secret.length<32)throw Error('FORMA_CUSTOMER_SECRET için en az 32 karakterlik bağımsız bir anahtar gerekli.');
  const {betterAuth}=await import('better-auth');
  const {getMigrations}=await import('better-auth/db/migration');
  const {fromNodeHeaders,toNodeHandler}=await import('better-auth/node');
  const mail=await setupMail(origin,'/hesabim.html');
  const options={
    emailVerification:mail?.verification,
    database:db,baseURL:origin,secret,appName:'Mağaza',telemetry:{enabled:false},
    emailAndPassword:{enabled:true,minPasswordLength:12,...mail?.password},
    session:{expiresIn:7*86400,disableSessionRefresh:true},
    advanced:{cookiePrefix:'forma-shop',useSecureCookies:origin.startsWith('https:'),
      ipAddress:{ipAddressHeaders:['x-shop-address']}},rateLimit:{enabled:true}
  };
  await (await getMigrations(options)).runMigrations();
  db.exec(`CREATE TABLE IF NOT EXISTS customer_orders(
    ref TEXT PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,
    customer TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE);
    CREATE INDEX IF NOT EXISTS customer_orders_owner ON customer_orders(customer)`);
  db.exec(`CREATE TABLE IF NOT EXISTS customer_alerts(
    customer TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
    enabled INTEGER NOT NULL, seen INTEGER NOT NULL, version INTEGER NOT NULL)`);
  const alertSettings=db.prepare('SELECT enabled,seen,version FROM customer_alerts WHERE customer=?');
  const alertEvents=db.prepare(`SELECT e.seq,e.ref,e.status,e.changed FROM customer_orders c
    JOIN request_events e ON c.ref=e.ref JOIN requests r ON r.id=c.ref
    WHERE c.customer=? AND r.kind='orders' ORDER BY e.seq DESC LIMIT 20`);
  const writeAlerts=db.prepare(`INSERT INTO customer_alerts VALUES(?,?,?,?)
    ON CONFLICT(customer) DO UPDATE SET enabled=excluded.enabled,seen=excluded.seen,version=excluded.version`);
  function alerts(owner){
    const {enabled,seen,version}=alertSettings.get(owner)||{enabled:1,seen:0,version:0};
    const rows=enabled?alertEvents.all(owner):[];
    return {enabled:!!enabled,version,latest:rows[0]?.seq||0,
      items:rows.map(({seq,...event})=>({...event,unread:seq>seen}))};
  }
  const auth=betterAuth(options),handle=toNodeHandler(auth);
  const history=db.prepare(`SELECT r.id,r.created,r.status,r.items,
    (SELECT sum(amount) FROM refund_entries WHERE ref=r.id) AS refunded,t.selection,t.reason,t.requested,t.decision,t.response,t.decided,t.received,t.recorded,s.carrier,s.tracking,p.state AS payment,coalesce(p.address,a.address) AS address
    FROM customer_orders c JOIN requests r ON r.id=c.ref LEFT JOIN order_returns t ON t.ref=r.id
    LEFT JOIN shipments s ON r.id=s.ref LEFT JOIN payments p ON r.id=p.ref
    LEFT JOIN delivery a ON a.ref=r.id
    WHERE c.customer=? AND r.kind='orders' ORDER BY r.created DESC,r.id DESC LIMIT 21 OFFSET ?`);
  const allowed=new Set(['sign-up/email','sign-in/email','sign-out','update-user','change-password','revoke-other-sessions']
    .map(action=>'/api/auth/'+action));
  if(mail){
    allowed.add('/api/auth/request-password-reset');
    allowed.add('/api/auth/reset-password');
    if(mail.verify)allowed.add('/api/auth/send-verification-email');
  }
  async function user(req){
    const account=(await auth.api.getSession({headers:fromNodeHeaders(req.headers)}))?.user;
    return mail?.verify&&!account?.emailVerified?null:account;
  }
  db.exec(`CREATE TABLE IF NOT EXISTS customer_addresses(
    id TEXT PRIMARY KEY, customer TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    label TEXT NOT NULL, address TEXT NOT NULL, phone TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
    UNIQUE(customer,label))`);
  const addresses=db.prepare('SELECT id,label,address,phone,version FROM customer_addresses WHERE customer=? ORDER BY label');
  const selected=db.prepare('SELECT address,phone FROM customer_addresses WHERE customer=? AND id=? AND version=?');
  const products=new Map();
  db.exec(`CREATE TABLE IF NOT EXISTS customer_favorites(
    customer TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, sku TEXT NOT NULL,
    PRIMARY KEY(customer,sku))`);
  db.exec(`CREATE TABLE IF NOT EXISTS product_ratings(
    ref TEXT NOT NULL REFERENCES customer_orders(ref) ON DELETE CASCADE,
    sku TEXT NOT NULL, stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5), comment TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'pending', version INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY(ref,sku));
    CREATE INDEX IF NOT EXISTS published_ratings ON product_ratings(sku,state)`);
  const rated=db.prepare('SELECT state FROM product_ratings WHERE ref=? AND sku=?');
  const purchase=db.prepare(`SELECT r.items FROM customer_orders c JOIN requests r ON r.id=c.ref
    WHERE c.customer=? AND c.ref=? AND r.kind='orders' AND r.status='complete'`);
  function orderItem(row,{id:sku,name,qty,price}){
    const item={name,qty,price};
    if(row.status==='complete'&&products.has(sku)){
      item.sku=sku;
      item.rating=rated.get(row.id,sku)?.state||'available';
    }
    return item;
  }
  function published(sku){
    if(!products.has(sku))return [];
    return db.prepare(`SELECT stars,comment FROM product_ratings
      WHERE sku=? AND state='published' ORDER BY rowid DESC LIMIT 20`).all(sku);
  }
  const saved=db.prepare('SELECT sku FROM customer_favorites WHERE customer=? ORDER BY rowid DESC');
  db.exec(`CREATE TABLE IF NOT EXISTS customer_carts(
    customer TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
    version INTEGER NOT NULL, items TEXT NOT NULL)`);
  const titles=new Map();
  function syncProducts(){
    for(let i=products.size;i<catalog.length;i++)products.set(catalog[i].id,catalog[i]);
    for(let i=titles.size;i<allProducts.length;i++){
      const p=allProducts[i];
      titles.set(p.id,p.name+' · '+p.price);
    }
  }
  syncProducts();
  const stored=db.prepare('SELECT version,items FROM customer_carts WHERE customer=?');
  const writeCart=db.prepare(`INSERT INTO customer_carts(customer,version,items) VALUES(?,1,?)
    ON CONFLICT(customer) DO UPDATE SET version=version+1,items=excluded.items WHERE version=?`);
  function readCart(owner){
    const row=stored.get(owner);
    if(!row)return {version:0,items:[]};
    const original=JSON.parse(row.items);
    const items=original.filter(item=>!archived(item.id)&&titles.get(item.id)===item.title);
    return {version:row.version,items,...(items.length!==original.length?{changed:true}:{})};
  }
  function saveCart(owner,version,items){
    if(!Number.isSafeInteger(version)||version<0||!Array.isArray(items)||items.length>100)return;
    const seen=new Set(),lines=[];
    for(const item of items){
      if(!titles.has(item?.id)||archived(item.id)||seen.has(item.id)||!Number.isInteger(item.qty)||item.qty<1||item.qty>99)return;
      seen.add(item.id);
      lines.push({id:item.id,qty:item.qty,title:titles.get(item.id)});
    }
    const previous=readCart(owner);
    if(previous.version!==version)return false;
    return !!writeCart.run(owner,JSON.stringify(lines),version).changes;
  }
  function matchesCart(owner,version,items){
    const saved=readCart(owner);
    return version===saved.version&&items.length===saved.items.length&&
      saved.items.every((item,i)=>item.id===items[i].id&&item.qty===items[i].qty);
  }
  async function changeCustomerData(req,json,path){
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')
      return json(403,{error:'Site adresi doğrulanamadı.'});
    const chunks=[];
    let size=0;
    for await(const chunk of req){
      if((size+=chunk.length)>(path==='/api/customer/cart'?16384:4096))return json(413,{error:'İstek çok uzun.'});
      chunks.push(chunk);
    }
    let data;
    try{data=JSON.parse(Buffer.concat(chunks).toString());}catch{}
    const current=await user(req);
    if(!current||current.id!==data?.customer)return json(401,{error:'Hesap değişti. Yeniden giriş yap.'});
    const {id,version,action}=data;
    const owner=current.id;
    if(path==='/api/customer/rating'){
      const {sku,stars,comment}=data;
      if(typeof id!=='string'||!products.has(sku)||!Number.isInteger(stars)||stars<1||stars>5||
          typeof comment!=='string'||!comment.trim()||comment.length>500)
        return json(422,{error:'Ürün, puan ve yorum alanlarını kontrol et.'});
      const order=purchase.get(owner,id);
      if(!order||!JSON.parse(order.items).some(line=>line.id===sku))
        return json(409,{error:'Tamamlanmış sipariş bulunamadı.'});
      const saved=db.prepare(`INSERT INTO product_ratings(ref,sku,stars,comment) VALUES(?,?,?,?)
        ON CONFLICT(ref,sku) DO NOTHING`).run(id,sku,stars,comment.trim());
      return saved.changes?json(201,{ok:true}):json(409,{error:'Bu ürünü zaten değerlendirdin.'});
    }
    if(path==='/api/customer/alerts'){
      const currentAlerts=alerts(owner);
      if(version!==currentAlerts.version)return json(409,{error:'Tercih değişti. Sayfayı yenile.'});
      let enabled=currentAlerts.enabled,seen;
      if(action==='read'&&enabled&&currentAlerts.latest){
        if(data.latest!==currentAlerts.latest)return json(409,{error:'Yeni bildirim var. Sayfayı yenile.'});
        seen=currentAlerts.latest;
      }else if(action==='toggle'){
        enabled=!enabled;
        seen=alertEvents.get(owner)?.seq||0;
      }else return json(422,{error:'Bildirim işlemi geçersiz.'});
      writeAlerts.run(owner,Number(enabled),seen,version+1);
      return json(200,alerts(owner));
    }
    if(path==='/api/customer/cart'){
      const changed=saveCart(owner,version,data.items);
      if(changed===undefined)return json(422,{error:'Ürünleri ve miktarları kontrol et.'});
      if(!changed)return json(409,{error:'Sepet başka bir yerde değişti. Güncel sepeti kontrol et.',cart:readCart(owner)});
      return json(200,{cart:readCart(owner)});
    }
    if(path==='/api/customer/return'){
      if(typeof id!=='string'||typeof data.reason!=='string'||!data.reason.trim()||data.reason.length>500)
        return json(422,{error:'İade nedenini en fazla 500 karakterle yaz.'});
      const order=purchase.get(owner,id);
      if(!order)return json(409,{error:'Sipariş durumunu yenile.'});
      const lines=JSON.parse(order.items);
      const quantities=data.quantities===undefined?lines.map(line=>line.qty):data.quantities;
      if(!Array.isArray(quantities)||quantities.length!==lines.length||!quantities.some(q=>q>0)||
        quantities.some((q,i)=>!Number.isInteger(q)||q<0||q>lines[i].qty))
        return json(422,{error:'İade edilecek ürün adetlerini kontrol et.'});
      const partial=quantities.some((q,i)=>q!==lines[i].qty);
      const pricing=orderPricing(id);
      if(partial&&!pricing)return json(422,{error:'Tutarı saklanmamış siparişler yalnızca tümüyle iade edilebilir.'});
      const selected=lines.map(({name,minor,netMinor},i)=>({name,qty:quantities[i],unit:netMinor??minor})).filter(item=>item.qty);
      const selection=partial?JSON.stringify({items:selected.map(({name,qty})=>({name,qty})),
        limit:selected.reduce((sum,item)=>sum+item.unit*item.qty,0)}):null;
      const result=db.prepare(`INSERT INTO order_returns(ref,reason,requested,selection)
        SELECT r.id,?,?,? FROM customer_orders c JOIN requests r ON r.id=c.ref
        WHERE c.customer=? AND c.ref=? AND r.kind='orders' AND r.status='complete'
        ON CONFLICT(ref) DO NOTHING`).run(data.reason.trim(),new Date().toISOString(),selection,owner,id);
      return result.changes?json(201,{ok:true}):json(409,{error:'Talep oluşturulamadı. Sipariş durumunu yenile.'});
    }
    if(path==='/api/customer/favorite'){
      if(typeof id!=='string'||!['add','remove'].includes(action))return json(422,{error:'Ürünü kontrol et.'});
      if(action==='add'){
        if(!products.has(id)||archived(id))return json(404,{error:'Bu ürün artık listede yok.'});
        db.prepare('INSERT OR IGNORE INTO customer_favorites(customer,sku) VALUES(?,?)').run(owner,id);
      }else db.prepare('DELETE FROM customer_favorites WHERE customer=? AND sku=?').run(owner,id);
      return json(200,{ok:true});
    }
    const stale=()=>json(409,{error:'Adres değişti. Sayfayı yenileyip tekrar dene.'});
    if(action!=='create'&&(typeof id!=='string'||!Number.isSafeInteger(version)))return stale();
    if(action==='delete'){
      const result=db.prepare('DELETE FROM customer_addresses WHERE customer=? AND id=? AND version=?').run(owner,id,version);
      return result.changes?json(200,{ok:true}):stale();
    }
    const {label,address,phone}=data;
    if(!['create','edit'].includes(action)||typeof label!=='string'||!label.trim()||label.length>48||
       typeof address!=='string'||!address.trim()||address.length>400||
       typeof phone!=='string'||!/^\+?[\d ()-]{7,20}$/.test(phone)||phone.replace(/\D/g,'').length<7)
      return json(422,{error:'Adres başlığını, adresi ve en az 7 rakamlı telefonu kontrol et.'});
    const fields=[label.trim(),address.trim(),phone.trim()];
    if(action==='create'){
      const result=db.prepare(`INSERT OR IGNORE INTO customer_addresses(id,customer,label,address,phone)
        SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM customer_addresses WHERE customer=?)<12`)
        .run(crypto.randomUUID(),owner,...fields,owner);
      if(!result.changes)return json(409,{error:'Farklı bir başlık kullan. En fazla 12 adres saklayabilirsin.'});
    }else{
      const result=db.prepare(`UPDATE OR IGNORE customer_addresses SET label=?,address=?,phone=?,version=version+1
        WHERE customer=? AND id=? AND version=?`).run(...fields,owner,id,version);
      if(!result.changes)return json(409,{error:'Adres değişmiş veya bu başlık kullanılıyor. Listeyi kontrol et.'});
    }
    return json(200,{ok:true});
  }
  async function route(req,res,url,json){
    if(req.method==='POST'&&['/api/customer/rating','/api/customer/alerts','/api/customer/address','/api/customer/favorite','/api/customer/return','/api/customer/cart'].includes(url.pathname))
      return changeCustomerData(req,json,url.pathname);
    if(mail?.verify&&req.method==='GET'&&url.pathname==='/api/auth/verify-email'){
      req.headers['x-shop-address']=req.socket.remoteAddress;
      res.setHeader('Cache-Control','no-store');
      return handle(req,res);
    }
    if(req.method==='POST'&&allowed.has(url.pathname)){
      if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')
        return json(403,{error:'Site adresi doğrulanamadı.'});
      req.headers['x-shop-address']=req.socket.remoteAddress;
      res.setHeader('Cache-Control','no-store');
      return handle(req,res);
    }
    if(req.method!=='GET'||url.pathname!=='/api/customer')return json(404,{error:'Bulunamadı.'});
    const current=await user(req);
    if(!current)return json(200,mail?{customer:null,recovery:true,verify:mail.verify}:{customer:null});
    const {id,name,email}=current;
    const favorites=saved.all(id).map(({sku})=>{
      if(archived(sku))return {id:sku};
      const product=products.get(sku),current=currentPrice?.(sku);
      return product&&current?{...product,price:current.price}:product||{id:sku};
    });
    const result={customer:{id,name,email,addresses:addresses.all(id),favorites}};
    if(url.searchParams.has('cart'))result.cart=readCart(id);
    if(url.searchParams.has('page')){
      const page=Number(url.searchParams.get('page'));
      if(!Number.isSafeInteger(page)||page<1||page>1000000)return json(400,{error:'Sayfa numarasını kontrol et.'});
      result.alerts=alerts(id);
      const rows=history.all(id,(page-1)*20);
      result.more=rows.length>20;
      result.orders=rows.slice(0,20).map(row=>({...row,selection:row.selection?JSON.parse(row.selection):null,pricing:orderPricing(row.id),items:JSON.parse(row.items).map(item=>orderItem(row,item))}));
    }
    return json(200,result);
  }
  return {route,user,selected,saveCart,matchesCart,readCart,published,syncProducts};
}

function customerCheckout(lock,ready){
  const form=document.querySelector('form[data-kind="orders"]');
  if(!form)return;
  const link=document.createElement('a'),note=document.createElement('p');
  link.href='/hesabim.html';link.textContent='Giriş yap veya hesap oluştur';
  form.querySelector('h3').after(link,note);
  const owner=document.createElement('input');
  owner.type='hidden';owner.name='customer';form.append(owner);
  const label=document.createElement('label'),choice=document.createElement('select');
  label.textContent='Kayıtlı teslimat adresi';label.append(choice);note.after(label);label.hidden=true;
  const paid=!!form.elements.address;
  if(!paid)choice.name='delivery';
  const buttons=document.querySelectorAll('[data-favorite]');
  for(const button of buttons){
    const ratings=document.createElement('details'),title=document.createElement('summary'),list=document.createElement('div');
    title.textContent='Ürün yorumları';
    list.setAttribute('role','status');
    ratings.append(title,list);
    button.before(ratings);
    ratings.ontoggle=async()=>{
      if(!ratings.open)return;
      list.textContent='Yükleniyor…';
      try{
        const res=await fetch('/api/ratings?sku='+encodeURIComponent(button.dataset.favorite));
        if(!res.ok)throw Error();
        const entries=await res.json();
        list.textContent=entries.length?'Son değerlendirmeler · Doğrulanmış alışveriş':'Henüz yayımlanan yorum yok.';
        for(const {stars,comment} of entries){
          const line=document.createElement('p');
          line.textContent=stars+'/5 · '+comment;
          list.append(line);
        }
      }catch{list.textContent='Yorumlar alınamadı. Kapatıp yeniden aç.';}
    };
  }
  function bindFavorite(button,customer){
    const id=button.dataset.favorite;
    const status=document.getElementById('favorite-status-'+id);
    let active=customer.favorites.some(item=>item.id===id);
    function draw(){
      button.textContent=active?'Favorilerden çıkar':'Favorilere ekle';
      button.setAttribute('aria-pressed',String(active));
    }
    button.hidden=false;draw();
    button.onclick=async()=>{
      button.disabled=true;status.textContent='';
      try{
        const res=await fetch('/api/customer/favorite',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({customer:customer.id,id,action:active?'remove':'add'})});
        if(!res.ok)throw Error();
        active=!active;draw();
      }catch{status.textContent='Favoriler değişmedi. Hesabını kontrol et ve tekrar dene.';}
      finally{button.disabled=false;}
    };
  }
  const feedback=document.createElement('p');
  feedback.id='cart-status';feedback.setAttribute('role','status');
  const retry=document.createElement('button');
  retry.type='button';retry.textContent='Sepeti yeniden yükle';retry.hidden=true;
  retry.onclick=load;
  form.querySelector('#basket').after(feedback,retry);
  let generation=0;
  const sync={
    version:null,
    replace(cart,text){
      sync.version=cart.version;
      ready(cart);
      feedback.textContent=text;
    },
    async save(items){
      const epoch=++generation;
      feedback.textContent='Sepet kaydediliyor…';
      lock();
      try{
        const res=await fetch('/api/customer/cart',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({customer:owner.value,version:sync.version,items})});
        const data=await res.json();
        if(epoch!==generation)return;
        if(!data.cart)throw Error();
        sync.replace(data.cart,res.ok?'Sepet hesabına kaydedildi.':data.error);
      }catch{
        if(epoch!==generation)return;
        feedback.textContent='Sepet kaydı doğrulanamadı. Hesabındaki son sepeti yeniden yükle.';
        retry.hidden=false;
      }
    },
    complete(){
      sync.version++;
      feedback.textContent='Sepet boşaltıldı.';
    }
  };
  async function load(){
    const epoch=++generation;
    lock();
    sync.version=null;
    retry.hidden=true;
    feedback.textContent='Sepet yükleniyor…';
    for(const button of buttons)button.hidden=true;
    label.hidden=true;
    choice.replaceChildren(new Option(paid?'Adresimi elle gireceğim':'Adres ekleme',''));
    const email=form.elements.email,name=form.elements.name;
    owner.value=owner.defaultValue='';
    if(email.readOnly){
      if(paid)form.elements.phone.value=form.elements.address.value='';
      email.readOnly=false;email.value=email.defaultValue='';name.value=name.defaultValue='';
    }
    link.textContent='Giriş yap veya hesap oluştur';
    note.textContent='Misafir olarak da sipariş verebilirsin.';
    try{
      const response=await fetch('/api/customer?cart=1',{cache:'no-store'});
      const {customer,cart}=await response.json();
      if(epoch!==generation)return;
      if(!response.ok)throw Error();
      feedback.textContent='';
      if(!customer){ready(null);return;}
      sync.version=cart.version;
      ready(cart);
      feedback.textContent=cart.changed?'Ürün bilgileri değiştiği için bazı ürünler sepetten çıkarıldı.':
        'Hesap sepeti · Misafir sepetin bu sekmede ayrı tutulur.';
      for(const button of buttons)bindFavorite(button,customer);
      link.textContent='Hesabım ve siparişlerim';
      label.hidden=!customer.addresses.length;
      for(const entry of customer.addresses)choice.add(new Option(entry.label+' · '+entry.address,entry.id+':'+entry.version));
      if(paid)choice.onchange=()=>{
        const entry=customer.addresses[choice.selectedIndex-1];
        form.elements.phone.value=entry?.phone||'';
        form.elements.address.value=entry?.address||'';
      };
      note.textContent='Sipariş bu hesaba kaydedilecek.';
      owner.value=owner.defaultValue=customer.id;
      email.value=email.defaultValue=customer.email;email.readOnly=true;
      name.value=name.defaultValue=customer.name;
    }catch{
      if(epoch!==generation)return;
      note.textContent='Hesap bilgisi alınamadı.';
      feedback.textContent='Sepeti açmak için bağlantını kontrol et.';
      retry.hidden=false;
    }
  }
  window.addEventListener('pageshow',load);
  return sync;
}

function customerUI(){
  const $=id=>document.getElementById(id);
  const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const labels={new:'Alındı',confirm:'Onaylandı',complete:'Tamamlandı',cancel:'İptal edildi',shipped:'Kargoda',
    pending:'Ödeme bekleniyor',paid:'Ödendi',test:'Test ödemesi',review:'Ödeme inceleniyor',failed:'Ödeme başarısız',expired:'Süre doldu'};
  let page=1,register=false,verify=false,recovery=false;
  async function run(fn){
    if($('area').inert)return;
    $('area').inert=true;$('notice').textContent='İşleniyor…';
    try{$('notice').textContent=await fn()||'';}
    catch(err){$('notice').textContent=err instanceof TypeError?'Bağlantıyı kontrol edip tekrar dene.':err.message;}
    finally{$('area').inert=false;}
  }
  async function send(action,body={}){
    const response=await fetch('/api/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(response.status===429)throw Error('Çok fazla deneme yaptın. Biraz bekle.');
    if(!response.ok&&(await response.json()).code==='EMAIL_NOT_VERIFIED')throw Error('Önce e-posta adresini doğrula.');
    if(!response.ok&&action==='reset-password')throw Error('Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste.');
    if(!response.ok)throw Error(action==='sign-in/email'?'E-posta veya parola geçersiz.':'İşlem tamamlanamadı. Bilgilerini kontrol et.');
  }
  function mode(create){
    register=create;
    $('title').textContent=$('submit').textContent=create?'Hesap oluştur':'Giriş yap';
    $('toggle').textContent=create?'Zaten üyeyim':'Yeni hesap oluştur';
    $('name').hidden=!create;$('name').querySelector('input').disabled=!create;
    $('forgot').hidden=create||!recovery;
    $('resend').hidden=create||!verify;
    $('password').autocomplete=create?'new-password':'current-password';
  }
  function ratingForm(customer,id,item){
    if(item.rating!=='available')return node('p','Yorum · '+{pending:'Onay bekliyor',published:'Yayında',hidden:'Yayımlanmadı'}[item.rating]);
    const details=node('details',''),form=node('form','');
    const score=node('label','Puan'),stars=node('select','');
    stars.append(new Option('Seç',''));
    for(let i=5;i>=1;i--)stars.append(new Option(i+' / 5',i));
    stars.required=true;
    score.append(stars);
    const label=node('label','Yorum'),comment=node('textarea','');
    comment.maxLength=500;comment.required=true;comment.rows=3;
    label.append(comment);
    form.append(score,label,node('p','Onaylanan yorum ve puan herkese görünür. Kişisel bilgi paylaşma.'),
      node('button','Yorumu gönder'));
    form.onsubmit=event=>{
      event.preventDefault();
      run(async()=>{
        const response=await fetch('/api/customer/rating',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({customer,id,sku:item.sku,stars:Number(stars.value),comment:comment.value})});
        if(!response.ok)throw Error((await response.json()).error||'Yorum kaydedilemedi.');
        details.replaceWith(node('p','Yorum · Onay bekliyor'));
        return 'Yorum incelemeye gönderildi.';
      });
    };
    details.append(node('summary',item.name+' için yorum yaz'),form);
    return details;
  }
  function showAlerts(customer,{enabled,items,version,latest}){
    const unread=items.filter(item=>item.unread).length;
    $('alertTitle').textContent='Sipariş bildirimleri · '+(enabled?unread+' yeni':'Kapalı');
    $('alertList').replaceChildren();
    for(const event of items){
      const row=node('li','');
      row.append(node('strong',(event.unread?'Yeni · ':'')+(labels[event.status]||'Güncellendi')),
        node('p',new Date(event.changed).toLocaleString('tr-TR')),node('small','Takip kodu · '+event.ref));
      $('alertList').append(row);
    }
    $('alertHint').textContent=enabled?(items.length?'Son 20 durum değişikliği burada görünür.':'Henüz bildirim yok.'):
      'Bildirimler kapalı. Yeniden açtığında eski kayıtlar okunmuş görünür.';
    $('alertRead').hidden=!unread;
    $('alertToggle').textContent=enabled?'Bildirimleri kapat':'Bildirimleri aç';
    const update=action=>run(async()=>{
      const response=await fetch('/api/customer/alerts',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({customer,version,latest,action})});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Bildirimler güncellenemedi.');
      showAlerts(customer,result);
      return action==='read'?'Bildirimler okundu.':result.enabled?'Bildirimler açıldı.':'Bildirimler kapatıldı.';
    });
    $('alertRead').onclick=()=>update('read');
    $('alertToggle').onclick=()=>update('toggle');
  }
  async function load(target=1){
    const res=await fetch('/api/customer?page='+target,{cache:'no-store'});
    if(!res.ok)throw Error('Siparişler alınamadı.');
    const data=await res.json();
    const {customer,orders,more}=data;
    verify=data.verify;recovery=data.recovery;
    $('login').hidden=!!customer;$('profile').hidden=!customer;$('orders').replaceChildren();
    if(!customer){mode(false);return;}
    page=target;
    $('title').textContent='Hesabım';
    $('identity').textContent=customer.email;
    $('display').value=customer.name;
    showAlerts(customer.id,data.alerts);
    showAddresses(customer);
    $('favorites').replaceChildren();
    $('saved').hidden=!customer.favorites.length;
    $('savedTitle').textContent='Favorilerim · '+customer.favorites.length;
    for(const item of customer.favorites){
      const card=node('article',''),remove=node('button','Favorilerden çıkar');
      if(item.path){
        const link=node('a',item.name+' · '+item.price);
        link.href=item.path;
        card.append(link,node('br',''));
      }else card.append(node('p','Artık satışta değil · '+item.id));
      remove.onclick=()=>run(async()=>{
        const res=await fetch('/api/customer/favorite',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({customer:customer.id,id:item.id,action:'remove'})});
        if(!res.ok)throw Error('Favori kaldırılamadı. Tekrar giriş yap.');
        await load(page);return 'Ürün favorilerden çıkarıldı.';
      });
      card.append(remove);$('favorites').append(card);
    }
    $('prev').disabled=page===1;$('next').disabled=!more;
    $('pages').hidden=page===1&&!more;
    if(!orders.length)$('orders').append(node('p','Bu hesapla henüz sipariş vermedin. Misafir siparişlerini mağazadaki takip koduyla sorgulayabilirsin.'));
    for(const order of orders){
      const card=node('article','');
      card.append(node('strong',[labels[order.status],labels[order.payment]].filter(Boolean).join(' · ')),
        node('p',new Date(order.created).toLocaleString('tr-TR')),node('small','Takip kodu · '+order.id));
      if(order.pricing){
        const {subtotal,code,discount,total,shipping}=order.pricing;
        const money=n=>(n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
        if(code)card.append(node('p','Ara toplam '+money(subtotal)+' · '+code+' −'+money(discount)));
        if(order.pricing.province)card.append(node('p','Teslimat ili · '+order.pricing.province));
        if(order.pricing.eligible!=null)card.append(node('p','İndirime giren ürünler · '+money(order.pricing.eligible)));
        if(shipping!=null)card.append(node('p','Kargo · '+(shipping?money(shipping):'Ücretsiz')));
        if(order.pricing.vat){
          const {goodsRate,shippingRate,goodsVat,shippingVat}=order.pricing.vat;
          for(const group of order.pricing.vat.groups||[{rate:goodsRate,amount:goodsVat}])
            card.append(node('p','Dahil ürün KDV’si (%'+group.rate+') · '+money(group.amount)));
          if(shipping)card.append(node('p','Dahil kargo KDV’si (%'+shippingRate+') · '+money(shippingVat)));
        }
        card.append(node('strong','Toplam '+money(total)));
      }
      for(const item of order.items){
        card.append(node('p',item.qty+' × '+item.name+' · '+item.price));
        if(item.rating)card.append(ratingForm(customer.id,order.id,item));
      }
      if(order.address)card.append(node('p','Teslimat · '+order.address));
      if(order.tracking)card.append(node('p','Kargo · '+order.carrier+' · '+order.tracking));
      if(order.requested){
        const state=order.recorded?'Mağaza geri ödeme kaydı ekledi':order.refunded?'Kısmi geri ödeme kaydı eklendi':order.received?'Ürün mağazaya ulaştı':
          order.decision==='accept'?'İade kabul edildi':order.decision==='decline'?'İade reddedildi':'İade inceleniyor';
        card.append(node('strong',state),node('p','İade nedeni · '+order.reason));
        if(order.selection){
          card.append(node('strong','İade talebindeki ürünler'));
          for(const item of order.selection.items)card.append(node('p',item.qty+' × '+item.name));
        }
        if(order.refunded)card.append(node('p','Kaydedilen geri ödeme · '+(order.refunded/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'})));
        if(order.response)card.append(node('p','Mağaza yanıtı · '+order.response));
      }else if(order.status==='complete'){
        const box=node('details',''),label=node('label','İade nedeni'),reason=node('textarea','');
        const submit=node('button','İade talebini gönder');
        box.append(node('summary','İade talebi oluştur'),node('p','Sipariş başına tek talep oluşturabilirsin. Geri ödeme ayrıca yapılır.'));
        const inputs=[];
        if(order.pricing){
          box.append(node('p','İade etmeyeceğin ürünlere 0 yaz. Kısmi iadede kargo hariç indirimli ürün tutarı esas alınır.'));
          for(const item of order.items){
            const field=node('label',item.name+' · İade adedi (en fazla '+item.qty+')'),input=node('input','');
            input.type='number';input.min='0';input.max=String(item.qty);input.value=String(item.qty);
            input.required=true;input.inputMode='numeric';inputs.push(input);field.append(input);box.append(field);
          }
        }else box.append(node('p','Talep tüm siparişi kapsar.'));
        reason.maxLength=500;reason.required=true;label.append(reason);
        submit.type='button';
        const clearError=()=>inputs[0]?.setCustomValidity('');
        inputs.forEach(input=>input.oninput=clearError);
        reason.oninput=()=>reason.setCustomValidity('');
        submit.onclick=()=>{
          clearError();
          if(inputs.some(input=>!input.reportValidity()))return;
          const quantities=inputs.length?inputs.map(input=>input.valueAsNumber):undefined;
          if(quantities&&!quantities.some(q=>q>0)){
            inputs[0].setCustomValidity('En az bir ürün seç.');
            inputs[0].reportValidity();return;
          }
          reason.setCustomValidity(reason.value.trim()?'':'İade nedeni gerekli.');
          if(!reason.reportValidity())return;
          run(async()=>{
            const res=await fetch('/api/customer/return',{method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({customer:customer.id,id:order.id,reason:reason.value,quantities})});
            if(!res.ok)throw Error((await res.json()).error||'İade talebi gönderilemedi.');
            await load(page);
            return 'İade talebi kaydedildi.';
          });
        };
        box.append(label,submit);
        card.append(box);
      }
      $('orders').append(card);
    }
  }
  let customerId,editing;
  function editAddress(record){
    editing=record;
    const form=$('addressForm');
    for(const key of ['label','address','phone'])form.elements[key].value=record?.[key]||'';
    $('cancelEdit').hidden=!record;
    $('saveAddress').textContent=record?'Adresi güncelle':'Adres ekle';
  }
  async function mutateAddress(action,record,fields={}){
    const response=await fetch('/api/customer/address',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...fields,customer:customerId,action,id:record?.id,version:record?.version})});
    if(!response.ok)throw Error((await response.json()).error||'Adres kaydedilemedi.');
    editAddress(null);
    await load(page);
    return action==='delete'?'Adres silindi.':'Adres kaydedildi.';
  }
  function showAddresses(customer){
    customerId=customer.id;
    $('addresses').replaceChildren();
    for(const record of customer.addresses){
      const card=node('article',''),edit=node('button','Düzenle'),remove=node('button','Sil');
      edit.setAttribute('aria-label',record.label+' adresini düzenle');
      remove.setAttribute('aria-label',record.label+' adresini sil');
      edit.onclick=()=>{editAddress(record);$('addressForm').elements.label.focus();};
      remove.onclick=()=>{
        if(confirm(record.label+' adresi silinsin mi? Önceki siparişler etkilenmez.'))
          run(()=>mutateAddress('delete',record));
      };
      card.append(node('strong',record.label),node('p',record.address),node('p',record.phone),edit,remove);
      $('addresses').append(card);
    }
  }
  $('cancelEdit').onclick=()=>editAddress(null);
  $('addressForm').onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData($('addressForm')));
    run(()=>mutateAddress(editing?'edit':'create',editing,data));
  };
  $('toggle').onclick=()=>mode(!register);
  $('login').onsubmit=e=>{
    e.preventDefault();
    run(async()=>{
      await send(register?'sign-up/email':'sign-in/email',Object.fromEntries(new FormData($('login'))));
      const pending=verify&&register;
      $('login').reset();await load();
      if(pending)return 'E-posta kutuna gelen bağlantıyla adresini doğrula, ardından giriş yap.';
    });
  };
  $('save').onclick=()=>run(async()=>{
    const name=$('display').value.trim();
    if(!name)throw Error('Adını gir.');
    await send('update-user',{name});await load(page);return 'Profil kaydedildi.';
  });
  $('change').onsubmit=e=>{
    e.preventDefault();
    run(async()=>{
      await send('change-password',{...Object.fromEntries(new FormData($('change'))),revokeOtherSessions:true});
      $('change').reset();return 'Parolan değişti. Diğer oturumlar kapatıldı.';
    });
  };
  $('logout').onclick=()=>run(async()=>{await send('sign-out');location.replace('/hesabim.html');});
  $('prev').onclick=()=>run(()=>load(page-1));
  $('next').onclick=()=>run(()=>load(page+1));
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  function requestLink(action){
    const email=$('login').elements.email;
    if(!email.reportValidity())return;
    run(async()=>{
      await send(action,{email:email.value.trim()});
      return 'Uygun bir hesap varsa bağlantı e-posta kutuna ulaşacak.';
    });
  }
  $('forgot').onclick=()=>requestLink('request-password-reset');
  $('resend').onclick=()=>requestLink('send-verification-email');
  window.addEventListener('hashchange',()=>{
    if(/^#(verify|reset)=/.test(location.hash))location.reload();
  });
  const params=new URLSearchParams(location.hash.slice(1));
  const token=params.get('verify')||params.get('reset');
  if(!token){run(()=>load());return;}
  history.replaceState(null,'',location.pathname);
  const verifying=!!params.get('verify');
  $('linkForm').hidden=false;
  $('title').textContent=$('applyLink').textContent=verifying?'Adresi doğrula':'Parolayı yenile';
  $('newLabel').hidden=$('newPass').disabled=verifying;
  $('linkForm').onsubmit=e=>{
    e.preventDefault();
    run(async()=>{
      if(verifying){
        const result=await fetch('/api/auth/verify-email?token='+encodeURIComponent(token),{cache:'no-store'});
        if(!result.ok)throw Error('Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste.');
      }else await send('reset-password',{token,newPassword:$('newPass').value});
      $('newPass').value='';$('linkForm').hidden=true;
      await load();
      return verifying?'E-posta adresin doğrulandı.':'Parolan yenilendi. Yeniden giriş yap.';
    });
  };
}

const customerHTML=`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Hesabım</title><style>
*{box-sizing:border-box}body{max-width:760px;margin:auto;padding:clamp(18px,5vw,56px);font:16px/1.5 system-ui;color:#183635;background:#f2f6f5;overflow-wrap:anywhere}
a,summary{color:#135e55;font-weight:600}h1{letter-spacing:-.04em;margin-bottom:10px}h2{margin:32px 0 12px}
article,#login,details{background:white;border:1px solid #cddad8;border-radius:10px;padding:20px;margin-bottom:14px}
#login{max-width:460px}input,textarea,button{font:inherit;border-radius:6px;padding:11px 14px;border:1px solid #869b99;max-width:100%}
input,textarea{display:block;width:100%;margin:5px 0 14px}#addresses article{background:#f2f6f5;padding:12px}button,summary{cursor:pointer}button{background:#125c52;color:white;border-color:transparent;margin:6px 4px 6px 0}
#orders select{display:block;font:inherit;padding:10px;margin-block:5px 14px;border:1px solid #869b99;border-radius:6px}
#alertList{padding:0;list-style:none;max-height:42vh;overflow:auto;overflow-wrap:anywhere}
#alertList li{border-top:1px solid #cddad8;padding:12px 0}
#alertToggle,#toggle,#logout{background:white;border-color:#869b99;color:#125c52}button:disabled{opacity:.55}summary{padding:6px 0}
strong{color:#106458}p{margin:8px 0}:focus-visible{outline:3px solid #00776a;outline-offset:3px}
</style><a href="/#requests">Mağazaya dön</a><h1 id="title">Hesabım</h1><p id="notice" role="status"></p>
<main id="area"><form id="login" hidden method="post">
<label id="name" hidden>Ad soyad<input name="name" maxlength="100" autocomplete="name" required disabled></label>
<label>E-posta<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
<label>Parola · en az 12 karakter<input id="password" type="password" name="password" minlength="12" required autocomplete="current-password"></label>
<button id="submit">Giriş yap</button><button id="toggle" type="button">Yeni hesap oluştur</button>
<button id="forgot" type="button" hidden>Parolamı unuttum</button>
<button id="resend" type="button" hidden>Doğrulama bağlantısını yenile</button></form>
<form id="linkForm" hidden method="post"><label id="newLabel">Yeni parola · en az 12 karakter<input id="newPass" type="password" minlength="12" required autocomplete="new-password"></label>
<button id="applyLink">Parolayı yenile</button> <a href="/hesabim.html">Girişe dön</a></form>
<section id="profile" hidden><p id="identity"></p>
<button id="logout">Çıkış yap</button>
<details id="alerts"><summary id="alertTitle">Sipariş bildirimleri</summary>
<p id="alertHint"></p><button id="alertRead">Tümünü okundu işaretle</button>
<button id="alertToggle">Bildirimleri kapat</button><ol id="alertList"></ol></details>
<details><summary>Profil ve parola</summary><label>Ad soyad<input id="display" maxlength="100" autocomplete="name"></label><button id="save">Adı kaydet</button>
<form id="change" method="post"><label>Mevcut parola<input name="currentPassword" type="password" autocomplete="current-password" required></label>
<label>Yeni parola · en az 12 karakter<input name="newPassword" type="password" autocomplete="new-password" minlength="12" required></label>
<button>Parolayı değiştir</button></form></details>
<details><summary>Adres defteri</summary><div id="addresses"></div>
<form id="addressForm" method="post"><label>Adres başlığı<input name="label" maxlength="48" placeholder="Ev, iş" required></label>
<label>Teslimat adresi<textarea name="address" autocomplete="street-address" rows="3" maxlength="400" required></textarea></label>
<label>Telefon<input name="phone" type="tel" maxlength="20" autocomplete="tel" required></label>
<button id="saveAddress">Adres ekle</button><button type="button" id="cancelEdit" hidden>Vazgeç</button></form></details>
<details id="saved" hidden><summary id="savedTitle"></summary><div id="favorites"></div></details>
<h2>Siparişlerim</h2><div id="orders"></div><nav id="pages" hidden><button id="prev">Önceki</button><button id="next">Sonraki</button></nav></section></main>
<script src="customer.js"></script></html>`;

const blogPanel=`<details id="blogPanel" hidden><summary>Yazı yönetimi<span id="blogCounts"></span></summary>
<p id="blogHint">Yeni yazı, seçtiğin yazıyla aynı bölüme eklenir. Adres ilk başlıktan oluşturulur. Buradaki değişiklikler bu sunucuda saklanır.</p>
<div class="blog-tools"><label>Yazı<select id="blogPost"></select></label><button id="blogReload">Yazıyı yenile</button></div>
<p id="blogNotice" role="status"></p>
<div id="blogEdit" hidden>
<details id="blogNew"><summary>Yeni yazı oluştur</summary>
<form method="post" id="blogCreate">
<p id="blogDestination"></p>
<label>Yeni başlık<input name="title" required maxlength="240"></label>
<label>Yeni yazının kategorisi<input name="tag" maxlength="120"></label>
<label>Yeni yazının metni<textarea name="articleBody" required maxlength="60000" rows="6"></textarea></label>
<button>Yeni taslak oluştur</button>
</form></details>
<div class="blog-tools"><label>Son 50 sürüm<select id="blogVersion"></select></label>
<a id="blogView" target="_blank" rel="noopener">Yayındaki yazıyı aç</a></div>
<p id="blogState"></p>
<p id="blogFeedback" hidden></p>
<form id="blogForm" method="post">
<label>Başlık<input name="title" required maxlength="240"></label>
<label>Kategori<input name="tag" maxlength="120"></label>
<label>Liste özeti<textarea name="body" rows="3" maxlength="2000"></textarea></label>
<div class="blog-tools"><label>Yazar<input name="articleAuthor" maxlength="120"></label><label>Etiketler · virgülle ayır<input name="articleTags" maxlength="500"></label></div>
<label>Tam metin<textarea name="articleBody" rows="10" required maxlength="60000"></textarea></label>
<button>Taslağı kaydet</button></form>
<div class="blog-tools" id="blogActions"><button id="blogPublish">Şimdi yayımla</button>
<label>Yayın zamanı · cihaz saati<input type="datetime-local" id="blogTime"></label>
<button id="blogSchedule">Yayın planla</button><button id="blogCancel">Planı kaldır</button>
<button id="blogUnpublish">Yayından kaldır</button></div>
<form id="blogReview" hidden method="post">
<label>Düzeltme notu<textarea id="blogNote" required maxlength="1000" rows="3"></textarea></label>
<button>Düzeltme iste</button></form>
</div></details>`;
function blogUI(paths,authorization,writer){
  const get=id=>document.getElementById(id);
  const panel=get('blogPanel'),form=get('blogForm'),notice=get('blogNotice');
  const post=get('blogPost'),history=get('blogVersion');
  const date=n=>new Date(n).toLocaleString('tr-TR');
  let record,dirty=false,busy=false;
  if(writer){
    get('blogActions').hidden=true;
    get('blogHint').textContent='Taslakları kaydedebilirsin. Yayıncı, site sahibi veya yönetici inceleyip yayımlayabilir.';
  }
  for(const path of paths)post.add(new Option(path,path));
  const note=get('blogNote'),review=get('blogReview'),create=get('blogCreate');
  const creating=()=>!!(create.elements.title.value||create.elements.tag.value||create.elements.articleBody.value);
  function list(items,paths=[]){
    const existing=new Set(Array.from(post.options,o=>o.value));
    for(const path of paths)if(!existing.has(path))post.add(new Option(path,path));
    const labels=new Map(items.map(item=>[item.path,item.returned?'Düzeltme istendi':'İnceleme bekliyor']));
    const count=items.filter(item=>!item.returned).length;
    get('blogCounts').textContent=items.length?' · '+count+' inceleme · '+(items.length-count)+' düzeltme':'';
    for(const option of post.options){
      const label=labels.get(option.value);
      option.textContent=option.value+(label?' · '+label:'');
    }
  }
  function update(){
    const locked=dirty||!!note.value||creating();
    create.querySelector('button').disabled=dirty||!!note.value;
    for(const field of create.elements)if(field.name)field.readOnly=dirty||!!note.value;
    get('blogView').hidden=!record.live;
    get('blogDestination').textContent='Bölüm · '+record.section+' · '+record.path;
    get('blogPublish').disabled=get('blogSchedule').disabled=locked||record.version===record.live;
    get('blogUnpublish').hidden=!record.live;
    get('blogUnpublish').disabled=locked;
    get('blogCancel').hidden=!record.scheduled;
    get('blogCancel').disabled=locked;
    form.querySelector('button').disabled=!!note.value||creating();
    for(const field of form.elements)if(field.name)field.readOnly=!!note.value||creating();
    review.hidden=writer||record.review?.note!==''||record.selected!==record.version;
    note.disabled=review.querySelector('button').disabled=dirty||creating();
    get('blogFeedback').hidden=!record.review;
    get('blogFeedback').textContent=record.review?.note?'Düzeltme istendi · '+record.review.note:'İnceleme bekliyor';
    get('blogState').textContent=(record.live?'Yayında · '+record.live:'Yayında değil')+' / Son sürüm · '+record.version+
      (record.scheduled?' / Planlı · '+record.scheduled+' · '+date(record.publish_at):'');
  }
  function discard(){return !(dirty||note.value||creating())||confirm('Kaydetmediğin metin silinecek. Devam edilsin mi?');}
  async function load(action='',version=0){
    if(busy)return;
    const params=new URLSearchParams({post:post.value,version});
    const payload={action,version:record?.version};
    if(action==='create')Object.assign(payload,Object.fromEntries(new FormData(create)));
    if(action==='revise')payload.note=note.value;
    if(action==='draft')payload.row=Object.fromEntries(new FormData(form));
    if(action==='schedule'){
      payload.time=new Date(get('blogTime').value).getTime();
      if(!Number.isFinite(payload.time)){notice.textContent='Yayın tarihi ve saati seç.';get('blogTime').focus();return;}
    }
    const labels={unpublish:'Yazı, listeden ve site haritasından kaldırılacak. Varsa yayın planı iptal edilecek. Sürümler korunacak. Devam edilsin mi?',
      publish:'Kaydedilen son sürüm hemen yayımlansın mı? Varsa yayın planı kalkacak.',
      schedule:'Son sürüm bu tarih için planlansın mı? Önceki plan değişecek.',cancel:'Yayın planı kaldırılsın mı?'};
    if(labels[action]&&!confirm(labels[action]))return;
    busy=panel.inert=true;
    notice.textContent='İşleniyor…';
    try{
      const response=await fetch('/api/admin?'+params,{method:action?'POST':'GET',cache:'no-store',
        headers:{...authorization(),'Content-Type':'application/json'},body:action?JSON.stringify(payload):undefined});
      const data=await response.json();
      if(!response.ok)throw Error(data.error);
      record=data;
      list(data.reviews,[record.path]);
      post.value=record.path;
      create.reset();
      get('blogNew').open=false;
      note.value='';
      dirty=record.selected!==record.version;
      history.replaceChildren(...record.history.map(item=>new Option(item.version+' · '+date(item.changed),item.version)));
      history.value=String(record.selected);
      for(const field of form.elements)if(field.name)field.value=record.row[field.name]||'';
      get('blogView').href=record.path;
      get('blogTime').value='';
      get('blogEdit').hidden=false;
      update();
      notice.textContent=dirty?'Önceki sürüm açıldı. Geri almak için taslak olarak kaydet.':
        ({unpublish:'Yazı yayından kaldırıldı.',create:'Yeni taslak oluşturuldu.',revise:'Düzeltme istendi.',draft:'Taslak kaydedildi.',publish:'Yazı yayımlandı.',schedule:'Yayın planlandı.',cancel:'Plan kaldırıldı.'}[action]||'Yazı yüklendi.');
    }catch(error){
      if(record){post.value=record.path;history.value=String(record.selected);}
      notice.textContent=error instanceof TypeError?'Sunucuya ulaşılamadı. Metnin bu sekmede duruyor.':error.message;
    }finally{panel.inert=busy=false;}
  }
  panel.ontoggle=()=>{if(panel.open&&!record)load();};
  post.onchange=()=>{if(discard())load();else post.value=record.path;};
  history.onchange=()=>{if(discard())load('',Number(history.value));else history.value=String(record.selected);};
  get('blogReload').onclick=()=>{if(discard())load();};
  review.onsubmit=e=>{e.preventDefault();load('revise');};
  create.onsubmit=e=>{e.preventDefault();if(!dirty&&!note.value)load('create');};
  create.oninput=update;
  note.oninput=update;
  form.oninput=()=>{dirty=true;update();notice.textContent='Kaydedilmemiş değişiklikler var.';};
  form.onsubmit=e=>{e.preventDefault();load('draft');};
  for(const name of ['Publish','Schedule','Cancel','Unpublish'])get('blog'+name).onclick=()=>load(name.toLowerCase());
  window.addEventListener('beforeunload',e=>{if(dirty||note.value||creating()){e.preventDefault();e.returnValue='';}});
  panel.hidden=false;
  return list;
}

const descriptionHTML=`<details id="descriptionPanel" hidden><summary>Ürün bilgileri ve fiyatlar</summary>
<p>Kalıcı ürün kodu olan ürünleri düzenleyebilirsin. Her seçenek kendi metinlerini kullanır.</p>
<button type="button" id="openProduct" aria-expanded="false" aria-controls="createProduct">Yeni ürün ekle</button>
<form id="createProduct" hidden>
<p>Yeni ürün seçtiğin karttan sonra yayımlanır. Ad ve kod sabit kalır. Satışa daha sonra açmak için başlangıç stokunu sıfır gir.</p>
<label>Vitrin ve önceki ürün<select name="host" required></select></label>
<label>Yeni ürün adı<input name="name" maxlength="100" required></label>
<label>Ürün kodu (SKU)<input name="id" maxlength="48" pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{0,47}" required><small>Harf veya rakamla başla. Latin harfleri, rakam, kısa çizgi ve alt çizgi kullan.</small></label>
<label>İlk fiyat (TL)<input name="price" inputmode="decimal" maxlength="10" required></label>
<label>Başlangıç stoku<input name="units" type="number" min="0" max="9999999" value="0" required></label>
<label>Kısa açıklama<textarea name="body" maxlength="1000" rows="3"></textarea></label>
<button>Yeni ürünü yayımla</button></form>
<label>Ürün adı veya koduyla ara<input type="search" id="descriptionSearch"></label>
<label>Düzenlenecek ürün<select id="descriptionSku"></select></label>
<button type="button" id="archiveProduct" hidden>Ürünü arşivle</button>
<form id="descriptionForm">
<label id="priceLabel">Satış fiyatı (TL)<input id="productPrice" inputmode="decimal" maxlength="10" required aria-describedby="priceHint">
<small id="priceHint">Örnek 650,50. Fiyat değişirse açık sepetlerde yeniden onay gerekir.</small></label>
<fieldset id="productVisuals" hidden><legend>Ürün görselleri</legend>
<label>Ürün görseli<select name="image" id="itemCover"></select><img hidden id="itemPreview" alt="Ürün önizlemesi"></label>
<label>Mobil ürün görseli<select name="phoneImage" id="itemMobile"></select><img hidden id="itemMobilePreview" alt="Mobil ürün önizlemesi"></label>
<label>Ürün görseli açıklaması<input id="itemAlt" name="alt" maxlength="300"></label></fieldset>
<label>Ürün açıklaması<textarea name="body" maxlength="1000" rows="4"></textarea></label>
<label>Teknik özellikler<textarea name="specs" maxlength="1000" rows="4"></textarea></label>
<label>Kullanım ve bakım<textarea name="care" maxlength="1000" rows="4"></textarea></label>
<label>Hazırlık ve teslimat<textarea name="dispatch" maxlength="1000" rows="4"></textarea></label>
<button>Ürün bilgilerini yayımla</button>
<button type="button" id="descriptionReload">Güncel ürün bilgilerini yükle</button>
<button type="button" id="descriptionReset">Ürünün paket değerlerine dön</button>
</form><p role="status" id="descriptionStatus"></p></details>`;

function descriptionPanel(items,posted,refresh,media,mediaFields){
  const $=id=>document.getElementById(id);
  $('descriptionPanel').hidden=!items?.length;
  if(!items?.length)return;
  const form=$('descriptionForm'),select=$('descriptionSku'),search=$('descriptionSearch'),status=$('descriptionStatus');
  const current=()=>items.find(item=>item.id===select.value);
  function show(){
    const row=current();
    form.hidden=!row||!!row.archived;
    $('archiveProduct').hidden=!row?.created;
    $('archiveProduct').textContent=row?.archived?'Ürünü yeniden yayımla':'Ürünü arşivle';
    if(!row){status.textContent='Eşleşen ürün yok.';return;}
    for(const field of form.querySelectorAll('textarea'))field.value=row[field.name];
    $('productVisuals').hidden=!media.length;
    mediaFields(media,row.image||'',row.phoneImage||'',row.alt||'',true,'item');
    $('priceLabel').hidden=$('productPrice').disabled=!row.minor;
    $('productPrice').value=row.minor?(row.minor/100).toFixed(2).replace('.',','):'';
    form.dataset.minor=row.minor||'';
    form.dataset.id=row.id;
    form.dataset.revision=row.revision;
    form.dataset.dirty='';
    $('descriptionReset').disabled=!row.custom;
    $('descriptionReset').textContent=row.created?'İlk ürün değerlerine dön':'Ürünün paket değerlerine dön';
    status.textContent=row.archived?'Ürün arşivde. Stok ve sipariş geçmişi korunuyor.':row.missing?'Seçilen görsel artık yok. Paket görseli kullanılıyor.':row.custom?'Panelde düzenlendi.':row.created?'Panelde oluşturuldu.':'Paket değerleri kullanılıyor.';
  }
  function filter(){
    const key=search.value.trim().toLocaleLowerCase('tr');
    const matches=items.filter(item=>(item.name+' '+item.id).toLocaleLowerCase('tr').includes(key));
    select.replaceChildren(...matches.map(item=>new Option((item.archived?'Arşiv · ':'')+item.name+' · '+item.id,item.id)));
    if(matches.some(item=>item.id===form.dataset.id))select.value=form.dataset.id;
    if(form.dataset.dirty&&current()){
      if(current().revision!==Number(form.dataset.revision))status.textContent='Ürün değişti. Güncel ürün bilgilerini yükle.';
    }else show();
  }
  const discard=()=>!form.dataset.dirty||confirm('Yayımlanmayan ürün metinleri bırakılsın mı?');
  const create=$('createProduct'),toggle=$('openProduct');
  const host=create.elements.namedItem('host');
  const previous=host.value;
  const anchors=items.filter(item=>!item.created);
  host.replaceChildren(...anchors.map(item=>new Option(item.showcase+' · '+item.name+' ('+item.id+')',item.id)));
  if(anchors.some(item=>item.id===previous))host.value=previous;
  function open(value){
    create.hidden=!value;
    toggle.setAttribute('aria-expanded',String(value));
    if(value)create.elements.namedItem('name').focus();
  }
  toggle.onclick=()=>open(create.hidden);
  create.onsubmit=e=>{
    e.preventDefault();
    const {id,name,body,price,units,host}=Object.fromEntries(new FormData(create));
    const minor=Math.round(Number(price.replace(',','.'))*100);
    if(!/^\d{1,7}([.,]\d{1,2})?$/.test(price)||minor<1){
      status.textContent='Pozitif bir TL fiyatı gir. En fazla iki ondalık basamak kullan.';
      create.elements.namedItem('price').focus();return;
    }
    if(discard()&&confirm(name+' ürünü '+price+' TL fiyatla yayımlansın mı?'))
      refresh({command:'product-create',id,name,body,minor,host,units:Number(units)});
  };
  if(posted?.command==='product-create'){
    create.reset();open(false);
    search.value=search.dataset.previous='';
    form.dataset.id=posted.id;
    select.focus();
  }
  if(posted)form.dataset.dirty='';
  filter();
  if(posted?.command==='product-archive')status.textContent='Ürün arşivlendi. Stok ve sipariş geçmişi korunuyor.';
  else if(posted?.command==='product-restore')status.textContent='Ürün yeniden yayımlandı.';
  else if(posted)status.textContent=posted.command==='product-create'?'Yeni ürün yayımlandı.':posted.reset?
    (current()?.created?'İlk ürün değerlerine dönüldü.':'Paket değerlerine dönüldü.'):'Ürün bilgileri yayımlandı.';
  select.onchange=()=>{if(discard())show();else select.value=form.dataset.id;};
  search.oninput=()=>{
    if(!discard()){search.value=search.dataset.previous||'';return;}
    form.dataset.dirty='';search.dataset.previous=search.value;filter();
  };
  form.oninput=()=>{form.dataset.dirty='yes';status.textContent='Henüz yayımlanmadı.';};
  const command=()=>({command:'description',id:form.dataset.id,revision:Number(form.dataset.revision)});
  form.onsubmit=e=>{
    e.preventDefault();
    const data={...command(),...Object.fromEntries(new FormData(form))};
    if(!$('productPrice').disabled){
      const raw=$('productPrice').value.trim();
      if(!/^\d{1,7}([.,]\d{1,2})?$/.test(raw)||Number(raw.replace(',','.'))<=0){
        status.textContent='Pozitif bir TL fiyatı gir. En fazla iki ondalık basamak kullan.';
        $('productPrice').focus();return;
      }
      data.minor=Math.round(Number(raw.replace(',','.'))*100);
      if(data.minor!==Number(form.dataset.minor)&&!confirm(current().name+' için yeni satış fiyatı '+raw+' TL olarak yayımlansın mı?'))return;
    }
    refresh(data);
  };
  $('archiveProduct').onclick=()=>{
    const row=current();
    if(!row?.created||!discard())return;
    const prompt=row.archived?' tekrar satışa açılsın mı?':' vitrinden ve satıştan kaldırılsın mı?';
    if(confirm(row.name+prompt))refresh({...command(),command:row.archived?'product-restore':'product-archive'});
  };
  $('descriptionReload').onclick=()=>{if(discard()){form.dataset.dirty='';refresh();}};
  $('descriptionReset').onclick=()=>{
    if(confirm('Ürünün ilk fiyatı, görselleri ve metinleri yeniden yayımlansın mı?'))refresh({...command(),reset:true});
  };
}

const maintenanceHTML=`<details id="roomCare" hidden><summary>Oda bakım takvimi</summary>
<p>Seçilen gece için rezervasyona kapanacak toplam oda sayısını belirle. Bakımı kaldırmak için sıfır yaz.</p>
<form id="careForm"><label hidden id="careTypeLabel">Oda tipi<select id="careType"></select></label><label>Bakım gecesi<input type="date" required id="careDate"></label>
<label>Kapalı oda sayısı<input type="number" required min="0" step="1" id="careUnits"></label>
<button>Bakımı kaydet</button></form>
<p role="status" id="careStatus"></p><div id="careNights"></div></details>`;
function maintenancePanel(data,posted,refresh){
  const $=id=>document.getElementById(id);
  $('roomCare').hidden=!data;
  if(!data)return;
  const date=$('careDate'),units=$('careUnits'),form=$('careForm'),status=$('careStatus');
  const types=[data,...data.extra],picker=$('careType'),previous=picker.value;
  $('careTypeLabel').hidden=!data.extra.length;
  picker.replaceChildren(...types.map(t=>new Option(t.name,t.id)));
  picker.value=posted?.roomType||previous||data.id;
  const current=()=>types.find(t=>t.id===picker.value)||data;
  date.min=data.min;date.max=data.max;
  function select(){
    units.max=current().rooms;
    const row=current().nights.find(row=>row.night===date.value);
    units.value=row?.units??0;
    form.dataset.revision=row?.revision??0;
    status.textContent='';
  }
  picker.onchange=date.onchange=select;
  if(!date.value||posted){
    date.value=posted?.id||data.min;
    select();
    if(posted)status.textContent=posted.units?'Bakım kaydedildi.':'Bakım kaldırıldı.';
  }
  form.onsubmit=e=>{
    e.preventDefault();
    refresh({command:'maintenance',roomType:current().id,id:date.value,units:units.valueAsNumber,revision:Number(form.dataset.revision)});
  };
  const list=$('careNights');
  list.replaceChildren();
  for(const type of types)for(const {night,units} of type.nights){
    if(!units)continue;
    const button=document.createElement('button');
    button.textContent=(types.length>1?type.name+' · ':'')+night.split('-').reverse().join('.')+' · '+units+' / '+type.rooms+' oda kapalı';
    button.onclick=()=>{picker.value=type.id;date.value=night;select();$('careUnits').focus();};
    list.append(button);
  }
  if(!list.children.length)list.textContent='Planlanmış bakım yok.';
}

function operatorUI(mountBlog,showDescriptions,showRecords,showMaintenance,showNewsletter){
  const $=id=>document.getElementById(id);
  let key='',page=1,timer,revision=0,stockSnapshot,updateReviews;
  const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node;};
  const labels={orders:'Sipariş',book:'Randevu',lodging:'Konaklama',inbox:'Mesaj',new:'Yeni',cancel:'İptal',complete:'Tamamlandı',confirm:'Onaylandı',
    shipped:'Kargoda',paid:'Ödendi',pending:'Ödeme bekleniyor',test:'Test',failed:'Başarısız',review:'İncele',expired:'Süre doldu'};
  function control(label,fn){const b=el('button',label);b.onclick=fn;return b;}
  const roles={owner:'Site sahibi',admin:'Yönetici',operations:'İşletme görevlisi',inventory:'Stok görevlisi',publisher:'Yayıncı',content:'İçerik görevlisi'};
  function mediaPanel(files,command){
    const box=$('mediaPanel'),status=$('mediaNotice'),form=$('mediaForm');
    box.hidden=!files;
    if(!files)return;
    const uploads=files.filter(item=>item.name);
    const bytes=uploads.reduce((sum,item)=>sum+item.bytes,0);
    $('mediaUsage').textContent=uploads.length+' / 100 yükleme · '+(bytes/1048576).toLocaleString('tr-TR',{maximumFractionDigits:2})+' / 100 MiB';
    if(command==='upload'){
      form.reset();
      $('mediaFileLabel').textContent='Dosya seç';
      $('mediaSearch').value='';
      status.textContent='Görsel yüklendi. Sayfalar ve menü bölümünden kapak olarak seçebilirsin.';
    }else if(command==='remove-media')status.textContent='Görsel silindi.';
    function render(){
      const selected=$('mediaSearch').value.trim().toLocaleLowerCase('tr');
      const list=$('mediaList');
      list.replaceChildren();
      for(const item of uploads){
        if(!item.name.toLocaleLowerCase('tr').includes(selected))continue;
        const row=el('li',''),img=el('img','');
        img.loading='lazy';img.alt='';img.src='/'+item.path;
        const label=el('strong',item.name);
        label.append(el('small',Math.ceil(item.bytes/1024)+' KB'));
        const remove=control('Sil',()=>{
          if($('pageSettings').dataset.dirty||$('descriptionForm')?.dataset.dirty){status.textContent='Önce düzenlemeleri yayımla veya güncel ayarları yükle.';return;}
          if(confirm(item.name+' kalıcı olarak silinsin mi?'))refresh({command:'remove-media',id:item.path});
        });
        remove.setAttribute('aria-label',item.name+' görselini sil');
        row.append(img,label,remove);list.append(row);
      }
      if(!list.children.length)list.append(el('li',selected?'Eşleşen yükleme yok.':'Henüz görsel yüklenmedi.'));
    }
    $('mediaFile').onchange=()=>{
      $('mediaFileLabel').textContent=$('mediaFile').files[0]?.name||'Dosya seç';
    };
    $('mediaSearch').oninput=render;
    render();
    form.onsubmit=async event=>{
      event.preventDefault();
      if($('pageSettings').dataset.dirty||$('descriptionForm')?.dataset.dirty){status.textContent='Önce düzenlemeleri yayımla veya güncel ayarları yükle.';return;}
      const file=$('mediaFile').files[0],name=$('mediaName').value.trim();
      if(!name||!file||!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)||file.size>12*1048576){
        status.textContent='Görsele ad ver ve en fazla 12 MiB boyutunda desteklenen bir dosya seç.';return;
      }
      status.textContent='Görsel hazırlanıyor…';
      form.inert=true;
      const img=new Image();
      try{
        img.src=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result);reader.onerror=reject;
          reader.readAsDataURL(file);
        });
        await img.decode();
        const w=img.naturalWidth,h=img.naturalHeight;
        const ratio=Math.min(1,1600/Math.max(w,h),Math.sqrt(1600000/(w*h)));
        const canvas=document.createElement('canvas');
        const width=canvas.width=Math.max(1,Math.floor(w*ratio)),height=canvas.height=Math.max(1,Math.floor(h*ratio));
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,0,0,width,height);
        const pixels=ctx.getImageData(0,0,width,height).data;
        const chunks=[];
        for(let i=0;i<pixels.length;i+=16384)chunks.push(String.fromCharCode(...pixels.subarray(i,i+16384)));
        status.textContent='Yükleniyor…';
        await refresh({command:'upload',name,width,height,pixels:btoa(chunks.join(''))});
      }catch{status.textContent='Görsel okunamadı. Tarayıcının desteklediği daha küçük bir görsel seç.';}
      finally{form.inert=false;}
    };
  }
  function mediaFields(media,main,phone,description,allowOriginal,prefix){
    const cover=$(prefix+'Cover'),mobile=$(prefix+'Mobile'),alt=$(prefix+'Alt');
    const options=()=>media.map(({name,path,bytes},i)=>new Option((name||'Görsel '+(i+1))+' · '+path.split('.').pop().toUpperCase()+' · '+Math.ceil(bytes/1024)+' KB',path));
    cover.replaceChildren(...(!allowOriginal?[]:[new Option('Paket görünümü','')]),...options());
    mobile.replaceChildren(new Option('Ana görseli kullan',''),...options());
    cover.value=main;mobile.value=phone;alt.value=description;
    function previews(){
      mobile.disabled=alt.disabled=!cover.value;
      if(!cover.value)mobile.value='';
      for(const [id,path] of [[prefix+'Preview',cover.value],[prefix+'MobilePreview',mobile.value||cover.value]]){
        const preview=$(id);
        preview.hidden=!path;
        if(path)preview.src='/'+path;
        else preview.removeAttribute('src');
      }
    }
    cover.onchange=mobile.onchange=previews;
    previews();
  }
  function pagePanel(pages,saved,media=[]){
    $('sitePages').hidden=!pages?.length;
    if(!pages?.length)return;
    const form=$('pageSettings'),picker=$('pagePath'),notice=$('pageNotice');
    const create=$('createPage');
    create.onsubmit=event=>{
      event.preventDefault();
      if(form.dataset.dirty&&!confirm('Kaydedilmemiş sayfa değişiklikleri bırakılsın mı?'))return;
      refresh({command:'page-create',name:$('newPageName').value,id:'sayfa.'+$('newPageSlug').value+'.html'});
    };
    const multi=pages.length>1;
    $('menuSettings').hidden=!multi;
    $('menuSettings').disabled=!multi;
    const selected=()=>pages.find(row=>row.id===picker.value);
    function show(){
      const row=selected();
      form.dataset.path=row.id;
      form.dataset.version=row.revision;
      form.dataset.dirty='';
      $('coverSettings').hidden=!media.length;
      mediaFields(media,row.cover,row.mobile,row.alt,!row.originalCover,'page');
      $('pageHeading').value=row.heading;
      $('pageIntro').value=row.intro;
      $('pageTitle').value=row.title;
      $('pageDescription').value=row.description;
      $('menuLabel').value=row.name;
      $('menuRank').value=row.rank;
      $('menuVisible').checked=row.visible;
      $('pageLink').href='/'+row.id;
      $('pageLink').hidden=!!row.extra&&!row.published;
      $('pageReset').hidden=!!row.extra;
      $('pageReset').disabled=!row.custom;
      $('extraBody').hidden=$('draftPage').hidden=!row.extra;
      $('pageBody').value=row.body||'';
      form.dataset.planned=row.publishAt||'';
      const time=$('pageTime'),when=row.publishAt?new Date(row.publishAt):null;
      $('pageSchedule').hidden=$('pageSchedule').disabled=!row.extra||row.published;
      time.value=when?new Date(when.getTime()-when.getTimezoneOffset()*60000).toISOString().slice(0,16):'';
      $('planPage').textContent=when?'Zamanı güncelle':'Yayını zamanla';
      $('draftPage').textContent=row.published?'Yayından kaldır':'Taslağı kaydet';
      if(when)$('draftPage').textContent='Zamanlamayı iptal et ve taslağı kaydet';
      $('pageHeading').required=!!row.extra;
      notice.textContent=when?'Planlanan yayın · '+when.toLocaleString('tr-TR'):row.missing?'Önceki kapak pakette bulunamadı. Paket varsayılanı kullanılıyor.':row.custom?'Panelde düzenlendi.':'Studio paketindeki değerler kullanılıyor.';
    }
    const creating=saved?.command==='page-create';
    const previous=creating?saved.id:form.dataset.path;
    if(creating){create.reset();$('newPage').open=false;}
    picker.replaceChildren(...pages.map(row=>new Option((row.publishAt?'Zamanlı · ':row.extra&&!row.published?'Taslak · ':'')+row.name+' · /'+row.id,row.id)));
    if(previous&&pages.some(row=>row.id===previous))picker.value=previous;
    if(saved||!form.dataset.dirty){
      show();
      if(selected().extra&&!selected().published)notice.textContent=creating?'Taslak oluşturuldu.':'Taslak kaydedildi. Sayfa yayında değil.';
      else if(saved)notice.textContent=saved.reset?'Paket ayarlarına dönüldü.':'Değişiklikler yayımlandı.';
      if(selected().publishAt)notice.textContent='Planlanan yayın · '+new Date(selected().publishAt).toLocaleString('tr-TR');
    }else if(Number(form.dataset.version)!==selected().revision)
      notice.textContent='Sayfa başka bir oturumda değişti. Güncel ayarları yükle.';
    picker.onchange=()=>{
      if(form.dataset.dirty&&!confirm('Kaydedilmemiş değişiklikler bırakılsın mı?'))picker.value=form.dataset.path;
      else show();
    };
    form.oninput=()=>{form.dataset.dirty='yes';notice.textContent='Henüz yayımlanmadı.';};
    const command=()=>({command:'page',id:form.dataset.path,revision:Number(form.dataset.version)});
    form.onsubmit=e=>{
      e.preventDefault();
      const schedule=e.submitter===$('planPage');
      const published=!schedule&&e.submitter!==$('draftPage');
      const publishAt=schedule?new Date($('pageTime').value).getTime():undefined;
      if(schedule&&!Number.isFinite(publishAt)){
        notice.textContent='Yayın tarihini ve saatini seç.';$('pageTime').focus();return;
      }
      const expectedPublishAt=Number(form.dataset.planned)||undefined;
      if(expectedPublishAt&&Date.now()>=expectedPublishAt){
        notice.textContent='Yayın saati geçti. Güncel ayarları yükle.';return;
      }
      if(published&&selected().publishAt&&!confirm('Planlanan saati beklemeden şimdi yayımla?'))return;
      if(!published&&selected().published&&!confirm('Sayfa yayından kalkacak ve mevcut metin taslak olarak kaydedilecek. Devam edilsin mi?'))return;
      refresh({...command(),...(selected().extra?{published,publishAt,expectedPublishAt,body:$('pageBody').value}:{}),cover:$('pageCover').value,mobile:$('pageMobile').value,alt:$('pageAlt').value,heading:$('pageHeading').value,intro:$('pageIntro').value,title:$('pageTitle').value,description:$('pageDescription').value,
        name:$('menuLabel').value,rank:$('menuRank').valueAsNumber,visible:$('menuVisible').checked});
    };
    $('pageReset').onclick=()=>{
      if(confirm('Bu sayfa için paket ayarları yeniden yayımlansın mı?'))refresh({...command(),reset:true});
    };
    $('pageReload').onclick=()=>{
      if(form.dataset.dirty&&!confirm('Değişiklikleri bırakıp yayındaki ayarlar yüklensin mi?'))return;
      form.dataset.dirty='';refresh();
    };
  }
  function accessPanel(data){
    $('identity').textContent=[data.user.name,roles[data.user.role]].filter(Boolean).join(' · ');
    $('access').hidden=$('activity').hidden=!data.staff;
    $('events').replaceChildren();
    const verbs={unsubscribe:'Bülten aboneliğini kaldırdı',maintenance:'Bakım kapasitesini değiştirdi','record-create':'Koleksiyon taslağı ekledi','record-schema':'Koleksiyon alanlarını yapılandırdı',record:'Koleksiyon alanlarını güncelledi','product-archive':'Ürünü arşivledi','product-restore':'Ürünü yeniden yayımladı','product-create':'Ürün ekledi','page-create':'Sayfa taslağı oluşturdu','server-backup':'Sunucu yedeği aldı','local-backup':'Yerel yedek aldı',description:'Ürün bilgilerini değiştirdi',upload:'Görsel yükledi','remove-media':'Görsel sildi',page:'Sayfa ayarlarını değiştirdi',scope:'Yazı erişimini belirledi','content-pending':'İçerik görevlisini davet için hazırladı','content-activate':'Davetle parola belirledi',
      'content-disable':'İçerik erişimini kapattı','admin-pending':'Yönetici hesabını davet için hazırladı','admin-activate':'Davetle parola belirledi',
      'admin-disable':'Yönetici erişimini kapattı','blog-create':'Yeni yazı oluşturdu','blog-revise':'Yazı için düzeltme istedi','blog-draft':'Yazı taslağını kaydetti','blog-publish':'Yazıyı yayımladı',
      'blog-unpublish':'Yazıyı yayından kaldırdı','blog-schedule':'Yayın planladı','blog-cancel':'Yayın planını kaldırdı',grant:'Anahtar oluşturdu',revoke:'Erişimi kaldırdı',stock:'Stok miktarını değiştirdi',vat:'KDV dökümünü güncelledi',shipping:'Kargo ücretini güncelledi',coupon:'İndirim kodu ekledi',retire:'İndirim kodunu kapattı',
      threshold:'Stok sınırını değiştirdi',confirm:'Onayladı',complete:'Tamamladı',cancel:'İptal etti',
      'rating-published':'Ürün yorumunu yayımladı','rating-hidden':'Ürün yorumunu gizledi',
      ship:'Kargoya verdi',reschedule:'Saati değiştirdi','return-accept':'İadeyi kabul etti',
      'return-decline':'İadeyi reddetti','return-receive':'İade ürününü aldı','return-record':'Harici geri ödeme kaydı ekledi'};
    for(const role of ['inventory','operations','publisher']){
      verbs[role+'-pending']=roles[role]+' için davet hazırladı';
      verbs[role+'-activate']='Davetle parola belirledi';
      verbs[role+'-disable']=roles[role]+' erişimini kapattı';
    }
    for(const entry of data.activity||[]){
      const item=el('li','');
      const identifier=entry.staff_id?' · '+roles[entry.role]+' · '+entry.staff_id.slice(0,8):'';
      const [type,previous,next]=entry.action.split(':');
      const description=type==='role'?'Rolü değiştirdi · '+roles[previous]+' → '+roles[next]:verbs[entry.action]||entry.action;
      item.append(el('strong',entry.actor+identifier),el('div',description),
        el('small',entry.target+' · '+new Date(entry.changed).toLocaleString('tr-TR')));
      $('events').append(item);
    }
    if(!data.activity?.length)$('events').append(el('li','Henüz panelde işlem yapılmadı.'));
    $('grants').replaceChildren();
    if(!data.staff)return;
    $('inventoryRole').disabled=!data.stock.length||!data.modules.orders;
    $('inventoryRole').hidden=$('stockScope').hidden=$('inventoryRole').disabled;
    const contentOnly=(data.posts||data.records)&&!data.modules.orders&&!data.modules.book&&!data.modules.inbox&&!data.modules.lodging&&!data.total;
    $('grantForm').hidden=!!(contentOnly&&!data.posts);
    if($('grantForm').hidden&&!data.staff.length)$('access').hidden=true;
    $('operationsRole').disabled=$('operationsRole').hidden=$('operationsScope').hidden=!!contentOnly;
    if($('staffRole').selectedOptions[0]?.disabled||!$('staffRole').value){
      $('staffRole').value=contentOnly?'content':'operations';
    }
    if(data.issued){
      $('staffName').value='';
      $('issuedKey').value=data.issued;
      $('issued').hidden=false;
    }
    for(const member of data.staff){
      const row=el('article','');
      row.append(el('strong',member.name),el('p',roles[member.role]+' · Son gün '+new Date(member.expires).toLocaleString('tr-TR')),
        control('Erişimi kaldır',()=>{
          if(confirm(member.name+' için bu anahtar iptal edilsin mi?'))refresh({command:'revoke',id:member.id});
        }));
      $('grants').append(row);
    }
    if(!data.staff.length)$('grants').append(el('p','Etkin görevli anahtarı yok.'));
  }
  function forgetIssued(){
    $('issuedKey').value='';
    $('issued').hidden=true;
  }
  $('dismissKey').onclick=forgetIssued;
  $('access').ontoggle=()=>{if(!$('access').open)forgetIssued();};
  $('grantForm').onsubmit=e=>{
    e.preventDefault();
    if(!$('staffName').value.trim())return $('staffName').focus();
    refresh({command:'grant',name:$('staffName').value,role:$('staffRole').value});
  };
  function overview(data){
    if(data.modules.tables)labels.book='Rezervasyon';
    const options={all:'Tümü',new:'Yeni',confirm:'Onaylandı',complete:'Tamamlandı',cancel:'İptal'};
    for(const kind of ['orders','book','inbox','lodging']){
      if(data.modules[kind]||data.counts[kind])options[kind]=labels[kind];
    }
    if(options.orders)options.shipped=labels.shipped;
    if(data.counts.ratings!==undefined)options.ratings='Yorum bekleyen siparişler';
    if(data.counts.returns!==undefined)options.returns='İade talepleri';
    if(data.modules.paytr||data.counts.review)options.review='Ödeme incelemesi';
    const filter=$('filter'),previous=filter.value;
    filter.replaceChildren(...Object.entries(options).map(([id,label])=>new Option(label,id)));
    if(options[previous])filter.value=previous;
    const focused=document.activeElement?.dataset.kind;
    $('numbers').replaceChildren();
    for(const kind of ['all','new','orders','returns','ratings','book','inbox','lodging','review']){
      if(!options[kind])continue;
      const tile=control(options[kind],()=>{
        filter.value=kind;$('query').value='';refresh(null,1);
      });
      tile.dataset.kind=kind;
      tile.append(el('b',data.counts[kind]));
      $('numbers').append(tile);
      if(focused===kind)tile.focus({preventScroll:true});
    }

  }
  function stockState(row){
    return !row.units?'empty':row.units<=row.threshold?'low':'ready';
  }
  function filterStock(){
    const filter=$('stockFilter').value,query=$('stockSearch').value.trim().toLocaleLowerCase('tr');
    let count=0;
    for(const card of $('stock').children){
      card.hidden=(filter!=='all'&&filter!==card.dataset.state)||!card.dataset.search.includes(query);
      if(!card.hidden)count++;
    }
    $('stockCount').textContent=count?count+' ürün listelendi':'Eşleşen ürün yok.';
  }
  $('stockSearch').oninput=$('stockFilter').onchange=filterStock;
  function moveBooking(r){
    const details=el('details',''),day=el('input',''),times=el('select',''),notice=el('p','');
    details.className='move-booking';
    day.type='date';day.min=new Date(Date.now()+10800000).toISOString().slice(0,10);
    day.max=new Date(Date.now()+180*86400000).toISOString().slice(0,10);
    day.value=r.slot.slice(0,10)<day.min?day.min:r.slot.slice(0,10);
    const dateLabel=el('label','Yeni tarih'),timeLabel=el('label','Yeni saat · Türkiye');
    dateLabel.append(day);timeLabel.append(times);notice.setAttribute('role','status');
    const save=control('Saati değiştir',()=>{
      if(!times.value||!day.reportValidity())return;
      if(confirm(r.name+' için yeni saat '+times.value.replace('T',' ')+' olsun mu?'))
        refresh({command:'reschedule',id:r.id,slot:times.value,original:r.slot,previous:r.status,revision:r.moves.length});
    });
    let generation=0;
    async function load(){
      const token=++generation;
      save.disabled=times.disabled=true;
      times.replaceChildren(new Option('Saat seç',''));
      if(!day.value||!day.checkValidity()){notice.textContent='Geçerli bir tarih seç.';return;}
      notice.textContent='Saatler aranıyor…';
      try{
        const params=new URLSearchParams({appointment:r.id,day:day.value});
        const res=await fetch('/api/admin?'+params,{headers:authorization(),cache:'no-store'});
        if(!res.ok)throw Error();
        const options=await res.json();
        if(token!==generation)return;
        options.forEach(slot=>times.add(new Option(slot.slice(11),slot)));
        times.disabled=!options.length;
        notice.textContent=options.length?'Yeni saati ilgili kişiye ayrıca bildir.':'Bu gün başka uygun saat yok.';
      }catch{if(token===generation)notice.textContent='Saatler alınamadı. Listeyi yenile.';}
    }
    details.ontoggle=()=>{if(details.open)load();};
    day.oninput=load;
    times.onchange=()=>{save.disabled=!times.value;};
    details.append(el('summary',r.guests?'Rezervasyonu taşı':'Randevuyu taşı'),dateLabel,timeLabel,notice,save);
    return details;
  }
  function returnPanel(r){
    const t=r.returnRequest,box=el('section','');
    box.className='return-panel';
    const money=n=>(n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
    const remaining=r.pricing?(t.selection?.limit??r.pricing.total)-t.refunds.reduce((sum,row)=>sum+row.amount,0):null;
    let amountField;
    const event=(title,time)=>box.append(el('p',title+' · '+new Date(time).toLocaleString('tr-TR')));
    box.append(el('strong','İade talebi'),el('p',t.reason));
    if(t.selection){
      box.append(el('strong','Kısmi iade · '+money(t.selection.limit)));
      for(const line of t.selection.items)box.append(el('p',line.qty+' × '+line.name));
    }else box.append(el('p','Tüm sipariş'));
    event('Başvuru',t.requested);
    const note=el('input','');
    function field(){
      const label=el('label',note.ariaLabel);
      note.oninput=()=>note.setCustomValidity('');
      label.append(note);return label;
    }
    function action(title,step){
      box.append(control(title,()=>{
        if(step!=='receive'&&!note.value.trim()){
          note.setCustomValidity(note.ariaLabel+' alanını doldur.');
          note.reportValidity();return;
        }
        const payload={command:'return',step,id:r.id,note:note.value};
        if(amountField){
          const match=/^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(amountField.value.trim());
          const amount=match?Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')):0;
          if(!amount||amount>remaining){
            amountField.setCustomValidity('0,01 TL ile '+money(remaining)+' arasında bir tutar gir.');
            amountField.reportValidity();return;
          }
          Object.assign(payload,{amount,remaining});
        }
        if(confirm(title+' · '+r.name+(payload.amount?' · '+money(payload.amount):'')+'? Bu işlem para veya stok hareketi yapmaz.'))
          refresh(payload);
      }));
    }
    if(!t.decision){
      note.maxLength=300;note.placeholder=note.ariaLabel='Müşteriye yanıt';
      box.append(field());
      action('İadeyi kabul et','accept');action('İadeyi reddet','decline');
    }else{
      event(t.decision==='accept'?'Kabul edildi':'Reddedildi',t.decided);
      box.append(el('p',t.response));
      if(t.received)event('Ürün teslim alındı',t.received);
      for(const entry of t.refunds)event('Harici geri ödeme kaydı · '+money(entry.amount)+' · '+entry.receipt,entry.recorded);
      if(t.recorded){
        if(t.refunds.length)box.append(el('strong',t.selection?'Seçilen ürünlerin tutarı kaydedildi.':'Sipariş tutarının tamamı kaydedildi.'));
        else event('Harici geri ödeme kaydı · '+t.receipt,t.recorded);
      }else if(t.received){
        if(remaining!=null){
          box.append(el('strong','Kalan kayıt tutarı · '+money(remaining)));
          const label=el('label','Geri ödeme tutarı (TL)');
          amountField=el('input','');amountField.inputMode='decimal';amountField.maxLength=15;
          amountField.oninput=()=>amountField.setCustomValidity('');
          label.append(amountField);box.append(label);
        }else box.append(el('p','Sipariş toplamı kayıtlı olmadığı için yalnızca tek referans kaydedilebilir.'));
        note.placeholder=note.ariaLabel='Harici işlem referansı';note.maxLength=100;
        box.append(el('p','Yalnızca daha önce yapılan geri ödemeyi kaydet. Her işlem için ayrı referans kullan. Para gönderilmez. Stok ayrıca güncellenir.'),field());
        action('Geri ödeme kaydı ekle','record');
      }else if(t.decision==='accept')action('İade ürününü teslim al','receive');
    }
    return box;
  }
  function draw({requests:visible,total,pages,counts,modules}){
    $('records').replaceChildren();
    $('count').textContent='Talepler · '+total;
    $('pagination').hidden=pages===1;
    $('position').textContent=page+' / '+pages;
    $('prev').disabled=page===1;
    $('next').disabled=page===pages;
    for(const tile of $('numbers').children)tile.setAttribute('aria-pressed',String(tile.dataset.kind===$('filter').value));
    for(const r of visible){
      const item=el('article','');
      item.append(el('small',labels[r.kind]+' · '+labels[r.status]+' · '+new Date(r.created).toLocaleString('tr-TR')),
        el('h3',r.name),el('p',[r.email,r.phone,r.address].filter(Boolean).join(' · ')));
      if(r.stay)item.append(el('b',r.stay.arrival+' → '+r.stay.departure+' · '+r.stay.guests+' konuk'+(r.stay.roomName?' · '+r.stay.roomName:'')));
      if(r.guests)item.append(el('p','Masa rezervasyonu · '+r.guests+' kişi'));
      if(r.slot)item.append(el('b',r.slot.replace('T',' ')+' (TR) · '+r.minutes+' dk'));
      if(r.kind==='book'){
        if(modules.book&&['new','confirm'].includes(r.status))item.append(moveBooking(r));
        if(r.moves.length){
          const history=el('details',''),list=el('ol','');
          history.append(el('summary','Saat geçmişi · '+r.moves.length),list);
          for(const change of r.moves){
            const entry=el('li',change.previous.replace('T',' ')+' → '+change.slot.replace('T',' '));
            entry.append(el('br',''),el('small',new Date(change.changed).toLocaleString('tr-TR')));
            list.append(entry);
          }
          item.append(history);
        }
      }
      if(r.payment)item.append(el('b',labels[r.payment]+' · '+(r.amount/100).toFixed(2)+' TL'));
      if(r.pricing){
        const {subtotal,code,discount,total,shipping}=r.pricing;
        const money=n=>(n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
        if(code)item.append(el('p','Ara toplam '+money(subtotal)+' · '+code+' −'+money(discount)));
        if(r.pricing.province)item.append(el('p','Teslimat ili · '+r.pricing.province));
        if(r.pricing.eligible!=null)item.append(el('p','İndirime giren ürünler · '+money(r.pricing.eligible)));
        if(shipping!=null)item.append(el('p','Kargo · '+(shipping?money(shipping):'Ücretsiz')));
        if(r.pricing.vat){
          const {goodsRate,shippingRate,goodsVat,shippingVat}=r.pricing.vat;
          for(const group of r.pricing.vat.groups||[{rate:goodsRate,amount:goodsVat}])
            item.append(el('p','Dahil ürün KDV’si (%'+group.rate+') · '+money(group.amount)));
          if(shipping)item.append(el('p','Dahil kargo KDV’si (%'+shippingRate+') · '+money(shippingVat)));
        }
        item.append(el('strong','Toplam '+money(total)));
      }
      for(const row of JSON.parse(r.items))item.append(el('p',row.qty+' × '+row.name+' · '+row.price));
      item.append(el('p',r.message),el('small',r.id),el('br',''));
      for(const {sku,stars,comment,state,version} of r.ratings||[]){
        const panel=el('div','');
        const label={pending:'Onay bekliyor',published:'Yayında',hidden:'Gizli'}[state];
        panel.append(el('strong',sku+' · '+stars+'/5 · '+label),el('p',comment));
        const decide=next=>refresh({command:'rating',id:r.id,sku,version,state:next});
        if(state!=='published')panel.append(control('Yorumu yayımla',()=>decide('published')));
        if(state!=='hidden')panel.append(control('Yorumu gizle',()=>decide('hidden')));
        item.append(panel);
      }
      if(r.returnRequest)item.append(returnPanel(r));
      if(r.shipped)item.append(el('p',r.carrier+' · '+r.tracking+' · '+new Date(r.shipped).toLocaleDateString('tr-TR')));
      if(r.status==='shipped')item.append(control('Teslim edildi',()=>{
        if(confirm('Teslimatı tamamla · '+r.name+'?'))refresh({command:'complete',id:r.id,previous:r.status});
      }));
      if(r.kind==='orders'&&r.status==='confirm'&&(!r.payment||r.payment==='paid')){
        const details=el('details',''),carrier=el('input',''),tracking=el('input','');
        carrier.placeholder=carrier.ariaLabel='Kargo firması';
        tracking.placeholder=tracking.ariaLabel='Takip kodu';
        carrier.maxLength=tracking.maxLength=80;
        details.append(el('summary','Kargo bilgisi ekle'),carrier,tracking,control('Kargoya verildi',()=>{
          if(!carrier.value.trim()||!tracking.value.trim())return alert('İki alanı da doldur.');
          if(confirm(r.name+' · '+carrier.value+' · '+tracking.value+' kaydedilsin mi?'))
            refresh({command:'ship',id:r.id,carrier:carrier.value,tracking:tracking.value});
        }));
        item.append(details);
      }
      if(['new','confirm'].includes(r.status)&&(!r.payment||r.payment==='paid')){
        for(const [command,label] of [['confirm','Onayla'],['complete','Tamamla'],['cancel','İptal et']]){
          if(command===r.status||(r.payment&&command==='cancel'))continue;
          item.append(control(label,()=>{if(confirm(label+' · '+r.name+'?'))refresh({command,id:r.id,previous:r.status,revision:r.moves?.length});}));
        }
      }
      if(r.history.length){
        const history=el('details',''),events=el('ol','');
        for(const event of r.history){
          const status=event.previous?labels[event.previous]+' → '+labels[event.status]:labels[event.status];
          const entry=el('li',status);
          entry.append(el('br',''),el('small',new Date(event.changed).toLocaleString('tr-TR')));
          events.append(entry);
        }
        history.append(el('summary','Durum geçmişi · '+r.history.length),events);
        item.append(history);
      }
      $('records').append(item);
    }
    if(!visible.length)$('records').append(el('p',counts.all?'Eşleşen kayıt yok. Filtreyi veya aramayı değiştir.':'Henüz talep yok. Yeni kayıtları görmek için Yenile düğmesine bas.'));
  }
  async function refresh(body,target=page){
    if($('panel').inert)return;
    clearTimeout(timer);
    const id=++revision;
    $('panel').inert=!!body;
    $('login').inert=true;
    if(body?.command==='revoke')forgetIssued();
    $('status').textContent='İşleniyor…';
    const session=key;
    try{
      const params=new URLSearchParams({page:target,filter:$('filter').value,sort:$('sort').value});
      if(body?.command==='upload')params.set('upload','1');
      const response=await fetch('/api/admin?'+params,{headers:{'X-Forma-Search':encodeURIComponent($('query').value),...authorization(),'Content-Type':'application/json'},method:body?'POST':'GET',body:body&&JSON.stringify(body)});
      const data=await response.json();if(session!==key||revision!==id)return;
      if(!response.ok){
        if(response.status===401&&!$('panel').hidden){key='';location.reload();return;}
        throw Error(data.error);
      }
      $('status').textContent='';
      $('sync').textContent='Güncellendi · '+new Date().toLocaleTimeString('tr-TR');
      $('ownerLogin').hidden=$('login').hidden=true;$('panel').hidden=false;
      $('sessions').hidden=$('security').hidden=!!key;
      $('administrators').hidden=!!key||data.user.role!=='owner';
      accessPanel(data);
      showNewsletter?.(data.subscribers,$,el,control,refresh);
      $('backupPanel').hidden=!data.localBackup&&!data.serverBackup;
      $('backupHeading').textContent=data.serverBackup?'Sunucu yedekleri':'Yerel site yedeği';
      $('backupLocation').textContent=data.serverBackup?'Sunucuda veritabanının yanındaki .yedekler klasörüne kaydedilir. 30 dosya sınırı vardır.':'Bu bilgisayarda yerel-veri/yedekler klasörüne kaydedilir.';
      $('createBackup').dataset.command=data.serverBackup?'server-backup':'local-backup';
      showDescriptions?.(data.descriptions,['description','product-create','product-archive','product-restore'].includes(body?.command)?body:null,refresh,data.media,mediaFields);
      mediaPanel(data.media,body?.command);
      showMaintenance?.(data.maintenance,body?.command==='maintenance'?body:null,refresh);
      showRecords?.(data.records,['record','record-schema','record-create'].includes(body?.command)?{...body,createdRecord:data.createdRecord}:null,refresh,data.media);
      pagePanel(data.sitePages,['page','page-create'].includes(body?.command)?body:null,data.media);
      $('vatSettings').hidden=!data.vat;
      if(data.vat){
        const form=$('vatForm'),status=$('vatStatus');
        const {revision,goodsRate,shippingRate,rates=[]}=data.vat;
        const products=$('vatProducts'),search=$('vatSearch');
        $('vatExceptions').hidden=!data.couponProducts.length;
        if(!form.dataset.revision||body?.command==='vat'){
          form.dataset.revision=String(revision);
          $('goodsRate').value=goodsRate??'';
          $('shippingRate').value=shippingRate??'';
          products.replaceChildren();search.value='';
          const previous=new Map(rates.map(row=>[row.id,row.rate]));
          for(const {id,name} of data.couponProducts){
            const label=el('label',name+' · '+id),input=el('input','');
            Object.assign(input,{type:'number',min:0,max:100,placeholder:'Genel',value:previous.get(id)??''});
            input.dataset.sku=id;
            label.append(input);products.append(label);
          }
          search.oninput=()=>{
            const key=search.value.trim().toLocaleLowerCase('tr');
            for(const label of products.children)label.hidden=!label.textContent.toLocaleLowerCase('tr').includes(key);
          };
        }
        status.textContent=goodsRate==null?'KDV dökümü kapalı.':'Ürün %'+goodsRate+' · Kargo %'+shippingRate;
        if(rates.length)status.textContent+=' · '+rates.length+' özel oran';
        if(Number(form.dataset.revision)!==revision)status.textContent+=' Ayar değişti. Sayfayı yenile.';
        form.onsubmit=e=>{
          e.preventDefault();
          const rate=id=>$(id).value===''?null:$(id).valueAsNumber;
          const rates=[];
          for(const input of products.querySelectorAll('input')){
            if(!input.validity.valid){
              $('vatExceptions').open=true;search.value='';search.oninput();
              input.reportValidity();return;
            }
            if(input.value!=='')rates.push({id:input.dataset.sku,rate:input.valueAsNumber});
          }
          const goodsRate=rate('goodsRate'),shippingRate=rate('shippingRate');
          if(goodsRate==null&&shippingRate==null&&rates.length){
            if(!confirm('KDV dökümü kapatılırken özel oranlar da kaldırılsın mı?'))return;
            rates.length=0;
          }
          refresh({command:'vat',id:'KDV',revision:Number(form.dataset.revision),goodsRate,shippingRate,rates});
        };
      }
      $('shippingSettings').hidden=!data.shipping;
      if(data.shipping){
        const form=$('shippingForm'),status=$('shippingStatus');
        const {revision,fee,threshold,regions=[]}=data.shipping;
        const zones=$('shippingZones');
        function appendRegion(item){
          const row=el('div','');
          row.className='shipping-region';
          const select=$('shippingProvince').cloneNode(true);
          select.removeAttribute('id');
          select.value=String(item.province);
          select.setAttribute('aria-label','Tarife ili');
          const amount=el('input',''),limit=el('input','');
          for(const [input,title,value] of [[amount,'İl ücreti (TL)',item.fee],[limit,'İl eşiği (TL)',item.threshold]]){
            input.inputMode='decimal';input.maxLength=10;input.value=format(value);
            const label=el('label',title);label.append(input);row.append(label);
          }
          const remove=control('Kaldır',()=>{row.remove();$('shippingProvince').focus();});
          row.prepend(select);row.append(remove);zones.append(row);
          return amount;
        }
        $('addRegion').onclick=()=>{
          const picker=$('shippingProvince');
          if(!picker.value){status.textContent='Önce bir il seç.';picker.focus();return;}
          if([...zones.querySelectorAll('select')].some(s=>s.value===picker.value)){
            status.textContent='Bu il için zaten bir tarife var.';picker.focus();return;
          }
          const amount=appendRegion({province:Number(picker.value),fee,threshold});
          picker.value='';amount.focus();amount.select();
          status.textContent='Tutarları düzenledikten sonra kargoyu kaydet.';
        };
        const format=n=>(n/100).toFixed(2).replace('.',',');
        if(!form.dataset.revision||body?.command==='shipping'){
          form.dataset.revision=String(revision);
          $('shippingFee').value=format(fee);
          $('shippingThreshold').value=format(threshold);
          zones.replaceChildren();
          regions.forEach(appendRegion);
        }
        status.textContent=fee?'Sipariş başına '+format(fee)+' TL'+(threshold?' · '+format(threshold)+' TL ve üzeri ücretsiz':''):'Kargo ücreti kapalı.';
        if(regions.length)status.textContent=(fee?status.textContent:'Genel tarife ücretsiz.')+' · '+regions.length+' il tarifesi';
        if(Number(form.dataset.revision)!==revision)status.textContent+=' Ayar değişti. Sayfayı yenile.';
        form.onsubmit=e=>{
          e.preventDefault();
          const parse=id=>{
            const match=/^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec((typeof id==='string'?$(id):id).value.trim());
            return match?Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')):NaN;
          };
          const fee=parse('shippingFee'),threshold=parse('shippingThreshold');
          if(!Number.isFinite(fee+threshold)){status.textContent='Tutarları 49,90 biçiminde gir.';return;}
          const regions=[...zones.children].map(row=>{
            const [amount,limit]=row.querySelectorAll('input');
            return {province:Number(row.querySelector('select').value),fee:parse(amount),threshold:parse(limit)};
          });
          if(regions.some(r=>!r.province||!Number.isFinite(r.fee+r.threshold)||!r.fee&&r.threshold)||
            new Set(regions.map(r=>r.province)).size!==regions.length){
            status.textContent='İlleri ve tutarları kontrol et. Ücretsiz il için iki tutarı da 0 gir.';return;
          }
          refresh({command:'shipping',id:'Kargo',revision:Number(form.dataset.revision),fee,threshold,regions});
        };
      }
      $('coupons').hidden=!data.coupons;
      if(data.coupons){
        const form=$('newCoupon');
        const targets=$('couponProducts'),limited=$('couponLimited');
        const catalog=JSON.stringify(data.couponProducts);
        if(targets.dataset.catalog!==catalog){
          targets.dataset.catalog=catalog;
          targets.replaceChildren();
          for(const item of data.couponProducts){
            const label=el('label',''),check=el('input','');
            check.type='checkbox';check.value=item.id;
            label.append(check,document.createTextNode(item.name+' · '+item.id));
            targets.append(label);
          }
          limited.disabled=!data.couponProducts.length;
          $('couponHelp').textContent=limited.disabled?'Ürün seçimi için kalıcı ürün kodu ve TL fiyatı gerekli.':'Alt sınır ve indirim yalnızca seçtiğin ürünlere uygulanır.';
        }
        if(body?.command==='coupon')form.reset();
        const search=$('couponSearch');
        search.oninput=()=>{
          const key=search.value.trim();
          let count=0;
          for(const row of targets.children){
            row.hidden=!row.textContent.toLocaleLowerCase('tr').includes(key.toLocaleLowerCase('tr'))&&
              !row.textContent.toLowerCase().includes(key.toLowerCase());
            if(row.firstChild.checked)count++;
          }
          $('couponCount').textContent=count+' ürün seçildi';
        };
        targets.onchange=search.oninput;
        limited.onchange=()=>{
          targets.hidden=search.hidden=$('couponCount').hidden=!limited.checked;
          if(limited.checked)search.oninput();
        };
        limited.onchange();
        form.onsubmit=e=>{
          e.preventDefault();
          const price=/^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec($('couponMinimum').value.trim()||'0');
          if(!price){$('status').textContent='Alt sınırı 250,50 biçiminde gir.';return;}
          const minimum=Number(price[1])*100+Number((price[2]||'').padEnd(2,'0'));
          const skus=limited.checked?[...targets.querySelectorAll('input:checked')].map(el=>el.value):undefined;
          if(skus&&(!skus.length||skus.length>100)){
            $('status').textContent='1 ile 100 arasında ürün seç.';search.focus();return;
          }
          refresh({command:'coupon',skus,id:$('couponCode').value.trim().toUpperCase(),percent:Number($('couponPercent').value),
            starts:$('couponStart').value,ends:$('couponEnd').value,minimum});
        };
        const list=$('couponList');
        if(list.dataset.state!==JSON.stringify(data.coupons)){
          list.dataset.state=JSON.stringify(data.coupons);
          list.replaceChildren();
          if(!data.coupons.length)list.append(el('p','Etkin indirim kodu yok.'));
          const date=n=>new Date(n).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
          for(const {code,percent,starts,ends,minimum,state,skus} of data.coupons){
            const row=el('div','');
            const label={active:'Etkin',scheduled:'Planlandı',expired:'Süresi doldu'}[state];
            row.append(el('strong',code+' · %'+percent),el('span',label));
            const terms=[];
            if(skus)terms.push('Ürün kodları · '+skus.join(', '));
            if(starts!=null)terms.push('Başlangıç '+date(starts));
            if(ends!=null)terms.push('Bitiş '+date(ends));
            if(minimum)terms.push('En az '+(minimum/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'}));
            if(terms.length)row.append(el('p',terms.join(' · ')));
            if(state!=='expired')row.append(control('Kodu kapat',()=>{
              if(confirm(code+' kalıcı olarak kapatılsın mı?'))refresh({command:'retire',id:code});
            }));
            list.append(row);
          }
        }
      }
      const writer=data.user.role==='content';
      if(data.posts&&mountBlog){
        if(data.user.path)$('blogNew').hidden=true;
        updateReviews=mountBlog(data.posts,authorization,writer);
        mountBlog=null;
      }
      if(data.reviews)updateReviews?.(data.reviews,data.posts);
      if(writer||data.user.role==='publisher'){
        $('numbers').hidden=$('requests').hidden=$('inventory').hidden=true;
        $('brand').textContent=data.brand||'';
        return;
      }
      const stockOnly=data.user.role==='inventory';
      const blogOnly=(data.posts||data.records)&&!data.modules.book&&!data.modules.orders&&!data.modules.inbox&&!data.modules.lodging&&!data.total;
      $('numbers').hidden=$('requests').hidden=stockOnly||!!blogOnly;
      if(stockOnly)$('inventory').open=true;
      else{page=data.page;overview(data);draw(data);}
      $('inventory').hidden=!data.stock.length;
      $('stockTitle').textContent='Stok hareketleri · '+data.stock.length+' ürün · '+data.stock.filter(r=>stockState(r)==='low').length+' azaldı · '+data.stock.filter(r=>!r.units).length+' tükendi';
      $('brand').textContent=data.brand||'';
      const snapshot=JSON.stringify(data.stock);
      if(snapshot===stockSnapshot&&body?.command!=='stock')return;
      stockSnapshot=snapshot;
      $('stock').replaceChildren();
      for(const row of data.stock){
        const card=el('article',''),input=el('input','');input.type='number';input.placeholder='± adet';input.ariaLabel=row.name+' stok farkı';
        card.dataset.state=stockState(row);
        card.dataset.search=(row.name+' '+row.sku).toLocaleLowerCase('tr');
        const state={ready:'Stokta',low:'Azaldı',empty:'Tükendi'}[card.dataset.state];
        card.append(el('strong',state+' · '+row.units+' adet'),el('h3',row.name),el('small',row.sku),el('br',''),input,
          control('Güncelle',()=>{
            if(input.value&&Number.isInteger(Number(input.value))&&confirm(row.sku+' → '+(row.units+Number(input.value))+' adet?'))
              refresh({command:'stock',id:row.sku,units:row.units,change:Number(input.value)});
          }));
        const limit=el('input',''),label=el('label','Uyarı sınırı');
        limit.type='number';limit.min='0';limit.max='9999999';limit.required=true;
        limit.value=row.threshold;
        limit.ariaLabel=row.name+' uyarı sınırı';
        label.append(el('br',''),limit);
        card.append(label,control('Sınırı kaydet',()=>{
          if(limit.reportValidity())refresh({command:'threshold',id:row.sku,threshold:limit.valueAsNumber,previous:row.threshold});
        }));
        $('stock').append(card);
      }
      filterStock();
      if(body?.command==='threshold')$('status').textContent='Uyarı sınırı kaydedildi.';
    }catch(err){
      if(id===revision){
        $('status').textContent=err instanceof TypeError?'Bağlantı kurulamadı. Yeniden dene.':err.message;
        if(body?.command==='maintenance')$('careStatus').textContent=$('status').textContent;
        if(['upload','remove-media'].includes(body?.command))$('mediaNotice').textContent=$('status').textContent;
        if(['description','product-create','product-archive','product-restore'].includes(body?.command))$('descriptionStatus').textContent=$('status').textContent;
        if(['record','record-schema','record-create'].includes(body?.command))$('recordNotice').textContent=$('status').textContent;
        if(['page','page-create'].includes(body?.command))$('pageNotice').textContent=$('status').textContent;
      }
    }
    finally{if(id===revision)$('panel').inert=$('login').inert=false;}
  }
  window.addEventListener('pagehide',()=>{forgetIssued();key='';});
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  $('login').onsubmit=e=>{e.preventDefault();key=$('pass').value.trim();$('pass').value='';refresh();};
  const authorization=()=>key?{Authorization:'Bearer '+key}:{};
  async function runBackup(command,id){
    const panel=$('backupPanel'),status=$('backupStatus'),list=$('backupFiles');
    if(panel.hidden||panel.inert)return;
    const session=key;
    const size=bytes=>(bytes/1048576).toLocaleString('tr-TR',{maximumFractionDigits:2})+' MiB';
    panel.inert=true;
    const creating=command.endsWith('-backup');
    status.textContent=creating?'Site veritabanı kopyalanıyor ve doğrulanıyor…':id?'Yedek doğrulanıyor…':'Yedek listesi alınıyor…';
    try{
      const response=await fetch('/api/admin',{method:'POST',headers:{...authorization(),'Content-Type':'application/json'},
        body:JSON.stringify({command,id})});
      const result=await response.json();
      if(session!==key||panel.hidden)return;
      if(!response.ok){status.textContent=result.error;return;}
      if(creating){
        list.replaceChildren();
        status.textContent='Doğrulandı · '+size(result.bytes)+' · '+(command==='local-backup'?'yerel-veri/yedekler/':'')+
          result.filename+(result.logged?'':' · İşlem geçmişine yazılamadı.');
        await refresh();
      }else if(result.verified)status.textContent='Bütünlük doğrulandı · '+result.filename;
      else{
        list.replaceChildren();
        for(const {filename,bytes,modified} of result.snapshots){
          const row=el('li',''),check=control('Doğrula',()=>runBackup('backup-check',filename));
          check.setAttribute('aria-label',filename+' dosyasını doğrula');
          row.append(el('strong',new Date(modified).toLocaleString('tr-TR')+' · '+size(bytes)),el('span',filename),check);
          list.append(row);
        }
        status.textContent=result.snapshots.length?'Listelenen yedek sayısı · '+result.snapshots.length:'Henüz bir yedek yok.';
      }
    }catch{status.textContent='Sonuç alınamadı. Tekrar denemeden önce yedekler klasörünü kontrol et.';}
    finally{panel.inert=false;}
  }
  $('createBackup').onclick=()=>runBackup($('createBackup').dataset.command);
  $('listBackups').onclick=()=>runBackup('backup-list');
  async function ownerAction(path,body){
    const result=await fetch('/api/owner/'+path,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),cache:'no-store'});
    if(result.status===429)throw Error('Çok fazla deneme yapıldı. Bir dakika bekle.');
    if(!result.ok)throw Error('İşlem tamamlanamadı. Giriş bilgilerini kontrol et.');
  }
  function submit(form,action){
    $(form).onsubmit=async e=>{
      e.preventDefault();
      const target=e.currentTarget;
      target.inert=true;
      try{await action();target.reset();}
      catch(error){$('status').textContent=error instanceof TypeError?'Sunucuya ulaşılamadı.':error.message;}
      finally{target.inert=false;}
    };
  }
  function forgetInvite(){
    $('inviteLink').value='';
    $('adminIssued').hidden=true;
  }
  let availablePosts=[];
  function postChoice(role,current){
    const label=el('label','Yazı erişimi'),select=el('select','');
    select.append(new Option('Tüm yazılar ve yeni yazı oluşturma',''));
    for(const path of availablePosts)select.append(new Option(path,path));
    if(current&&availablePosts.includes(current))select.value=current;
    const sync=()=>{label.hidden=!['content','publisher'].includes(role.value);};
    role.oninput=sync;
    sync();
    label.append(select);
    return {label,select};
  }
  async function administrators(body){
    const box=$('administrators'),notice=$('adminNotice'),list=$('adminList');
    if(box.hidden||box.inert||key)return;
    box.inert=true;
    forgetInvite();
    notice.textContent='Hesaplar güncelleniyor…';
    try{
      const response=await fetch('/api/owner/administrators',{method:body?'POST':'GET',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
      const data=await response.json();
      if(!response.ok)throw Error(data.error);
      if(data.posts)availablePosts=data.posts;
      if(data.posts&&availablePosts.length){
        $('inviteScope')?.remove();
        const {label}=postChoice($('inviteRole'));
        label.id='inviteScope';
        $('inviteRole').parentElement.after(label);
      }
      const states={active:'Etkin',pending:'Parola bekleniyor',disabled:'Erişim kapalı'};
      list.replaceChildren();
      for(const member of data.members){
        const item=el('li','');
        item.append(el('strong',member.name+' · '+member.id.slice(0,8)),el('div',member.email),el('p',roles[member.role]+' · '+states[member.state]));
        if(member.path)item.append(el('p','Yazı · '+member.path));
        const choices=Array.from($('inviteRole').options).filter(option=>option.value&&(option.value!==member.role||['content','publisher'].includes(option.value)));
        if(choices.length){
          const change=el('details',''),label=el('label','Yeni rol'),select=el('select','');
          select.append(new Option('Rol seç',''));
          for(const option of choices)select.append(new Option(option.text,option.value));
          const article=postChoice(select,member.path);
          const selectedPath=()=>['content','publisher'].includes(select.value)?article.select.value:null;
          const apply=control('Rolü değiştir ve davet et',()=>{
            if(!select.value)return;
            if(confirm(member.name+' · '+roles[member.role]+' → '+roles[select.value]+(['content','publisher'].includes(select.value)?' · '+(selectedPath()||'Tüm yazılar'):'')+'. Oturumlar ve önceki bağlantı iptal edilecek. Yeni davet oluşturulsun mu?'))
              administrators({action:'reassign',id:member.id,role:select.value,previous:member.role,state:member.state,path:selectedPath(),previousPath:member.path});
          });
          apply.disabled=true;
          select.onchange=article.select.onchange=()=>{apply.disabled=!select.value||select.value===member.role&&(selectedPath()||null)===member.path;};
          label.append(select);
          change.append(el('summary','Rolü değiştir'),label,article.label,apply);
          item.append(change);
        }
        item.append(control(member.state==='disabled'?'Yeniden davet et':'Yeni bağlantı oluştur',()=>{
          if(confirm(member.name+' için yeni bağlantı oluşturulsun mu? Eski bağlantı ve mevcut oturumları kapanacak.'))
            administrators({action:'renew',id:member.id});
        }));
        if(member.state!=='disabled')item.append(control('Erişimi kapat',()=>{
          if(confirm(member.name+' için tüm oturumlar ve davet bağlantısı iptal edilsin mi?'))
            administrators({action:'disable',id:member.id});
        }));
        list.append(item);
      }
      notice.textContent=data.members.length?data.members.length+' davetli hesap':'Davetli hesap yok.';
      if(data.invitation&&box.open){
        $('inviteAdmin').reset();
        if($('inviteScope'))$('inviteScope').hidden=true;
        $('inviteLink').value=data.invitation;
        $('adminIssued').hidden=false;
        notice.textContent='Bağlantı hazır. E-posta gönderilmedi.';
      }
    }catch(error){
      notice.textContent=error instanceof TypeError?'Sunucuya ulaşılamadı.':error.message;
    }finally{box.inert=false;}
  }
  $('inviteAdmin').onsubmit=e=>{
    e.preventDefault();
    administrators({action:'invite',role:$('inviteRole').value,path:['content','publisher'].includes($('inviteRole').value)?$('inviteScope')?.querySelector('select').value:null,name:$('adminName').value,email:$('adminEmail').value});
  };
  $('administrators').ontoggle=()=>{if($('administrators').open)administrators();else forgetInvite();};
  $('adminRefresh').onclick=()=>administrators();
  $('inviteHide').onclick=forgetInvite;
  window.addEventListener('pagehide',forgetInvite);
  async function loadSessions(id){
    if($('sessionList').inert||key)return;
    const list=$('sessionList'),notice=$('sessionNotice');
    list.inert=$('sessionRefresh').disabled=true;
    notice.textContent='Oturumlar kontrol ediliyor…';
    try{
      if(id)await ownerAction('sessions',{id});
      const response=await fetch('/api/owner/sessions',{cache:'no-store'});
      if(response.status===401){location.reload();return;}
      if(!response.ok)throw Error();
      const rows=await response.json();
      list.replaceChildren();
      const time=value=>new Date(value).toLocaleString('tr-TR');
      for(const row of rows){
        const item=el('li','');
        item.append(el('strong',row.browser+(row.current?' · Bu oturum':'')),
          el('div','Giriş · '+time(row.created)),el('div','Bitiş · '+time(row.expires)));
        if(!row.current)item.append(control('Oturumu kapat',()=>{
          if(confirm(row.browser+' · '+time(row.created)+' oturumu kapatılsın mı?'))loadSessions(row.id);
        }));
        list.append(item);
      }
      notice.textContent=(id?'Oturum kapatıldı. ':'')+rows.length+' etkin oturum';
    }catch{
      list.replaceChildren();
      notice.textContent='Oturum bilgisi alınamadı. Listeyi yenile.';
    }finally{list.inert=$('sessionRefresh').disabled=false;}
  }
  $('sessions').ontoggle=()=>{if($('sessions').open)loadSessions();};
  $('sessionRefresh').onclick=()=>loadSessions();
  submit('ownerLogin',async()=>{
    await ownerAction('sign-in/email',{email:$('ownerEmail').value.trim(),password:$('ownerPassword').value});
    key='';
    await refresh();
  });
  submit('ownerChange',async()=>{
    await ownerAction('change-password',{currentPassword:$('oldPassword').value,newPassword:$('newPassword').value,revokeOtherSessions:true});
    $('status').textContent='Parola değiştirildi. Diğer oturumlar kapatıldı.';
    $('security').open=false;
    if($('sessions').open)await loadSessions();
  });
  $('reload').onclick=()=>refresh();
  $('logout').onclick=async()=>{
    try{
      if(!key)await ownerAction('sign-out',{});
      key='';location.reload();
    }catch{$('status').textContent='Oturum kapatılamadı. Bağlantıyı kontrol edip yeniden dene.';}
  };
  async function sessionCheck(){
    try{
      const state=await (await fetch('/api/owner',{cache:'no-store'})).json();
      if(!state.enabled||key)return;
      $('ownerLogin').hidden=false;
      $('keyLabel').textContent='Görevli anahtarı';
      if(state.active)await refresh();
    }catch{$('status').textContent='Oturum kontrol edilemedi. Sayfayı yenile.';}
  }
  const fragment=new URLSearchParams(location.hash.slice(1));
  const invited=fragment.has('davet');
  let resetToken=fragment.get(invited?'davet':'yenile');
  if(resetToken){
    history.replaceState(null,'',location.pathname);
    $('login').hidden=true;
    if(invited){
      $('resetOwner').querySelector('h2').textContent='Panel parolası belirle';
      $('resetOwner').querySelector('p').textContent='Kendi parolanı oluştur. Ardından davet edildiğin e-posta adresiyle giriş yap.';
    }
    $('resetOwner').hidden=false;
    $('resetPassword').focus();
  }else sessionCheck();
  submit('resetOwner',async()=>{
    const newPassword=$('resetPassword').value;
    if(newPassword!==$('resetConfirm').value)throw Error('Parolalar uyuşmuyor.');
    try{await ownerAction('reset-password',{token:resetToken,newPassword});}
    catch{throw Error('Parola yenilenemedi. Bağlantının süresini ve sunucuya erişimi kontrol et.');}
    resetToken=null;
    $('resetOwner').hidden=true;
    $('login').hidden=false;
    $('status').textContent=invited?'Panel parolası kaydedildi. Giriş yapabilirsin.':'Parola yenilendi. Hesabın tüm oturumları kapatıldı.';
    await sessionCheck();
    $('ownerEmail').focus();
  });

  $('query').oninput=()=>{
    revision++;clearTimeout(timer);
    timer=setTimeout(()=>refresh(null,1),220);
  };
  $('filter').onchange=$('sort').onchange=()=>refresh(null,1);
  $('prev').onclick=()=>refresh(null,page-1);
  $('next').onclick=()=>refresh(null,page+1);
}
const operatorHTML=`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>İşletme paneli</title><style>
*{box-sizing:border-box}
body{margin:auto;max-width:1232px;padding:clamp(16px,4vw,48px);color:#162c32;background:#f2f5f4;font:15px/1.55 system-ui;overflow-wrap:anywhere}
button,input,select{font:inherit;color:inherit;background:white;border:1px solid #b6c5c5;border-radius:7px;padding:10px 14px;max-width:100%;min-width:0}
button,summary{cursor:pointer;font-weight:600}
#panel>details>summary{min-height:44px;padding-block:10px;overflow-wrap:anywhere}
#panel summary:focus-visible{outline:3px solid #07594e;outline-offset:3px}
button:hover{background:#e2f4ee}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #007d73;outline-offset:3px}
form button,article button:first-of-type{background:#106458;color:white;border-color:transparent}
form button:hover,article button:first-of-type:hover{background:#08463f}
article,#resetOwner,#login,#ownerLogin,#inventory{background:white;padding:22px;border:1px solid #d6e0df;border-radius:10px}
article{min-width:0}article details{border-top:1px solid #d6e0df;padding-top:12px;margin-top:16px}
article summary{color:#106458;font-size:14px}article ol{padding-left:22px}article li+li{margin-top:8px}article :is(input,button){margin:8px 6px 0 0}
h1,h2,h3,p{margin:0 0 12px}h1{font-size:clamp(26px,4vw,38px);letter-spacing:-.04em}
h3{font-size:21px;letter-spacing:-.02em;margin:10px 0 4px}
header>strong{color:#106458;font-size:14px;letter-spacing:.04em}
#resetOwner,#ownerLogin,#login,#ownerChange{max-width:440px;margin:24px 0}#security,#sessions{margin-bottom:18px}
#adminList,#sessionList{padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:12px}
#adminList li,#sessionList li{padding:16px;background:white;border:1px solid #c8d6d3;border-radius:8px}
#sessionNotice,#sessionList button,#adminList button,#adminNotice{margin-top:10px}
#administrators{margin-bottom:24px}
#administrators summary{color:#106458;margin-bottom:14px}
#adminIssued{padding:14px;background:#fff6dd;margin-bottom:14px}
#adminIssued input{width:100%;margin:8px 0}
#adminList button{margin-right:6px}
#adminList select{display:block;width:100%;margin-top:6px}
#adminList details{margin-top:14px}
#inviteAdmin{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));align-items:end;gap:10px}
#inviteAdmin select,form input,form button{width:100%;margin-top:10px}
#pagination{margin-top:12px}#position{margin:0 12px}button:disabled{cursor:default;opacity:.6}
#actions,.tools,#numbers{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
#actions{margin:12px 0 28px}#actions span{margin-right:auto}#numbers{margin-bottom:24px;align-items:stretch}
#numbers button{flex:1 1 126px;text-align:left;background:#fff;border:1px solid #c8d6d3;padding:16px}
#numbers button[aria-pressed=true]{background:#153d3d;color:white;border-color:#153d3d}
#numbers button:hover{box-shadow:inset 0 0 0 2px #2c897b}
#numbers b{display:block;font-size:28px;font-variant-numeric:tabular-nums}
.move-booking{border-block:1px solid #d6e0df;padding:12px 0;margin:12px 0}
.move-booking label{display:grid;gap:4px;margin-top:10px;font-weight:600}
.move-booking :is(input,select){width:100%}
.move-booking button:disabled{opacity:.55;cursor:default}
#stock strong{color:#106458;font-size:14px}
#stock [data-state=low] strong{color:#904900}
#stock [data-state=empty] strong{color:#aa2828}
#stock label:before{display:block;content:"";border-top:1px solid #d6e0df;margin:16px 0 10px}
#stock article{overflow-wrap:anywhere}
#vatProducts{max-height:260px;overflow:auto;margin-block:12px}
#vatProducts label:not([hidden]){display:grid;grid-template-columns:1fr 96px;align-items:center;gap:10px;overflow-wrap:anywhere;padding:6px 0;border-bottom:1px solid #d6e0df}
#vatProducts input,#vatSearch{width:100%;min-width:0;box-sizing:border-box}
#regionalShipping{min-width:0;border:1px solid #ccd9d4;padding:14px;margin:14px 0}
#regionalShipping :is(input,select){box-sizing:border-box;display:block;max-width:100%;width:100%;margin:4px 0 0}
#regionalShipping label{min-width:0}
.shipping-region{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));align-items:end;gap:10px;border-top:1px solid #ccd9d4;padding:12px 0}
#coupons{padding:16px 0;margin-bottom:18px}
#coupons summary{color:#0c574e}
#newCoupon{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));align-items:end;gap:14px;margin:18px 0}
#newCoupon input{display:block;width:100%;min-width:0;margin:6px 0 0}
#newCoupon label{min-width:0}
#newCoupon .coupon-targets{grid-column:1/-1;min-width:0}
#newCoupon .coupon-targets label:not([hidden]){display:flex;align-items:center;gap:10px;min-height:44px;overflow-wrap:anywhere}
#newCoupon .coupon-targets input[type=checkbox]{width:18px;height:18px;margin:0;flex:none}
#newCoupon #couponSearch[hidden]{display:none}
#couponCount{display:block;margin-block:8px}
#couponCount[hidden]{display:none}
#couponProducts{max-height:210px;overflow:auto}
#couponHelp{margin:0;color:inherit}
#couponList>div{padding:14px 0;border-top:1px solid #cedbd8;overflow-wrap:anywhere}
#couponList span{margin-left:12px;color:#106458;font-weight:600}
#inventory>p{margin-top:14px;color:#506264}
[hidden]{display:none!important}
#backupPanel p,#mediaPanel p{margin:12px 0}
#backupFiles{padding:0;list-style:none;max-height:55vh;overflow:auto}
#backupFiles li{padding:14px 4px;display:flex;align-items:center;flex-wrap:wrap;gap:12px;overflow-wrap:anywhere;border-top:1px solid #c8d6d3}
#backupFiles span{flex:1 1 22em;color:#34514b}
#backupFiles button,#listBackups{background:#eaf4f2;color:#07594e}
#backupPanel button{margin:4px 0}
#backupPanel summary,#backupStatus{color:#07594e;font-weight:600;overflow-wrap:anywhere}
#mediaPanel summary,#mediaNotice,#mediaUsage{color:#07594e;font-weight:600}
#mediaForm{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:14px;align-items:end}
#mediaPanel label{min-width:0;font-weight:600}
#mediaPanel input{width:100%;min-width:0;margin-top:6px}
#mediaPanel .file-pick{position:relative;display:block;margin-top:6px;overflow:hidden;background:#edf4f2;color:#07594e;border-radius:6px;border:1px solid #859b97;padding:12px;white-space:nowrap;text-overflow:ellipsis}
#mediaPanel .file-pick:focus-within{outline:3px solid #007d73;outline-offset:3px}
#mediaPanel #mediaFile{position:absolute;inset:0;opacity:0;cursor:pointer;margin:0;height:100%}
#mediaList{padding:0;max-height:410px;overflow:auto}
#mediaList li{display:flex;align-items:center;gap:12px;border-top:1px solid #c8d6d3;padding:12px 0}
#mediaList img{width:68px;height:68px;object-fit:contain;background:#f3f6f5}
#mediaList strong{flex:1;overflow-wrap:anywhere}
#mediaList small{display:block;font-weight:400}
#mediaList button{color:#8c322a;background:#fff1ed}
#descriptionPanel label{display:block;min-width:0;font-weight:600;margin:12px 0}
#descriptionPanel :is(select,input,textarea){display:block;width:100%;margin-top:6px;font:inherit;font-weight:400}
#descriptionPanel #priceLabel{grid-column:1/-1}
#priceLabel small{display:block;font-weight:400;margin-top:6px}
#descriptionPanel #productPrice{max-width:240px}
#descriptionPanel textarea{border:1px solid #859b97;border-radius:6px;resize:vertical;padding:10px}
#descriptionPanel summary,#descriptionStatus{color:#07594e;font-weight:600}
#descriptionPanel p{margin:10px 0}
#descriptionPanel button[type=button]{background:#edf4f2;color:#07594e}
#descriptionForm{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:10px}
#backupPanel,#descriptionPanel,#mediaPanel,#sitePages{background:#fff;border:1px solid #c8d6d3;border-radius:10px;padding:18px;margin:18px 0}
#sitePages summary,#pageLink,#pageNotice{color:#07594e;font-weight:600}
#newPage{padding:14px 0;border-bottom:1px solid #c8d6d3}
#sitePages #extraBody{grid-column:1/-1}
#sitePages #draftPage{color:#07594e;background:#edf4f2}
#sitePages label{display:block;font-weight:600;margin:14px 0}
#sitePages :is(input:not([type=checkbox]),textarea,select){width:100%;display:block;margin-top:6px;font:inherit;font-weight:400}
#sitePages textarea{padding:12px;border:1px solid #859b97;border-radius:6px;resize:vertical}
#sitePages fieldset{border:0;border-top:1px solid #c8d6d3;min-width:0;padding:8px 0}
#sitePages legend{padding-right:12px;font-weight:700}
#sitePages .page-tools{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}
#sitePages .page-tools button{width:auto;margin:0}
#sitePages #menuVisible{width:20px;height:20px;vertical-align:middle;margin:0 6px 0 0;accent-color:#07594e}
#sitePages small{display:block}
#productVisuals{grid-column:1/-1;min-width:0;margin:8px 0;padding:0;border:0;border-top:1px solid #c8d6d3;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px}
#productVisuals legend{font-weight:700;padding-right:12px}
#productVisuals img,#coverSettings img{display:block;width:100%;height:160px;object-fit:contain;background:#f3f6f5;margin-top:10px;border-radius:6px}
#coverSettings #altField{grid-column:1/-1}
#coverSettings small{margin-top:6px;font-weight:400}
@media(min-width:760px){
  #sitePages #menuSettings{display:grid;grid-template-columns:minmax(0,1fr) 100px auto;gap:0 20px;align-items:center}
  #menuSettings small{grid-column:1/-1}
  #pageSettings,#pageSettings fieldset{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:20px}
  #pageSettings fieldset,#pageSettings .page-tools,#pageNotice{grid-column:1/-1}
}
#sitePages button[type=button]{background:#edf4f2;color:#07594e}
#sitePages :focus-visible{outline:3px solid #007d73;outline-offset:3px}
#events{padding-inline-start:22px;max-height:46vh;overflow:auto}
#events li{padding:10px 0;border-bottom:1px solid #c8d6d3}
#activity summary{color:#106458;margin-bottom:14px}
#access{margin-bottom:22px;border-block:1px solid #c8d6d3;padding:15px 0}
#access summary{color:#106458}
#access p{margin-top:10px}
#access form,#grants{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px;align-items:end}
#access select,#issued input{display:block;width:100%;margin-top:10px}
#grants{margin-top:14px}
#issued{padding:16px;background:#fff6dd;margin-top:14px}
#issued button{margin-top:10px}
#inventory{margin-bottom:30px;padding:16px}#inventory>summary{color:#0c574e}
.return-panel{padding:16px;border-left:3px solid #106458;background:#f2f6f5;margin-block:14px;overflow-wrap:anywhere}
.return-panel strong,.return-panel label{display:block;margin:14px 0 6px}
.return-panel strong:first-child{margin-top:0}
.return-panel input{display:block;width:100%;margin:6px 0 12px}
#records,#stock{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(315px,100%),1fr));gap:16px;margin-block:16px}
.tools h2{margin:0 auto 0 0}.tools input{flex:0 1 300px}
small,#status,#actions span{color:#506264}article>small:first-child{font-weight:600;color:#106458}
p{white-space:pre-line}input[type=number]{max-width:114px}
@media(max-width:620px){.tools>*{width:100%;flex-basis:100%!important}#actions{margin-bottom:16px}#actions button{padding-inline:10px}
#actions span{font-size:13px}article{padding:16px}#numbers{margin-bottom:16px;gap:6px}
#numbers button{padding:9px;font-size:14px;display:flex;justify-content:space-between;align-items:center}
#numbers b{font-size:18px}#inventory{margin-bottom:20px}}
</style>
<header><strong id="brand"></strong><h1>İşletme paneli</h1><p id="status" role="status"></p></header>
<form id="resetOwner" hidden method="post"><h2>Site sahibi parolasını yenile</h2>
<p>Yeni parola kaydedildiğinde tüm site sahibi oturumları kapatılır.</p>
<label>Yeni parola · en az 12 karakter<input id="resetPassword" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></label>
<label>Yeni parolayı yinele<input id="resetConfirm" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></label>
<button>Yeni parolayı kaydet</button><p><a href="/panel.html">Girişe dön</a></p></form>
<form id="ownerLogin" hidden method="post"><h2>Panel hesabıyla giriş</h2>
<label>E-posta<input id="ownerEmail" type="email" required autocomplete="username"></label>
<label>Parola<input id="ownerPassword" type="password" required autocomplete="current-password"></label>
<button>Oturum aç</button>
<details><summary>Parolamı unuttum</summary>
<p>Davet edildiysen site sahibinden yeni bağlantı iste. Site sahibiysen site çalışırken sunucuda paket klasöründe yeni bir terminal aç. <code>node baslat.mjs --parola-yenile</code> komutunu çalıştır. Bağlantıyı aynı bilgisayarda 15 dakika içinde aç ve kimseyle paylaşma.</p></details></form>
<form id="login" method="post"><label><span id="keyLabel">Yönetim anahtarı</span><input id="pass" type="password" autocomplete="off" required></label><button>Giriş yap</button></form>
<main hidden id="panel"><div id="actions"><span id="sync"></span><button id="reload">Yenile</button><button id="logout">Çıkış</button></div>
<p id="identity"></p>
<details id="administrators" hidden><summary>Yönetici hesapları</summary>
<p>Yöneticiler müşteri bilgilerine erişebilir, işletme kayıtlarını düzenleyebilir ve yazı yayımlayabilir. Hesaplar ve görevli anahtarları yalnızca site sahibince yönetilir.</p>
<form id="inviteAdmin" method="post">
<label>Ad soyad<input id="adminName" required maxlength="80" autocomplete="off"></label>
<label>E-posta adresi<input id="adminEmail" type="email" maxlength="254" required autocomplete="off"></label>
<button>Davet bağlantısı oluştur</button></form>
<p id="adminNotice" role="status"></p>
<div id="adminIssued" hidden>
<label>Tek kullanımlık bağlantı<input readonly id="inviteLink" autocomplete="off"></label>
<p>15 dakika geçerlidir. Yalnızca ilgili kişiye güvenli bir kanalla ilet. Yerel adresler aynı bilgisayarda açılır.</p>
<button id="inviteHide">Bağlantıyı gizle</button></div>
<button id="adminRefresh">Hesapları yenile</button>
<ul id="adminList"></ul></details>
<details id="sessions" hidden><summary>Etkin oturumlar</summary>
<p id="sessionNotice" role="status"></p><button id="sessionRefresh">Oturumları yenile</button>
<ul id="sessionList"></ul></details>
<details id="security" hidden><summary>Parola değiştir</summary>
<form id="ownerChange" method="post"><label>Mevcut parola<input id="oldPassword" type="password" required autocomplete="current-password"></label>
<label>Yeni parola · en az 12 karakter<input id="newPassword" type="password" required autocomplete="new-password" minlength="12" maxlength="128"></label>
<button>Parolayı değiştir ve diğer oturumları kapat</button></form></details>
<details id="backupPanel" hidden><summary id="backupHeading">Yerel site yedeği</summary>
<p>İşletme kayıtları, müşteri verileri, panel değişiklikleri ve yüklenen görseller yedeklenir. <span id="backupLocation"></span></p>
<p>Site paketini ve yönetici ayarlarını ayrıca sakla. Yedekler kişisel veriler içerebilir. Yayımlama veya paylaşma.</p>
<button id="createBackup" type="button">Yedek oluştur</button>
<button id="listBackups" type="button">Son 30 yedeği listele</button>
<p id="backupStatus" role="status"></p><ul id="backupFiles"></ul></details>
<details id="mediaPanel" hidden><summary>Medya kütüphanesi</summary>
<p id="mediaUsage"></p>
<p>Yüklenen görseller bağlantıyla herkese açılır. Kişisel belge yükleme. JPEG, PNG, WebP ve tarayıcının desteklediği AVIF dosyalarını seçebilirsin. En fazla 12 MiB.</p>
<form id="mediaForm">
<label>Görsel adı<input id="mediaName" maxlength="80" required></label>
<label>Görsel dosyası<span class="file-pick"><span id="mediaFileLabel">Dosya seç</span><input aria-label="Görsel dosyası" type="file" id="mediaFile" required accept="image/jpeg,image/png,image/webp,image/avif"></span></label>
<button>Görseli yükle</button></form>
<p id="mediaNotice" role="status"></p>
<label>Yüklemelerde ara<input id="mediaSearch" type="search"></label>
<ul id="mediaList"></ul></details>
<details id="sitePages" hidden><summary>Sayfalar ve menü</summary>
<details id="newPage"><summary>Yeni sayfa ekle</summary>
<form id="createPage"><label>Yeni sayfanın adı<input id="newPageName" maxlength="80" required></label>
<label>Sabit adres<input id="newPageSlug" maxlength="60" placeholder="teslimat" required pattern="[a-z0-9]+(-[a-z0-9]+)*"></label>
<small>Örnek adres /sayfa.teslimat.html. Küçük Latin harfi, rakam ve kısa çizgi kullan. Adres sonradan değişmez.</small>
<button type="submit">Taslak oluştur</button></form></details>
<label>Sayfa seç<select id="pagePath"></select></label>
<a id="pageLink" target="_blank" rel="noopener">Yayındaki sayfayı aç (yeni sekme)</a>
<form id="pageSettings">
<label>Kapak başlığı<input id="pageHeading" maxlength="180"></label>
<label>Kapak açıklaması<textarea rows="3" id="pageIntro" maxlength="1200"></textarea></label>
<label hidden id="extraBody">Sayfa içeriği<textarea id="pageBody" rows="7" maxlength="4000"></textarea>
<small>Paragrafları boş satırla ayır. En fazla 4000 karakter.</small></label>
<fieldset id="coverSettings" hidden><legend>Kapak görselleri</legend>
<label>Ana kapak<select id="pageCover"></select><img hidden id="pagePreview" alt="Ana kapak önizlemesi"></label>
<label>Telefon kapağı<select id="pageMobile"></select><img hidden id="pageMobilePreview" alt="Telefon kapağı önizlemesi"></label>
<label id="altField">Alternatif metin<input id="pageAlt" maxlength="300"><small>İki kapak için ortak açıklama. Dekoratif görsellerde boş bırak.</small></label>
</fieldset>
<fieldset><legend>Arama ve paylaşım</legend>
<label>Sekme ve paylaşım başlığı<input id="pageTitle" maxlength="180" required></label>
<label>Arama ve paylaşım açıklaması<textarea rows="3" id="pageDescription" maxlength="500"></textarea></label></fieldset>
<fieldset id="menuSettings"><legend>Ana menü</legend>
<label>Menü adı<input id="menuLabel" required maxlength="80"></label>
<label>Sıra<input id="menuRank" required type="number" min="1" max="999"></label>
<label><input type="checkbox" id="menuVisible"> Menüde göster</label>
<small>Gizlenen sayfa bağlantıyla açılabilir. Eşit sıralarda paket sırası korunur.</small>
</fieldset>
<fieldset hidden disabled id="pageSchedule"><legend>Zamanlı yayın</legend>
<label>Yerel yayın zamanı<input type="datetime-local" id="pageTime"></label>
<button id="planPage" type="submit">Yayını zamanla</button>
<small>Cihazının saat dilimi kullanılır. Sayfa, seçilen andan itibaren ziyaretçilere açılır.</small></fieldset>
<div class="page-tools"><button type="submit">Değişiklikleri yayımla</button>
<button id="draftPage" hidden type="submit">Taslağı kaydet</button>
<button type="button" id="pageReload">Güncel ayarları yükle</button>
<button type="button" id="pageReset">Paket ayarlarına dön</button></div>
<p id="pageNotice" role="status"></p></form></details>
<details id="access" hidden><summary>Görevli erişimleri</summary>
<p><span id="operationsScope">İşletme görevlisi müşteri bilgilerini görebilir ve etkin hizmetlerdeki tüm kayıtları yönetebilir.</span> <span id="stockScope">Stok görevlisi yalnızca ürün miktarları ve uyarı sınırlarıyla çalışır.</span> Anahtarlar 30 gün geçerlidir.</p>
<form id="grantForm"><label>Görevli adı<input id="staffName" required maxlength="80" autocomplete="off"></label>
<label>Görevli rolü<select id="staffRole"><option id="inventoryRole" value="inventory">Stok görevlisi</option><option id="operationsRole" value="operations">İşletme görevlisi</option></select></label>
<button>Anahtar oluştur</button></form>
<div id="issued" hidden><p role="status">Bu anahtar yalnızca şimdi gösterilir. Güvenli şekilde iletip kapat.</p>
<label>Yeni görevli anahtarı<input id="issuedKey" readonly autocomplete="off"></label><button id="dismissKey">Anahtarı gizle</button></div>
<div id="grants"></div></details>
<details id="activity" hidden><summary>Panel işlem geçmişi</summary>
<p>Son 50 başarılı değişiklik gösterilir. Görevli adının yanındaki kısa kod erişim kaydını belirtir.</p><ol id="events"></ol></details>
<nav id="numbers" aria-label="Talep özeti"></nav>
<details id="vatSettings" hidden><summary>KDV dökümü</summary>
<p>Fiyatlar KDV dahil olmalı. Özel oranı olmayan ürünlere genel oran uygulanır. Kargo oranını ayrıca gir. Dökümü kapatmak için iki alanı da boş bırak.</p>
<details id="vatExceptions" hidden><summary>Ürüne özel KDV oranları</summary>
<p>Kalıcı kodu olan en fazla 100 ürüne ayrı oran (%) verebilirsin. Genel orana dönmek için alanı boşaltıp KDV ayarını kaydet.</p>
<label>Ürün ara<input type="search" id="vatSearch" placeholder="Ad veya ürün kodu"></label>
<div id="vatProducts"></div></details>
<form class="tools" id="vatForm"><label>Ürün KDV oranı (%)<input id="goodsRate" type="number" min="0" max="100"></label>
<label>Kargo KDV oranı (%)<input id="shippingRate" type="number" min="0" max="100"></label>
<button>KDV ayarını kaydet</button></form><p id="vatStatus" role="status"></p></details>
<details id="shippingSettings" hidden><summary>Kargo ücreti</summary>
<p>Ücret sipariş başına alınır. Ücretsiz kargo eşiği indirimden sonra hesaplanır. Ücreti kapatmak için iki alana da 0 yaz.</p>
<fieldset id="regionalShipping"><legend>İl tarifeleri</legend>
<p>Seçmediğin illerde genel ücret geçerlidir. İl tarifesi eklediğinde müşteri teslimat ilini seçer. Ücretsiz bir il için ücret ve eşiği 0 gir.</p>
<div class="tools"><label>İl seç<select id="shippingProvince"><option value="">İl seç</option>${provinceOptions()}</select></label><button type="button" id="addRegion">İl ekle</button></div>
<div id="shippingZones"></div></fieldset>
<form class="tools" id="shippingForm"><label>Sabit ücret (TL)<input id="shippingFee" inputmode="decimal" required maxlength="10"></label>
<label>Ücretsiz kargo eşiği (TL, 0 ile kapalı)<input id="shippingThreshold" inputmode="decimal" required maxlength="10"></label>
<button>Kargoyu kaydet</button></form><p id="shippingStatus" role="status"></p></details>
<details id="coupons" hidden><summary>İndirim kodları</summary>
<p>Tarihler Türkiye saatine göredir. Boş bırakırsan kod hemen başlar ve sen kapatana kadar geçerlidir. Alt sınır indirim ve kargo öncesi ürün toplamına uygulanır.</p>
<form class="tools" id="newCoupon"><label>Kod<input required id="couponCode" minlength="3" maxlength="24" pattern="[A-Za-z0-9_\\-]{3,24}" placeholder="BAHAR15"></label>
<label>İndirim yüzdesi<input required id="couponPercent" type="number" min="1" max="99"></label>
<label>Başlangıç (isteğe bağlı)<input type="datetime-local" id="couponStart"></label>
<label>Bitiş (isteğe bağlı)<input type="datetime-local" id="couponEnd"></label>
<label>Alt sınır (TL, isteğe bağlı)<input inputmode="decimal" id="couponMinimum" maxlength="10" placeholder="0,00"></label>
<div class="coupon-targets"><label><input type="checkbox" id="couponLimited" aria-describedby="couponHelp">Yalnızca seçili ürünler</label>
<p id="couponHelp"></p><input type="search" id="couponSearch" placeholder="Ürün adı veya kodu" aria-label="Kampanya ürünü ara" hidden>
<span id="couponCount" role="status" hidden></span><div id="couponProducts" role="group" aria-label="Kampanya ürünleri" hidden></div></div>
<button>Kod oluştur</button></form>
<div id="couponList"></div></details>
<details id="inventory"><summary id="stockTitle">Stok hareketleri</summary><p>Stok, belirlediğin sınıra veya altına düştüğünde burada uyarı görünür. 0 yalnızca tükenenleri işaretler.</p>
<div class="tools"><input id="stockSearch" type="search" placeholder="Ürün veya stok kodu" aria-label="Stokta ara">
<select id="stockFilter" aria-label="Stok durumu"><option value="all">Tüm ürünler</option><option value="low">Azalanlar</option><option value="empty">Tükenenler</option><option value="ready">Stokta yeterli</option></select>
<span id="stockCount" role="status"></span></div><div id="stock"></div></details>
<section id="requests"><div class="tools"><h2 id="count" aria-live="polite">Talepler</h2><input type="search" id="query" maxlength="254" placeholder="Ad, e-posta veya takip kodu" aria-label="Ara">
<select id="filter" aria-label="Filtre"></select>
<select id="sort" aria-label="Sıralama"><option value="newest">Önce en yeni</option><option value="oldest">Önce en eski</option></select></div>
<nav id="pagination" hidden aria-label="Sayfalar"><button id="prev">Önceki</button> <span id="position" aria-live="polite"></span> <button id="next">Sonraki</button></nav>
<div id="records"></div></section></main><script src="operator.js"></script></html>`;

function roomAvailability(){
  const check=document.getElementById('checkRooms');
  if(!check)return;
  const form=check.form,{arrival,departure,guests,roomType}=form.elements,result=document.getElementById('roomResult');
  const day=86400000,today=Math.floor((Date.now()+10800000)/day);
  const iso=n=>new Date(n*day).toISOString().slice(0,10);
  arrival.min=iso(today);arrival.max=iso(today+365);
  let version=0;
  function clear(){
    version++;result.textContent='';
    if(roomType)guests.max=roomType.selectedOptions[0].dataset.limit;
    const start=arrival.valueAsNumber/day;
    departure.min=iso(Number.isFinite(start)?start+1:today+1);
    departure.max=iso(Number.isFinite(start)?start+30:today+395);
  }
  for(const input of [arrival,departure,guests,roomType].filter(Boolean))input.oninput=clear;
  form.onreset=()=>queueMicrotask(clear);
  clear();
  check.onclick=async()=>{
    if(![arrival,departure,guests].every(input=>input.reportValidity()))return;
    const id=++version;
    result.textContent='Odalar kontrol ediliyor…';
    try{
      const params=new URLSearchParams({arrival:arrival.value,departure:departure.value,guests:guests.value});
      if(roomType)params.set('roomType',roomType.value);
      const response=await fetch('/api/rooms?'+params);
      const data=await response.json();
      if(id===version)result.textContent=data.error||(data.remaining?data.nights+' gece boyunca '+data.remaining+' oda müsait. Henüz oda ayrılmadı.':'Bu tarihlerde boş oda yok.');
    }catch{if(id===version)result.textContent='Müsaitlik sorgulanamadı. Tekrar deneyin.';}
  };
  form.addEventListener('submit',clear);
}
function visitor(products,connect){
  const byId=id=>document.getElementById(id);
  const cart=new Map();
  const titles=new Map(products);
  const key='forma:cart:v1';
  let sending=false,syncing=!!connect,account;
  function restore(){
    try{
      const saved=JSON.parse(sessionStorage.getItem(key)||'[]');
      cart.clear();
      if(!Array.isArray(saved))return;
      for(const item of saved){
        if(cart.size>=100)break;
        if(!item||!titles.has(item.id)||titles.get(item.id)!==item.title)continue;
        if(Number.isInteger(item.qty)&&item.qty>=1&&item.qty<=99)
          cart.set(item.id,{title:item.title,qty:item.qty});
      }
    }catch{/* Storage can be unavailable in private browsing. */}
  }
  function cartItems(){return Array.from(cart,([id,line])=>{
    const priceRevision=stock.get(id)?.priceRevision;
    return {id,qty:line.qty,...(priceRevision?{priceRevision}:{})};
  });}
  function persist(){
    if(account?.version!=null){account.save(cartItems());return;}
    try{
      if(cart.size)sessionStorage.setItem(key,JSON.stringify(Array.from(cart,([id,line])=>({id,...line}))));
      else sessionStorage.removeItem(key);
    }catch{/* Keep the in-memory cart usable. */}
  }
  function limit(id){return Math.min(99,stock.get(id)?.units??99);}

  const el=(tag,label)=>{const n=document.createElement(tag);n.textContent=label;return n;};
  const stock=new Map();
  let policy={fee:0,threshold:0,revision:0},tax={revision:0},displayedTotal;
  async function refreshStock(){
    try{
      const res=await fetch('/api/catalog');
      if(!res.ok)return;
      const items=await res.json();
      const next=JSON.parse(res.headers?.get('X-Forma-Shipping')||'null');
      const rates=JSON.parse(res.headers?.get('X-Forma-Vat')||'null');
      if(next&&next.revision<policy.revision||rates&&rates.revision<tax.revision)return;
      if(rates)tax=rates;
      if(next)policy=next;
      for(const item of items){
        if(!item.archived&&(stock.get(item.id)?.priceRevision??0)>(item.priceRevision??0))continue;
        stock.set(item.id,item);
      }
      for(const b of catalog){
        const info=stock.get(b.dataset.buy);
        const count=info?.units;
        if(info?.priceRevision){
          const card=b.closest('article');
          card.dataset.minor=String(info.minor);
          card.querySelector('strong').textContent=info.price;
          b.dataset.product=info.title;
          if(card.id)for(const link of document.querySelectorAll('a[href="#'+card.id+'"]'))link.textContent=info.title;
        }
        b.disabled=count===0;
        b.textContent=info?.archived?'Satıştan kaldırıldı':count===0?'Tükendi':count>0?'Sepete ekle · '+count+' adet':'Sepete ekle';
      }
      showCart();
    }catch{/* The server enforces stock even if the preview failed. */}
  }
  const catalog=Array.from(document.querySelectorAll('[data-buy]'));
  const coupon=byId('coupon'),apply=byId('applyCoupon'),notice=byId('couponStatus');
  let quote=null,requestNumber=0,checking=false;
  const code=()=>coupon.value.trim().toUpperCase();
  const provinceInput=byId('deliveryProvince');
  const province=()=>policy.regions?Number(provinceInput.value):undefined;
  if(provinceInput)provinceInput.onchange=()=>showCart();
  const signature=()=>JSON.stringify([code(),cartItems(),policy.revision,tax.revision,province()]);
  const money=n=>(n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  if(coupon){
    coupon.oninput=()=>{quote=null;notice.textContent='';showCart();};
    apply.onclick=async()=>{
      if(quote){
        coupon.value='';coupon.oninput();coupon.focus();return;
      }
      const ticket=++requestNumber,key=signature();
      checking=true;showCart();notice.textContent='Kod kontrol ediliyor…';
      try{
        const res=await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({kind:'orders',quote:true,coupon:code(),items:cartItems(),province:province()})});
        const result=await res.json();
        if(ticket!==requestNumber||key!==signature())return;
        if(!res.ok){notice.textContent=result.error;if(result.priceChanged)await refreshStock();}
        else quote={...result,key};
      }catch{notice.textContent='Kod kontrol edilemedi. Tekrar dene.';}
      finally{
        if(ticket===requestNumber){
          checking=false;
          if(key!==signature())notice.textContent='Sepet veya kod değişti. İndirimi yeniden uygula.';
          showCart();
        }
      }
    };
  }
  function showCart(){
    const list=byId('basket');list.replaceChildren();
    let invalid=false,count=0;
    for(const b of catalog){
      const id=b.dataset.buy;
      b.disabled=syncing||sending||(cart.get(id)?.qty||0)>=limit(id)||(!cart.has(id)&&cart.size>=100);
    }
    for(const [id,line] of cart){
      const label=stock.get(id)?.title||line.title;
      const row=el('li',label+' × '+line.qty+' ');
      count+=line.qty;
      if(line.qty>limit(id)){
        invalid=true;
        row.append(el('strong',stock.get(id)?.archived?'Satıştan kaldırıldı ': 'Stok yetersiz · Kalan '+limit(id)+' '));
      }
      for(const d of [-1,1]){
        const b=el('button',d===1?'+':'−');b.type='button';
        b.disabled=syncing||sending||(d===1&&line.qty>=limit(id));
        b.ariaLabel=label+(d===1?' artır':' azalt');
        b.onclick=()=>{
          line.qty=Math.min(line.qty+d,99);
          if(!line.qty)cart.delete(id);
          persist();
          showCart();
        };
        row.append(b);
      }
      list.append(row);
    }
    byId('cart-count').textContent=count?'Sepet ('+count+')':'Sepet';
    const total=Array.from(cart,([id,line])=>stock.get(id)?.minor*line.qty);
    const subtotal=total.length&&total.every(n=>Number.isSafeInteger(n)&&n>0)?total.reduce((a,b)=>a+b,0):0;
    displayedTotal=subtotal;
    byId('total').textContent=subtotal?'Toplam '+money(subtotal):'';
    if(!cart.size)list.append(el('li','Sepet boş.'));
    if(quote&&quote.key!==signature()){
      quote=null;
      notice.textContent=code()?'Sepet değişti. İndirimi yeniden uygula.':'';
    }
    const missing=policy.regions&&!province();
    if(provinceInput){
      byId('deliveryRegion').hidden=!policy.regions;
      provinceInput.disabled=!policy.regions||sending;
      provinceInput.required=!!policy.regions;
    }
    const tariff=policy.regions?.find(row=>row.province===province())||policy;
    if(missing&&subtotal)byId('total').textContent='Ara toplam '+money(subtotal)+' · Kargo için teslimat ilini seç.';
    else if(quote||(policy.fee||policy.regions||tax.goodsRate!=null)&&subtotal){
      const summary=byId('total');
      const parts=[['Ara toplam',money(quote?.subtotal??subtotal)]];
      if(quote){
        notice.textContent=quote.code+' uygulandı.'+(quote.eligible!=null?' İndirime giren ürünler toplamı '+money(quote.eligible)+'.':'');
        parts.push([(quote.eligible!=null?'Seçili ürünlerde indirim':'İndirim')+' · %'+quote.percent,'−'+money(quote.discount)]);
      }
      const net=quote?quote.subtotal-quote.discount:subtotal;
      const fee=quote?quote.shipping:tariff.threshold&&net>=tariff.threshold?0:tariff.fee;
      if(quote?fee!=null:policy.fee||policy.regions)parts.push(['Kargo',fee?money(fee):'Ücretsiz']);
      const remaining=fee&&tariff.threshold>net?tariff.threshold-net:0;
      displayedTotal=net+(fee??0);
      const vat=quote?quote.vat:includedVat(net,fee,tax,Array.from(cart,([id,line])=>({...stock.get(id),qty:line.qty})));
      if(vat){
        for(const group of vat.groups||[{rate:vat.goodsRate,amount:vat.goodsVat}])
          parts.push(['Dahil ürün KDV’si (%'+group.rate+')',money(group.amount)]);
        if(fee)parts.push(['Dahil kargo KDV’si (%'+vat.shippingRate+')',money(vat.shippingVat)]);
      }
      parts.push(['Toplam',money(displayedTotal)]);
      summary.replaceChildren();
      for(const [label,value] of parts){
        const row=el('span',label);
        row.append(el('span',value));summary.append(row);
        if(label==='Kargo'&&remaining)summary.append(el('small','Ücretsiz kargoya '+money(remaining)+' kaldı.'));
      }
    }
    apply.textContent=quote?'İndirimi kaldır':'İndirimi uygula';
    coupon.disabled=sending;
    apply.disabled=!!missing||checking||syncing||sending||!code()||!cart.size;
    byId('place').disabled=!!missing||checking||syncing||sending||invalid||!cart.size||!!(code()&&!quote);
  }
  if(byId('basket')){
    if(connect){
      account=connect(()=>{syncing=true;showCart();},saved=>{
        cart.clear();
        if(saved){
          for(const {id,title,qty} of saved.items)cart.set(id,{title,qty});
        }else restore();
        syncing=false;showCart();
      });
    }else restore();
    showCart();refreshStock();
    window.addEventListener('pageshow',event=>{
      if(event.persisted){if(!connect)restore();showCart();refreshStock();}
    });
    for(const b of catalog)b.onclick=()=>{
      const id=b.dataset.buy;
      const line=cart.get(id)||{title:titles.get(id)||b.dataset.product,qty:0};
      line.qty=Math.min(99,line.qty+1);cart.set(id,line);
      persist();showCart();
    };
  }
  const day=byId('date'),hour=byId('hour'),partySize=byId('party-size');
  let search=0;
  async function slots(next=false){
    const ticket=++search,chosen=day.value,notice=byId('slot-status');
    hour.replaceChildren(new Option('Saat aranıyor…',''));
    notice.textContent='Saat aranıyor…';
    try{
      const params=new URLSearchParams({day:chosen});
      if(partySize)params.set('guests',partySize.value);
      const res=await fetch((next?'/api/next-slot?':'/api/slots?')+params,{cache:'no-store'});
      if(!res.ok)throw Error();
      const times=await res.json();
      if(ticket!==search)return;
      if(next)day.value=times.length?times[0].slice(0,10):'';
      hour.replaceChildren(new Option(times.length?'Saat seç':'Uygun saat yok',''));
      times.forEach(t=>hour.add(new Option(t.slice(11),t)));
      if(next&&times.length)hour.value=times[0];
      notice.textContent=times.length?(next?'İlk uygun saat seçildi · '+day.value.split('-').reverse().join('.')+' '+times[0].slice(11):times.length+' uygun saat var.')
        :(next?'Önümüzdeki 14 gün dolu. Daha ileri bir tarih seç.':'Bu gün için uygun saat yok.');
    }catch{
      if(ticket!==search)return;
      hour.replaceChildren(new Option('Saatler alınamadı',''));
      notice.textContent='Saatler alınamadı. Tekrar dene.';
    }
  }
  if(day){
    day.min=new Date(Date.now()+10800000).toISOString().slice(0,10);
    day.max=new Date(Date.now()+180*86400000).toISOString().slice(0,10);
    day.onchange=()=>slots();
    if(partySize)partySize.onchange=()=>{if(day.value)slots();else slots(true);};
    byId('next-slot').onclick=()=>slots(true);
  }
  document.querySelectorAll('.requests form').forEach(form=>{
    const submit=form.querySelector('[type=submit]'),status=form.querySelector('output');
    form.onsubmit=async e=>{
      e.preventDefault();
      const kind=form.dataset.kind;
      const payload={...Object.fromEntries(new FormData(form)),kind};
      if(kind==='lodging')payload.guests=Number(payload.guests);
      if(kind==='book'&&partySize)payload.guests=Number(partySize.value);
      if(kind==='orders'){
        if(sending||submit.disabled)return;
        payload.items=cartItems();
        if(quote){
          if(quote.key!==signature()){showCart();return;}
          Object.assign(payload,{coupon:quote.code,expectedTotal:quote.total,expectedDiscount:quote.discount});
        }
        if(tax.goodsRate!=null)payload.vatRevision=tax.revision;
        if(policy.regions)payload.province=province();
        if(policy.fee||policy.regions){
          payload.shippingRevision=policy.revision;
          payload.expectedTotal=displayedTotal;
        }
        if(account?.version!=null)payload.cartVersion=account.version;
        sending=true;showCart();
      }
      submit.disabled=true;status.textContent='Gönderiliyor…';
      try{
        const res=await fetch(kind==='track'?'/api/track':'/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        const info=await res.json();
        if(!res.ok){
          if(kind==='orders'&&account&&info.cart){
            account.replace(info.cart,info.error);
            status.textContent='';
          }else status.textContent=kind==='orders'&&info.couponInvalid?'':info.error;
          if(res.status===409&&kind==='book')await slots();
          if(kind==='orders'){
            if(info.priceChanged){quote=null;notice.textContent=code()?'Fiyat değişti. İndirimi yeniden uygula.':'';}
            if(info.vatChanged&&code()){
              quote=null;status.textContent='';
              notice.textContent='KDV ayarı değişti. İndirimi yeniden uygula.';
            }
            if(info.shippingChanged&&code()){
              quote=null;status.textContent='';
              notice.textContent='Kargo veya fiyat değişti. İndirimi yeniden uygula.';
            }
            if(quote&&info.couponInvalid){quote=null;notice.textContent=info.error;showCart();}
            await refreshStock();
          }
          return;
        }
        if(kind==='track'){
          const labels={orders:'Sipariş',book:'Randevu',lodging:'Konaklama',inbox:'Mesaj',new:'Alındı',confirm:'Onaylandı',
            shipped:'Kargoda',complete:'Tamamlandı',cancel:'İptal edildi',pending:'Ödeme bekleniyor',
            test:'Test ödemesi',paid:'Ödendi',review:'Ödeme inceleniyor',failed:'Ödeme başarısız',expired:'Ödeme süresi doldu'};
          status.textContent=[info.stay?info.stay.arrival+' → '+info.stay.departure+' · '+info.stay.guests+' konuk'+(info.stay.roomName?' · '+info.stay.roomName:''):'',info.guests?'Rezervasyon · '+info.guests+' kişi':labels[info.kind],labels[info.status],labels[info.payment],info.carrier,info.tracking].filter(Boolean).join(' · ');
          if(info.calendar){
            const link=el('a','Takvime ekle (.ics)');
            link.download='randevu.ics';
            link.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(info.calendar);
            status.append(el('p',info.slot.replace('T',' ')+' (TR) · '+info.minutes+' dk'),link);
          }
          return;
        }
        status.textContent='Talep alındı. Takip kodu '+info.ref;form.reset();
        if(info.token){
          const iframe=el('iframe','');
          iframe.title='PayTR ödeme formu';
          iframe.src='https://www.paytr.com/odeme/guvenli/'+encodeURIComponent(info.token);
          iframe.style.cssText='width:100%;height:850px;border:0';
          status.textContent=(info.test?'TEST · ':'')+'Ödeme bekleniyor. Sipariş kodu '+info.ref;
          form.closest('section').append(iframe);iframe.scrollIntoView();
        }
        if(kind==='orders'){
          quote=null;notice.textContent='';cart.clear();
          if(account?.version!=null)account.complete();else persist();
          showCart();await refreshStock();
        }
        if(kind==='book'){
          search++;
          hour.replaceChildren(new Option('Önce tarih seç',''));
          byId('slot-status').textContent='';
        }
      }catch{status.textContent=kind==='track'?'Sorgu yapılamadı. Tekrar dene.':'Sonuç doğrulanamadı. Yeniden göndermeden önce işletmeye ulaş.';}
      finally{if(kind==='orders'){sending=false;showCart();}else submit.disabled=false;}
    };
  });
}
function requestMarkup(s,hasProducts){
  const guests=s.tables?`<label>Kişi sayısı<select id="party-size">${Array.from({length:s.partyLimit||s.capacity},(_,i)=>`<option value="${i+1}">${i+1} kişi</option>`).join('')}</select></label>`:'';
  function form(kind,title,fields,submit){
    return `<form data-kind="${kind}" method="post" action="/api/requests">
      <h3>${title}</h3>${fields}
      <label>Ad soyad<input name="name" autocomplete="name" maxlength="100" required></label>
      <label>E-posta<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
      ${kind==='book'&&s.clinic?'':`<label>${kind==='inbox'?'Mesaj':'Not (isteğe bağlı)'}<textarea name="message" maxlength="1500" ${kind==='inbox'?'required':''}></textarea></label>`}
      ${s.privacyText||s.termsText||s.salesText?'<a href="#legal-info">Yasal bilgileri incele</a>':''}
      <button type="submit" ${kind==='orders'?'id="place" disabled':''}>${submit}</button><output aria-live="polite"></output></form>`;
  }
  const types=s.roomTypes?.length?'<label>Oda tipi<select name="roomType">'+
    [{id:'standard',name:'Standart oda',roomSize:s.roomSize},...s.roomTypes].map(t=>'<option value="'+t.id+'" data-limit="'+t.roomSize+'">'+esc(t.name)+' · en fazla '+t.roomSize+' konuk</option>').join('')+'</select></label>':'';
  return `<section class="requests" id="requests"><h2>Talepler</h2>
    <p>${s.tables?'Rezervasyonunuz işletme onayıyla kesinleşir. Takip kodunuzu saklayın.':s.clinic?'Randevunuz klinik onayından sonra kesinleşir. Takip kodunuzu saklayın. Sağlık bilgisi paylaşmayın.':'İşletme talepleri e-posta ile yanıtlar. Kart bilgisi yazmayın.'}</p>
    <details class="lookup"><summary>Talebimi takip et</summary>
      <form data-kind="track" method="post" action="/api/track">
        <label>Takip kodu<input name="ref" autocomplete="off" maxlength="48" required></label>
        <label>E-posta<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
        <button type="submit">Durumu sorgula</button><output aria-live="polite"></output>
      </form>
    </details>
    <div class="forms">
    ${hasProducts?form('orders','Sepet','<ul id="basket"></ul><label id="deliveryRegion" hidden>Teslimat ili<select id="deliveryProvince" disabled><option value="">İl seç</option>'+provinceOptions()+'</select></label><strong id="total"></strong><label>İndirim kodu (isteğe bağlı)<input id="coupon" maxlength="24" autocomplete="off"></label><button type="button" id="applyCoupon">İndirimi uygula</button><span role="status" id="couponStatus"></span>'+(s.paytr?'<label>Telefon<input type="tel" maxlength="20" name="phone" required></label><label>Adres<textarea maxlength="400" name="address" required></textarea></label><p>Ödeme, PayTR formunda tamamlanır.</p>':'<p>Bu işlem sipariş talebidir. Ödeme alınmaz.</p>'),s.paytr?'Ödeme formunu aç':'Sipariş talebi gönder'):''}
    ${s.lodging?form('lodging','Oda rezervasyonu','<p>Bir oda için 1–30 gece seçin. Rezervasyon işletme onayıyla kesinleşir.</p>'+types+'<label>Giriş tarihi<input type="date" name="arrival" required></label><label>Çıkış tarihi<input type="date" name="departure" required></label><label>Konuk sayısı<input name="guests" type="number" min="1" max="'+s.roomSize+'" value="1" required></label><button type="button" id="checkRooms">Müsaitliği kontrol et</button><p role="status" id="roomResult"></p>','Oda talep et'):''}
    ${s.book?form('book',(s.tables?'Masa rezervasyonu':'Randevu')+' · '+s.duration+' dk',guests+'<button id="next-slot" type="button">İlk uygun saati bul</button><p id="slot-status" role="status"></p><div class="slot-fields"><label>Tarih · Türkiye saati<input type="date" required id="date"></label><label>Saat<select required name="slot" id="hour"><option value="">Önce tarih seç</option></select></label></div>',s.tables?'Rezervasyon talep et':'Randevu talep et'):''}
    ${s.inbox?form('inbox','Mesaj bırak','','Gönder'):''}
    </div></section>`;
}
const requestCSS=`
.slot-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:0 16px}
.slot-fields label{min-width:0}
.requests #next-slot{background:transparent;color:inherit;border:1px solid currentColor}
.requests #slot-status{font-size:15px;margin:10px 0 0}
.requests [data-kind=book]:only-child{width:100%;max-width:720px}

.requests .lookup{margin-top:20px}.lookup a{display:inline-block;text-decoration:underline;padding:12px 0}.lookup form{max-width:560px;margin-top:12px}
.requests .forms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:24px;margin-top:28px}
.requests form{border:1px solid #8887;border-radius:12px;padding:22px;min-width:0}
.requests #deliveryRegion[hidden]{display:none}
.requests :is(label,output){display:block;margin-top:16px}
.requests :is(input,select,textarea){display:block;width:100%;min-width:0;margin-top:6px;padding:10px;border:1px solid #8888;border-radius:6px;font:inherit}
button[data-buy]{scroll-margin-top:120px}button[data-favorite][hidden]{display:none}
.requests button,button[data-buy],button[data-favorite]{font:inherit;font-weight:600;border:0;margin:10px 5px 0 0;padding:12px 18px;border-radius:10px;background:var(--a);color:var(--ink);cursor:pointer}
.requests button:disabled{opacity:.5;cursor:default}
#total{display:block;font-variant-numeric:tabular-nums}
#total>span{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:space-between;padding:4px 0;font-weight:400}
#total>small{display:block;font-weight:400;margin:4px 0 10px}
#total>span:last-child{border-top:1px solid #8886;margin-top:6px;padding-top:10px;font-weight:700}
#couponStatus{display:block;overflow-wrap:anywhere;margin:10px 0}
#applyCoupon{min-height:44px;width:100%}
#basket{padding-left:18px}#basket button{min-width:40px;min-height:40px;padding:4px 9px}button[data-buy]:disabled{opacity:.6;cursor:default}
`;
// Packaged only with the standalone Node server. No installer route on the site.
async function localInstaller(){
  const {createServer}=await import('node:http');
  const {randomBytes}=await import('node:crypto');
  const {execFileSync}=await import('node:child_process');
  const {readFileSync,writeFileSync,mkdirSync,existsSync,rmSync}=await import('node:fs');
  const {dirname,resolve}=await import('node:path');
  const {open,mkdtemp,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const root=dirname(resolve(process.argv[1]));
  process.chdir(root);
  if(Number(process.versions.node.split('.')[0])<24)throw Error('Kurulum için Node.js 24 veya üstü gerekli.');
  await import('node:sqlite');
  const config=JSON.parse(readFileSync('config.json','utf8'));
  for(const name of ['server.mjs','public/index.html','public/panel.html'])
    if(!existsSync(name))throw Error('Eksik paket dosyası · '+name);
  if(config.customers){
    try{await import('better-auth');await import('nodemailer');}
    catch{throw Error('Müşteri hesapları için önce npm install --omit=dev --ignore-scripts çalıştır.');}
  }
  let canCreateOwner=false;
  try{await import('better-auth');canCreateOwner=true;}catch{}
  const folder='yerel-veri';
  const target=resolve(folder,'site.sqlite');
  if(existsSync(folder)||existsSync('requests.sqlite'))
    throw Error('Bu klasörde kurulum veya veri var. Mevcut verileri korumak için paketi boş bir klasöre çıkar.');
  const restore=existsSync('yedek.sqlite');
  const secret=()=>randomBytes(32).toString('hex');
  const ticket=secret(),expires=Date.now()+600000;
  async function portAvailable(port){
    const {createServer}=await import('node:net');
    return new Promise(resolve=>{
      const probe=createServer(socket=>socket.destroy());
      probe.once('error',()=>resolve(false));
      probe.listen(port,'127.0.0.1',()=>probe.close(()=>resolve(true)));
    });
  }
  let base,busy=false;
  function initialize(port,useBackup,owner){
    const admin=secret();
    const vars={PORT:String(port),BIND_HOST:'127.0.0.1',PUBLIC_ORIGIN:'http://127.0.0.1:'+port,
      FORMA_ADMIN_KEY:admin,FORMA_DB:'./yerel-veri/site.sqlite',PAYTR_MODE:'test',FORMA_MAIL_MODE:'off'};
    if(config.customers)vars.FORMA_CUSTOMER_SECRET=secret();
    if(owner)vars.FORMA_OWNER_SECRET=secret();
    const run=(...args)=>execFileSync(process.execPath,['server.mjs',...args],
      {env:{...vars,FORMA_DB:target},stdio:'pipe',timeout:30000,
        input:owner&&args[0]==='init'?JSON.stringify(owner):''});
    mkdirSync(folder,{mode:0o700});
    try{
      if(useBackup)run('restore',useBackup);
      run('init');
      writeFileSync(resolve(folder,'ayarlar.env'),Object.entries(vars).map(([k,v])=>k+'='+v).join('\n')+'\n',
        {flag:'wx',mode:0o600});
      return {admin:owner?undefined:admin,site:vars.PUBLIC_ORIGIN};
    }catch(error){
      rmSync(folder,{recursive:true,force:true});
      throw error;
    }
  }
  function ui(){
    const get=id=>document.getElementById(id);
    const token=location.hash.slice(1);
    history.replaceState(null,'','/');
    if(!token){
      get('notice').textContent='Terminaldeki tam bağlantıyı aç.';
      get('form').hidden=true;
    }
    get('useOwner').onchange=()=>{
      get('account').disabled=get('account').hidden=!get('useOwner').checked;
    };
    const upload=get('backupFile');
    upload.onchange=()=>{
      const file=upload.files[0];
      get('backupName').textContent=file?file.name:'Yedek dosyası seç';
      get('restore').disabled=!!file;
      if(file)get('restore').checked=false;
      get('clearBackup').hidden=!file;
      get('notice').textContent=file?'Seçilen yedek yeni kuruluma aktarılacak.':'';
    };
    get('clearBackup').onclick=()=>{upload.value='';upload.onchange();upload.focus();};
    get('form').onsubmit=async e=>{
      e.preventDefault();
      const owner=get('useOwner').checked?{email:get('email').value.trim(),password:get('password').value}:null;
      if(owner&&owner.password!==get('confirm').value){
        get('notice').textContent='Parolalar uyuşmuyor.';get('confirm').focus();return;
      }
      const file=upload.files[0];
      if(file&&(!file.size||file.size>256*1024*1024)){
        get('notice').textContent='Boş dosya seçilemez. 256 MiB üzerindeki yedekler için klasör yöntemini kullan.';return;
      }
      get('save').disabled=true;
      get('form').inert=true;
      get('notice').textContent='Veritabanı hazırlanıyor…';
      try{
        const settings=JSON.stringify({owner,port:get('port').valueAsNumber,restore:!!file||get('restore').checked});
        const headers={Authorization:'Bearer '+token,'Content-Type':file?'application/octet-stream':'application/json'};
        if(file)headers['X-Forma-Settings']=String(new TextEncoder().encode(settings).length);
        const response=await fetch('/kur',{method:'POST',headers,body:file?new Blob([settings,file]):settings});
        if(response.status===422&&file){
          get('notice').textContent='Yedek doğrulanamadı. Bu siteye ait geçerli bir SQLite yedeği seç.';return;
        }
        if(response.status===409){
          get('notice').textContent='Bağlantı noktası kullanımda. Başka bir numara seç.';
          get('save').disabled=false;
          return;
        }
        if(!response.ok)throw Error();
        const data=await response.json();
        get('form').hidden=true;
        get('result').hidden=false;
        get('notice').textContent='Kurulum tamamlandı. Site henüz çalışmıyor.';
        get('password').value=get('confirm').value='';
        get('credentials').hidden=!!owner;
        get('ownerDone').hidden=!owner;
        get('key').value=data.admin||'';
        get('address').textContent=data.site+'/panel.html';
        if(!owner)get('key').focus();
      }catch{
        get('notice').textContent='Kurulum tamamlanamadı. Bağlantının süresini, yedeği ve klasör izinlerini kontrol et.';
      }finally{
        get('form').inert=false;
        get('save').disabled=false;
      }
    };
    get('hide').onclick=()=>{get('key').value='';get('credentials').hidden=true;};
    window.onpagehide=()=>{get('key').value='';};
  }
  const page=`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Yerel site kurulumu</title><style>
*{box-sizing:border-box}body{background:#f1f5f4;color:#173331;font:16px/1.55 system-ui;margin:0;padding:5vw}
main{max-width:620px;margin:auto;padding:clamp(18px,4vw,44px);background:white;border:1px solid #cfddda;border-radius:12px;overflow-wrap:anywhere}
h1{font-size:clamp(24px,5vw,36px);line-height:1.15;letter-spacing:-.04em;margin:12px 0}
strong,#notice{color:#075d50}fieldset{min-width:0;margin:14px 0;border:1px solid #859b97}input,button{font:inherit;border:1px solid #859b97;padding:10px 14px;border-radius:6px}
input:not([type=checkbox]){width:100%;display:block;margin:5px 0 16px}
#filePicker{display:block;position:relative;overflow:hidden;background:#eef4f3;border:1px dashed #075d50;color:#075d50;padding:12px;border-radius:6px;font-weight:600}
#filePicker:focus-within{outline:3px solid #ab5100;outline-offset:3px}
#filePicker #backupFile{position:absolute;inset:0;opacity:0;margin:0;height:100%;cursor:pointer}
#clearBackup{margin-top:8px;background:white;color:#075d50}
button{cursor:pointer;background:#075d50;color:white;font-weight:bold}button:disabled{opacity:.65}
:focus-visible{outline:3px solid #ab5100;outline-offset:3px}code{display:block;background:#eef4f3;padding:10px}
</style><main><strong>FormaStudio · Yerel kurulum</strong><h1>Siteyi bu bilgisayarda hazırla</h1>
<p>Node.js ve SQLite hazır. Veriler yerel-veri klasörüne kaydedilir. Site yalnızca bu bilgisayardan açılır.</p>
<p>Bu kurulumda ödeme ve e-posta gönderimi kapalıdır. Siteyi internete açmak için KURULUM.txt dosyasına bak.</p>
<form id="form"><label>Bağlantı noktası<input id="port" type="number" min="1024" max="65535" value="3000" required></label>
<label ${canCreateOwner?'':'hidden'}><input type="checkbox" id="useOwner"> Site sahibi e-posta ve parolayla giriş yapsın</label>
<fieldset id="account" disabled hidden><legend>Site sahibi</legend>
<label>E-posta<input id="email" type="email" autocomplete="username" required maxlength="254"></label>
<label>Parola · en az 12 karakter<input id="password" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label>
<label>Parolayı yinele<input id="confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label>
<p>Yönetim anahtarıyla sahip girişi kapanır. Parolayı güvenli bir yerde sakla. E-posta ile kurtarma yok.</p></fieldset>
<p ${canCreateOwner?'hidden':''}>Parolalı giriş seçeneği için paket klasöründe npm install --no-save --ignore-scripts better-auth@1.7.32 çalıştırıp sihirbazı yeniden aç.</p>
<fieldset><legend>Yedekten başla (isteğe bağlı)</legend>
<label id="filePicker"><span id="backupName">Yedek dosyası seç</span>
<input type="file" id="backupFile" aria-label="SQLite yedeği" accept=".sqlite,.sqlite3,.db"></label>
<button type="button" id="clearBackup" hidden>Seçimi kaldır</button>
<p>Yalnız kendi sitenin güvenilir SQLite yedeğini kullan. Eski görevli erişimleri ve oturumlar silinir. Dosya bu bilgisayarda işlenir.</p>
<label ${restore?'':'hidden'}><input id="restore" type="checkbox"> Klasördeki yedek.sqlite dosyasını kullan</label>
<small>Yedek seçmezsen boş veritabanı açılır. 256 MiB üzerindeki yedekleri yedek.sqlite adıyla paket klasörüne koyup kurulumu yeniden başlat.</small>
</fieldset>
<button id="save">Yerel siteyi hazırla</button></form><p role="status" id="notice"></p>
<section id="result" hidden><p id="ownerDone" hidden>Site sahibi hesabı oluşturuldu. Panelde e-posta ve parolanı kullan.</p><div id="credentials"><label>Site sahibinin yönetim anahtarı<input id="key" readonly autocomplete="off"></label>
<p>Anahtarı özel olarak sakla. yerel-veri klasörünü paylaşma.</p><button id="hide">Anahtarı gizle</button></div>
<p>Paket klasöründe şu komutu çalıştır</p><code>node baslat.mjs</code><p>Ardından işletme panelini aç</p><code id="address"></code></section></main>
<script src="/kur.js"></script></html>`;
  const server=createServer(async(req,res)=>{
    const send=(status,type='',body='')=>{
      res.writeHead(status,{'Content-Type':type||'text/plain','Cache-Control':'no-store',
        'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
      res.end(body);
    };
    if('http://'+req.headers.host!==base)return send(403);
    if(req.method==='GET'&&req.url==='/')return send(200,'text/html; charset=utf-8',page);
    if(req.method==='GET'&&req.url==='/kur.js')return send(200,'text/javascript; charset=utf-8','('+ui.toString()+')()');
    if(req.method!=='POST'||req.url!=='/kur')return send(404);
    const binary=req.headers['content-type']==='application/octet-stream';
    if(req.headers.origin!==base||req.headers.authorization!=='Bearer '+ticket||
      (!binary&&req.headers['content-type']!=='application/json'))return send(403);
    if(Date.now()>=expires)return send(410);
    if(busy)return send(423);
    const length=binary?Number(req.headers['x-forma-settings']):0;
    if(binary&&(!Number.isInteger(length)||length<1||length>4096))return send(400);
    busy=true;
    let temp,backup;
    try{
      let raw=Buffer.alloc(0),total=0;
      if(binary){
        temp=await mkdtemp(resolve(tmpdir(),'forma-restore-'));
        backup=resolve(temp,'input.sqlite');
      }
      const handle=binary?await open(backup,'wx',0o600):null;
      try{
        for await(const part of req){
          total+=part.length;
          if(total>(binary?length+256*1024*1024:4096))return send(413);
          const count=binary?Math.min(part.length,length-raw.length):part.length;
          if(count)raw=Buffer.concat([raw,part.subarray(0,count)]);
          if(count<part.length)await handle.writeFile(part.subarray(count));
        }
      }finally{await handle?.close();}
      if(binary&&total<=length)return send(422);
      let data;
      try{data=JSON.parse(raw.toString('utf8'));}catch{return send(400);}
      if(!Number.isInteger(data?.port)||data.port<1024||data.port>65535||typeof data.restore!=='boolean'||
        (binary?!data.restore:data.restore&&!restore))return send(422);
      const account=data.owner;
      if(account!=null&&(!canCreateOwner||typeof account.email!=='string'||account.email.length>254||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email)||typeof account.password!=='string'||
        account.password.length<12||account.password.length>128))return send(422);
      if(Date.now()>=expires)return send(410);
      if(!await portAvailable(data.port))return send(409);
      if(binary){
        try{
          execFileSync(process.execPath,['server.mjs','verify',backup],{env:{FORMA_DB:target},stdio:'pipe',timeout:30000});
        }catch{return send(422);}
      }
      const result=initialize(data.port,data.restore?(backup||'yedek.sqlite'):null,account);
      send(201,'application/json',JSON.stringify(result));
      server.close();
    }catch{send(400);}
    finally{
      if(temp)await rm(temp,{recursive:true,force:true});
      busy=false;
    }
  });
  server.listen(0,'127.0.0.1',()=>{
    base='http://127.0.0.1:'+server.address().port;
    console.log(base+'/#'+ticket);
    setTimeout(()=>server.close(),600000).unref();
  });
}

// Read-only checks for the exported Node site behind a local HTTPS proxy.
async function checkPanel(){
  const {readFileSync,accessSync,constants,realpathSync}=await import('node:fs');
  const {resolve,dirname,relative,sep}=await import('node:path');
  const {DatabaseSync}=await import('node:sqlite');
  const root=dirname(resolve(process.argv[1]));
  const config=JSON.parse(readFileSync(resolve(root,'config.json'),'utf8'));
  const env=process.env,issues=[];
  if(Number(process.versions.node.split('.')[0])<24)issues.push('Node.js 24 veya üzeri gerekli.');
  const url=URL.parse(env.PUBLIC_ORIGIN);
  if(url?.protocol!=='https:'||url.origin!==env.PUBLIC_ORIGIN)
    issues.push('PUBLIC_ORIGIN yalnızca HTTPS kök adresi olmalı. Sonda eğik çizgi kullanma.');
  if((env.BIND_HOST||'127.0.0.1')!=='127.0.0.1')issues.push('Yerel ters vekil için BIND_HOST=127.0.0.1 kullan.');
  if(!/^[1-9][0-9]{0,4}$/.test(env.PORT||'3000')||Number(env.PORT)>65535)issues.push('PORT değerini kontrol et.');
  const keys=['FORMA_OWNER_SECRET','FORMA_ADMIN_KEY'];
  if(config.customers)keys.push('FORMA_CUSTOMER_SECRET');
  const seen=new Set();
  for(const key of keys){
    const value=env[key]?.trim();
    if(!value||value.length<32||seen.has(value))issues.push(key+' için bağımsız, en az 32 karakterli bir sır gerekli.');
    seen.add(value);
  }
  try{await import('better-auth');await import('better-auth/db/migration');}
  catch{issues.push('Better Auth 1.7.32 kurulumunu kontrol et.');}
  const path=env.FORMA_DB;
  if(!path)issues.push('FORMA_DB tanımla.');
  else{
    function insidePublic(file){
      const location=relative(realpathSync(resolve(root,'public')),file);
      return location!=='..'&&!location.startsWith('..'+sep);
    }
    if(insidePublic(resolve(path)))issues.push('Veritabanını public dışında tut.');
    for(const [file,query,label] of [
      [path,'SELECT 1 FROM requests LIMIT 0','İşletme'],
      [path+'.owner.sqlite',"SELECT 1 FROM panel_accounts a JOIN user u ON a.id=u.id WHERE role='owner' AND state='active'",'Site sahibi']
    ]){
      let db;
      try{
        const actual=realpathSync(file);
        if(insidePublic(actual)){
          issues.push(label+' dosyasını public dışında tut.');
          continue;
        }
        accessSync(dirname(actual),constants.W_OK);
        accessSync(file,constants.R_OK|constants.W_OK);
        db=new DatabaseSync(file,{readOnly:true});
        const rows=db.prepare(query).all();
        if(file!==path&&rows.length!==1)issues.push('Etkin site sahibi bulunamadı.');
      }catch{issues.push(label+' veritabanı, şeması veya erişim izinleri uygun değil.');}
      finally{db?.close();}
    }
  }
  if(issues.length){
    for(const issue of issues)console.error('• '+issue);
    process.exitCode=1;
  }else console.log('Parolalı panel için yerel ayarlar uygun. HTTPS sertifikası ve dış ağ sınanmadı.');
}

async function localStart(){
  const {readFileSync,existsSync}=await import('node:fs');
  const {parseEnv}=await import('node:util');
  const {dirname,resolve}=await import('node:path');
  const {spawn}=await import('node:child_process');
  process.chdir(dirname(resolve(process.argv[1])));
  if(!existsSync('yerel-veri/site.sqlite'))throw Error('Yerel veritabanı bulunamadı. İlk kurulum için node kur.mjs çalıştır.');
  let local;
  try{local=parseEnv(readFileSync('yerel-veri/ayarlar.env','utf8'));}
  catch{throw Error('Yerel ayarlar bulunamadı. Önce node kur.mjs çalıştır.');}
  if(!/^\d{4,5}$/.test(local.PORT)||!local.FORMA_ADMIN_KEY)throw Error('Yerel ayarlar eksik.');
  const env={PORT:local.PORT,BIND_HOST:'127.0.0.1',PUBLIC_ORIGIN:'http://127.0.0.1:'+local.PORT,
    FORMA_ADMIN_KEY:local.FORMA_ADMIN_KEY,FORMA_LOCAL_BACKUP:'1',FORMA_DB:'./yerel-veri/site.sqlite',PAYTR_MODE:'test',FORMA_MAIL_MODE:'off'};
  if(local.FORMA_OWNER_SECRET)env.FORMA_OWNER_SECRET=local.FORMA_OWNER_SECRET;
  if(local.FORMA_CUSTOMER_SECRET)env.FORMA_CUSTOMER_SECRET=local.FORMA_CUSTOMER_SECRET;
  const recovery=process.argv[2]==='--parola-yenile';
  if(process.argv.length>2&&!recovery)throw Error('node baslat.mjs [--parola-yenile]');
  const args=recovery?['server.mjs','owner-reset']:['server.mjs'];
  const child=spawn(process.execPath,args,{env,stdio:'inherit'});
  for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
  child.on('exit',code=>{process.exitCode=code||0;});
}
function serverEntries(project){
  const p=verifyProject(project),settings=studioOptions(p);
  if(p.sector==='Sağlık & klinik'&&settings.book)settings.clinic=true;
  if(settings.book&&scheduleError(settings))throw Error(scheduleError(settings));
  if(!settings.lodging&&!settings.inbox&&!settings.book&&!settings.orders&&!hasPublishedFields(p)&&!articleFiles(p).size)throw Error('Önce en az bir hizmeti aç.');
  const entries=new Map(),config={...settings,brand:p.brand,holidays:holidays(settings),products:[],files:[]};
  delete config.exceptions;
  const files=fileNames(p);
  const output=settings.lodging?{...p,effects:{...p.effects,stay:false}}:p;
  const posts=[],records=[],assets=new Map(),site=siteEntries(output,posts,assets,records);
  if(records.length)config.records=records;
  if(records.length||posts.length)config.blogStyle={brand:p.brand,font:p.font,color:p.color,url:p.url};
  config.mediaBase=baseURL(p);
  config.media=[...assets.values()].map(path=>({path,bytes:site.get(path).length}));
  config.sitePages=p.pages.map((q,i)=>({
    id:files[i],name:q.name,...metadata(p,q),heading:q.title,intro:q.description,visible:true,rank:i+1,
    cover:assets.get(q.image)||'',mobile:assets.get(packageMobileCover(q))||'',alt:q.alt||'',
    focus:pageOptions(q).focus,phoneFocus:pageOptions(q).mobileFocus
  }));
  for(let [path,data] of site){
    if(files.includes(path)){
      if(!p.logo&&!p.favicon)data=data.replace('</head>','<link rel="icon" href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTUiIGZpbGw9IiMyMjI1MzgiLz48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSI3IiBmaWxsPSIjZmJmYWY1Ii8+PC9zdmc+"></head>');
      const idx=files.indexOf(path),page=p.pages[idx];
      if(settings.inbox)data=data.replace(/<form class="bulletin" data-topic="(part-(\d+)-(\d+))"/g,(tag,key,j,k)=>{
        const topic=resolveSection(p,page.blocks[j]).rows[k].title.trim();
        const id=idx+'-'+key;
        (config.newsletters??={})[id]=topic.slice(0,180);
        return '<form class="bulletin" data-server="true" data-topic="'+id+'"';
      });
      const hasProducts=settings.orders;
      if(settings.orders){
        page.blocks.forEach((b,j)=>{
          if(b.kind!=='shop')return;
          b.rows.forEach((r,k)=>{
            if(r.hidden)return;
            const productInfo=catalogItem(r,idx+'-'+j+'-'+k,settings.paytr);
            const id=productInfo.id;
            if(config.products.some(item=>item.id===id))throw Error('Tekrarlanan ürün kodu · '+id);
            const marker='data-sku="part-'+j+'-'+k+'"';
            const pos=data.indexOf(marker);
            if(pos<0)throw Error('Ürün kartı bulunamadı.');
            const end=data.indexOf('</article>',pos);
            let favorite='';
            if(settings.customers&&r.sku?.trim()){
              (config.favorites??=[]).push({id,name:productInfo.name,price:productInfo.price,path:'/'+path+'#favori-'+id});
              favorite=`<button type="button" data-favorite="${id}" hidden>Favorilere ekle</button><span id="favorite-status-${id}" role="status"></span>`;
            }
            const product=esc(productInfo.name+' · '+r.tag);
            data=data.slice(0,end)+`<button type="button" data-buy="${id}"${favorite?' id="favori-'+id+'"':''} data-product="${product}">Sepete ekle</button>`+favorite+data.slice(end);
            if(r.sku?.trim()&&productInfo.minor)(config.couponSkus??=[]).push(id);
            if(r.sku?.trim()){
              const {shade,size}=itemOptions(r);
              const {specs='',care='',dispatch=''}=productFields(r);
              (config.descriptions??=[]).push({id,sku:id,path,showcase:page.name+' / '+b.title,name:productInfo.name,minor:productInfo.minor,price:productInfo.price,focus:imageFocus(r.focus),phoneWidth:cardBreaks(r.cardBreaks||p.siteBreaks).phone,anchor:'related-part-'+j+'-'+k,shade,size,body:r.body,specs,care,dispatch});
            }
            config.products.push(productInfo);
          });
        });
      }
      if(hasProducts||settings.lodging||settings.book||settings.inbox){
        const requestLink=hasProducts?'<a id="cart-count" aria-live="polite" href="#requests">Sepet</a>':settings.lodging?'<a href="#requests">Oda ayırt</a>':settings.tables?'<a href="#requests">Masa ayırt</a>':settings.book?'<a href="#requests">Randevu talep et</a>':'<a href="#requests">Talep oluştur</a>';
        // Üst menüsü olmayan sayfalarda da sepet sayacı ve talep bağlantısı erişilebilir kalsın.
        data=(data.includes('</nav>')?data.replace('</nav>',requestLink+'</nav>'):
          data.replace('<main id="content"', '<div class="request-shortcut">'+requestLink+'</div><main id="content"'))
          .replace('</style>',requestCSS+'.request-shortcut{padding:1rem 5%;text-align:right;text-decoration:underline}</style>')
          .replace('</main>',()=>requestMarkup(settings,hasProducts)+'</main>')
          .replace('</body>','<script src="visitor.js" defer></script></body>');
      }
    }
    entries.set('public/'+path,data);config.files.push(path);
  }
  if(settings.orders&&!config.products.length)throw Error('Sipariş için görünür ürünleri olan bir Ürün vitrini ekle.');
  if(settings.paytr){
    entries.set('public/checkout.html','<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Ödeme işlemi</title><h1>Ödeme ekranından döndün</h1><p>Ödeme sonucu sağlayıcı tarafından işletmeye bildirilecektir. Bu sayfa ödeme onayı değildir. Sipariş kodunu sakla.</p><a href="/">Siteye dön</a></html>');
    config.files.push('checkout.html');
  }
  config.files.push('operator.js','panel.html','visitor.js');
  const blogStyles=`#blogPanel{margin:22px 0;padding:18px;background:white;border:1px solid #c8d6d3;border-radius:10px}
#blogPanel summary{color:#07594e;font-size:19px}
#blogPanel form{margin:18px 0;padding-bottom:20px;border-bottom:1px solid #c8d6d3}
#blogPanel label{display:block;font-weight:600;min-width:0}
#blogPanel :is(input,textarea,select){display:block;width:100%;margin:6px 0 14px;font:inherit;font-weight:400}
#blogPanel textarea{padding:12px;resize:vertical;border:1px solid #859b97;border-radius:6px;line-height:1.6}
#blogPanel textarea:focus-visible{outline:3px solid #007d73}
#blogPanel p{margin:14px 0;color:#394f50}
#blogPanel #blogFeedback{border-left:4px solid #ae6719;background:#fff5df;color:#633a10;padding:14px;white-space:pre-wrap;overflow-wrap:anywhere}
#blogPanel .blog-tools{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
#blogPanel .blog-tools label{flex:1 1 280px}
#blogPanel a{color:#07594e}
#blogPanel #blogNotice{font-weight:600;color:#07594e}`;
  const roles=panelRoles({...config,posts});
  const roleNames={publisher:'Yayıncı',content:'İçerik görevlisi',inventory:'Stok görevlisi',operations:'İşletme görevlisi',admin:'Yönetici'};
  const inviteForm=`<form id="inviteAdmin" method="post">`;
  const operator=config.descriptions?operatorHTML.replace('<details id="inventory"',descriptionHTML+'<details id="inventory"'):operatorHTML;
  const recordPanel=records.length?operator.replace('<details id="sitePages"',recordsHTML+'<details id="sitePages"')
    .replace('</style>',`#collectionPanel{margin:18px 0;background:#fff;border:1px solid #c8d6d3;border-radius:10px;padding:18px}
      #collectionPanel summary,#recordNotice{font-weight:600;color:#07594e}
      #collectionPanel label{display:block;font-weight:600;margin:14px 0}
      #collectionPanel :is(textarea,select,input){display:block;margin-top:6px;padding:10px;width:100%;border:1px solid #859b97;border-radius:6px;font:inherit;font-weight:400}
      #cardPreview{max-width:100%;max-height:200px;object-fit:contain;border-radius:6px}
      #collectionPanel [type=button]{background:#edf4f2;color:#07594e}</style>`):operator;
  const withCare=settings.lodging?recordPanel.replace('<details id="sitePages"',maintenanceHTML+'<details id="sitePages"')
    .replace('</style>',`#roomCare{padding:18px;margin:18px 0;border:1px solid #c8d6d3;background:white;border-radius:10px}
      #roomCare summary,#careStatus{font-weight:600;color:#07594e}
      #careForm{display:flex;align-items:end;flex-wrap:wrap;gap:12px}
      #careForm label{flex:1 1 170px;min-width:0;font-weight:600}
      #careStatus:not(:empty){margin:12px 0}#careForm :is(input,select){display:block;max-width:100%;width:100%;margin-top:6px;min-width:0}
      #careNights{display:flex;flex-wrap:wrap;gap:8px}
      #careNights button{color:#07594e;background:#edf4f2}</style>`):recordPanel;
  const panel=withCare.replace(inviteForm,`
    ${roles.includes('publisher')?'<p>Yayıncı izin verilen yazıları düzenler, yayımlar ve yayından kaldırır. İşletme kayıtlarını göremez.</p>':''}
    ${roles.includes('content')?'<p>İçerik görevlisi izin verilen yazıların sürümlerini görebilir ve taslak hazırlayabilir. Yayın yapamaz ve müşteri kayıtlarını göremez.</p>':''}
    ${roles.includes('inventory')?'<p>Stok görevlisi sadece ürün stoklarını ve uyarı sınırlarını yönetebilir.</p>':''}
    ${roles.includes('operations')?'<p>İşletme görevlisi müşteri verilerine erişir ve işletme kayıtlarını yönetir. Yazı yayımlayamaz.</p>':''}
    ${inviteForm}
    <label>Hesap rolü<select id="inviteRole" required><option value="">Rol seç</option>
    ${roles.map(role=>'<option value="'+role+'">'+roleNames[role]+'</option>').join('')}</select></label>`);
  entries.set('public/panel.html',posts.length?panel.replace('</style>',blogStyles+'</style>')
    .replace('<details id="access"',blogPanel+'<details id="access"')
    .replace('<option id="operationsRole"','<option value="content">İçerik görevlisi</option><option id="operationsRole"')
    .replace('Anahtarlar 30 gün','İçerik görevlisi tüm yazıları ve sürümlerini görür, taslak kaydedebilir. Yayını yayıncı, site sahibi veya yönetici yönetir. Anahtarlar 30 gün'):panel);
  const modules=[posts.length&&blogUI,config.descriptions&&descriptionPanel,records.length&&collectionPanelUI,settings.lodging&&maintenancePanel,config.newsletters&&newsletterPanel];
  while(modules.length>1&&!modules.at(-1))modules.pop();
  entries.set('public/operator.js','('+operatorUI.toString()+')('+modules.map(fn=>fn?fn.toString():'null').join(',')+');');
  if(settings.orders)config.provinces=provinces;
  const titles=config.products.map(item=>[item.id,item.name+' · '+item.price]);
  entries.set('public/visitor.js',(settings.orders?includedVat.toString()+'\n':'')+'('+visitor.toString()+')('+(config.descriptions?'[/*site-products*/'+JSON.stringify(titles).slice(1):JSON.stringify(titles))+
    (settings.customers?','+customerCheckout.toString():'')+');'+(settings.lodging?'('+roomAvailability.toString()+')();':''));
  entries.set('config.json',JSON.stringify(config,null,2));
  entries.set('kur.mjs','await ('+localInstaller.toString()+')();');
  entries.set('denetle.mjs','await ('+checkPanel.toString()+')();');
  entries.set('baslat.mjs','await ('+localStart.toString()+')();');
  let blogSource='';
  if(posts.length){
    config.posts=posts;
    config.blogPages=[...new Set(posts.map(item=>item.back.split('#')[0]))];
    entries.set('config.json',JSON.stringify(config,null,2));
    blogSource=[allocateFile,articleFields,postDetails,baseURL,recordFacts,recordText,articleDocument,publishedCard,blogService].map(f=>f.toString()).join('\n')+'\n';
  }
  const descriptionSource=config.descriptions?productDetailsHTML.toString()+'\n'+productDescriptions.toString()+'\n':'';
  const recordsSource=records.length?[...(posts.length?[]:[baseURL,recordFacts,recordText,articleDocument]),recordData,siteRecords].map(f=>f.toString()).join('\n')+'\n':'';
  const bulletinSource=config.newsletters?[setupMail,newsletterStore].map(f=>f.toString()).join('\n')+'\n':'';
  entries.set('server.mjs',bulletinSource+(settings.lodging?roomCalendar.toString()+'\n':'')+recordsSource+descriptionSource+'const esc='+esc.toString()+';\n'+mediaStore.toString()+'\n'+publishedPages.toString()+'\n'+includedVat.toString()+'\n'+blogSource+panelRoles.toString()+'\n'+ownerService.toString()+'\n'+databaseTool.toString()+'\nawait ('+runService.toString()+')();');
  entries.set('Dockerfile',`FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir -p /data && chown node:node /data
COPY --chown=node:node server.mjs config.json ./
COPY --chown=node:node public ./public
USER node
ENV FORMA_DB=/data/requests.sqlite PORT=3000 BIND_HOST=0.0.0.0
EXPOSE 3000
CMD ["node","server.mjs"]
`);
  entries.set('.dockerignore','*\n!Dockerfile\n!server.mjs\n!config.json\n!public/\n!public/**\n');
  entries.set('.gitignore','.env*\n*.sqlite*\nyerel-veri/\nnode_modules/\n');
  entries.set('compose.yaml',`services:
  site:
    build: .
    ports: ["127.0.0.1:3000:3000"]
    environment:
      - PUBLIC_ORIGIN
      - TRUST_PROXY
      - FORMA_ADMIN_KEY
      - FORMA_SERVER_BACKUP
      - FORMA_AUTO_BACKUP_DIR
      - FORMA_BACKUP_KEEP
      - PAYTR_ID
      - PAYTR_KEY
      - PAYTR_SALT
      - PAYTR_MODE
    volumes: ["orders:/data"]
    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    restart: unless-stopped
volumes:
  orders: {}
`);
  entries.set('Caddyfile.example',`example.com {
  reverse_proxy 127.0.0.1:3000 {
    header_up X-Real-IP {remote_host}
  }
}
`);

  entries.set('KURULUM.txt',`Yerel kurulum için Node.js 24 ile node kur.mjs çalıştır. Yazılan özel bağlantıyı bu bilgisayarda 10 dakika içinde aç.
Yedekten başlamak için yardımcının dosya seçicisini kullan. 256 MiB üzerindeki yedeği önce yedek.sqlite adıyla paket klasörüne koy. Mevcut kurulumu değiştirme.
Parolalı site sahibi için Better Auth 1.7.32 (MIT) gerekir. Müşteri hesabı olmayan paketlerde kurulumdan önce
npm install --no-save --ignore-scripts better-auth@1.7.32 çalıştır. Sihirbazda parolalı girişi seç.
Bu seçimde site sahibi için anahtar girişi kapanır. Görevli anahtarları kullanılabilir.
Parolalı giriş seçmezsen oluşturulan yönetim anahtarını sakla. node baslat.mjs ile yerel siteyi aç. Durdurmak için Ctrl+C kullan.
Parolayı değiştirmek için panelde Parola değiştir bölümüne gir. E-posta ile parola kurtarma yok.
Site yedeği sahip hesabını içermez. Yedekten yeni kurulum yaparken site sahibini yeniden tanımla.
Yerel yedek almak için panelde Yerel site yedeği bölümünü aç veya node --env-file=yerel-veri/ayarlar.env server.mjs backup kopya.sqlite çalıştır.
yerel-veri klasörünü gizli tut. İçinde anahtarlar ve müşteri verileri var. Ödeme ve e-posta yerel başlatıcıda kapalıdır.

Parolalı paneli HTTPS arkasında çalıştırma (Linux, Node.js 24)

1. Yeni pakette önce yerel kurulumla parolalı site sahibini oluştur. Yerel girişi doğrula ve sunucuyu durdur. Üretime geçmeden önce açık oturumları kapat. Hizmeti ayrı bir sistem kullanıcısıyla çalıştır. Paketi, yerel-veri dizinini ve yedeğini web kökünün dışında tut.
2. Paket dizininde umask 077 uygula. Yeni kurulumda cp -n yerel-veri/ayarlar.env .env.yayin ile ayrı ayar dosyası hazırla. chmod 600 .env.yayin uygula. Var olan ayarları ezme. FORMA_OWNER_SECRET, FORMA_ADMIN_KEY ve varsa FORMA_CUSTOMER_SECRET farklı kalmalı. FORMA_DB işletme dosyasını gösterir. Yanında aynı adın sonuna .owner.sqlite eklenmiş hesap dosyası bulunmalıdır.
3. .env.yayin içinde PUBLIC_ORIGIN değerini kendi HTTPS kök adresinle değiştir (örneğin https://site.example). BIND_HOST=127.0.0.1 kullan. PORT ile aynı makinedeki ters vekilin hedefini eşleştir. Kabuktan devralınan değişkenler dosyadakilere üstün gelir.
4. Paket dizininde hizmet kullanıcısıyla node --env-file=.env.yayin denetle.mjs çalıştır. Hataları gider. Bu komut sunucu açmaz, sertifika, posta, ödeme veya dış erişimi doğrulamaz. İlk kurulum için güncel paket gerekir. Eski sahip veritabanında önce yedek alıp yerel geçişi tamamla.
5. node --env-file=.env.yayin server.mjs ile başlat. Caddyfile.example içindeki alan adını ve portu düzenle. Ters vekil yalnızca uygulamaya yönlendirsin, paket dizinini sunmasın. HTTPS, giriş hız sınırı ve güvenlik duvarını denetle. TRUST_PROXY=1 ancak vekil X-Real-IP değerini kendisi yazıyorsa kullanılmalı.
6. /panel.html üzerinden sahip girişi, çıkış ve yeni daveti doğrula. Kullanıcı işlemlerini açmadan önce yedek dönüşünü ayrı bir dizinde dene. Sorunda hizmeti durdur, önceki paket ve eşleşen veritabanlarıyla gizli ayarları birlikte geri al. Sahip parolasını yenilemek için yayını durdurup özgün yerel ayarlarla yalnızca 127.0.0.1 üzerinde yerel kurtarmayı kullan. Aynı verilerle iki sunucu başlatma.

Bu yöntem doğrudan Node.js içindir. Hazır Compose ayarları parolalı paneli otomatik etkinleştirmez.

Elle yapılandırma
Node.js 24 ile bu klasörde node server.mjs çalıştır.
http://127.0.0.1:3000 adresini aç. PORT ortam değişkeni ile portu değiştirebilirsin.
Sadece yerel adrese bağlanır. İnternete açmadan önce alan adı kökünde HTTPS ters vekil yapılandır.
PUBLIC_ORIGIN ortam değişkenine https://alan.adin yaz (sonunda eğik çizgi yok).
Ters vekilde ziyaretçi başına hız sınırı ve spam koruması ekle. Özel kayıt dosyalarını yayımlama.
Sunucuyu dizin listeleyen bir statik servisten sunma. Veriler requests.sqlite dosyasındadır.
Veri saklama, yedekleme, aydınlatma metni ve silme süreçlerini işletme belirlemelidir.
node server.mjs key        Yönetim anahtarı üretir. FORMA_ADMIN_KEY olarak sunucuda tanımla.
Panel: /panel.html (anahtar tanımlanmadığı sürece veri erişimi kapalıdır).
Site sahibi Görevli erişimleri bölümünden kişiye özel 30 günlük anahtar oluşturur. Ana yönetim anahtarını paylaşma.
İşletme görevlisi müşteri verilerine erişir ve talepleri yönetir. Stok görevlisi yalnızca ürün miktarları ve uyarı sınırlarını yönetir.
İşten ayrılanların erişimini kaldır. Geri yüklemeden sonra görevli anahtarlarını yeniden oluştur.
Zamanlı yedek için FORMA_AUTO_BACKUP_DIR ile yayın klasörü dışında özel bir mutlak dizin (0700) seç.
Sunucu ilk kopyayı açılışta alır. Her saat kontrol eder ve 24 saat dolunca yeniler.
FORMA_BACKUP_KEEP 2–365 kopya saklar (varsayılan 14). Aynı disk arızaya karşı korumaz.
Yönetici hesabı ve yapılandırma dosyalarını ayrıca güvenli bir konumda tut.
node server.mjs rotate /data/otomatik    Hemen doğrulanmış bir kopya alır
node server.mjs backup /data/yedek.sqlite    Yeni bir dosyaya yedek alır
node server.mjs verify /data/yedek.sqlite    SQLite bütünlüğünü ve tablo adlarını denetler
FORMA_DB=/data/yeni.sqlite node server.mjs restore /data/yedek.sqlite
İsteğe bağlı panel yedekleri için HTTPS PUBLIC_ORIGIN, FORMA_DB ve FORMA_SERVER_BACKUP=1 kullan.
Yalnız site sahibi yedek oluşturabilir, listeleyebilir ve doğrulayabilir. Panel dosya sunmaz.
Kopyalar veritabanı dosya adına .yedekler eklenen dizinde tutulur. 30 kopyadan önce ayrı bir diske arşivle.
Geri yükleme için boş bir dosya yolu seç. Yedeği web dizininin dışında tut.
Geçiş öncesi hizmeti durdur. Yeni FORMA_DB yolunu kullan. Sipariş ve ödeme kayıtlarını karşılaştır.
node server.mjs list       Kayıtları yalnızca sunucu terminalinde gösterir
node server.mjs confirm ID Talebi onaylar
node server.mjs cancel ID  Talebi iptal eder ve varsa kapasiteyi açar
node server.mjs complete ID Talebi kapatır
Randevular Türkiye saatine göre ayarlanır. Süre ve tatiller config.json içinde saklanır. Masa rezervasyonunda kişi sayısı, diğer randevularda bir yer ayrılır.
Müşteriye e-posta ile yanıtı işletme gönderir. Node.js için veriler requests.sqlite içinde saklanır.
Alternatif çalıştırma: docker compose up --build -d
Konteyner komutu örneği: docker compose exec site node server.mjs list
Docker Compose adı değişirse başka bir veri birimi kullanılabilir. Birim yedeğini koru.
node server.mjs stock          Stok listesini yazdırır
node server.mjs stock SKU 10   Satılabilir miktarı 10 olarak ayarlar
İlk miktar sadece yeni ürünlerde uygulanır. SKU değerlerini yeniden kullanma.
Çevrimdışı ödeme bağlantıları ve dış hizmetler burada otomatik doğrulanmaz.

PayTR seçildiğinde:
Sunucu ortamına PAYTR_ID, PAYTR_KEY, PAYTR_SALT ve PUBLIC_ORIGIN (örnek https://magaza.example.com) gir.
Anahtarları public klasörüne, GitHub'a veya editöre kaydetme.
Bildirim adresi PUBLIC_ORIGIN + /api/paytr. Satıcı panelinde aynı URL'yi ayarla.
Caddyfile.example dosyasındaki alan adını değiştir. Sunucuya yalnızca güvenilir vekilden erişim varsa
ve vekil X-Real-IP başlığını gerçek kullanıcı IP adresiyle değiştiriyorsa TRUST_PROXY=1 ayarla.
Önce PAYTR_MODE=test ile sağlayıcının test ortamında dene. PAYTR_MODE=live gerçek işlem açar.
Tek çekim ve TL desteklenir. Test siparişleri satışa çevrilmez ve stokları geri verilir.
Ödeme bekleme süresi 45 dakika. review durumunda kayıtları PayTR paneliyle karşılaştır.
Hesaplı mağazada tamamlanan sipariş için müşteri tek iade talebi açabilir. Panelde İadeler üzerinden karar ve teslim kaydından sonra harici işlem referansı girilebilir. Ödeme iptali veya iadesi otomatik yapılmaz. Ödenen ürünlerde iade sonrası stok kontrolü gerekir.
https://dev.paytr.com/iframe-api/iframe-api-1-adim
https://dev.paytr.com/iframe-api/iframe-api-2-adim
Sürüm yenilerken mevcut veritabanını koru.`);
  if(settings.customers){
    config.files.push('hesabim.html','customer.js');
    entries.set('public/hesabim.html',customerHTML);
    entries.set('public/customer.js','('+customerUI.toString()+')();');
    entries.set('customers.mjs',setupMail.toString()+'\nexport default '+customerService.toString());
    entries.set('package.json',JSON.stringify({private:true,type:'module',engines:{node:'>=24'},dependencies:{'better-auth':'1.7.32',nodemailer:'11.1.0'}},null,2));
    entries.set('config.json',JSON.stringify(config,null,2));
    entries.set('.dockerignore',entries.get('.dockerignore')+'!customers.mjs\n!package.json\n');
    entries.set('Dockerfile',entries.get('Dockerfile').replace('USER node',
      'COPY --chown=node:node customers.mjs package.json ./\nRUN --mount=type=secret,id=npm_ca if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi; npm install --omit=dev --ignore-scripts --no-audit --no-fund\nUSER node'));
    entries.set('compose.yaml',entries.get('compose.yaml').replace('      - PUBLIC_ORIGIN','      - PUBLIC_ORIGIN\n      - FORMA_CUSTOMER_SECRET\n      - FORMA_MAIL_MODE\n      - FORMA_VERIFY_EMAIL\n      - SMTP_HOST\n      - SMTP_PORT\n      - SMTP_FROM\n      - SMTP_USER\n      - SMTP_PASS'));
    entries.set('KURULUM.txt',`Müşteri hesapları açık. Önce npm install --omit=dev --ignore-scripts çalıştır.
PUBLIC_ORIGIN için yerelde http://127.0.0.1:3000 veya yayında HTTPS adresini kullan.
node server.mjs key ile ayrı bir anahtar üret ve FORMA_CUSTOMER_SECRET olarak sunucuda sakla.
Docker imajı paketleri kurar. Aynı ortam değişkenlerini Compose için de ayarla.
Hesap adresi /hesabim.html. Misafir siparişleri sonradan hesaba aktarılmaz.
Posta varsayılan olarak kapalıdır. HTTPS üzerinde parola yenileme için FORMA_MAIL_MODE=smtp seç.
SMTP_HOST, SMTP_PORT (varsayılan 465), SMTP_FROM, SMTP_USER ve SMTP_PASS ortam değişkenlerini tanımla.
Adres doğrulamasını zorunlu tutmak için FORMA_VERIFY_EMAIL=1 kullan. Bağlantı sorgularını günlüklere kaydetme.
Yerel Node denemesinde FORMA_MAIL_MODE=local ve yalnız sana açık mutlak FORMA_MAIL_DIR dizinini kullan.
Yerel posta 127.0.0.1 veya localhost gerektirir. Test bitince ileti dosyalarını sil.
Yedekler müşteri bilgilerini içerir. Nodemailer 11.1.0 (MIT-0) · https://nodemailer.com
Better Auth 1.7.32 (MIT) · https://github.com/better-auth/better-auth

`+entries.get('KURULUM.txt'));
  }
  if(config.newsletters){
    config.files.push('bulten.onay.html','bulten.js');
    entries.set('config.json',JSON.stringify(config,null,2));
    entries.set('public/bulten.js','('+confirmNewsletter.toString()+')();');
    entries.set('public/bulten.onay.html',`<!doctype html><html lang="tr"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
      <title>Bülten tercihi</title><style>
      body{font:18px/1.5 system-ui;color:#173932;background:#f3f7f6;margin:0 auto;padding:10vh 6vw;max-width:32em}
      button{background:#07594e;color:white;padding:14px 20px;border:0;border-radius:6px;font:inherit;cursor:pointer}
      a{display:block;color:#07594e;margin-top:2rem}:focus-visible{outline:3px solid #1358aa;outline-offset:4px}
      </style><main><h1>Bülten tercihi</h1><p role="status">Tercihinizi kaydetmek için işlemi onaylayın.</p>
      <button hidden></button><a href="/">Ana sayfaya dön</a></main><script src="/bulten.js"></script></html>`);
    entries.set('public/panel.html',entries.get('public/panel.html').replace('</style>',`
      #newsletterPanel{background:white;padding:18px;margin:18px 0;border:1px solid #c8d6d3;border-radius:10px}
      #newsletterPanel summary{font-weight:600;color:#07594e}#subscriberSearch{width:100%;margin:6px 0 14px}
      #subscriberList{padding:0;list-style:none;max-height:55vh;overflow:auto}
      #subscriberList li{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:14px 4px;border-top:1px solid #cadbd8;overflow-wrap:anywhere}
      #subscriberList span{flex:1 1 15em}#subscriberList button{background:#f9eeee;color:#8c2828}
      </style>`).replace('<details id="backupPanel"',`<details id="newsletterPanel" hidden>
      <summary>Onaylı bülten aboneleri</summary><p id="subscriberCount"></p>
      <label>Adres veya bülten ara<input type="search" id="subscriberSearch"></label>
      <button id="subscriberExport">Etkin listeyi indir · JSON</button>
      <ul id="subscriberList"></ul></details><details id="backupPanel"`));
    if(!settings.customers){
      entries.set('package.json',JSON.stringify({private:true,type:'module',dependencies:{nodemailer:'11.1.0'}},null,2));
      entries.set('.dockerignore',entries.get('.dockerignore')+'!package.json\n');
      entries.set('Dockerfile',entries.get('Dockerfile').replace('USER node',
        'COPY --chown=node:node package.json ./\nRUN npm install --omit=dev --ignore-scripts\nUSER node'));
    }
    entries.set('compose.yaml',entries.get('compose.yaml').replace('      - PUBLIC_ORIGIN',
      '      - PUBLIC_ORIGIN\n      - FORMA_NEWSLETTER_MODE'+(settings.customers?'':'\n      - SMTP_HOST\n      - SMTP_PORT\n      - SMTP_FROM\n      - SMTP_USER\n      - SMTP_PASS')));
    entries.set('KURULUM.txt',entries.get('KURULUM.txt')+`
Bülten talepleri varsayılan olarak mesaj kutusuna düşer. Onaylı liste için PUBLIC_ORIGIN ayarla.
Yerel denemede FORMA_NEWSLETTER_MODE=local, 127.0.0.1 ve yalnız sana açık mutlak FORMA_MAIL_DIR kullan.
HTTPS ile FORMA_NEWSLETTER_MODE=smtp için npm install --omit=dev --ignore-scripts çalıştır.
SMTP_HOST, SMTP_PORT, SMTP_FROM, SMTP_USER, SMTP_PASS ayarla. Nodemailer 11.1.0 (MIT-0) https://nodemailer.com
Onay bağlantıları 30 dakika geçerlidir. Eski talepler abone sayılmaz. Toplu gönderim yapılmaz.
`);
  }
  return entries;
}
