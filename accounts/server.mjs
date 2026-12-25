import {betterAuth} from 'better-auth';
import {getMigrations} from 'better-auth/db/migration';
import {fromNodeHeaders,toNodeHandler} from 'better-auth/node';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';

export async function setupAccounts(db,hash){
  const origin=process.env.PUBLIC_ORIGIN,secret=process.env.BETTER_AUTH_SECRET;
  if(!origin||new URL(origin).origin!==origin||
    !(/^https:\/\//.test(origin)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))
    throw Error('Hesaplar için PUBLIC_ORIGIN adresini HTTPS veya yerel HTTP olarak ayarla.');
  if(!secret||secret.length<32)throw Error('BETTER_AUTH_SECRET için en az 32 karakterlik rastgele bir değer gerekli.');
  const registration=process.env.FORMA_REGISTRATION==='1';
  const options={
    appName:'FormaStudio',database:db,baseURL:origin,secret,
    emailAndPassword:{enabled:true,minPasswordLength:12,disableSignUp:!registration},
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
  const auth=betterAuth(options),handler=toNodeHandler(auth);
  const ui=readFileSync(new URL('ui.js',import.meta.url));
  const paths=new Set(['/api/auth/sign-in/email','/api/auth/sign-out','/api/auth/revoke-other-sessions',
    '/api/auth/update-user','/api/auth/change-password']);
  if(registration)paths.add('/api/auth/sign-up/email');
  const session=req=>auth.api.getSession({headers:fromNodeHeaders(req.headers)});
  const membership=db.prepare(`SELECT m.space,m.name,m.role,m.digest FROM members m
    JOIN account_members a ON a.member_digest=m.digest AND a.space=m.space
    WHERE a.user_id=? AND m.expires>?`);
  const invite=req=>'invite:'+hash(req.headers['x-forma-invite']||'');
  const lookup=db.prepare('SELECT space,name,role FROM members WHERE digest=? AND expires>?');
  function accept(req,id){
    db.exec('BEGIN IMMEDIATE');
    try{
      const digest=invite(req),entry=lookup.get(digest,Date.now());
      if(!entry||membership.all(id,Date.now()).some(m=>m.space===entry.space)){
        db.exec('ROLLBACK');return false;
      }
      db.prepare('DELETE FROM account_members WHERE user_id=? AND space=?').run(id,entry.space);
      const link='member:'+randomUUID();
      db.prepare('UPDATE members SET digest=?,expires=? WHERE digest=?').run(link,Date.now()+30*86400000,digest);
      db.prepare('INSERT INTO account_members VALUES(?,?,?)').run(link,id,entry.space);
      db.exec('COMMIT');return true;
    }catch(err){db.exec('ROLLBACK');throw err;}
  }
  async function route(req,res,path,json){
    if(path==='/team/accounts.js'&&req.method==='GET'){
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(ui);return;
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
    if(path==='/team/account'&&req.method==='GET'){
      const current=await session(req);
      if(!current)return json(200,{registration});
      const {id,name,email}=current.user;
      const spaces=membership.all(id,Date.now()).map(({space,name,role})=>({space,name,role}));
      const sessions=await auth.api.listSessions({headers:fromNodeHeaders(req.headers)});
      return json(200,{name,email,spaces,registration,sessionCount:sessions.length});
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
