import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {runInNewContext} from 'node:vm';
test('Workspace permissions, isolation, revocation and concurrent saves',{timeout:20000},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'forma-team-'));
  const env={...process.env,PORT:'0',PUBLIC_ORIGIN:'',FORMA_DB:join(dir,'test.sqlite')};
  const cli=(...args)=>execFileSync(process.execPath,['team.mjs',...args],{env,encoding:'utf8',stdio:'pipe'}).trim();
  const writer=cli('add','agency','idris','editor'),reader=cli('add','agency','read','viewer');
  const other=cli('add','different','guest','editor');
  const proc=spawn(process.execPath,['team.mjs'],{env});
  t.after(()=>{proc.kill();rmSync(dir,{recursive:true,force:true});});
  proc.stderr.on('data',d=>process.stderr.write(d));
  const origin=await Promise.race([once(proc.stdout,'data').then(([d])=>d.toString().trim()),once(proc,'exit').then(()=>{throw Error('Stopped');})]);
  const request=(key,path='',body)=>fetch(origin+'/team/projects'+path,{method:body?'POST':'GET',
    headers:{authorization:'Bearer '+key,origin,'content-type':'application/json'},body:body&&JSON.stringify(body)});
  assert.match(await (await fetch(origin)).text(),/data-team="yes"/);
  assert.equal((await fetch(origin+'/team.sqlite')).status,404);
  assert.equal((await request('')).status,401);
  const project=runInNewContext(['presets','model'].map(x=>readFileSync(x+'.js','utf8')).join('\n')+'\nfresh(1)');
  assert.equal((await request(reader,'',{rev:0,project})).status,403);
  assert.equal(cli('pause','agency','idris'),'1');
  assert.equal(cli('pause','agency','idris'),'0');
  assert.equal((await request(writer)).status,401);
  assert.equal((await request(writer,'',{rev:0,project})).status,401);
  assert.equal((await request(other)).status,200);
  assert.equal(cli('resume','agency','idris'),'1');
  const result=await request(writer,'',{rev:0,project});
  assert.equal(result.status,201);
  const {id}=await result.json();
  assert.equal((await (await request(reader)).json()).projects.length,1);
  assert.equal((await (await request(other)).json()).projects.length,0);
  assert.equal((await request(other,'/'+id)).status,404);
  assert.equal((await request(other,'/'+id,{rev:1,project})).status,404);
  const saves=await Promise.all(['A','B'].map(brand=>request(writer,'/'+id,{rev:1,project:{...project,brand}})));
  assert.deepEqual(saves.map(r=>r.status).sort(),[201,409]);
  assert.equal((await (await request(reader,'/'+id+'/1')).json()).project.brand,project.brand);
  assert.equal((await (await request(reader,'/'+id+'/history')).json()).length,2);
  const content=cli('add','agency','author','content');
  const story=structuredClone(project);
  story.projectName='Özel dosya adı';
  story.notes='İç not';
  story.pages[0].blocks.push({kind:'articles',title:'Dergi',rows:[
    {tag:'',title:'Yazı',body:'Kısa metin',image:'',alt:''},
    {tag:'',title:'Gizli taslak',body:'',image:'',alt:'',hidden:true}
  ]});
  const article=await (await request(writer,'',{rev:0,project:story})).json();
  const route='/'+article.id+'/texts';
  const list=await (await request(content)).json();
  assert.equal(list.role,'content');
  assert.ok(!JSON.stringify(list).includes(story.projectName));
  const texts=await (await request(content,route)).json();
  assert.ok(texts.fields.some(f=>f.value==='Yazı'));
  for(const privateValue of [story.notes,'Gizli taslak',story.pages[0].blocks[1].rows[0].title])
    assert.ok(!JSON.stringify(texts).includes(privateValue));
  const edit={rev:1,changes:{'0.title':'Yeni başlık','0.3.0.body':'Yeni içerik'}};
  assert.equal((await request(content,'/'+article.id)).status,403);
  assert.equal((await request(content,'/'+article.id+'/history')).status,403);
  assert.equal((await request(content,'',{rev:0,project})).status,403);
  assert.equal((await request(content,'/'+article.id,{rev:1,project})).status,403);
  assert.equal((await request(reader,route,edit)).status,403);
  assert.equal((await request(other,route,edit)).status,404);
  for(const key of ['color','0.3.1.title','0.1.0.tag','notes','0.3.0.stock']){
    assert.equal((await request(content,route,{rev:1,changes:{...edit.changes,[key]:'X'}})).status,422);
  }
  assert.equal((await request(content,route,edit)).status,201);
  assert.equal((await request(content,route,edit)).status,409);
  const previous=(await (await request(writer,'/'+article.id+'/1')).json()).project;
  previous.pages[0].title='Yeni başlık';
  previous.pages[0].blocks[3].rows[0].body='Yeni içerik';
  assert.deepEqual((await (await request(writer,'/'+article.id)).json()).project,previous);
  cli('role','agency','author','viewer');
  assert.equal((await request(content,route,{...edit,rev:2})).status,403);
  cli('revoke','agency','read');
  assert.equal((await request(reader)).status,401);
});

test('Workspace restores revision history without reviving member keys',t=>{
  const dir=mkdtempSync(join(tmpdir(),'forma-snapshot-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'team.sqlite'),target=join(dir,'restored.sqlite'),copy=join(dir,'copy.sqlite');
  const cli=(live,...args)=>execFileSync(process.execPath,['team.mjs',...args],{
    env:{...process.env,FORMA_DB:live},stdio:'pipe'});
  assert.throws(()=>cli(file,'backup',copy));
  cli(file,'add','studio','member','editor');
  const db=new DatabaseSync(file);
  db.prepare('INSERT INTO revisions VALUES(?,?,?,?,?,?,?)').run('studio','p',1,'Project','member','2027','{}');
  cli(file,'pause','studio','member');
  cli(file,'backup',copy);
  db.close();
  cli(file,'verify',copy);
  cli(target,'restore',copy);
  assert.throws(()=>cli(target,'restore',copy));
  const result=new DatabaseSync(target,{readOnly:true});
  assert.equal(result.prepare('SELECT count(*) n FROM members').get().n,0);
  assert.equal(result.prepare('SELECT count(*) n FROM paused_members').get().n,0);
  assert.equal(result.prepare('SELECT title FROM revisions').get().title,'Project');
  result.close();
  cli(target,'add','studio','member','editor');
});
