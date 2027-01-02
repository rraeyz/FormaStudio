// Optional, same-origin team service. The standalone editor does not use it.
import {textView,updateTexts} from './content.mjs';
import databaseTool from './backup.js';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
// Load only bundled local definitions. Project data is parsed as JSON.
const {verify,clientCopy,designerPatch}=runInNewContext(read('presets.js')+'\n'+read('model.js')+`
  function clientCopy(source){
    const p=verifyProject(source);
    delete p.cardPresets;
    delete p.sectionVariants;
    for(const key of ['client','notes','quote','maintenance','plan','handover','projectName'])p[key]='';
    p.phase=phases[0];
    for(const page of p.pages)for(const block of page.blocks){
      stripPrivateRecords(block);
      for(const row of block.rows)row.stock='';
    }
    return p;
  }
  ;({verify:verifyProject,clientCopy,designerPatch})`,{URL,atob,TextDecoder});
const enabled=process.env.FORMA_ACCOUNTS==='1';
const portable=read('FormaStudio.html');
const html=portable.replace('<html lang="tr">',enabled?
  '<html lang="tr" data-team="yes" data-accounts="yes">':'<html lang="tr" data-team="yes">')
  .replace('</head>',enabled?'<script defer src="/team/accounts.js"></script></head>':'</head>');
const publicRoot=process.env.PUBLIC_ORIGIN;
const canonical=publicRoot&&URL.canParse(publicRoot)&&/^https?:$/.test(new URL(publicRoot).protocol)
  ?new URL(publicRoot).origin+'/':'';
const landing=read('index.html')
  .replace('</head>',canonical?`<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${canonical}home/negative.jpg"></head>`:'</head>')
  .replace('<html lang="tr">',enabled?'<html lang="tr" data-team="yes" data-accounts="yes">':'<html lang="tr" data-team="yes">')
  .replaceAll('href="FormaStudio.html','href="/studio')
  .replace('<!--account-->',enabled?'<a href="/studio#hesap">Giriş yap</a>':'<a href="/studio#ekip">Ekip</a>');
const live=process.env.FORMA_DB||fileURLToPath(new URL('team.sqlite',import.meta.url));
if(await databaseTool('team',live))process.exit(0);
const db=new DatabaseSync(live);
db.exec(`PRAGMA busy_timeout=4000; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS members(space TEXT, name TEXT, role TEXT, digest TEXT UNIQUE, expires INTEGER, PRIMARY KEY(space,name));
 CREATE TABLE IF NOT EXISTS paused_members(
   member_digest TEXT PRIMARY KEY NOT NULL REFERENCES members(digest) ON DELETE CASCADE
 );
 CREATE VIEW IF NOT EXISTS enabled_members AS SELECT * FROM members
   WHERE digest NOT IN (SELECT member_digest FROM paused_members);
 CREATE TABLE IF NOT EXISTS revisions(space TEXT, id TEXT, rev INTEGER, title TEXT, author TEXT, updated TEXT, data TEXT, PRIMARY KEY(space,id,rev));
 CREATE TABLE IF NOT EXISTS text_drafts(
   owner TEXT NOT NULL REFERENCES members(digest) ON DELETE CASCADE,
   space TEXT NOT NULL,id TEXT NOT NULL,rev INTEGER NOT NULL,
   stamp TEXT NOT NULL,updated TEXT NOT NULL,edits TEXT NOT NULL,
   PRIMARY KEY(owner,space,id),FOREIGN KEY(space,id,rev) REFERENCES revisions(space,id,rev)
 );`);
// Eski tek proje atamalarını daha geniş bir yetki vermeden taşı.
db.exec('BEGIN IMMEDIATE');
try{
  const legacy=db.prepare("PRAGMA table_info(member_projects)").all().some(c=>c.name==='project_id'&&!c.pk);
  if(legacy)db.exec('ALTER TABLE member_projects RENAME TO member_projects_single');
  db.exec(`CREATE TABLE IF NOT EXISTS member_projects(
    member_digest TEXT NOT NULL REFERENCES members(digest) ON DELETE CASCADE ON UPDATE CASCADE,
    project_id TEXT NOT NULL, PRIMARY KEY(member_digest,project_id))`);
  if(legacy)db.exec(`INSERT INTO member_projects SELECT member_digest,project_id FROM member_projects_single;
    DROP TABLE member_projects_single`);
  const rolesSchema=db.prepare("SELECT sql FROM sqlite_schema WHERE name='project_roles' AND type='table'").get();
  const migrateRoles=rolesSchema&&!rolesSchema.sql.includes("'designer'");
  if(migrateRoles)db.exec('DROP TRIGGER IF EXISTS reset_project_roles; ALTER TABLE project_roles RENAME TO project_roles_old');
  db.exec(`CREATE TABLE IF NOT EXISTS project_roles(
    member_digest TEXT NOT NULL, project_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('viewer','editor','content','author','designer')),
    PRIMARY KEY(member_digest,project_id),
    FOREIGN KEY(member_digest,project_id) REFERENCES member_projects(member_digest,project_id)
      ON DELETE CASCADE ON UPDATE CASCADE);
    CREATE TRIGGER IF NOT EXISTS reset_project_roles AFTER UPDATE OF role ON members
    BEGIN DELETE FROM project_roles WHERE member_digest=NEW.digest; END;`);
  if(migrateRoles)db.exec('INSERT INTO project_roles SELECT member_digest,project_id,role FROM project_roles_old; DROP TABLE project_roles_old');
  db.exec('COMMIT');
}catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error;}
const projectScope=db.prepare('SELECT project_id FROM member_projects WHERE member_digest=? ORDER BY project_id');
const roleForProject=db.prepare('SELECT role FROM project_roles WHERE member_digest=? AND project_id=?');
function effectiveRole(member,id){
  if(!member||!id||['admin','client'].includes(member.role))return member?.role;
  return roleForProject.get(member.digest,id)?.role??member.role;
}
const scopeOf=digest=>projectScope.all(digest).map(row=>row.project_id);
const getDraft=db.prepare('SELECT rev,stamp,updated,edits FROM text_drafts WHERE owner=? AND space=? AND id=?');
const deleteDraft=db.prepare('DELETE FROM text_drafts WHERE owner=? AND space=? AND id=?');
const hash=v=>createHash('sha256').update(v).digest('hex');
const canWrite=role=>['admin','editor'].includes(role);
const [command,space,name,role,...projectIds]=process.argv.slice(2);
// Only the server operator may change an identity across workspaces.
if(['disable-account','enable-account'].includes(command)){
  if(space!==undefined||!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='disabled_accounts'").get())
    throw Error('Önce hesap sunucusunu başlat. E-posta adresini standart girdiden ver.');
  if(process.stdin.isTTY)console.error('Hesabın e-posta adresini girip dosya sonu gönderin.');
  const email=readFileSync(0,'utf8').trim().toLowerCase();
  db.exec('BEGIN IMMEDIATE');
  try{
    const user=db.prepare('SELECT id FROM user WHERE email=?').get(email);
    if(!user)throw Error('Hesap bulunamadı.');
    const disable=command==='disable-account';
    const result=disable?db.prepare('INSERT OR IGNORE INTO disabled_accounts VALUES(?,?)').run(user.id,Date.now()):
      db.prepare('DELETE FROM disabled_accounts WHERE user_id=?').run(user.id);
    if(disable)db.prepare('DELETE FROM session WHERE userId=?').run(user.id);
    db.exec('COMMIT');
    console.log(result.changes);
  }catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error;}
  db.close();process.exit(0);
}
if(command){
  if(![space,name].every(s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(s)))throw Error('Alan ve kullanıcı adını gir.');
  if((command==='invite'&&role==='admin')||(['add','invite'].includes(command)&&['editor','viewer','content','author','designer'].includes(role))){
    const key=randomBytes(32).toString('base64url');
    const digest=command==='invite'?'invite:'+hash(key):hash(key);
    db.exec('BEGIN IMMEDIATE');
    try{
      if(projectIds.length>32||new Set(projectIds).size!==projectIds.length||
        projectIds.some(id=>role==='admin'||!db.prepare('SELECT 1 FROM revisions WHERE space=? AND id=?').get(space,id)))
        throw Error('Bu alanda geçerli bir proje seç.');
      db.prepare('INSERT INTO members VALUES (?,?,?,?,?)').run(space,name,role,digest,Date.now()+(command==='invite'?2:30)*86400000);
      for(const projectId of projectIds)db.prepare('INSERT INTO member_projects VALUES(?,?)').run(digest,projectId);
      db.exec('COMMIT');
    }catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error;}
    console.log(key);
  }else if(command==='role'&&['editor','viewer','content','author','designer'].includes(role)){
    console.log(db.prepare("UPDATE members SET role=? WHERE space=? AND name=? AND role<>'client'").run(role,space,name).changes);
  }else if(command==='pause'){
    console.log(db.prepare(`INSERT OR IGNORE INTO paused_members(member_digest)
      SELECT digest FROM members WHERE space=? AND name=? AND expires>? AND digest NOT LIKE 'invite:%'`)
      .run(space,name,Date.now()).changes);
  }else if(command==='resume'){
    console.log(db.prepare(`DELETE FROM paused_members WHERE member_digest IN
      (SELECT digest FROM members WHERE space=? AND name=? AND expires>?)`).run(space,name,Date.now()).changes);
  }else if(command==='revoke'){
    console.log(db.prepare('DELETE FROM members WHERE space=? AND name=?').run(space,name).changes);
  }else throw Error('add, invite veya role ALAN AD editor|viewer|content|author|designer veya pause|resume|revoke ALAN AD');
  db.close();process.exit(0);
}
const accounts=enabled?await (await import('./accounts/server.mjs')).setupAccounts(db,hash):null;
const assistant=enabled?(await import('./accounts/assistant.mjs')).teamAssistant(db,process.env.BETTER_AUTH_SECRET):null;
const latest=db.prepare('SELECT COALESCE(MAX(rev),0) AS rev FROM revisions WHERE space=? AND id=?');
const server=createServer(async(req,res)=>{
  const json=(status,payload)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(payload));};
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'self' data:; connect-src 'self' data: blob:; img-src 'self' data: blob:; frame-src 'self' about:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  try{
    const url=new URL(req.url,'http://localhost');
    if(['GET','HEAD'].includes(req.method)){
      const path=url.pathname;
      if(['/','/index.html','/studio','/FormaStudio.html'].includes(path)){
        const download=path==='/FormaStudio.html';
        if(download)res.setHeader('Content-Disposition','attachment; filename="FormaStudio.html"');
        if(download||path==='/studio')res.setHeader('X-Robots-Tag','noindex');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
        return res.end(download?portable:path==='/studio'?html:landing);
      }
      if(/^\/home\/[a-z0-9-]+\.(jpg|woff2)$/.test(path)){
        let asset;
        try{asset=readFileSync(new URL('.'+path,import.meta.url));}
        catch{return json(404,{error:'Dosya bulunamadı.'});}
        res.writeHead(200,{'Content-Type':path.endsWith('.jpg')?'image/jpeg':'font/woff2','Cache-Control':'public,max-age=3600'});
        return res.end(asset);
      }
    }
    if(accounts&&(url.pathname.startsWith('/api/auth/')||['/team/account','/team/accept','/team/accounts.js','/team/members','/team/review'].includes(url.pathname)))
      return await accounts.route(req,res,url.pathname,json);
    const match=url.pathname.match(/^\/team\/projects(?:\/([a-f0-9-]{36})(?:\/(texts|design|delivery|history|[0-9]+))?)?$/);
    const shared=assistant&&url.pathname==='/team/assistant';
    if(!match&&!shared)return json(404,{error:'Bulunamadı.'});
    const viaAccount=accounts&&!req.headers.authorization&&req.headers['x-forma-space'];
    const member=()=>viaAccount?accounts.member(req):db.prepare('SELECT space,name,role,digest FROM enabled_members WHERE digest=? AND expires>?').get(hash((req.headers.authorization||'').replace(/^Bearer /,'')),Date.now());
    const user=await member();
    if(!user)return json(401,{error:viaAccount?'Oturum veya ekip üyeliği sona erdi.':'Anahtar geçersiz veya süresi doldu.'});
    if(shared){
      if(req.method!=='POST'||req.headers.origin!==process.env.PUBLIC_ORIGIN||req.headers['content-type']!=='application/json')
        return json(403,{error:'Kaynak doğrulanamadı.'});
      const chunks=[];let size=0;
      for await(const chunk of req){
        if((size+=chunk.length)>16384)return json(413,{error:'İstek çok büyük.'});
        chunks.push(chunk);
      }
      let data;
      try{data=JSON.parse(Buffer.concat(chunks));}catch{return json(400,{error:'Geçersiz istek.'});}
      const active=await member();
      if(!active||active.digest!==user.digest||(!viaAccount&&data?.action!=='run'))
        return json(403,{error:'Ekip yetkisi gerekli.'});
      return await assistant.handle(active,data,json);
    }
    const [,id,version]=match;
    const delivery=version==='delivery';
    if(delivery&&user.role!=='client')return json(403,{error:'Teslim yalnızca müşteri hesabına açıktır.'});
    const scope=scopeOf(user.digest);
    if(scope.length&&!scope.includes(id)&&(id||req.method!=='GET'))
      return json(403,{error:'Yalnızca atanmış projelere erişebilirsin.'});
    const texts=version==='texts',design=version==='design',role=effectiveRole(user,id);
    const restricted=role=>role==='content'||role==='author';
    if(design!==(role==='designer')&&(id||req.method!=='GET'))
      return json(403,{error:'Bu işlem tasarımcı erişimine uygun değil.'});
    const permitted=(role,action)=>(design&&role==='designer')||canWrite(role)||(texts&&restricted(role)&&!(role==='author'&&action==='commit'));
    if(texts&&!permitted(role))return json(403,{error:'Metin düzenleme izni yok.'});
    if(restricted(role)&&!texts&&(id||req.method!=='GET'))
      return json(403,{error:'Yalnızca güncel sürümün metinlerini düzenleyebilirsin.'});
    if(user.role==='client'){
      if(req.method!=='GET'||(version&&!delivery))return json(403,{error:'Yalnızca paylaşılan sürümü açabilirsin.'});
      const shared=db.prepare(`SELECT r.id,r.rev,r.updated,r.data FROM client_shares c
        JOIN revisions r ON r.space=? AND r.id=c.project_id AND r.rev=c.rev
        WHERE c.member_digest=?`).get(user.space,user.digest);
      if(!shared||id&&id!==shared.id)return json(404,{error:'Proje bulunamadı.'});
      const project=clientCopy(JSON.parse(shared.data));
      const review=db.prepare('SELECT decision,note,reviewed FROM client_reviews WHERE member_digest=? AND rev=?')
        .get(user.digest,shared.rev);
      if(delivery&&(review?.decision!=='approve'||url.searchParams.get('rev')!==String(shared.rev)))
        return json(409,{error:'Bu sürüm teslim için onaylı değil. Listeyi yenile.'});
      if(id)return json(200,{id,rev:shared.rev,project});
      return json(200,{space:user.space,name:user.name,role:user.role,
        projects:[{review,id:shared.id,rev:shared.rev,title:project.brand,updated:shared.updated}]});
    }
    if(req.method==='GET'){
      if(!id){
        const projects=db.prepare(`SELECT r.id,r.rev,r.updated,pr.role,
          CASE WHEN coalesce(pr.role,?) IN ('author','content','designer') THEN json_extract(r.data,'$.brand') ELSE r.title END AS title,
          CASE WHEN coalesce(pr.role,?) NOT IN ('author','content','designer') THEN r.author END AS author
          FROM revisions AS r LEFT JOIN project_roles pr ON pr.member_digest=? AND pr.project_id=r.id
          WHERE r.space=? AND (?=0 OR r.id IN (SELECT project_id FROM member_projects WHERE member_digest=?))
          AND r.rev=(SELECT MAX(rev) FROM revisions WHERE space=r.space AND id=r.id) ORDER BY r.updated DESC`)
          .all(user.role,user.role,user.digest,user.space,scope.length,user.digest).map(({role,author,...project})=>({
            ...project,...(role?{role}:{}),...(author==null?{}:{author})
          }));
        const settings=assistant?.info(user.space);
        return json(200,{space:user.space,name:user.name,role:user.role,scope:scope.length>1?scope:scope[0]??null,
          projects,...(settings?{assistant:settings}:{})});
      }
      if(version==='history')return json(200,db.prepare('SELECT rev,title,author,updated FROM revisions WHERE space=? AND id=? ORDER BY rev DESC LIMIT 50').all(user.space,id));
      const rev=version&&!texts&&!design?Number(version):latest.get(user.space,id).rev;
      const record=db.prepare('SELECT data FROM revisions WHERE space=? AND id=? AND rev=?').get(user.space,id,rev);
      if(design&&record)return json(200,{id,rev,project:clientCopy(JSON.parse(record.data))});
      if(texts&&record){
        const saved=getDraft.get(user.digest,user.space,id);
        const draft=saved?{rev:saved.rev,stamp:saved.stamp,updated:saved.updated,changes:JSON.parse(saved.edits)}:null;
        return json(200,{id,rev,draft,canCommit:permitted(role,'commit'),...textView(JSON.parse(record.data))});
      }
      return record?json(200,{id,rev,project:JSON.parse(record.data)}):json(404,{error:'Proje bulunamadı.'});
    }
    if(req.method!=='POST'||(version&&!texts&&!design)||!permitted(role))return json(403,{error:'Yazma izni yok.'});
    const origin=process.env.PUBLIC_ORIGIN||'http://127.0.0.1:'+server.address().port;
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{error:'Kaynak doğrulanamadı.'});
    const chunks=[];let size=0;
    for await(const chunk of req){
      size+=chunk.length;
      if(design&&size>2048)return json(413,{error:'Görünüm ayarları çok büyük.'});
      if(size>16*1024*1024)return json(413,{error:'Proje boyutu 16 MB sınırını aşıyor.'});
      chunks.push(chunk);
    }
    let project,base,changes,action,stamp;
    try{
      const payload=JSON.parse(Buffer.concat(chunks).toString());
      base=payload.rev;
      if(design){
        if(Object.keys(payload).some(k=>!['rev','changes'].includes(k)))throw Error();
        changes=payload.changes;
      }else if(texts){
        if(Object.keys(payload).some(k=>!['rev','changes','action','stamp'].includes(k)))throw Error();
        ({changes,action='commit',stamp=null}=payload);
        if(!['commit','draft','discard'].includes(action))throw Error();
      }else project=verify(payload.project);
    }catch{return json(422,{error:'Geçersiz proje.'});}
    if(!permitted(role,action))return json(403,{error:'Ekip sürümü oluşturma yetkin yok.'});
    const key=id||randomUUID();
    const active=await member();
    if(active?.digest!==user.digest||effectiveRole(active,id)!==role||!permitted(role,action))
      return json(403,{error:'İzin sona erdi.'});
    db.exec('BEGIN IMMEDIATE');
    try{
      const source=viaAccount?'enabled_account_members':'enabled_members';
      const grant=db.prepare(`SELECT role FROM ${source} WHERE digest=? AND expires>?`).get(user.digest,Date.now());
      const currentScope=scopeOf(user.digest);
      if(!grant||effectiveRole({...grant,digest:user.digest},id)!==role||
          JSON.stringify(currentScope)!==JSON.stringify(scope)||!permitted(role,action)){
        db.exec('ROLLBACK');return json(403,{error:'İzin sona erdi.'});
      }
      const rev=latest.get(user.space,key).rev;
      if(id&&!rev){db.exec('ROLLBACK');return json(404,{error:'Proje bulunamadı.'});}
      if(base!==rev){
        db.exec('ROLLBACK');return json(409,{error:design?'Yeni bir sürüm var. Görünümü yeniden aç.':texts?'Yeni bir sürüm var. Metinlerini kopyalayıp güncel sürümü aç.':'Yeni bir sürüm var. Çalışmanı ayrı proje olarak kaydet veya güncel sürümü aç.'});
      }
      if(design){
        const row=db.prepare('SELECT data FROM revisions WHERE space=? AND id=? AND rev=?').get(user.space,id,rev);
        const previous=JSON.parse(row.data);
        const patch=designerPatch(previous,changes);
        if(!patch){db.exec('ROLLBACK');return json(422,{error:'Değişiklik yok veya görünüm alanı kilitli ya da geçersiz.'});}
        project=verify({...previous,...patch});
        if(Buffer.byteLength(JSON.stringify(project))>16*1024*1024){
          db.exec('ROLLBACK');return json(413,{error:'Proje boyutu 16 MB sınırını aşıyor.'});
        }
      }
      if(texts){
        const owner=[user.digest,user.space,key];
        const previous=getDraft.get(...owner);
        if((previous?.stamp??null)!==stamp){
          db.exec('ROLLBACK');return json(409,{error:'Taslak başka bir sekmede değişti. Metinlerini kopyalayıp ekranı yeniden aç.'});
        }
        if(action==='discard'){
          deleteDraft.run(...owner);
          db.exec('COMMIT');return json(200,{draft:null});
        }
        if(previous&&previous.rev!==rev){
          db.exec('ROLLBACK');return json(409,{error:'Eski sürümdeki taslağı inceleyip kaldır.'});
        }
        const record=db.prepare('SELECT data FROM revisions WHERE space=? AND id=? AND rev=?').get(user.space,key,rev);
        const next=updateTexts(JSON.parse(record.data),changes);
        if(!next){db.exec('ROLLBACK');return json(422,{error:'Değişiklik yok veya metin alanı geçersiz.'});}
        project=verify(next);
        if(Buffer.byteLength(JSON.stringify(project))>16*1024*1024){
          db.exec('ROLLBACK');return json(413,{error:'Proje boyutu 16 MB sınırını aşıyor.'});
        }
        if(action==='draft'){
          const updated=new Date().toISOString(),stamp=randomUUID();
          db.prepare(`INSERT INTO text_drafts(owner,space,id,rev,stamp,updated,edits) VALUES(?,?,?,?,?,?,?)
            ON CONFLICT(owner,space,id) DO UPDATE SET stamp=excluded.stamp,updated=excluded.updated,edits=excluded.edits`)
            .run(...owner,rev,stamp,updated,JSON.stringify(changes));
          db.exec('COMMIT');return json(200,{draft:{stamp,updated,rev}});
        }
        deleteDraft.run(...owner);
      }
      db.prepare('INSERT INTO revisions VALUES(?,?,?,?,?,?,?)').run(user.space,key,rev+1,project.projectName||project.brand,user.name,new Date().toISOString(),JSON.stringify(project));
      db.exec('COMMIT');return json(201,{id:key,rev:rev+1});
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e;}
  }catch(error){
    if(res.headersSent)return;
    if(error?.code==='ERR_SQLITE_ERROR'&&error.errcode===13)
      return json(507,{error:'Sunucunun depolama alanı dolu. Çalışmanı yerel olarak sakla ve alan açılınca tekrar dene.'});
    json(500,{error:'İşlem tamamlanamadı.'});
  }
});
if(process.env.FORMA_AUTO_BACKUP_DIR)await databaseTool('team',live,['schedule']);
server.listen(Number(process.env.PORT||3100),process.env.BIND_HOST||'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
