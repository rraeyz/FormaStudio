import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync,spawn} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';

test('Zamanlı ekip yedeği, saklama sınırı ve temiz dizine dönüş',async t=>{
  const root=mkdtempSync(join(tmpdir(),'forma-daily-'));
  const live=join(root,'ekip.sqlite'),folder=join(root,'kopyalar');
  const env={...process.env,FORMA_DB:live,PORT:'0',FORMA_AUTO_BACKUP_DIR:folder,FORMA_BACKUP_KEEP:'2'};
  let proc;
  t.after(()=>{proc?.kill();rmSync(root,{recursive:true,force:true});});
  const cli=(...args)=>execFileSync(process.execPath,['team.mjs',...args],{env,stdio:'pipe'});
  const files=()=>readdirSync(folder).filter(n=>n.startsWith('forma-team-')).sort();
  cli('add','studio','deneme','viewer');
  proc=spawn(process.execPath,['team.mjs'],{env,stdio:'ignore'});
  for(let i=0;i<100;i++){
    try{if(files().length)break;}catch(e){if(e.code!=='ENOENT')throw e;}
    await wait(50);
  }
  assert.equal(files().length,1);
  const first=files()[0];
  assert.equal(statSync(join(folder,first)).mode&0o777,0o600);
  const foreign=join(folder,'elle.sqlite');
  writeFileSync(foreign,'sakla');
  cli('rotate',folder);
  cli('rotate',folder);
  assert.equal(files().length,2);
  assert.ok(!files().includes(first));
  assert.equal(readFileSync(foreign,'utf8'),'sakla');
  const copy=join(folder,files()[1]);
  cli('verify',copy);
  const preserved=files();
  env.FORMA_BACKUP_KEEP='1';
  assert.throws(()=>cli('rotate',folder));
  env.FORMA_BACKUP_KEEP='2';
  env.FORMA_DB=foreign;
  assert.throws(()=>cli('rotate',folder));
  assert.deepEqual(files(),preserved);
  env.FORMA_DB=join(root,'geri.sqlite');
  cli('restore',copy);
  assert.throws(()=>cli('restore',copy));
  const db=new DatabaseSync(env.FORMA_DB);
  assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,0);
  db.close();
});
