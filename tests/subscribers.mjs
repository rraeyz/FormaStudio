import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync('service.js','utf8');
const store=runInNewContext(source+'\nnewsletterStore.toString()',{URL,TextEncoder,structuredClone});
const code=`export default function(createMail){const setupMail=createMail;return ${store}}`;
const {default:factory}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

test('Onaysız kayıt, yanlış tercih, süre aşımı, tekrar ve teslim hatası listeyi değiştirmez',async t=>{
  const db=new DatabaseSync(':memory:');
  const previous=process.env.FORMA_NEWSLETTER_MODE;
  t.after(()=>{
    db.close();
    if(previous===undefined)delete process.env.FORMA_NEWSLETTER_MODE;
    else process.env.FORMA_NEWSLETTER_MODE=previous;
  });
  process.env.FORMA_NEWSLETTER_MODE='local';
  let token,fail=false;
  const create=factory(()=>async message=>{
    if(fail)throw Error();
    token=message.text.match(/token=([a-f0-9]+)/)[1];
  });
  const topics={a:'Seramik dersleri'};
  const service=await create(db,topics,'http://127.0.0.1:3000',fn=>fn());
  const request=(choice='join',email='OKUR@example.test')=>service.request({topic:'a',choice,email},status=>status);
  assert.equal(await request('join','a@example.test,b@example.test'),422);
  assert.equal(await request(),202);
  assert.equal(await request(),429);
  assert.equal(service.confirm(token,'leave'),false);
  db.exec('UPDATE bulletin_pending SET created=1');
  assert.equal(service.confirm(token,'join'),false);
  assert.equal(service.list().length,0);
  fail=true;
  assert.equal(await request(),503);
  fail=false;
  assert.equal(await request(),202);
  const old=token;
  assert.ok(service.confirm(token,'join'));
  assert.equal(service.confirm(old,'join'),false);
  assert.equal(service.list()[0].email,'okur@example.test');
  assert.equal(await request(),202);
  const pending=token;
  assert.equal(await request('leave'),202);
  assert.ok(service.confirm(token,'leave'));
  assert.equal(service.confirm(pending,'join'),false);
  assert.equal(service.list().length,0);
  assert.equal(await request(),202);
  topics.a='Başka liste';
  assert.equal(service.confirm(token,'join'),false);
});
