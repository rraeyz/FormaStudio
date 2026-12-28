import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {runInNewContext} from 'node:vm';
const source=['presets','art','model','experience','engine','export','backup','mail','service'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {fresh,serverEntries,siteEntries,block}=runInNewContext(source+'\n;({fresh,serverEntries,siteEntries,block})',
  {URL,TextEncoder,Blob,atob,structuredClone});
test('Server bundle is opt-in and separate',()=>{
  const p=fresh(0);
  assert.throws(()=>serverEntries(p));
  p.orders=true;assert.throws(()=>serverEntries(p));
  p.orders=false;p.inbox=true;
  assert.doesNotMatch(siteEntries(p).get('index.html'),/visitor\.js/);
  p.book=true;p.start=15;p.end=10;
  assert.throws(()=>serverEntries(p));
});
test('Local SQLite service, capacity, cancellation, order and message',{timeout:20000},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'forma-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const p={...fresh(7),book:true,orders:true,inbox:true,notes:'PRIVATE',client:'PRIVATE'};
  p.pages[0].blocks.splice(1,0,block('features'));
  const bundle=serverEntries(p);
  for(const [path,value] of bundle){
    const file=join(dir,path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,value);
    assert.ok(!value.includes('PRIVATE'));
  }
  const proc=spawn(process.execPath,['server.mjs'],{cwd:dir,env:{...process.env,PORT:'0',PUBLIC_ORIGIN:''}});
  t.after(()=>{proc.kill();});
  proc.stderr.on('data',d=>process.stderr.write(d));
  const url=await Promise.race([once(proc.stdout,'data').then(([d])=>d.toString().trim()),
    once(proc,'exit').then(()=>{throw Error('Server stopped')})]);
  const get=path=>fetch(url+path);
  const send=(data,origin=url)=>fetch(url+'/api/requests',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify({name:'Ada',email:'a@b.co',...data})});
  const cli=(...args)=>execFileSync(process.execPath,['server.mjs',...args],{cwd:dir,encoding:'utf8'});
  const html=await (await get('/')).text();
  assert.match(html,/data-buy="0-2-0"/);
  for(const path of ['/config.json','/requests.sqlite','/server.mjs'])assert.equal((await get(path)).status,404);
  const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
  const slots=async()=>await (await get('/api/slots?day='+day)).json();
  const [slot]=await slots();assert.ok(slot);
  const book={kind:'book',slot};
  const replies=await Promise.all([send(book),send(book)]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[201,409]);
  const {ref}=await replies.find(r=>r.ok).json();
  assert.ok(!(await slots()).includes(slot));
  const track=async()=>await (await fetch(url+'/api/track',{method:'POST',headers:{origin:url,'Content-Type':'application/json'},
    body:JSON.stringify({ref,email:'a@b.co'})})).json();
  assert.equal((await track()).calendar,undefined);
  cli('confirm',ref);
  const {calendar}=await track();
  assert.ok(calendar.includes('DTSTART:'+day.replaceAll('-','')+'T060000Z'));
  assert.ok(calendar.includes('DTEND:'+day.replaceAll('-','')+'T070000Z'));
  assert.ok(!calendar.includes(ref)&&!calendar.includes('a@b.co'));
  cli('cancel',ref);
  assert.equal((await track()).calendar,undefined);
  assert.ok((await slots()).includes(slot));
  assert.equal((await send({kind:'book',slot:'2000-01-01T12:00'})).status,409);
  assert.equal((await send({kind:'inbox',message:'Merhaba'},'https://invalid.example')).status,403);
  assert.equal((await send({kind:'inbox',message:'Merhaba'})).status,201);
  assert.equal((await send({kind:'orders',items:[{id:'absent',qty:3}]})).status,422);
  const order=await send({kind:'orders',items:[{id:'0-2-0',qty:2,price:'0'}]});
  assert.equal(order.status,201);
  const item=JSON.parse(JSON.parse(cli('list')).find(r=>r.kind==='orders').items)[0];
  assert.equal(item.price,p.pages[0].blocks[2].rows[0].tag);
  assert.equal(item.qty,2);
});

test('Appointment configuration rejects invalid dates, all closed and impossible shifts',()=>{
  const p={...fresh(1),book:true};
  for(const patch of [{exceptions:'2027-02-29'},{closed:[0,1,2,3,4,5,6]},{duration:90,start:10,end:11}])
    assert.throws(()=>serverEntries({...p,...patch}));
  assert.equal(JSON.parse(serverEntries(p).get('config.json')).duration,60);
});

test('Shift boundaries, holidays, weekly closures and booking lengths across upgrades',{timeout:20000},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'forma-calendar-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const date=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
  const day=date(3),holiday=date(4),closed=date(5);
  const p={...fresh(1),book:true,start:9,end:11,exceptions:holiday,closed:[new Date(closed).getUTCDay()]};
  async function launch(duration){
    for(const [name,value] of serverEntries({...p,duration})){
      const f=join(dir,name);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,value);
    }
    const env={...process.env,PORT:'0',PUBLIC_ORIGIN:'',FORMA_ADMIN_KEY:randomUUID(),FORMA_DB:join(dir,'calendar.sqlite')};
    const proc=spawn(process.execPath,['server.mjs'],{cwd:dir,env});
    t.after(()=>{proc.kill();});
    const origin=await once(proc.stdout,'data').then(([d])=>d.toString().trim());
    return {
      move:(id,original,slot,revision=0)=>fetch(origin+'/api/admin',{method:'POST',
        headers:{origin,Authorization:'Bearer '+env.FORMA_ADMIN_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({command:'reschedule',id,original,slot,revision,previous:'new'})}),
      slots:async date=>(await fetch(origin+'/api/slots?day='+date)).json(),
      book:slot=>fetch(origin+'/api/requests',{method:'POST',headers:{origin,'Content-Type':'application/json'},
        body:JSON.stringify({kind:'book',name:'Ada',email:'a@b.co',slot})}),
      stop:async()=>{const exit=once(proc,'exit');proc.kill();await exit;}
    };
  }
  const first=await launch(45);
  assert.deepEqual(await first.slots(day),[day+'T09:00',day+'T09:45']);
  for(const off of [holiday,closed]){
    assert.deepEqual(await first.slots(off),[]);
    assert.equal((await first.book(off+'T09:00')).status,409);
  }
  const initial=await first.book(day+'T09:45');
  assert.equal(initial.status,201);
  const {ref}=await initial.json();
  await first.stop();
  const second=await launch(30);
  assert.deepEqual(await second.slots(day),[day+'T09:00',day+'T10:30']);
  assert.equal((await second.book(day+'T10:00')).status,409);
  const original=day+'T09:45',target=day+'T09:30';
  assert.equal((await second.move(ref,original,holiday+'T09:00')).status,409);
  assert.equal((await second.move(ref,original,day+'T10:30')).status,409);
  assert.equal((await second.move(ref,original,target)).status,200);
  assert.deepEqual(await second.slots(day),[day+'T09:00',day+'T10:30']);
  const reserved=await second.book(day+'T09:00');
  assert.equal(reserved.status,201);
  assert.equal((await second.move(ref,target,day+'T09:00',1)).status,409);
  const next=date(10)+'T09:00';
  const other=(await reserved.json()).ref;
  const sameTime=await Promise.all([second.move(ref,target,next,1),
    second.move(other,day+'T09:00',next)]);
  assert.deepEqual(sameTime.map(r=>r.status).sort(),[200,409]);
  await second.stop();
});

test('Clinic starters keep appointment data collection out of static sites',()=>{
  const {clinicProject,clinicStarters,verifyProject}=runInNewContext(source+'\n;({clinicProject,clinicStarters,verifyProject})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const plans=new Set();
  for(const key of Object.keys(clinicStarters)){
    const p=verifyProject(JSON.parse(JSON.stringify(clinicProject(key))));
    assert.equal(p.sector,'Sağlık & klinik');
    plans.add(p.pages[0].blocks.map(b=>b.kind).join('/'));
    const files=serverEntries(p),html=files.get('public/index.html');
    assert.equal(JSON.parse(files.get('config.json')).clinic,true);
    assert.doesNotMatch(siteEntries(p).get('index.html'),/id="next-slot"|data-kind="book"/);
    assert.match(html,/id="next-slot"/);
    assert.doesNotMatch(html,/name="message"|data-kind="orders"/);
  }
  assert.equal(plans.size,3);
});

test('Dining reservations enforce party capacity together and retain legacy booking defaults',{timeout:20000},async t=>{
  const directory=mkdtempSync(join(tmpdir(),'forma-tables-'));
  const {diningProject,verifyProject}=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+
    '\n;({diningProject,verifyProject})',{URL,TextEncoder,Blob,atob,structuredClone});
  assert.equal(verifyProject({...fresh(1),book:true}).tables,false);
  assert.equal(verifyProject({...fresh(0),book:true,tables:true}).tables,false);
  const dining={...diningProject('garden'),capacity:5,closed:[]};
  assert.equal(verifyProject(dining).partyLimit,undefined);
  assert.equal(verifyProject({...dining,partyLimit:20}).partyLimit,5);
  assert.equal(verifyProject({...dining,partyLimit:1.5}).partyLimit,undefined);
  const p=verifyProject({...dining,partyLimit:3});
  assert.equal(verifyProject(JSON.parse(JSON.stringify(p))).partyLimit,3);
  assert.equal(p.tables,true);
  assert.doesNotMatch(siteEntries(p).get('index.html'),/party-size/);
  for(const [name,data] of serverEntries(p)){
    const file=join(directory,name);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,data);
  }
  const proc=spawn(process.execPath,['server.mjs'],{cwd:directory,env:{...process.env,PORT:'0',PUBLIC_ORIGIN:'',FORMA_DB:join(directory,'test.sqlite')}});
  t.after(()=>{proc.kill();rmSync(directory,{recursive:true,force:true});});
  const origin=(await once(proc.stdout,'data'))[0].toString().trim();
  const day=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
  const slots=async n=>(await fetch(origin+'/api/slots?day='+day+'&guests='+n)).json();
  assert.deepEqual(await slots(4),[]);
  assert.deepEqual(await (await fetch(origin+'/api/next-slot?guests=4')).json(),[]);
  const [slot]=await slots(3);
  assert.ok(slot);
  const reserve=guests=>fetch(origin+'/api/requests',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({name:'Ada',email:'ada@example.test',kind:'book',slot,guests})});
  for(const n of [0,-1,4,6,1.5,undefined])assert.equal((await reserve(n)).status,422);
  assert.deepEqual((await Promise.all([reserve(3),reserve(3)])).map(r=>r.status).sort(),[201,409]);
  assert.ok((await slots(2)).includes(slot));
  assert.ok(!(await slots(3)).includes(slot));
  assert.equal((await reserve(2)).status,201);
  assert.ok(!(await slots(1)).includes(slot));
});

test('Blog pages keep distinct addresses and exclude draft content across exports',()=>{
  const {sourceEntries,render,verifyProject,newPage}=runInNewContext(source+'\n;({sourceEntries,render,verifyProject,newPage})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const p=fresh(4);
  p.inbox=true;p.url='https://example.org/dergi/';p.notes='Özel yazışma';
  p.pages.push({...newPage('Başka sayfa','features'),slug:'yazi-istanbul'});
  const rows=p.pages[0].blocks[1].rows;
  Object.assign(rows[0],{title:'İstanbul',articleBody:'Birinci paragraf\n\nİkinci paragraf',articleDate:'2026-02-30',
    articleAuthor:'Deniz </script>',articleTags:'Kent, Tarih, Kent',image:'data:image/png;base64,AQID',alt:'Kıyı'});
  Object.assign(rows[1],{articleSlug:'İstanbul',articleBody:'Özel adresli yazı',articleDate:'2024-02-29'});
  rows.push({...rows[0],hidden:true,articleBody:'Bekleyen yazı',articleSlug:'gizli'});
  const q=verifyProject(JSON.parse(JSON.stringify(p)));
  const index='yazi-istanbul-2.html',auto='yazi-istanbul-3.html';
  const files=siteEntries(q),bundle=sourceEntries(q),hosted=serverEntries(q);
  assert.ok(files.get(index).includes('Özel adresli yazı'));
  assert.ok(files.get(index).includes('29.02.2024'));
  assert.ok(files.get('index.html').includes('href="'+auto+'"'));
  const article=files.get(auto);
  assert.match(article,/<p>Birinci paragraf<\/p><p>İkinci paragraf<\/p>/);
  assert.equal(article.match(/<span>Kent<\/span>/g).length,1);
  assert.match(article,/src="assets\/image-[0-9a-f]+.png"/);
  const schema=JSON.parse(article.match(/application\/ld\+json">([^<]+)/)[1]);
  assert.equal(schema['@type'],'BlogPosting');
  assert.equal(schema.author.name,rows[0].articleAuthor);
  assert.equal(schema.datePublished,undefined);
  assert.equal(schema.url,p.url+auto);
  assert.ok(files.get('sitemap.xml').includes(schema.url));
  assert.ok(bundle.get(auto).includes('rel="stylesheet"'));
  assert.equal(hosted.get('public/'+auto),article);
  const standalone=render(q,0,true);
  assert.ok(standalone.includes('<details class="post-full">'));
  assert.ok(standalone.includes('Birinci paragraf'));
  assert.ok(!standalone.includes(auto));
  for(const html of [standalone,...files.values(),...hosted.values(),...bundle.values()]){
    if(typeof html==='string')assert.doesNotMatch(html,/Bekleyen yazı|Özel yazışma|yazi-gizli/);
  }
});

test('Sunuculu blog tek başına kurulabilir ve statik dosyalara yönetim aracı eklenmez',()=>{
  const p={...fresh(4),orders:false,book:false,inbox:false};
  const row=p.pages[0].blocks[1].rows[0];
  row.articleBody='Kıyıdaki ilk gün';
  const site=serverEntries(p);
  assert.match(site.get('public/panel.html'),/id="blogPanel"/);
  assert.match(site.get('public/index.html'),/<!--blog:/);
  assert.doesNotMatch(site.get('public/index.html'),/id="requests"/);
  assert.doesNotMatch(siteEntries(p).get('index.html'),/<!--blog:|blogPanel/);
  row.hidden=true;
  const contact=serverEntries({...p,inbox:true});
  assert.doesNotMatch(contact.get('public/panel.html'),/id="blogPanel"/);
  assert.doesNotMatch(contact.get('server.mjs'),/CREATE TABLE IF NOT EXISTS blog_entries/);
  assert.equal(JSON.parse(contact.get('config.json')).posts,undefined);
});

test('Panel yazısının eski bölüm bağlantısı taşınır ve kaynak kaybolunca yanlış bölümde görünmez',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const open=runInNewContext(source+'\n;blogService',{URL,TextEncoder,Blob,atob,structuredClone});
  const db=new DatabaseSync(':memory:');
  try{
    db.exec(`CREATE TABLE blog_extra(path TEXT PRIMARY KEY,back TEXT NOT NULL);
      INSERT INTO blog_extra VALUES('yazi-panel.html','index.html#part-1');`);
    const anchor={path:'yazi-kaynak.html',section:'Gezi',back:'index.html#part-1',row:{}};
    const load=posts=>open(db,{files:['index.html'],posts},fn=>fn());
    const path='yazi-panel.html';
    assert.equal(load([anchor]).posts.get(path).source,anchor.path);
    const other={...anchor,path:'yazi-baska.html'};
    assert.equal(load([other]).posts.has(path),false);
    const moved={...anchor,back:'gezi.html#part-3'};
    assert.equal(load([other,moved]).posts.get(path).back,moved.back);
    assert.equal(db.prepare('SELECT back FROM blog_extra WHERE path=?').get(path).back,moved.back);
  }finally{db.close();}
});

test('Koleksiyon alanları yedekte korunur ve yalnızca açık değerler yayımlanır',()=>{
  const {verifyProject,render,sourceEntries}=runInNewContext(source+'\n;({verifyProject,render,sourceEntries})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const p={...fresh(4),inbox:true};
  const b=p.pages[0].blocks[1];
  b.recordFields=[
    {id:'f1',label:'Ölçü <mm>',type:'number',visible:true},
    {id:'f2',label:'Müşteri kodu',type:'text',visible:'true'},
    {id:'f3',label:'Teslim',type:'date',visible:true},
    {id:'f4',label:'Bölge',type:'text',visible:true}
  ];
  b.rows[0].articleBody='Deneme yazısı';
  b.rows[0].recordValues={f1:'0',f2:'Gizli kayıt',f3:'2024-02-29',f4:'<em>Ayvalık</em>',other:'Fazla değer'};
  b.rows[1].hidden=true;
  b.rows[1].recordValues={f4:'Saklı taslak'};
  const q=verifyProject(JSON.parse(JSON.stringify(p)));
  const item=q.pages[0].blocks[1];
  assert.equal(item.recordFields[1].visible,false);
  assert.equal(item.rows[0].recordValues.f2,'Gizli kayıt');
  assert.equal(item.rows[0].recordValues.other,undefined);
  const single=render(q,0,true);
  assert.match(single,/Ölçü &lt;mm&gt;<\/dt><dd>0<\/dd>/);
  assert.match(single,/&lt;em&gt;Ayvalık&lt;\/em&gt;/);
  assert.match(single,/29\.02\.2024/);
  for(const file of [single,...siteEntries(p).values(),...sourceEntries(p).values(),...serverEntries(p).values()]){
    if(typeof file==='string')assert.doesNotMatch(file,/Gizli kayıt|Müşteri kodu|Saklı taslak|Fazla değer/);
  }
  for(const [id,bad] of [['f1','NaN'],['f1','1e999'],['f3','2023-02-29'],['f4','x'.repeat(2001)]]){
    const copy=structuredClone(p);
    copy.pages[0].blocks[1].rows[0].recordValues[id]=bad;
    assert.throws(()=>verifyProject(copy),/Koleksiyon/);
  }
  b.recordFields.push(b.recordFields[0]);
  assert.throws(()=>verifyProject(p),/Koleksiyon/);
});

test('Kart arama kodu yalnızca etkinleştirildiğinde yüklenir ve alt sayfada çalışacak pakete girer',()=>{
  const {newPage,sourceEntries}=runInNewContext(source+'\n;({newPage,sourceEntries})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const p={...fresh(4),inbox:true};
  assert.doesNotMatch(siteEntries(p).get('experience.js')||'',/mountRecordSearch/);
  p.pages.push({...newPage('Rotalar','features'),slug:'rotalar'});
  p.pages[1].blocks[1].recordSearch=true;
  const files=siteEntries(p);
  assert.doesNotMatch(files.get('index.html'),/data-record-search/);
  assert.match(files.get('rotalar.html'),/data-record-search/);
  assert.match(files.get('experience.js'),/mountRecordSearch/);
  assert.match(sourceEntries(p).get('js/experience.js'),/mountRecordSearch/);
  assert.match(serverEntries(p).get('public/experience.js'),/mountRecordSearch/);
});

test('Kayıt sayfası adresleri açık sayfalardan sonra ayrılır ve gizli alanlar paketlere girmez',()=>{
  const {newPage,sourceEntries,verifyProject,render}=runInNewContext(source+'\n;({newPage,sourceEntries,verifyProject,render})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const p={...fresh(3),inbox:true,url:'https://example.org/projeler/'};
  const b=p.pages[0].blocks[1];
  p.pages.push({...newPage('Kent','features'),slug:'kayit-kent'});
  b.recordFields=[{id:'f1',label:'Konum',type:'text',visible:true},{id:'f2',label:'Teklif tutarı',type:'number',visible:false}];
  Object.assign(b.rows[0],{title:'Kent',recordBody:'Birinci\n\n<em>İkinci</em>',recordValues:{f1:'Van',f2:'4567890'}});
  Object.assign(b.rows[1],{recordSlug:'Kent',recordBody:'Sabit adres',image:'data:image/png;base64,AQID',alt:'Göl'});
  b.rows.push({...b.rows[0],recordBody:'Taslak proje',hidden:true,recordSlug:'sakli'});
  const q=verifyProject(JSON.parse(JSON.stringify(p)));
  const files=siteEntries(q),hosted=serverEntries(q),sourceFiles=sourceEntries(q);
  const auto='kayit-kent-3.html',fixed='kayit-kent-2.html';
  assert.match(files.get(fixed),/Sabit adres/);
  assert.match(files.get(fixed),/src="assets\/image-[0-9a-f]+.png" alt="Göl"/);
  assert.match(files.get(auto),/<p>Birinci<\/p><p>&lt;em&gt;İkinci&lt;\/em&gt;<\/p>/);
  assert.match(files.get(auto),/<dt>Konum<\/dt><dd>Van<\/dd>/);
  assert.match(files.get(auto),/href="index.html#part-1"/);
  assert.ok(files.get('sitemap.xml').includes(p.url+auto));
  assert.ok(files.get('index.html').includes('href="'+auto+'"'));
  assert.ok(sourceFiles.get(auto).includes('rel="stylesheet"'));
  assert.equal(hosted.get('public/'+auto),files.get(auto));
  assert.equal(JSON.parse(hosted.get('config.json')).posts,undefined);
  const schema=JSON.parse(files.get(auto).match(/application\/ld\+json">([^<]+)/)[1]);
  assert.equal(schema['@type'],'WebPage');
  assert.equal(schema.url,p.url+auto);
  const single=render(q,0,true);
  assert.match(single,/<details class="record-more">/);
  assert.ok(!single.includes(auto));
  for(const file of [single,...files.values(),...hosted.values(),...sourceFiles.values()]){
    if(typeof file==='string')assert.doesNotMatch(file,/Taslak proje|kayit-sakli|Teklif tutarı|4567890/);
  }
  b.rows[0].recordBody='x'.repeat(60001);
  assert.throws(()=>verifyProject(p),/Kayıt/);
});

test('Bağlı kartlar kaynağı izler, tek ayrıntı sayfası üretir ve ayrılınca bağımsız kalır',()=>{
  const {newPage,linkedSection,verifyProject,detachSection,assignLayers,linkedViews,render,audit}=runInNewContext(
    source+'\n;({newPage,linkedSection,verifyProject,detachSection,assignLayers,linkedViews,render,audit})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const p=assignLayers(fresh(3));
  const sourceBlock=p.pages[0].blocks[1];
  sourceBlock.rows[0].recordBody='Proje anlatımı';
  sourceBlock.rows[1].hidden=true;
  sourceBlock.rows[1].title='Saklı iş';
  sourceBlock.recordFields=[{id:'f1',label:'Yıl',type:'number',visible:true}];
  sourceBlock.rows[0].recordValues={f1:'2027'};
  const target=newPage('Galeri','contact');
  target.blocks.splice(1,0,{...linkedSection(sourceBlock),title:'Portföy',recordSearch:true});
  p.pages.push(target);
  const q=verifyProject(JSON.parse(JSON.stringify(p)));
  const origin=q.pages[0].blocks[1],view=q.pages[1].blocks[1];
  assert.equal(view.rows.length,0);
  assert.ok(!audit(q).some(w=>w.startsWith('Galeri · Proje galerisi içeriğini tamamla')));
  const duplicate=structuredClone(q);
  duplicate.pages[1].layerId=origin.layerId;
  assert.throws(()=>verifyProject(duplicate),/yinelenmiş/);
  assert.equal(linkedViews(q,[origin])[0],view);
  origin.rows[0].title='Güncel';
  const entries=siteEntries(q);
  assert.deepEqual([...entries.keys()].filter(s=>s.startsWith('kayit-')),['kayit-guncel.html']);
  for(const path of ['index.html','galeri.html']){
    assert.match(entries.get(path),/href="kayit-guncel.html"/);
    assert.match(entries.get(path),/<dd>2027<\/dd>/);
    assert.doesNotMatch(entries.get(path),/Saklı iş/);
  }
  assert.match(entries.get('galeri.html'),/data-record-search/);
  assert.doesNotMatch(entries.get('index.html'),/data-record-search/);
  assert.throws(()=>linkedSection(view),/geçersiz/);
  const broken=structuredClone(q);
  broken.pages[0].blocks.splice(1,1);
  assert.throws(()=>verifyProject(broken),/kaynağı/);
  detachSection(q,view);
  assignLayers(q);
  assert.notEqual(view.rows[0].layerId,origin.rows[0].layerId);
  origin.rows[0].recordValues.f1='2028';
  assert.equal(view.rows[0].recordValues.f1,'2027');
  assert.match(render(verifyProject(q),1,true),/<dd>2027<\/dd>/);
});
