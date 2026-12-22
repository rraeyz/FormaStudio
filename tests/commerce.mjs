import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {once} from 'node:events';
import {createHmac} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {runInNewContext} from 'node:vm';
const source=['presets','art','model','engine','export','service'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {fresh,serverEntries,priceInKurus}=runInNewContext(source+'\n;({fresh,serverEntries,priceInKurus})',
  {URL,TextEncoder,Blob,atob,structuredClone});
function shop(paytr=false){
  const p={...fresh(7),orders:true,paytr};
  p.pages[0].blocks[1].rows.forEach((r,i)=>Object.assign(r,{sku:'item'+i,stock:'1'}));
  return p;
}
async function launch(t,p){
  const dir=mkdtempSync(join(tmpdir(),'forma-order-'));
  const origin='https://shop.example';
  const env={...process.env,PORT:'0',PUBLIC_ORIGIN:origin,PAYTR_KEY:'fake',PAYTR_ID:'99',PAYTR_SALT:'salt',PAYTR_MODE:'test'};
  delete env.FORMA_DB;
  for(const [name,value] of serverEntries(p)){
    const f=join(dir,name);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,value);
  }
  writeFileSync(join(dir,'fake.mjs'),`global.fetch=async(url,{body})=>{
    if(url!=='https://www.paytr.com/odeme/api/get-token'||body.get('test_mode')!=='1'||body.get('payment_amount')!=='65000')throw Error();
    return {ok:true,json:async()=>({status:'success',token:'fake-token'})};
  }`);
  const proc=spawn(process.execPath,['--import','./fake.mjs','server.mjs'],{cwd:dir,env});
  t.after(()=>{proc.kill();rmSync(dir,{recursive:true,force:true});});
  proc.stderr.on('data',d=>process.stderr.write(d));
  const url=await Promise.race([once(proc.stdout,'data').then(([d])=>d.toString().trim()),once(proc,'exit').then(()=>{throw Error('Server stopped');})]);
  const cli=(...args)=>execFileSync(process.execPath,['server.mjs',...args],{cwd:dir,encoding:'utf8',env,stdio:'pipe'});
  const send=(items=[{id:'item0',qty:1}])=>fetch(url+'/api/requests',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({name:'Müşteri',email:'a@shop.test',kind:'orders',address:'test',phone:'5555555555',items})});
  const notify=(ref,total='65000',bad=false)=>{
    const oid=ref.replaceAll('-','');
    const hash=createHmac('sha256','fake').update(oid+'saltsuccess'+total).digest('base64');
    return fetch(url+'/api/paytr',{method:'POST',body:new URLSearchParams({merchant_oid:oid,status:'success',currency:'TL',
      total_amount:total,payment_amount:total,test_mode:'1',hash:bad?'invalid':hash})});
  };
  return {cli,send,notify,stock:()=>JSON.parse(cli('stock')).map(x=>x.units)};
}
test('Inventory uses explicit SKU and TL prices use integer kuruş',()=>{
  assert.equal(priceInKurus('₺ 19,9'),1990);assert.equal(priceInKurus('1.200,95'),null);
  const p=shop(true),r=p.pages[0].blocks[1].rows[0];
  r.sku='item1';assert.throws(()=>serverEntries(p));
  r.sku='item0';r.tag='Fiyat sor';assert.throws(()=>serverEntries(p));
  r.tag='12 TL';r.stock='-3';assert.throws(()=>serverEntries(p));
});
test('No overselling, atomic mixed basket, exact-once restock',async t=>{
  const {send,stock,cli}=await launch(t,shop());
  const results=await Promise.all([send(),send()]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
  const {ref}=await results.find(r=>r.ok).json();
  assert.equal((await send([{id:'item1',qty:1},{id:'item0',qty:1}])).status,409);
  assert.deepEqual(stock(),[0,1,1]);
  cli('cancel',ref);assert.throws(()=>cli('cancel',ref));
  assert.deepEqual(stock(),[1,1,1]);
  cli('stock','item0','21');assert.deepEqual(stock(),[21,1,1]);
});
test('Local provider fixture verifies signed callback, replay safety, wrong total and test isolation',async t=>{
  const {send,stock,notify,cli}=await launch(t,shop(true));
  const {ref,token}=await (await send()).json();
  assert.equal(token,'fake-token');assert.equal(stock()[0],0);
  const status=()=>JSON.parse(cli('list')).find(x=>x.id===ref).payment;
  assert.equal((await notify(ref,'65000',true)).status,403);
  assert.equal(status(),'pending');assert.throws(()=>cli('confirm',ref));
  assert.equal(await (await notify(ref)).text(),'OK');assert.equal(status(),'test');
  assert.equal(await (await notify(ref)).text(),'OK');assert.equal(stock()[0],1);
  const second=await (await send()).json();
  await notify(second.ref,'1');
  assert.equal(JSON.parse(cli('list')).find(x=>x.id===second.ref).payment,'review');
  assert.throws(()=>cli('complete',second.ref));
});
