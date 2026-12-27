import setupMail from '../mail.js';
import {twoFactor} from 'better-auth/plugins/two-factor';
import {betterAuth} from 'better-auth';
import {APIError} from 'better-auth/api';
import {getMigrations} from 'better-auth/db/migration';
import {fromNodeHeaders,toNodeHandler} from 'better-auth/node';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';

export async function setupAccounts(db,hash){
  const origin=process.env.PUBLIC_ORIGIN,secret=process.env.BETTER_AUTH_SECRET;
  if(!origin||new URL(origin).origin!==origin||
    !(/^https:\/\//.test(origin)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))
    throw Error('Hesaplar için PUBLIC_ORIGIN adresini HTTPS veya yerel HTTP olarak ayarla.');
  if(!secret||secret.length<32)throw Error('BETTER_AUTH_SECRET için en az 32 karakterlik rastgele bir değer gerekli.');
  const registration=process.env.FORMA_REGISTRATION==='1';
  const mail=await setupMail(origin,'/',()=>import('nodemailer'));
  const options={
    appName:'FormaStudio',database:db,baseURL:origin,secret,
    emailAndPassword:{enabled:true,minPasswordLength:12,disableSignUp:!registration,...mail?.password},
    plugins:[twoFactor({issuer:'FormaStudio',backupCodeOptions:{storeBackupCodes:'encrypted'}})],
    emailVerification:mail?.verification,
    databaseHooks:{session:{create:{before:async session=>{
      if(disabled.get(session.userId))throw new APIError('FORBIDDEN',{code:'ACCOUNT_DISABLED',message:'Hesap devre dışı.'});
    }}}},
    session:{expiresIn:7*86400,disableSessionRefresh:true},
    advanced:{ipAddress:{ipAddressHeaders:['x-forma-address']},cookiePrefix:'forma-studio',useSecureCookies:origin.startsWith('https:')},
    telemetry:{enabled:false},rateLimit:{enabled:true}
  };
  const migration=await getMigrations(options);
  await migration.runMigrations();
  db.exec(`CREATE TABLE IF NOT EXISTS account_members(
    member_digest TEXT PRIMARY KEY REFERENCES members(digest) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    space TEXT NOT NULL, UNIQUE(user_id,space)
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS client_shares(
    member_digest TEXT PRIMARY KEY NOT NULL REFERENCES members(digest) ON DELETE CASCADE ON UPDATE CASCADE,
    project_id TEXT NOT NULL, rev INTEGER NOT NULL
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS client_reviews(
    member_digest TEXT NOT NULL REFERENCES client_shares(member_digest) ON DELETE CASCADE,
    rev INTEGER NOT NULL, decision TEXT NOT NULL, note TEXT NOT NULL, reviewed TEXT NOT NULL,
    PRIMARY KEY(member_digest,rev)
  )`);
  // Also guard a session insert racing with an operator disabling the account.
  db.exec(`CREATE TABLE IF NOT EXISTS disabled_accounts(
    user_id TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    disabled_at INTEGER NOT NULL
  );
  CREATE VIEW IF NOT EXISTS enabled_account_members AS
    SELECT m.*,a.user_id FROM enabled_members m
    JOIN account_members a ON a.member_digest=m.digest AND a.space=m.space
    WHERE NOT EXISTS(SELECT 1 FROM disabled_accounts d WHERE d.user_id=a.user_id);
  CREATE TRIGGER IF NOT EXISTS reject_disabled_session BEFORE INSERT ON session
    WHEN EXISTS(SELECT 1 FROM disabled_accounts WHERE user_id=NEW.userId)
    BEGIN SELECT RAISE(ABORT,'Hesap devre dışı'); END;`);
  const disabled=db.prepare('SELECT 1 FROM disabled_accounts WHERE user_id=?');
  const auth=betterAuth(options),handler=toNodeHandler(auth);
  const ui=readFileSync(new URL('ui.js',import.meta.url));
  const paths=new Set(['/api/auth/sign-in/email','/api/auth/sign-out','/api/auth/revoke-other-sessions',
    '/api/auth/update-user','/api/auth/change-password']);
  for(const method of ['enable','disable','verify-totp','verify-backup-code'])
    paths.add('/api/auth/two-factor/'+method);
  if(registration)paths.add('/api/auth/sign-up/email');
  if(mail){
    paths.add('/api/auth/request-password-reset');
    paths.add('/api/auth/reset-password');
    if(mail.verify)paths.add('/api/auth/send-verification-email');
  }
  const session=async req=>{
    const current=await auth.api.getSession({headers:fromNodeHeaders(req.headers)});
    return current&&!disabled.get(current.user.id)?current:null;
  };
  const membership=db.prepare(`SELECT m.space,m.name,m.role,m.digest FROM enabled_account_members m
    WHERE m.user_id=? AND m.expires>?`);
  const invite=req=>'invite:'+hash(req.headers['x-forma-invite']||'');
  const lookup=db.prepare('SELECT space,name,role FROM members WHERE digest=? AND expires>?');
  function accept(req,id){
    db.exec('BEGIN IMMEDIATE');
    try{
      const digest=invite(req),entry=lookup.get(digest,Date.now());
      if(!entry||disabled.get(id)||db.prepare(`SELECT 1 FROM account_members a JOIN members m ON m.digest=a.member_digest
        WHERE a.user_id=? AND a.space=? AND m.expires>?`).get(id,entry.space,Date.now())){
        db.exec('ROLLBACK');return false;
      }
      db.prepare('DELETE FROM account_members WHERE user_id=? AND space=?').run(id,entry.space);
      const link='member:'+randomUUID();
      db.prepare('UPDATE members SET digest=?,expires=? WHERE digest=?').run(link,Date.now()+30*86400000,digest);
      db.prepare('INSERT INTO account_members VALUES(?,?,?)').run(link,id,entry.space);
      db.exec('COMMIT');return true;
    }catch(err){if(db.isTransaction)db.exec('ROLLBACK');throw err;}
  }
  async function route(req,res,path,json){
    if(path==='/team/accounts.js'&&req.method==='GET'){
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(ui);return;
    }
    if(mail?.verify&&path==='/api/auth/verify-email'&&req.method==='GET'){
      req.headers['x-forma-address']=req.socket.remoteAddress;
      return handler(req,res);
    }
    if(req.method==='POST'){
      if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')
        return json(403,{error:'Kaynak doğrulanamadı.'});
      if(paths.has(path)){
        if(path==='/api/auth/sign-up/email'&&!lookup.get(invite(req),Date.now()))
          return json(403,{error:'Geçerli bir ekip daveti gerekli.'});
        req.headers['x-forma-address']=req.socket.remoteAddress;
        return handler(req,res);
      }
    }
    const reviewing=path==='/team/review'&&req.method==='POST';
    if(reviewing||path==='/team/members'&&['GET','POST'].includes(req.method)){
      const actor=await member(req);
      if(actor?.role!==(reviewing?'client':'admin'))return json(403,{error:'Bu işlem için yetkin yok.'});
      if(req.method==='GET'){
        const rows=db.prepare(`SELECT name,role,expires,digest AS memberKey,c.project_id AS projectId,c.rev AS revision,digest IN (SELECT member_digest FROM paused_members) AS paused,CASE
          WHEN digest LIKE 'invite:%' THEN 'invite'
          WHEN digest LIKE 'member:%' THEN 'account'
          ELSE 'key' END AS kind FROM members LEFT JOIN client_shares c ON c.member_digest=digest WHERE space=? ORDER BY name`).all(actor.space);
        const projects=db.prepare(`SELECT id,title,rev FROM revisions r WHERE space=? AND rev=(
          SELECT MAX(rev) FROM revisions WHERE space=r.space AND id=r.id) ORDER BY updated DESC`).all(actor.space);
        const reviews=db.prepare(`SELECT m.name,r.rev,r.decision,r.note,r.reviewed FROM client_reviews r
          JOIN members m ON m.digest=r.member_digest WHERE m.space=? ORDER BY r.rev DESC`).all(actor.space);
        const members=rows.map(({memberKey,...item})=>({...item,scope:memberScope(db,memberKey),projectRoles:projectRoles(db,memberKey)}));
        return json(200,{members,registration,projects,reviews});
      }
      const chunks=[];
      let size=0;
      for await(const chunk of req){
        size+=chunk.length;
        if(size>4096)return json(413,{error:'İstek çok büyük.'});
        chunks.push(chunk);
      }
      let data;
      try{data=JSON.parse(Buffer.concat(chunks).toString());}catch{}
      if(reviewing){
        if(typeof data?.projectId!=='string'||!Number.isSafeInteger(data.rev)||
          !['approve','changes'].includes(data.decision)||typeof data.note!=='string'||
          data.note.length>600||data.decision==='changes'&&!data.note.trim())
          return json(422,{error:'Sürümü ve değerlendirme notunu kontrol et.'});
        const current=await member(req);
        if(current?.digest!==actor.digest)return json(403,{error:'Üyelik değişti.'});
        const saved=db.prepare(`INSERT OR IGNORE INTO client_reviews
          SELECT c.member_digest,c.rev,?,?,? FROM client_shares c
          JOIN enabled_account_members m ON m.digest=c.member_digest
          WHERE m.role='client' AND m.expires>? AND m.digest=? AND c.project_id=? AND c.rev=?`)
          .run(data.decision,data.note.trim(),new Date().toISOString(),Date.now(),actor.digest,data.projectId,data.rev);
        if(!saved.changes)return json(409,{error:'Sürüm değişti veya değerlendirildi. Proje listesini yenile.'});
        return json(201,{ok:true});
      }
      if(typeof data?.name!=='string'||!/^[a-zA-Z0-9_-]{1,48}$/.test(data.name)||
        !['invite','role','revoke','pause','resume','share','scope','projectRole'].includes(data.action)||
        (['invite','role'].includes(data.action)&&!['editor','viewer','content','author','designer'].includes(data.role)&&!(data.action==='invite'&&data.role==='client')))
        return json(422,{error:'Üye adı veya rol geçersiz.'});
      const current=await member(req);
      if(current?.digest!==actor.digest)return json(403,{error:'Oturum değişti.'});
      const {status,body}=updateMembership(db,hash,actor,data);
      return json(status,body);
    }
    if(path==='/team/account'&&req.method==='GET'){
      const current=await session(req);
      if(!current)return json(200,{registration,recovery:!!mail,verify:!!mail?.verify});
      const {id,name,email}=current.user;
      const spaces=membership.all(id,Date.now()).map(({space,name,role})=>({space,name,role}));
      const sessions=await auth.api.listSessions({headers:fromNodeHeaders(req.headers)});
      return json(200,{name,email,spaces,registration,twoFactor:!!current.user.twoFactorEnabled,sessionCount:sessions.length});
    }
    if(path==='/team/accept'&&req.method==='POST'){
      const current=await session(req);
      if(!current)return json(401,{error:'Önce giriş yap.'});
      if(!accept(req,current.user.id))return json(409,{error:'Davet geçersiz, süresi dolmuş veya zaten bu ekibe üyesin.'});
      return json(200,{ok:true});
    }
    return json(404,{error:'Bulunamadı.'});
  }
  async function member(req){
    const identity=await session(req);
    if(!identity)return null;
    return membership.all(identity.user.id,Date.now()).find(m=>m.space===req.headers['x-forma-space']);
  }
  return {route,member};
}

function projectRoles(db,digest){
  return Object.fromEntries(db.prepare('SELECT project_id,role FROM project_roles WHERE member_digest=? ORDER BY project_id')
    .all(digest).map(row=>[row.project_id,row.role]));
}
function memberScope(db,digest){
  const ids=db.prepare('SELECT project_id FROM member_projects WHERE member_digest=? ORDER BY project_id')
    .all(digest).map(row=>row.project_id);
  return ids.length>1?ids:ids[0]??null;
}

// Only a local operator can provision another administrator.
function updateMembership(db,hash,actor,{name,action,role,previous,expires,paused=0,scope,previousScope,previousRoles={},projectId,revision,previousRevision}){
  db.exec('BEGIN IMMEDIATE');
  const reject=(status,error)=>{
    db.exec('ROLLBACK');
    return {status,body:{error}};
  };
  try{
    const now=Date.now(),space=actor.space;
    const manager=db.prepare('SELECT role FROM enabled_account_members WHERE space=? AND digest=? AND expires>?').get(space,actor.digest,now);
    if(manager?.role!=='admin')return reject(403,'Yönetici izni sona erdi.');
    const entry=db.prepare('SELECT role,expires,digest,digest IN (SELECT member_digest FROM paused_members) AS paused FROM members WHERE space=? AND name=?').get(space,name);
    if(entry?.role==='admin')return reject(403,'Yönetici üyeliği sunucudan yönetilir.');
    const ids=scope==null?[]:Array.isArray(scope)?scope:[scope];
    if(action==='scope'||(action==='invite'&&scope!==undefined)){
      const exists=db.prepare('SELECT 1 FROM revisions WHERE space=? AND id=?');
      if(role==='client'||entry?.role==='client'||scope===undefined||(scope!==null&&!ids.length)||
        ids.length>32||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!exists.get(space,id)))
        return reject(422,'Bu alandan en fazla 32 farklı proje seç.');
    }
    function assign(digest){
      const remove=db.prepare('DELETE FROM member_projects WHERE member_digest=? AND project_id=?');
      for(const row of db.prepare('SELECT project_id FROM member_projects WHERE member_digest=?').all(digest))
        if(!ids.includes(row.project_id))remove.run(digest,row.project_id);
      const insert=db.prepare('INSERT OR IGNORE INTO member_projects VALUES(?,?)');
      for(const id of ids)insert.run(digest,id);
    }
    if(action==='invite'){
      if(entry)return reject(409,'Bu üye adı kullanılıyor. Önce mevcut üyeliği kontrol et.');
      const code=randomBytes(32).toString('base64url');
      db.prepare('INSERT INTO members VALUES(?,?,?,?,?)').run(space,name,role,'invite:'+hash(code),now+2*86400000);
      if(ids.length)assign('invite:'+hash(code));
      if(role==='client'){
        if(typeof projectId!=='string'||!Number.isSafeInteger(revision)||
          !db.prepare('SELECT 1 FROM revisions WHERE space=? AND id=? AND rev=?').get(space,projectId,revision))
          return reject(422,'Paylaşılacak projeyi ve sürümü seç.');
        db.prepare('INSERT INTO client_shares VALUES(?,?,?)').run('invite:'+hash(code),projectId,revision);
      }
      db.exec('COMMIT');return {status:201,body:{code}};
    }
    if(!entry||entry.role!==previous||entry.expires!==expires||entry.paused!==paused)
      return reject(409,'Üyelik değişti. Listeyi yenile.');
    if(['role','scope','projectRole'].includes(action)&&
        JSON.stringify(projectRoles(db,entry.digest))!==JSON.stringify(previousRoles))
      return reject(409,'Proje rolleri değişti. Listeyi yenile.');
    if(action==='scope'||action==='projectRole'){
      if(entry.expires<=now||JSON.stringify(memberScope(db,entry.digest))!==JSON.stringify(previousScope))
        return reject(409,'Proje erişimi değişti. Listeyi yenile.');
      if(action==='scope')assign(entry.digest);
      else{
        if(entry.role==='client'||typeof projectId!=='string'||!['viewer','editor','author','content','designer'].includes(role)||
          !db.prepare('SELECT 1 FROM member_projects WHERE member_digest=? AND project_id=?').get(entry.digest,projectId))
          return reject(422,'Atanmış bir proje ve geçerli bir rol seç.');
        if(role===entry.role)db.prepare('DELETE FROM project_roles WHERE member_digest=? AND project_id=?').run(entry.digest,projectId);
        else db.prepare(`INSERT INTO project_roles VALUES(?,?,?)
          ON CONFLICT(member_digest,project_id) DO UPDATE SET role=excluded.role`).run(entry.digest,projectId,role);
      }
    }else if(action==='share'){
      if(entry.role!=='client'||entry.expires<=now||typeof projectId!=='string'||
        !Number.isSafeInteger(previousRevision)||!Number.isSafeInteger(revision)||revision<=previousRevision)
        return reject(422,'Yalnızca aynı projenin daha yeni bir sürümünü paylaşabilirsin.');
      const result=db.prepare(`UPDATE client_shares SET rev=? WHERE member_digest=? AND project_id=? AND rev=?
        AND EXISTS(SELECT 1 FROM revisions WHERE space=? AND id=? AND rev=?)`)
        .run(revision,entry.digest,projectId,previousRevision,space,projectId,revision);
      if(!result.changes)return reject(409,'Paylaşım değişti. Listeyi yenile.');
    }else if(action==='pause'||action==='resume'){
      if(entry.expires<=now||entry.digest.startsWith('invite:')||!!entry.paused!==(action==='resume'))
        return reject(409,'Bu üyeliğin erişim durumu değiştirilemiyor.');
      if(action==='pause')db.prepare('INSERT INTO paused_members(member_digest) VALUES(?)').run(entry.digest);
      else db.prepare('DELETE FROM paused_members WHERE member_digest=?').run(entry.digest);
    }else if(action==='role'){
      if(entry.role==='client')return reject(403,'Müşteri rolü için ayrı bir davet gerekir.');
      if(entry.expires<=now)return reject(409,'Üyeliğin süresi dolmuş.');
      db.prepare('UPDATE members SET role=? WHERE space=? AND name=?').run(role,space,name);
    }else db.prepare('DELETE FROM members WHERE space=? AND name=?').run(space,name);
    db.exec('COMMIT');return {status:200,body:{ok:true}};
  }catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error;}
}
