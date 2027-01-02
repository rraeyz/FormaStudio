import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {teamAssistant} from '../accounts/assistant.mjs';

const owner={space:'studio',role:'admin'},member={space:'studio',role:'editor'};
const settings={action:'save',provider:'router',token:'demo-for-tests-only',model:'example/test',limit:500,images:1,imageModel:'example/art'};
const result=(status,data)=>({status,data});
test('Ortak anahtar şifreli, erişim ve eşzamanlı harcama ekip bazında',async()=>{
  const db=new DatabaseSync(':memory:'),sent=[];
  const mock=async(url,opts)=>{
    sent.push([url,JSON.parse(opts.body)]);
    assert.equal(opts.headers.Authorization,'Bearer '+settings.token);
    return Response.json({choices:[{message:{content:'{"title":"Gün batımı"}'}}],data:[{b64_json:'AAAA'}],debug:settings.token});
  };
  const api=teamAssistant(db,'fixture',mock);
  assert.equal((await api.handle(member,settings,result)).status,403);
  const saved=await api.handle(owner,settings,result);
  assert.equal(saved.status,200);
  assert.ok(!JSON.stringify(saved).includes(settings.token));
  const row=db.prepare('SELECT * FROM assistant_settings').get();
  assert.ok(!Buffer.from(row.credential).includes(settings.token));
  const run={action:'run',task:'write',prompt:'Başlık',revision:saved.data.assistant.revision,model:'other',url:'https://example.org'};
  assert.equal((await api.handle({...member,space:'other'},run,result)).status,409);
  assert.equal((await api.handle({...member,role:'client'},run,result)).status,403);
  assert.equal((await api.handle(member,{...run,prompt:'x'.repeat(6001)},result)).status,400);
  const both=await Promise.all([member,owner].map(u=>api.handle(u,run,result)));
  assert.deepEqual(both.map(x=>x.status),[200,429]);
  assert.ok(!JSON.stringify(both).includes(settings.token));
  assert.equal(sent[0][0],'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(sent[0][1].model,settings.model);
  assert.equal(sent[0][1].max_tokens,240);
  const art={...run,task:'cover'};
  assert.equal((await api.handle(member,art,result)).status,200);
  assert.equal(sent[1][1].model,settings.imageModel);
  assert.equal((await api.handle(member,art,result)).status,429);
  assert.equal((await api.handle(member,{action:'remove'},result)).status,403);
  const edited=await api.handle(owner,{...settings,token:'',limit:1000},result);
  assert.equal(edited.data.assistant.usedImages,1);
  assert.equal((await api.handle(member,run,result)).status,409);
  run.revision=edited.data.assistant.revision;
  assert.equal((await teamAssistant(db,'changed',mock).handle(member,run,result)).status,503);
  assert.equal((await teamAssistant(db,'fixture',mock).handle(member,run,result)).status,200);
  assert.equal((await api.handle(owner,{action:'remove'},result)).status,200);
  assert.equal(api.info(owner.space),null);
  assert.equal((await api.handle(member,run,result)).status,409);
  assert.equal(sent.length,3);
  db.close();
});
test('Ortak sağlayıcı hatasında gizli veri açığa çıkmaz',async()=>{
  const db=new DatabaseSync(':memory:');
  for(const provider of ['gemini','openai']){
    const api=teamAssistant(db,'fixture',async()=>Response.json({error:settings.token},{status:401}));
    const {data}=await api.handle(owner,{...settings,provider,images:0,limit:3000},result);
    const run={action:'run',task:'write',prompt:'Test',revision:data.assistant.revision};
    const failure=await api.handle(member,run,result);
    assert.equal(failure.status,502);
    assert.ok(!JSON.stringify(failure).includes(settings.token));
    assert.equal((await api.handle(member,{...run,task:'logo'},result)).status,403);
  }
  db.close();
});
test('USD bütçesi eşzamanlı talepleri, görselleri ve yeniden yapılandırmayı kapsar',async()=>{
  const db=new DatabaseSync(':memory:');
  db.exec("CREATE TABLE assistant_usage(space TEXT PRIMARY KEY,day TEXT NOT NULL,tokens INTEGER NOT NULL,images INTEGER NOT NULL)");
  let calls=0;
  const api=teamAssistant(db,'fixture',async()=>{
    calls++;
    return Response.json({choices:[{message:{content:'{}'}}],data:[{b64_json:'AAAA'}]});
  });
  const pricing={daily:'0,00031',input:'1',output:'1',perImage:'0.01'};
  const config={...settings,limit:50000,pricing};
  assert.equal((await api.handle(owner,{...config,pricing:{...pricing,input:'-1'}},result)).status,400);
  const save=async()=> (await api.handle(owner,config,result)).data.assistant.revision;
  const run={action:'run',task:'write',prompt:'test',revision:await save()};
  const replies=await Promise.all([1,2].map(()=>api.handle(member,run,result)));
  assert.deepEqual(replies.map(r=>r.status),[200,429]);
  assert.equal(api.info('studio').reservedMicros,308);
  run.revision=await save();
  assert.equal((await api.handle(member,run,result)).status,429);
  assert.equal((await api.handle(member,{...run,task:'logo'},result)).status,429);
  assert.equal(calls,1);
  db.exec("UPDATE assistant_usage SET day='2000-01-01'");
  assert.equal((await api.handle(member,run,result)).status,200);
  assert.equal(api.info('studio').reservedMicros,308);
  db.close();
});
