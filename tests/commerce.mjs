import {capacityArgs,exhaustStorage,verifyStorage} from './fixtures/capacity.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {once} from 'node:events';
import {createHmac} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {runInNewContext} from 'node:vm';
const source=['presets','art','model','experience','engine','export','backup','mail','service'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {fresh,serverEntries,priceInKurus,verifyProject,block}=runInNewContext(source+'\n;({fresh,serverEntries,priceInKurus,verifyProject,block})',
  {URL,TextEncoder,Blob,atob,structuredClone});
function shop(paytr=false){
  const p={...fresh(7),orders:true,paytr};
  p.pages[0].blocks[1].rows.forEach((r,i)=>Object.assign(r,{sku:'item'+i,stock:'1'}));
  return p;
}
async function launch(t,p,simulatePaid=false,expected=65000,limit=false,backups=false){
  const dir=mkdtempSync(join(tmpdir(),'forma-order-'));
  const origin='https://shop.example';
  const env={...process.env,PORT:'0',PUBLIC_ORIGIN:origin,PAYTR_KEY:'fake',PAYTR_ID:'99',PAYTR_SALT:'salt',PAYTR_MODE:simulatePaid?'live':'test',FORMA_ADMIN_KEY:'only-for-fixtures-'.repeat(3)};
  delete env.FORMA_DB;
  delete env.FORMA_SERVER_BACKUP;
  if(backups)Object.assign(env,{FORMA_DB:join(dir,'requests.sqlite'),FORMA_SERVER_BACKUP:'1'});
  for(const [name,value] of serverEntries(p)){
    const f=join(dir,name);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,value);
  }
  writeFileSync(join(dir,'fake.mjs'),`import {existsSync,readFileSync} from 'node:fs';
  const realTime=Date.now;
  Date.now=()=>existsSync('clock.txt')?Number(readFileSync('clock.txt','utf8')):realTime();
  global.fetch=async(url,{body})=>{
    if(url!=='https://www.paytr.com/odeme/api/get-token'||body.get('test_mode')!=='${simulatePaid?'0':'1'}'||body.get('payment_amount')!=='${expected}')throw Error();
    const basket=JSON.parse(Buffer.from(body.get('user_basket'),'base64'));
    if(basket.reduce((sum,[,price,qty])=>sum+Math.round(Number(price)*100)*qty,0)!==${expected})throw Error();
    return {ok:true,json:async()=>({status:'success',token:'fake-token'})};
  }`);
  const preload=limit?capacityArgs:[];
  if(limit)env.FORMA_TEST_LIMIT=join(dir,'limited');
  const proc=spawn(process.execPath,[...preload,'--import','./fake.mjs','server.mjs'],{cwd:dir,env});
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
      total_amount:total,payment_amount:total,test_mode:simulatePaid?'0':'1',hash:bad?'invalid':hash})});
  };
  const admin=(body,key=env.FORMA_ADMIN_KEY)=>fetch(url+'/api/admin',{method:body?'POST':'GET',
    headers:{origin,authorization:'Bearer '+key,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  return {dir,cli,send,notify,admin,url,stock:()=>JSON.parse(cli('stock')).map(x=>x.units)};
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
test('Operator dashboard checks access, rejects stale stock and allows fulfillment',async t=>{
  const {send,url,admin,stock}=await launch(t,shop());
  const {ref}=await (await send()).json();
  assert.equal((await admin(null,'wrong')).status,401);
  const data=await (await admin()).json();
  assert.equal(data.requests[0].id,ref);
  assert.equal(data.localBackup,undefined);
  assert.equal((await admin({command:'local-backup'})).status,403);
  const change={command:'stock',id:'item0',units:0,change:2};
  assert.equal((await admin(change)).status,200);
  assert.equal((await admin(change)).status,409);
  assert.equal(stock()[0],2);
  assert.equal((await admin({command:'confirm',id:ref})).status,200);
  assert.equal((await admin({command:'cancel',id:ref,previous:'new'})).status,409);
  assert.equal((await admin({command:'complete',id:ref,previous:'confirm'})).status,200);
  assert.equal((await admin({command:'cancel',id:ref})).status,409);
  const history=(await (await admin()).json()).requests[0].history;
  assert.deepEqual(history.map(e=>[e.previous,e.status]),[[null,'new'],['new','confirm'],['confirm','complete']]);
  assert.ok(history.every(e=>Number.isFinite(Date.parse(e.changed))));
  for(const page of ['operator.js','visitor.js','panel.html','index.html']){
    const result=await fetch(url+'/'+page);
    assert.equal(result.status,200);
    const content=await result.text();
    assert.ok(!content.includes('only-for-fixtures-'));
    if(page.endsWith('.js'))new Function(content);
  }
});
test('Simulated paid checkout retains inventory and cannot be cancelled as an unpaid request',async t=>{
  const {send,notify,stock,cli,admin}=await launch(t,shop(true),true);
  const order=await (await send()).json();
  assert.equal(order.token,'fake-token');
  assert.equal(await (await notify(order.ref)).text(),'OK');
  assert.equal(await (await notify(order.ref)).text(),'OK');
  assert.equal(JSON.parse(cli('list'))[0].payment,'paid');
  assert.equal((await admin({command:'cancel',id:order.ref})).status,409);
  assert.equal((await admin({command:'complete',id:order.ref})).status,200);
  assert.equal(stock()[0],0);
});

test('Shipment requires confirmation, preserves stock and exposes only the matching tracking status',async t=>{
  const {send,admin,url,stock}=await launch(t,shop());
  const {ref}=await (await send()).json();
  const ship={command:'ship',id:ref,carrier:'Örnek Kargo',tracking:'A-145'};
  const lookup=(email,code=ref)=>fetch(url+'/api/track',{method:'POST',
    headers:{origin:'https://shop.example','Content-Type':'application/json'},body:JSON.stringify({ref:code,email})});
  assert.equal((await admin(ship)).status,409);
  assert.equal((await admin({command:'confirm',id:ref})).status,200);
  assert.equal((await admin({...ship,tracking:' '})).status,422);
  assert.equal((await admin(ship)).status,200);
  assert.equal((await admin(ship)).status,409);
  for(const command of ['cancel','confirm'])assert.equal((await admin({command,id:ref})).status,409);
  assert.equal(stock()[0],0);
  const miss=await lookup('wrong@example.com');
  assert.equal(miss.status,404);
  assert.deepEqual(await miss.json(),await (await lookup('a@shop.test','unknown')).json());
  const result=await lookup('A@shop.test');
  assert.equal(result.headers.get('cache-control'),'no-store');
  assert.deepEqual(await result.json(),{kind:'orders',status:'shipped',carrier:ship.carrier,tracking:ship.tracking,payment:null});
  assert.equal((await admin({command:'complete',id:ref})).status,200);
  assert.equal((await (await lookup('a@shop.test')).json()).status,'complete');
  assert.match(await (await fetch(url)).text(),/Talebimi takip et/);
});

test('Online site backup, verification and non-destructive recovery',async t=>{
  const {dir,send,cli,admin}=await launch(t,shop());
  const {ref}=await (await send()).json();
  await admin({command:'confirm',id:ref});
  await admin({command:'ship',id:ref,carrier:'Test',tracking:'123'});
  const copy=join(dir,'backup.sqlite'),target=join(dir,'restored.sqlite');
  cli('backup',copy);
  cli('verify',copy);
  assert.throws(()=>cli('backup',copy));
  assert.throws(()=>cli('restore',copy));
  cli('complete',ref);
  const recovered=(...args)=>execFileSync(process.execPath,['server.mjs',...args],{cwd:dir,
    env:{...process.env,FORMA_DB:target},encoding:'utf8',stdio:'pipe'});
  recovered('restore',copy);
  const [order]=JSON.parse(recovered('list'));
  assert.equal(order.status,'shipped');
  assert.equal(order.tracking,'123');
  assert.equal(JSON.parse(recovered('stock'))[0].units,0);
  assert.equal(JSON.parse(cli('list'))[0].status,'complete');
  assert.throws(()=>execFileSync(process.execPath,['team.mjs','verify',copy],{stdio:'pipe'}));
  writeFileSync(join(dir,'broken.sqlite'),'not a database');
  assert.throws(()=>cli('verify',join(dir,'broken.sqlite')));
});

test('Published store serves the correct mobile, social and desktop assets at a fixed URL',async t=>{
  const p=shop();
  p.url='https://shop.example/';
  const q=structuredClone(p.pages[0]);
  q.blocks=q.blocks.filter(b=>b.kind!=='shop');
  Object.assign(q,{slug:'Özel Seri',name:'Koleksiyon',seoTitle:'Koleksiyon 2027',
    mobileImage:'data:image/webp;base64,Yg==',image:'data:image/png;base64,YQ=='});
  p.pages.push(q);
  const {url}=await launch(t,p);
  const get=path=>fetch(url+'/'+path);
  const html=await (await get('ozel-seri.html')).text();
  assert.match(html,/<title>Koleksiyon 2027<\/title>/);
  assert.match(html,/id="cart-count"/);
  const mobile=html.match(/srcset="(assets\/[^"]+)"/)[1];
  const desktop=html.match(/<img src="(assets\/[^"]+)"/)[1];
  assert.ok(html.includes('property="og:image" content="'+p.url+desktop+'"'));
  for(const [file,mime,content] of [[mobile,'image/webp','b'],[desktop,'image/png','a']]){
    const response=await get(file);
    assert.equal(response.status,200);
    assert.equal(response.headers.get('content-type'),mime);
    assert.equal(await response.text(),content);
  }
  const panel=await get('panel.html');
  assert.equal(panel.headers.get('cache-control'),'no-store');
  assert.match(await panel.text(),/noindex,nofollow/);
  assert.ok((await (await get('sitemap.xml')).text()).includes(p.url+'ozel-seri.html'));
});

test('Variant stocks require unique product keys and retain color and size',()=>{
  const p=shop(),rows=p.pages[0].blocks[1].rows;
  Object.assign(rows[0],{shade:'Gece mavisi',size:'XL',subcategory:'Keten'});
  assert.match(serverEntries(p).get('public/index.html'),/Gece mavisi · XL/);
  rows[0].sku='';rows[0].stock='';
  assert.throws(()=>serverEntries(p),/ürün kodu/);
  rows[0].sku=rows[1].sku;
  assert.throws(()=>serverEntries(p),/Tekrarlanan/);
});

test('Customer accounts are opt-in for shop exports only',()=>{
  for(const value of [undefined,false,'true',true]){
    const files=serverEntries({...shop(),customers:value});
    const enabled=value===true;
    for(const name of ['package.json','customers.mjs','public/customer.js','public/hesabim.html'])
      assert.equal(files.has(name),enabled);
    assert.equal(files.get('compose.yaml').includes('FORMA_CUSTOMER_SECRET'),enabled);
    assert.equal(files.get('Dockerfile').includes('npm install'),enabled);
    assert.equal(JSON.parse(files.get('config.json')).customers,enabled);
  }
  assert.equal(serverEntries({...shop(),orders:false,inbox:true,customers:true}).has('package.json'),false);
});

test('Favorites follow permanent product codes only, including after reordering',()=>{
  const p={...shop(),customers:true};
  const rows=p.pages[0].blocks[1].rows;
  rows[1].sku=rows[1].stock='';
  const saved=project=>JSON.parse(serverEntries(project).get('config.json')).favorites;
  const before=saved(p);
  assert.equal(before.length,rows.length-1);
  rows.reverse();
  assert.deepEqual(saved(p).find(r=>r.id==='item0'),before.find(r=>r.id==='item0'));
  assert.equal(saved({...p,customers:false}),undefined);
});

test('Ürün uyarı sınırı stoktan bağımsız kaydedilir ve eski panel değişikliği reddedilir',async t=>{
  const {admin,send,stock}=await launch(t,shop());
  const update={command:'threshold',id:'item0',previous:0,threshold:2};
  for(const threshold of [null,-1,0.5,'2',10000000])
    assert.equal((await admin({...update,threshold})).status,422);
  assert.equal((await admin({...update,id:'yok'})).status,409);
  assert.equal((await admin(update)).status,200);
  assert.equal((await admin({...update,threshold:4})).status,409);
  assert.equal(stock()[0],1);
  assert.ok((await send()).ok);
  const rows=(await (await admin()).json()).stock;
  assert.equal(rows[0].units,0);
  assert.equal(rows[0].threshold,2);
  assert.equal(rows[1].threshold,0);
  assert.equal((await admin({...update,previous:2,threshold:0})).status,200);
});

test('Ürün bilgileri proje dönüşünde ve sunuculu çıktıda korunur, taslaklar yayımlanmaz',()=>{
  const project=shop(),rows=project.pages[0].blocks[1].rows;
  Object.assign(rows[0],{specs:'350 ml <kupa>',care:'Elde yıkayın',dispatch:12});
  Object.assign(rows[1],{specs:'TASLAK-ÜRÜN',hidden:true});
  const cleaned=verifyProject(JSON.parse(JSON.stringify(project)));
  assert.equal(cleaned.pages[0].blocks[1].rows[0].dispatch,undefined);
  const html=serverEntries(cleaned).get('public/index.html');
  assert.match(html,/350 ml &lt;kupa&gt;/);
  assert.match(html,/Elde yıkayın/);
  assert.doesNotMatch(html,/TASLAK-ÜRÜN/);
  assert.equal(html.match(/class="product-info"/g).length,1);
});

test('İşletme görevlileri anahtar yönetemez, stok görevlisi müşteri verisi alamaz',async t=>{
  const {dir,send,admin,cli}=await launch(t,shop());
  const {DatabaseSync}=await import('node:sqlite');
  const {ref}=await (await send()).json();
  const grant={command:'grant',name:'Depo',role:'inventory'};
  assert.equal((await admin({...grant,role:'owner'})).status,422);
  assert.equal((await admin({...grant,name:'  '})).status,422);
  const {issued,staff}=await (await admin(grant)).json();
  assert.ok(issued&&staff.length===1);
  const stock=await (await admin(null,issued)).json();
  assert.deepEqual(Object.keys(stock).sort(),['brand','stock','user']);
  assert.equal(stock.user.role,'inventory');
  assert.ok(!JSON.stringify(stock).includes(ref));
  assert.ok((await admin({command:'threshold',id:'item0',threshold:5,previous:0},issued)).ok);
  for(const command of ['confirm','ship','return','reschedule','grant','revoke'])
    assert.equal((await admin({command,id:ref},issued)).status,403);
  const op=await (await admin({...grant,name:'Ekip',role:'operations'})).json();
  assert.ok(op.issued&&op.issued!==issued);
  const operator=await (await admin(null,op.issued)).json();
  assert.equal(operator.requests[0].id,ref);
  assert.ok(!operator.staff&&!operator.issued&&!operator.activity);
  assert.equal((await admin(grant,op.issued)).status,403);
  assert.equal((await admin({command:'revoke',id:staff[0].id},op.issued)).status,403);
  assert.ok((await admin({command:'confirm',id:ref},op.issued)).ok);
  const list=await (await admin()).text();
  const {activity}=JSON.parse(list);
  assert.deepEqual(activity.map(a=>a.action),['confirm','grant','threshold','grant']);
  assert.equal(activity[0].actor,'Ekip');
  assert.equal(activity[2].staff_id,staff[0].id);
  assert.equal(activity[2].target,'item0');
  assert.ok(!JSON.stringify(activity).includes('a@shop.test'));
  assert.ok(!list.includes(issued)&&!list.includes(op.issued)&&!list.includes('digest'));
  const db=new DatabaseSync(join(dir,'requests.sqlite'));
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM staff_keys').all()).includes(issued));
  const copy=join(dir,'staff.sqlite'),target=join(dir,'restored-staff.sqlite');
  cli('backup',copy);
  assert.ok((await admin({command:'revoke',id:staff[0].id})).ok);
  assert.equal((await admin(null,issued)).status,401);
  db.exec('UPDATE staff_keys SET expires=0');
  db.close();
  assert.equal((await admin(null,op.issued)).status,401);
  execFileSync(process.execPath,['server.mjs','restore',copy],{cwd:dir,env:{...process.env,FORMA_DB:target},stdio:'pipe'});
  const restored=new DatabaseSync(target);
  assert.equal(restored.prepare('SELECT count(*) AS n FROM staff_keys').get().n,0);
  restored.close();
});

test('İşlem geçmişine yazılamadığında stok değişikliği de geri alınır',async t=>{
  const {dir,admin,stock}=await launch(t,shop());
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(join(dir,'requests.sqlite'));
  db.exec("CREATE TRIGGER simulate_failure BEFORE INSERT ON panel_history BEGIN SELECT RAISE(ABORT,'test'); END");
  const update={command:'stock',id:'item0',units:1,change:3};
  assert.equal((await admin(update)).status,409);
  assert.equal(stock()[0],1);
  db.exec('DROP TRIGGER simulate_failure');
  assert.ok((await admin(update)).ok);
  assert.equal(stock()[0],4);
  assert.equal((await admin(update)).status,409);
  assert.equal((await (await admin()).json()).activity.length,1);
  db.close();
});

test('Varyant grubu projede kalır, yalnızca yayımlanan seçenekler eşleşir',()=>{
  const p=shop(),rows=p.pages[0].blocks[1].rows;
  for(const row of rows)row.variantGroup='  özel-grup<&>  ';
  Object.assign(rows[2],{hidden:true,title:'Özel taslak'});
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.equal(clean.pages[0].blocks[1].rows[0].variantGroup,'özel-grup<&>');
  const files=serverEntries(clean);
  assert.equal(files.get('public/index.html').match(/data-variant="1"/g)?.length,2);
  for(const path of ['public/index.html','config.json']){
    assert.doesNotMatch(files.get(path),/özel-grup|Özel taslak/);
  }
  rows[1].hidden=true;
  assert.doesNotMatch(serverEntries(p).get('public/index.html'),/data-variant="1"/);
  rows[0].sku=rows[0].stock='';
  assert.throws(()=>serverEntries(p),/ürün kodu/);
  rows[0].variantGroup='a'.repeat(100);
  rows[1].variantGroup={};
  const normalized=verifyProject(JSON.parse(JSON.stringify(p))).pages[0].blocks[1].rows;
  assert.equal(normalized[0].variantGroup.length,60);
  assert.equal(normalized[1].variantGroup,undefined);
});

test('Kupon yetkileri, kuruş yuvarlama, eski tutar ve kapanan kod',async t=>{
  const p=shop(true);
  Object.assign(p.pages[0].blocks[1].rows[0],{tag:'10,05 TL',stock:'4'});
  const {admin,url,stock,notify}=await launch(t,p,false,1808);
  const code='BAHAR10',create={command:'coupon',id:code,percent:10};
  for(const role of ['operations','inventory']){
    const {issued}=await (await admin({command:'grant',name:'Deneme',role})).json();
    assert.equal((await admin(create,issued)).status,403);
    assert.equal((await (await admin(null,issued)).json()).coupons,undefined);
  }
  assert.equal((await admin({...create,percent:100})).status,422);
  assert.equal((await admin(create)).status,200);
  const send=extra=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'orders',coupon:code,items:[{id:'item0',qty:2,minor:1}],...extra})});
  const pricing={code,shipping:null,percent:10,subtotal:2010,discount:202,total:1808};
  assert.deepEqual(await (await send({quote:true})).json(),pricing);
  const details={name:'Alıcı',email:'test@example.test',phone:'5555555555',address:'Adres',expectedTotal:1808,expectedDiscount:202};
  assert.equal((await send({...details,expectedTotal:1})).status,409);
  assert.equal(stock()[0],4);
  const res=await send(details);
  assert.equal(res.status,201);
  const {ref}=await res.json();
  assert.equal((await notify(ref,'1808')).status,200);
  assert.equal((await admin({command:'retire',id:code})).status,200);
  assert.equal((await send(details)).status,409);
  assert.equal((await admin(create)).status,409);
  const {requests}=await (await admin()).json();
  assert.equal(requests.length,1);
  assert.deepEqual(requests[0].pricing,pricing);
  assert.equal(requests[0].payment,'test');
});

test('Kargo tutarı indirim sonrası hesaplanır ve ödeme sepetine eklenir',async t=>{
  const {admin,url,stock,notify}=await launch(t,shop(true),false,63490);
  const settings={command:'shipping',id:'Kargo',fee:4990,threshold:65000,revision:0};
  for(const role of ['operations','inventory']){
    const {issued}=await (await admin({command:'grant',name:'Deneme',role})).json();
    assert.equal((await admin(settings,issued)).status,403);
  }
  for(const fee of [-1,0,1.5,'15',1000000000]){
    assert.equal((await admin({...settings,fee})).status,422);
  }
  assert.equal((await admin(settings)).status,200);
  assert.equal((await admin(settings)).status,409);
  assert.equal((await admin({command:'coupon',id:'YAZ10',percent:10})).status,200);
  const send=extra=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'orders',items:[{id:'item0',qty:1}],name:'Alıcı',email:'test@example.test',phone:'5555555555',address:'Adres',...extra})});
  const quote=await (await send({quote:true,coupon:'YAZ10'})).json();
  assert.equal(quote.shipping,4990);
  assert.equal(quote.total,63490);
  assert.equal((await send({expectedTotal:65000})).status,409);
  assert.equal((await send({expectedTotal:69990,shippingRevision:1})).status,409);
  assert.equal(stock()[0],1);
  const res=await send({shippingRevision:1,coupon:'YAZ10',expectedDiscount:6500,expectedTotal:63490});
  assert.equal(res.status,201);
  const {ref}=await res.json();
  assert.equal((await notify(ref,'63490')).status,200);
  const panel=await (await admin({...settings,revision:1,fee:0,threshold:0})).json();
  assert.deepEqual(panel.requests[0].pricing,quote);
  assert.equal(panel.requests[0].payment,'test');
});

test('Dahil KDV fiyatı değiştirmez, yetki ve tarife sürümü korunur',async t=>{
  const {admin,url,stock,notify}=await launch(t,shop(true));
  const policy={command:'vat',id:'KDV',goodsRate:20,shippingRate:0,revision:0};
  for(const role of ['operations','inventory']){
    const {issued}=await (await admin({command:'grant',name:'Ekip',role})).json();
    assert.equal((await admin(policy,issued)).status,403);
  }
  for(const goodsRate of [-1,101,1.5,null,'10']){
    assert.equal((await admin({...policy,goodsRate})).status,422);
  }
  assert.equal((await admin(policy)).status,200);
  assert.equal((await admin(policy)).status,409);
  const send=vatRevision=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'orders',items:[{id:'item0',qty:1}],name:'Alıcı',email:'test@example.test',phone:'5555555555',address:'Adres',vatRevision,goodsVat:1})});
  assert.equal((await send(0)).status,409);
  assert.equal(stock()[0],1);
  const res=await send(1);
  assert.equal(res.status,201);
  const {ref}=await res.json();
  assert.equal((await notify(ref)).status,200);
  const {requests}=await (await admin({...policy,revision:1,goodsRate:null,shippingRate:null})).json();
  assert.equal(requests[0].pricing.total,65000);
  assert.deepEqual(requests[0].pricing.vat,{goodsRate:20,shippingRate:0,goodsVat:10833,shippingVat:0});
});

test('Kampanya başlangıcı dahil, bitişi hariçtir ve açık sepet stoğu korur',async t=>{
  const {admin,dir,url,stock}=await launch(t,shop());
  const clock=time=>writeFileSync(join(dir,'clock.txt'),String(Date.parse('2031-04-01T'+time+'Z')));
  clock('05:59:59');
  const campaign={command:'coupon',id:'NISAN',percent:10,starts:'2031-04-01T09:00',ends:'2031-04-01T12:00',minimum:65000};
  for(const invalid of [{starts:'2031-02-29T09:00'},{ends:campaign.starts},{minimum:-1},{minimum:1.5},{ends:'2031-03-30T11:00'}]){
    assert.equal((await admin({...campaign,...invalid})).status,422);
  }
  const offer=await (await admin(campaign)).json();
  assert.equal(offer.coupons[0].state,'scheduled');
  const send=(coupon='NISAN',quote=true)=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'orders',items:[{id:'item0',qty:1}],name:'Alıcı',email:'test@example.test',coupon,quote,expectedTotal:58500,expectedDiscount:6500})});
  assert.equal((await send()).status,422);
  clock('06:00:00');
  assert.equal((await (await send()).json()).total,58500);
  assert.equal((await admin({...campaign,id:'LIMIT',minimum:65001})).status,200);
  assert.equal((await send('LIMIT')).status,422);
  clock('08:59:59');
  assert.equal((await send()).status,200);
  clock('09:00:00');
  assert.equal((await send('NISAN',false)).status,409);
  const panel=await (await admin()).json();
  assert.ok(panel.coupons.every(c=>c.state==='expired'));
  assert.equal(panel.requests.length,0);
  assert.equal(stock()[0],1);
});

test('AVIF medya dosyası sunucu paketinde doğru MIME türü ve özgün baytlarıyla sunulur',async t=>{
  const image=readFileSync('tests/fixtures/teal.avif');
  const p=shop();
  p.pages[0].image='data:image/avif;base64,'+image.toString('base64');
  const {url}=await launch(t,p);
  const html=await (await fetch(url)).text();
  const path=html.match(/src="(assets\/image-[^"]+\.avif)"/)[1];
  const response=await fetch(url+'/'+path);
  assert.equal(response.headers.get('content-type'),'image/avif');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),image);
  assert.doesNotMatch(html,/avifBundle|avifControl/);
});

test('Sunucu paketinde sekmeler için betik ve içerik birlikte sunulur', async t=>{
  const p=shop();
  p.pages[0].blocks.push(block('tabs'));
  const {url}=await launch(t,p);
  assert.match(await (await fetch(url)).text(),/src="tabs.js"/);
  const script=await fetch(url+'/tabs.js');
  assert.equal(script.status,200);
  assert.match(script.headers.get('content-type'),/javascript/);
  assert.match(await script.text(),/tabpanel/);
});

test('Karma sepette kampanya yalnızca seçili kalıcı ürün kodlarına uygulanır',async t=>{
  const p=shop(true);
  p.pages[0].blocks[1].rows[1].tag='100,00 TL';
  const {admin,url,stock,notify}=await launch(t,p,false,68500);
  const create={command:'coupon',id:'KIL10',percent:10,skus:['item0'],minimum:65000};
  for(const skus of [[],null,'item0',['item0','item0'],['olmayan'],[1]]){
    assert.equal((await admin({...create,skus})).status,422);
  }
  const panel=await (await admin(create)).json();
  assert.deepEqual(panel.coupons[0].skus,['item0']);
  assert.equal((await admin({...create,id:'ESIK',minimum:65001})).status,200);
  const items=[{id:'item0',qty:1},{id:'item1',qty:1}];
  const send=extra=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'orders',coupon:'KIL10',items,quote:true,...extra})});
  assert.equal((await send({items:items.slice(1)})).status,422);
  assert.equal((await send({coupon:'ESIK'})).status,422);
  const quote=await (await send({})).json();
  assert.equal(quote.discount,6500);
  assert.equal(quote.total,68500);
  const details={quote:false,name:'Alıcı',email:'test@example.test',phone:'5555555555',address:'Adres',expectedTotal:68500,expectedDiscount:6500};
  assert.equal((await send({...details,expectedTotal:67500})).status,409);
  assert.deepEqual(stock(),[1,1,1]);
  const order=await send(details);
  assert.equal(order.status,201);
  const {ref}=await order.json();
  assert.deepEqual(stock(),[0,0,1]);
  assert.equal((await notify(ref,'68500')).status,200);
  assert.deepEqual(stock(),[1,1,1]);
  const closed=await (await admin({command:'retire',id:'KIL10'})).json();
  assert.equal(closed.requests[0].pricing.eligible,65000);
  assert.deepEqual(closed.requests[0].pricing,quote);
  assert.equal((await send(details)).status,409);
});

test('Geçici konum kodu kampanya hedefi olamaz',async t=>{
  const p=shop();
  Object.assign(p.pages[0].blocks[1].rows[0],{sku:'',stock:''});
  const {admin}=await launch(t,p);
  assert.equal((await admin({command:'coupon',id:'URUN',percent:15,skus:['0-1-0']})).status,422);
});

test('İl tarifesi, indirim sonrası eşik, eski sepet ve varsayılan kargo',async t=>{
  const {admin,url,stock}=await launch(t,shop());
  const region={province:34,fee:3500,threshold:63000};
  const settings={command:'shipping',id:'Kargo',fee:7000,threshold:0,revision:0,regions:[region,{province:6,fee:0,threshold:0}]};
  for(const regions of [null,{},[null],[region,region],[{...region,province:82}],[{...region,fee:-1}],[{...region,fee:0}]]){
    assert.equal((await admin({...settings,regions})).status,422);
  }
  assert.equal((await admin(settings)).status,200);
  assert.equal((await admin({command:'coupon',id:'IL10',percent:10})).status,200);
  const send=extra=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'orders',name:'Alıcı',email:'test@example.test',items:[{id:'item0',qty:1}],shippingRevision:1,...extra})});
  const quote=province=>send({quote:true,coupon:'IL10',province});
  for(const province of [undefined,0,'34',82,1.5])assert.equal((await quote(province)).status,422);
  assert.equal((await (await quote(6)).json()).shipping,0);
  assert.equal((await (await quote(35)).json()).shipping,7000);
  const pricing=await (await quote(34)).json();
  assert.equal(pricing.shipping,3500);
  assert.equal(pricing.total,62000);
  assert.equal(pricing.province,'İstanbul');
  const order={coupon:'IL10',province:34,expectedTotal:62000,expectedDiscount:6500};
  assert.equal((await send({...order,province:35})).status,409);
  assert.equal((await admin({...settings,revision:1,regions:[{...region,fee:4800}]})).status,200);
  assert.equal((await send(order)).status,409);
  assert.equal(stock()[0],1);
  assert.equal((await send({province:34,shippingRevision:2,expectedTotal:65000})).status,201);
  const panel=await (await admin({...settings,revision:2,regions:[]})).json();
  assert.equal(panel.requests[0].pricing.province,'İstanbul');
  assert.equal(panel.requests[0].pricing.shipping,0);
  assert.equal((await (await quote()).json()).shipping,7000);
});

test('Panel 81 il tarifesini birlikte kaydeder, ilgisiz büyük istekleri reddeder',async t=>{
  const {admin,url}=await launch(t,shop());
  const regions=Array.from({length:81},(_,i)=>({province:i+1,fee:15000+i,threshold:900000}));
  const form={command:'shipping',id:'Kargo',revision:0,fee:0,threshold:0,regions};
  assert.equal((await admin({...form,command:'stock'})).status,413);
  assert.equal((await admin({...form,extra:'x'.repeat(16384)})).status,413);
  const response=await admin(form);
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).shipping.regions,regions);
  assert.deepEqual(JSON.parse((await fetch(url+'/api/catalog')).headers.get('X-Forma-Shipping')).regions,regions);
});

test('Ürüne özel dahil KDV indirimden sonra oranlara ayrılır ve eski siparişte kalır',async t=>{
  const p=shop();
  p.pages[0].blocks[1].rows[1].tag='120 TL';
  p.pages[0].blocks[1].rows[2].tag='50 TL';
  const {admin,url,stock}=await launch(t,p);
  const rates=[{id:'item0',rate:10},{id:'item2',rate:0}];
  const settings={command:'vat',id:'KDV',goodsRate:20,shippingRate:10,revision:0,rates};
  for(const invalid of [null,{},[null],[rates[0],rates[0]],[{id:'unknown',rate:20}],[{id:'item0',rate:101}],[{id:'item1',rate:0.5}]]){
    assert.equal((await admin({...settings,rates:invalid})).status,422);
  }
  assert.equal((await admin({...settings,goodsRate:null,shippingRate:null})).status,422);
  assert.deepEqual((await (await admin(settings)).json()).vat.rates,rates);
  assert.equal((await admin({command:'coupon',id:'KDV10',skus:['item0'],percent:10})).status,200);
  const send=extra=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'orders',items:[0,1,2].map(i=>({id:'item'+i,qty:1,rate:1})),coupon:'KDV10',name:'Alıcı',email:'test@example.test',...extra})});
  const quote=await (await send({quote:true})).json();
  assert.equal(quote.total,75500);
  assert.equal(quote.vat.goodsVat,7318);
  assert.deepEqual(quote.vat.groups,[{rate:0,gross:5000,amount:0},{rate:10,gross:58500,amount:5318},{rate:20,gross:12000,amount:2000}]);
  const order={vatRevision:1,expectedTotal:75500,expectedDiscount:6500};
  assert.equal((await send({...order,vatRevision:0})).status,409);
  assert.deepEqual(stock(),[1,1,1]);
  assert.equal((await send(order)).status,201);
  const after=await (await admin({...settings,revision:1,rates:[]})).json();
  assert.deepEqual(after.requests[0].pricing,quote);
});

test('İlgili ürün hedefi sunucuda kendi sepet düğmesini korur',async t=>{
  const p=shop();
  p.pages[0].blocks[1].rows[0].related=['item2'];
  const {url}=await launch(t,p);
  const html=await (await fetch(url+'/')).text();
  assert.match(html,/href="#related-part-1-2"/);
  assert.match(html,/id="related-part-1-2"[^>]*data-product-key="item2"[^>]*>(?:(?!<\/article>)[\s\S])*data-buy="item2"/);
});


test('SQLite kapasitesi dolunca sipariş ve stok birlikte geri alınır',async t=>{
  const {dir,url,admin,stock}=await launch(t,shop(),false,65000,true);
  const marker=join(dir,'limited');
  const send=()=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({name:'Deneme',email:'deneme@example.com',kind:'orders',message:'₺'.repeat(1500),items:[{id:'item0',qty:1}]})});
  exhaustStorage(marker);
  const response=await send();
  assert.equal(response.status,507);
  assert.match((await response.json()).error,/depolama alanı/i);
  assert.equal(stock()[0],1);
  assert.equal((await (await admin()).json()).total,0);
  rmSync(marker);
  verifyStorage(join(dir,'requests.sqlite'));
  assert.equal((await send()).status,201);
  assert.equal(stock()[0],0);
  assert.equal((await (await admin()).json()).total,1);
});

test('Panel geçmişi için yer kalmadığında stok değişmez, alan açılınca aynı işlem kaydedilir',async t=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {dir,admin,stock}=await launch(t,shop(),false,65000,true);
  const db=new DatabaseSync(join(dir,'requests.sqlite'));
  t.after(()=>db.close());
  db.exec(`CREATE TABLE test_space(payload BLOB);
    CREATE TRIGGER fill_space AFTER INSERT ON panel_history BEGIN
      INSERT INTO test_space VALUES(zeroblob(131072));
    END`);
  const marker=join(dir,'limited');
  exhaustStorage(marker);
  const change={command:'stock',id:'item0',units:1,change:3};
  assert.equal((await admin(change)).status,507);
  assert.equal(stock()[0],1);
  assert.equal((await (await admin()).json()).activity.length,0);
  rmSync(marker);
  verifyStorage(join(dir,'requests.sqlite'));
  assert.ok((await admin(change)).ok);
  assert.equal(stock()[0],4);
  assert.equal((await (await admin()).json()).activity.length,1);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
});

test('Bölüm biçimi düzenleyici olmadan sunuculu mağazada da sunulur',async t=>{
  const p=shop();
  p.pages[0].blocks[1].sectionStyle={base:{background:'#142620',gap:24},phone:{title:25}};
  const {url}=await launch(t,verifyProject(JSON.parse(JSON.stringify(p))));
  const html=await (await fetch(url+'/')).text();
  assert.match(html,/#part-1\{background:#142620\}/);
  assert.match(html,/#part-1>\.rows\{gap:24px\}/);
  assert.match(html,/@media\(max-width:680px\)\{#part-1>h2\{font-size:25px\}/);
  assert.doesNotMatch(html,/section-inspector|sectionInspector\(/);
});

test('Panel sayfa ayarları yetki, sıralama, sürüm ve güvenli üst veri ile yayımlanır',async t=>{
  const p=shop();
  p.url='https://shop.example';
  p.pages.push({...fresh(1).pages[0],slug:'atolye',name:'Atölye'});
  p.pages.push({...fresh(2).pages[0],slug:'rehber',name:'Rehber',copyLanguages:{title:'fr',description:'en'}});
  const {admin,url}=await launch(t,p);
  const list=async()=> (await (await admin()).json()).sitePages;
  const [home,second,third]=await list();
  const patch={...third,heading:'À bientôt',intro:'Meet us here',command:'page',name:'İlk & son',rank:1,title:'Ev <b> & "$&"',description:'</script><img src=x>'};
  for(const role of ['inventory','operations']){
    const {issued}=await (await admin({command:'grant',name:'Deneme',role})).json();
    assert.equal((await (await admin(undefined,issued)).json()).sitePages,undefined);
    assert.equal((await admin(patch,issued)).status,403);
  }
  assert.equal((await admin({...patch,id:'panel.html'})).status,404);
  for(const bad of [{rank:0},{visible:'yes'},{title:' '},{name:'x'.repeat(81)},{description:'x'.repeat(501)}])
    assert.equal((await admin({...patch,...bad})).status,422);
  assert.equal((await admin(patch)).status,200);
  assert.equal((await admin(patch)).status,409);
  assert.equal((await admin({...home,command:'page',visible:false})).status,200);
  const html=async path=>(await fetch(url+'/'+path)).text();
  const page=await html(third.id);
  assert.ok(page.includes('<h1 lang="fr" dir="auto">À bientôt</h1><p lang="en" dir="auto">Meet us here</p>'));
  assert.ok(page.includes('<title>Ev &lt;b&gt; &amp; &quot;$&amp;&quot;</title>'));
  assert.ok(page.includes('property="og:description" content="&lt;/script&gt;&lt;img src=x&gt;"'));
  assert.ok(!page.includes('</script><img src=x>'));
  const schema=JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(schema.name,patch.title);
  assert.equal(schema.description,patch.description);
  for(const path of [home.id,second.id,third.id]){
    const nav=(await html(path)).match(/<nav[^>]*>(.*?)<\/nav>/s)[1];
    assert.ok(!nav.includes('href="index.html"'));
    assert.ok(nav.includes('İlk &amp; son'));
    assert.ok(nav.indexOf(third.id)<nav.indexOf(second.id));
    assert.equal(nav.includes('aria-current="page"'),path!==home.id);
  }
  assert.equal((await admin({id:third.id,command:'page',revision:1,reset:true})).status,200);
  assert.equal((await list())[2].title,third.title);
  assert.equal((await admin(patch)).status,409);
  assert.equal((await (await admin()).json()).activity[0].action,'page');
});

test('Panel yalnız paketteki görselleri kapak ve paylaşım için kullanır',async t=>{
  const p=shop();
  p.url='https://shop.example/';
  Object.assign(p.pages[0],{image:'data:image/png;base64,YQ==',mobileImage:'data:image/webp;base64,Yg==',alt:'Kapak'});
  const {admin,url}=await launch(t,p);
  const {sitePages:[base],media}=await (await admin()).json();
  assert.equal(media.length,2);
  assert.ok(media.every(image=>image.bytes===1));
  const update={...base,command:'page',cover:base.mobile,mobile:base.cover,alt:'Yeni "kapak" & tabak'};
  for(const bad of [{cover:'https://example.test/logo.png'},{mobile:'panel.html'},{cover:''},{alt:'x'.repeat(301)}])
    assert.equal((await admin({...update,...bad})).status,422);
  assert.equal((await admin(update)).status,200);
  const html=await (await fetch(url+'/')).text();
  assert.ok(html.includes('srcset="'+base.cover+'"'));
  assert.ok(html.includes('src="'+base.mobile+'" alt="Yeni &quot;kapak&quot; &amp; tabak"'));
  assert.equal(html.match(/property="og:image"/g).length,1);
  assert.ok(html.includes('name="twitter:image" content="'+p.url+base.mobile+'"'));
  assert.ok(html.includes('property="og:image:alt" content="Yeni &quot;kapak&quot; &amp; tabak"'));
});

test('Panel yüklemeleri yetki ve boyut denetiminden geçer, yedek görseli ve kapak bağını korur',async t=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {dir,cli,admin,url}=await launch(t,shop());
  const upload=(patch={},key='only-for-fixtures-'.repeat(3))=>fetch(url+'/api/admin?upload=1',{
    method:'POST',headers:{origin:'https://shop.example',authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({command:'upload',name:'Deneme',width:1,height:1,pixels:'AAAB/w==',...patch})
  });
  const {issued}=await (await admin({command:'grant',name:'Depo',role:'inventory'})).json();
  assert.equal((await upload({},issued)).status,403);
  for(const invalid of [{name:' '},{width:1601},{height:0},{pixels:'1234'},{command:'page'}])
    assert.equal((await upload(invalid)).status,422);
  const result=await upload();
  assert.equal(result.status,200);
  const {sitePages:[page],media}=await result.json();
  const {path}=media.find(item=>item.name==='Deneme');
  assert.match(path,/^media\/[0-9a-f]{64}\.png$/);
  assert.equal((await upload()).status,409);
  assert.equal((await admin({...page,command:'page',cover:path})).status,200);
  assert.equal((await admin({command:'remove-media',id:path})).status,409);
  const file=await fetch(url+'/'+path);
  assert.equal(file.headers.get('content-type'),'image/png');
  const original=Buffer.from(await file.arrayBuffer());
  const copy=join(dir,'media.sqlite'),restored=join(dir,'recovered.sqlite');
  cli('backup',copy);
  execFileSync(process.execPath,['server.mjs','restore',copy],{cwd:dir,env:{...process.env,FORMA_DB:restored},stdio:'pipe'});
  const db=new DatabaseSync(restored,{readOnly:true});
  try{
    const binary=db.prepare('SELECT image FROM site_media WHERE path=?').get(path).image;
    assert.deepEqual(Buffer.from(binary),original);
    assert.equal(JSON.parse(db.prepare('SELECT changes FROM site_pages WHERE path=?').get(page.id).changes).cover,path);
  }finally{db.close();}
  assert.equal((await admin({command:'page',id:page.id,revision:1,reset:true})).status,200);
  const item=(await (await admin()).json()).descriptions[0];
  const edit={...item,command:'description',image:path,alt:'Kupa & kâse'};
  assert.equal((await admin({...edit,image:'panel.html'})).status,422);
  assert.equal((await admin({...edit,phoneImage:'https://example.test/x.png'})).status,422);
  assert.equal((await admin(edit)).status,200);
  const html=await (await fetch(url+'/')).text();
  assert.ok(html.includes('src="'+path+'" alt="Kupa &amp; kâse"'));
  assert.equal((await admin({command:'remove-media',id:path})).status,409);
  assert.equal((await admin({command:'description',id:item.id,revision:1,reset:true})).status,200);
  assert.equal((await admin({command:'remove-media',id:path})).status,200);
});

test('Ürün açıklaması yalnız kalıcı koda bağlanır, yetki ve sürüm denetlenir',async t=>{
  const p=shop();
  const rows=p.pages[0].blocks[1].rows;
  Object.assign(rows[0],{sku:' urun_1 ',size:'S',shade:'Mavi',specs:'Seramik',related:['item1']});
  Object.assign(rows[2],{sku:'',stock:''});
  const {admin,url,stock}=await launch(t,p);
  const before=await (await admin()).json();
  const item=before.descriptions.find(row=>row.id==='urun_1');
  assert.equal(item.specs,'Seramik');
  const update={...item,command:'description',body:'A & <B>',care:'Elde yıka',dispatch:'İki gün',specs:''};
  for(const role of ['inventory','operations']){
    const {issued}=await (await admin({command:'grant',name:'Yetki',role})).json();
    assert.equal((await (await admin(undefined,issued)).json()).descriptions,undefined);
    assert.equal((await admin(update,issued)).status,403);
  }
  assert.equal((await admin({...update,id:'0-1-2'})).status,404);
  assert.equal((await admin({...update,care:'x'.repeat(1001)})).status,422);
  assert.equal((await admin(update)).status,200);
  assert.equal((await admin(update)).status,409);
  const html=await (await fetch(url+'/')).text();
  assert.ok(html.includes('<p>A &amp; &lt;B&gt;</p>'));
  assert.ok(html.includes('<dt>Kullanım ve bakım</dt><dd>Elde yıka</dd>'));
  assert.ok(html.includes('<dt>Renk</dt><dd>Mavi</dd>'));
  assert.ok(html.includes('class="related-products"'));
  assert.equal(stock()[0],1);
  const after=await (await admin()).json();
  assert.equal(after.activity[0].action,'description');
  assert.deepEqual(after.descriptions[1],before.descriptions[1]);
  assert.equal((await admin({command:'description',id:item.id,revision:1,reset:true})).status,200);
  assert.equal((await (await admin()).json()).descriptions[0].specs,'Seramik');
});

test('Kalıcı ürün kodu olmayan siteye ürün düzenleme modülü eklenmez',()=>{
  const p=fresh(1);
  p.inbox=true;
  const pkg=serverEntries(p);
  assert.ok(!pkg.get('public/panel.html').includes('id="descriptionPanel"'));
  assert.ok(!pkg.get('public/operator.js').includes('function descriptionPanel('));
  assert.ok(!pkg.get('server.mjs').includes('function productDescriptions('));
});

test('Panel fiyatı sepet sürümünü, ilgili ürünleri ve tahsilat anındaki sipariş tutarını korur',async t=>{
  const p=shop(true);
  const rows=p.pages[0].blocks[1].rows;
  rows[1].related=['item0'];
  const {admin,url,stock,send,notify}=await launch(t,p,false,73525);
  const first=async()=> (await (await admin()).json()).descriptions[0];
  const item=await first(),command={...item,command:'description',minor:73525};
  for(const minor of [0,-1,1.5,1000000000,'1'])
    assert.equal((await admin({...command,minor})).status,422);
  assert.equal((await admin(command)).status,200);
  const html=await (await fetch(url+'/')).text();
  assert.match(html,/data-minor="73525"/);
  assert.ok(html.includes('735,25 ₺</a>'));
  const price=async()=> (await (await fetch(url+'/api/catalog')).json())[0];
  assert.equal((await price()).minor,73525);
  const stale=await send();
  assert.equal(stale.status,409);
  assert.equal((await stale.json()).priceChanged,true);
  assert.equal(stock()[0],1);
  const priceRevision=(await price()).priceRevision;
  assert.equal((await admin({...await first(),command:'description',care:'Yumuşak bez'})).status,200);
  assert.equal((await price()).priceRevision,priceRevision);
  const receipt=await send([{id:item.id,qty:1,minor:1,priceRevision}]);
  assert.equal(receipt.status,201);
  const {ref}=await receipt.json();
  assert.equal((await admin({id:item.id,revision:2,reset:true,command:'description'})).status,200);
  assert.equal((await price()).minor,item.minor);
  assert.notEqual((await price()).priceRevision,priceRevision);
  assert.equal((await notify(ref,'73525')).status,200);
  const {requests}=await (await admin()).json();
  assert.equal(requests[0].pricing.total,73525);
  assert.equal(requests[0].payment,'test');
});

test('Panelde taslak sayfa yayına girince menü, alt bilgi ve site haritası birlikte değişir',async t=>{
  const p=shop();p.siteSearch=true;
  p.footer='directory';p.url='https://shop.example/';
  const {admin,url}=await launch(t,p);
  const id='sayfa.teslimat.html',create={command:'page-create',name:'Teslimat',id};
  const {issued}=await (await admin({command:'grant',name:'Deneme',role:'operations'})).json();
  assert.equal((await admin(create,issued)).status,403);
  for(const invalid of ['index.html','sayfa..html','sayfa.X.html','sayfa.abc/def.html'])
    assert.equal((await admin({...create,id:invalid})).status,422);
  const result=await (await admin(create)).json();
  const draft=result.sitePages.find(page=>page.id===id);
  assert.equal(draft.published,false);
  assert.equal((await admin(create)).status,409);
  const get=path=>fetch(url+'/'+path);
  const text=async path=>(await get(path)).text();
  assert.deepEqual(await (await get('api/search-pages')).json(),['index.html']);
  assert.equal((await get(id)).status,404);
  assert.ok(!(await text('')).includes(id));
  assert.ok(!(await text('sitemap.xml')).includes(id));
  const edit={...draft,command:'page',body:'Hafta içi\n\n<a> & <b>',heading:'Gönderim',published:true};
  assert.equal((await admin(edit,issued)).status,403);
  assert.equal((await admin(edit)).status,200);
  assert.equal((await admin(edit)).status,409);
  assert.deepEqual(await (await get('api/search-pages')).json(),['index.html',id]);
  const home=await text('');
  assert.equal(home.split('href="'+id+'"').length-1,2);
  const html=await text(id);
  assert.ok(html.includes('<p>Hafta içi</p><p>&lt;a&gt; &amp; &lt;b&gt;</p>'));
  assert.ok(html.includes('rel="canonical" href="'+p.url+id+'"'));
  assert.ok(html.includes('href="'+id+'" aria-current="page"'));
  assert.ok(!html.includes('data-buy="item0"'));
  assert.ok((await text('sitemap.xml')).includes(p.url+id));
  assert.equal((await admin({...edit,revision:2,published:false})).status,200);
  assert.deepEqual(await (await get('api/search-pages')).json(),['index.html']);
  assert.equal((await get(id)).status,404);
  assert.ok(!(await text('sitemap.xml')).includes(id));
  assert.ok(!(await text('')).includes(id));
});

test('Panel ürünü yalnız yönetici tarafından eklenir ve kalıcı stokla satılır',async t=>{
  const {send,url,admin,cli}=await launch(t,shop());
  const id='Kupa-04',create={command:'product-create',id,name:'Kupa & çay',body:'El <işi>',units:1,minor:42525};
  const {issued}=await (await admin({command:'grant',name:'Depo',role:'inventory'})).json();
  assert.equal((await admin(create,issued)).status,403);
  for(const bad of [{minor:0},{units:-1},{units:1.5},{id:'abc/def'},{name:' '},{body:'a'.repeat(1001)}])
    assert.equal((await admin({...create,...bad})).status,422);
  assert.equal((await admin({...create,id:'item0'})).status,409);
  assert.equal((await admin(create)).status,200);
  assert.equal((await admin(create)).status,409);
  const html=await (await fetch(url+'/')).text();
  assert.ok(html.includes('Kupa &amp; çay</h3><strong>425,25 ₺</strong><p>El &lt;işi&gt;</p>'));
  const sku=async()=> (await (await fetch(url+'/api/catalog')).json()).find(p=>p.id===id);
  assert.equal((await sku()).units,1);
  const item=(await (await admin()).json()).descriptions.find(p=>p.id===id);
  assert.equal((await admin({...item,command:'description',minor:37500,specs:'250 ml'})).status,200);
  assert.equal((await sku()).minor,37500);
  assert.ok((await (await fetch(url+'/')).text()).includes('250 ml'));
  const line={id,qty:1,priceRevision:(await sku()).priceRevision};
  assert.equal((await send([line])).status,201);
  assert.equal((await send([line])).status,409);
  assert.equal((await sku()).units,0);
  assert.equal(JSON.parse(cli('stock')).find(p=>p.sku===id).units,0);
});

test('Panel ürünü seçilen sayfa ve vitrin kartından sonra görünür',async t=>{
  const p=shop(),q=shop().pages[0];
  q.name='İkinci mağaza';q.slug='ikinci';
  q.blocks[1].rows.forEach((row,i)=>row.sku='ikinci'+i);
  p.pages.push(q);
  const {admin,url}=await launch(t,p);
  const command={command:'product-create',id:'set4',name:'Fincan seti',minor:120000,units:2,body:'',host:'ikinci1'};
  assert.equal((await admin({...command,host:'bilinmeyen'})).status,422);
  const response=await (await admin(command)).json();
  const row=response.descriptions.find(item=>item.id==='set4');
  assert.equal(row.path,'ikinci.html');
  assert.equal((await admin({...command,id:'set5',host:'set4'})).status,422);
  const get=async path=>(await fetch(url+'/'+path)).text();
  assert.ok(!(await get('')).includes('data-buy="set4"'));
  const html=await get(row.path);
  assert.ok(html.indexOf('data-buy="ikinci1"')<html.indexOf('data-buy="set4"'));
  assert.ok(html.indexOf('data-buy="set4"')<html.indexOf('data-buy="ikinci2"'));
});

test('Vitrin tercihi olmayan eski panel ürününün verileri taşınır',async t=>{
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec("CREATE TABLE site_products(sku TEXT PRIMARY KEY, name TEXT NOT NULL, minor INTEGER NOT NULL, body TEXT NOT NULL)");
  db.prepare('INSERT INTO site_products VALUES(?,?,?,?)').run('eski','Önceki fincan',38000,'Porselen');
  const descriptions=runInNewContext(source+'\n;productDescriptions',{URL,TextEncoder,Blob,atob,structuredClone});
  for(let i=0;i<2;i++){
    const initial=[{id:'paket',path:'dukkan.html',name:'Kupa',phoneWidth:680}];
    const catalog=descriptions(db,initial,{}, {products:[]},new Map(),new Set());
    const item=catalog.list().find(row=>row.id==='eski');
    assert.equal(item.host,'paket');
    assert.equal(item.path,'dukkan.html');
    assert.equal(item.minor,38000);
    assert.equal(item.body,'Porselen');
  }
});

test('Arşivlenen panel ürünü eski sepette satılamaz, iptal stoğu ve geri yükleme korunur',async t=>{
  const {admin,url,send}=await launch(t,shop());
  const id='seri-4',basket=[{id,qty:1}],hide={id,command:'product-archive',revision:0};
  const {issued}=await (await admin({command:'grant',name:'Depo',role:'inventory'})).json();
  assert.equal((await admin({command:'product-create',id,name:'Kahve çifti',minor:120000,units:3,body:'Özel seri'})).status,200);
  const {ref}=await (await send(basket)).json();
  assert.ok(ref);
  assert.equal((await admin(hide,issued)).status,403);
  assert.equal((await admin({...hide,id:'item0'})).status,422);
  assert.equal((await admin(hide)).status,200);
  assert.equal((await admin(hide)).status,409);
  const text=async path=>(await fetch(url+'/'+path)).text();
  assert.ok(!(await text('')).includes('Kahve çifti'));
  assert.ok(!(await text('visitor.js')).includes('Kahve çifti'));
  assert.equal((await send(basket)).status,409);
  assert.equal((await admin({command:'description',id,reset:true,revision:1})).status,409);
  const info=async()=> (await admin()).json();
  const units=async()=> (await info()).stock.find(row=>row.sku===id).units;
  assert.equal(await units(),2);
  assert.equal((await admin({command:'cancel',id:ref})).status,200);
  assert.equal(await units(),3);
  const restore={command:'product-restore',id,revision:1};
  assert.equal((await admin(restore,issued)).status,403);
  assert.equal((await admin(restore)).status,200);
  assert.ok((await text('')).includes('Kahve çifti'));
  assert.equal((await send(basket)).status,201);
  assert.equal(await units(),2);
});

test('Sunuculu site ayrıntı pencerelerini bağımsız betikle sunar',async t=>{
  const p=shop();
  p.pages[0].blocks.push(block('modal'),block('drawer'));
  const {url}=await launch(t,p);
  assert.match(await (await fetch(url)).text(),/src="panels.js"/);
  const script=await fetch(url+'/panels.js');
  assert.equal(script.status,200);
  assert.match(script.headers.get('content-type'),/javascript/);
  assert.match(await script.text(),/showModal/);
});

test('Geniş menü sunucu panelindeki görünürlük ve sayfa adı değişikliklerini izler',async t=>{
  const p=shop();
  p.megaMenu=true;
  p.pages.push({...fresh(1).pages[0],slug:'atolye',name:'Atölye'});
  const {admin,url}=await launch(t,p);
  const [,page]=(await (await admin()).json()).sitePages;
  const nav=async()=> (await (await fetch(url)).text()).match(/<nav[^>]*data-outline="[^"]*"[^>]*>(.*?)<\/nav>/s)[1];
  assert.equal((await admin({...page,command:'page',name:'Ziyaret'})).status,200);
  assert.ok((await nav()).includes('>Ziyaret</a>'));
  assert.equal((await admin({...page,command:'page',revision:1,visible:false})).status,200);
  assert.ok(!(await nav()).includes('href="atolye.html"'));
  assert.ok((await nav()).includes('id="cart-count"'));
});

test('Bülten kayıt ve ayrılma talepleri yalnız tanımlı konularda mesaj olarak saklanır',async t=>{
  const p=shop();p.inbox=true;
  p.pages[0].blocks.splice(1,0,block('newsletter'));
  const {url,admin}=await launch(t,p);
  const request=fields=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','Content-Type':'application/json'},
    body:JSON.stringify({kind:'newsletter',topic:'0-part-1-0',choice:'join',email:'okur@example.test',permission:true,...fields})});
  for(const bad of [{topic:'bilinmeyen'},{choice:'other'},{email:'okur'},{permission:false},{permission:1}])
    assert.equal((await request(bad)).status,422);
  assert.equal((await request({})).status,201);
  assert.equal((await request({choice:'leave',permission:false})).status,201);
  const {requests}=await (await admin()).json();
  assert.equal(requests.length,2);
  assert.ok(requests.every(r=>r.kind==='inbox'&&r.message.includes('Atölyeden mektup')));
  assert.ok(requests.some(r=>r.name==='Bülten kayıt talebi'));
  assert.ok(requests.some(r=>r.name==='Bültenden ayrılma talebi'));
  p.inbox=false;
  assert.ok(!serverEntries(p).get('public/index.html').includes('data-server="true"'));
});

test('Sunuculu koleksiyon yalnız yayımlanan alanları kart, bağlantılı bölüm ve ayrıntıda günceller',async t=>{
  const p=verifyProject({...fresh(3),inbox:true});
  const b=p.pages[0].blocks[1];
  b.recordFields=[
    {id:'f1',label:'Açılış',type:'date',visible:true},{id:'f2',label:'Alan',type:'number',visible:true},
    {id:'f3',label:'Özel not',type:'text',visible:false},{id:'f4',label:'Adres',type:'text',visible:true}];
  b.rows[0].recordValues={f2:'48',f3:'Özel değer'};
  b.rows[0].recordBody='Ayrıntı metni';b.rows[0].recordSlug='bilgi';
  b.rows[1].hidden=true;b.rows[1].title='Gizli taslak';
  const linked=fresh(3).pages[0];
  linked.name='Şubeler';linked.slug='subeler';
  linked.blocks[1]={...block(b.kind),rows:[],recordSource:b.layerId};
  p.pages.push(linked);
  const pkg=serverEntries(p);
  for(const [path,file] of pkg)if(typeof file==='string')assert.doesNotMatch(file,/Özel not|Özel değer|Gizli taslak/,path);
  const {admin,url}=await launch(t,p);
  const {issued}=await (await admin({command:'grant',name:'Görevli',role:'operations'})).json();
  const record=(await (await admin()).json()).records[0];
  assert.equal((await (await admin(undefined,issued)).json()).records,undefined);
  const values={f1:'2028-02-29',f2:'82.5',f4:'<Merkez> & sahil'};
  const command={command:'record',revision:0,id:record.id,values};
  assert.equal((await admin(command,issued)).status,403);
  for(const bad of [{f1:'2026-02-29'},{f2:'NaN'},{f3:'özel'},{f4:'x'.repeat(2001)}])
    assert.equal((await admin({...command,values:{...values,...bad}})).status,422);
  assert.equal((await admin(command)).status,200);
  assert.equal((await admin(command)).status,409);
  for(const path of ['index.html','subeler.html','kayit-bilgi.html']){
    const response=await fetch(url+'/'+path);
    assert.equal(response.status,200);
    const html=await response.text();
    assert.ok(html.includes('29.02.2028'),path);
    assert.ok(html.includes('82,5'),path);
    assert.ok(html.includes('&lt;Merkez&gt; &amp; sahil'),path);
    assert.ok(!html.includes('<template data-facts='),path);
  }
  assert.equal((await admin({...command,revision:1,reset:true})).status,200);
  assert.ok(!(await (await fetch(url+'/')).text()).includes('29.02.2028'));
});

test('Panel şeması koleksiyona özgü, sürümlü ve geri açılabilir',async t=>{
  const p=verifyProject({...fresh(3),inbox:true});
  const b=p.pages[0].blocks[1];
  b.recordFields=[{id:'f1',type:'text',label:'Şehir',visible:true}];
  b.rows[0].recordSlug='bina';b.rows[0].recordBody='Bina bilgileri';
  const other=block(b.kind);
  other.recordFields=b.recordFields;
  p.pages[0].blocks.push(other);
  const {admin,url}=await launch(t,p);
  const {issued}=await (await admin({command:'grant',name:'Görevli',role:'operations'})).json();
  const get=async()=> (await (await admin()).json()).records;
  const [first]=await get();
  const add={command:'record-schema',action:'add',id:first.id,schemaRevision:0,label:'Kat',type:'number'};
  assert.equal((await admin(add,issued)).status,403);
  for(const bad of [{label:' ŞEHİR '},{label:' '},{type:'html'},{label:'a'.repeat(81)},{action:'hide',fieldId:'f1'}])
    assert.equal((await admin({...add,...bad})).status,422);
  assert.equal((await admin(add)).status,200);
  assert.equal((await admin(add)).status,409);
  const rows=await get();
  assert.ok(rows.some(r=>r.collection!==first.collection));
  for(const row of rows)assert.equal(row.fields.length,row.collection===first.collection?2:1);
  const edit={command:'record',id:first.id,revision:0,values:{f1:'',c1:'43'}};
  assert.equal((await admin(edit)).status,409);
  assert.equal((await admin({...edit,schemaRevision:1})).status,200);
  for(const [action,schemaRevision] of [['rename',1],['hide',2],['show',3]]){
    assert.equal((await admin({...add,fieldId:'c1',label:'<Kat>',action,schemaRevision})).status,200);
    for(const path of ['/','/kayit-bina.html']){
      const html=await (await fetch(url+path)).text();
      assert.equal(html.includes('&lt;Kat&gt;</dt><dd>43'),action!=='hide',path);
    }
  }
  assert.equal((await admin({...edit,schemaRevision:4,revision:1,values:{f1:'',c1:''}})).status,200);
  assert.ok(!(await (await fetch(url+'/kayit-bina.html')).text()).includes('<dl class="record-fields">'));
});

test('Panel kartı taslaktan yayına ve tekrar taslağa bağlı sayfalarda birlikte geçer',async t=>{
  const p=verifyProject({...fresh(3),inbox:true});
  const b=p.pages[0].blocks[1];
  b.recordFields=[{id:'f1',type:'text',label:'İlçe',visible:true}];
  b.rows[0].recordValues={f1:'Kadıköy'};
  const linked=fresh(3).pages[0];
  linked.name='Ofisler';linked.slug='ofisler';
  linked.blocks[1]={...block(b.kind),rows:[],recordSource:b.layerId};
  p.pages.push(linked);
  const {admin,url}=await launch(t,p);
  const {issued}=await (await admin({command:'grant',name:'Görevli',role:'operations'})).json();
  const request={command:'record-create',id:b.layerId,title:'Teras <Ofis>'};
  assert.equal((await admin(request,issued)).status,403);
  assert.equal((await admin({...request,id:'yok'})).status,404);
  assert.equal((await admin({...request,title:' '})).status,422);
  const {createdRecord:id,records}=await (await admin(request)).json();
  assert.ok(id);
  assert.equal(records.find(r=>r.id===id).fields[0].value,'');
  const command={command:'record',id,revision:0,title:request.title,tag:'<Yeni>',body:'Manzara & teras',published:true,values:{f1:'Beyoğlu'}};
  async function visible(expected){
    for(const path of ['/','/ofisler.html']){
      const html=await (await fetch(url+path)).text();
      assert.equal(html.includes('Teras &lt;Ofis&gt;'),expected,path);
      assert.equal(html.includes('Beyoğlu'),expected,path);
      assert.doesNotMatch(html,/<template data-collection=|<Yeni>/);
    }
  }
  await visible(false);
  assert.equal((await admin(command,issued)).status,403);
  assert.equal((await admin({...command,published:'true'})).status,422);
  assert.equal((await admin(command)).status,200);
  await visible(true);
  assert.equal((await admin(command)).status,409);
  assert.equal((await admin({...command,revision:1,published:false})).status,200);
  await visible(false);
});

test('Konaklama her geceyi ayrı sayar, son oda için yarış ve iptal kapasiteyi korur',async t=>{
  const p=verifyProject({...fresh(3),sector:'Konaklama',lodging:true,rooms:2,roomSize:3});
  assert.equal(p.rooms,2);
  const optional=serverEntries({...p,lodging:false,inbox:true});
  assert.doesNotMatch(optional.get('server.mjs'),/function roomCalendar/);
  assert.doesNotMatch(optional.get('public/visitor.js'),/function roomAvailability/);
  assert.equal(verifyProject({...p,sector:'Restoran & kafe'}).lodging,undefined);
  const {url,admin,cli}=await launch(t,p);
  const date=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
  const origin='https://shop.example';
  const book=(a,b,guests=2)=>fetch(url+'/api/requests',{method:'POST',headers:{origin,'content-type':'application/json'},
    body:JSON.stringify({kind:'lodging',arrival:date(a),departure:date(b),guests,name:'Gaye',email:'g@example.test'})});
  const check=async(a,b)=> (await fetch(url+'/api/rooms?arrival='+date(a)+'&departure='+date(b)+'&guests=2')).json();
  for(const args of [[-2,1],[2,2],[3,2],[2,33],[367,368],[2,3,4],[2,3,1.5]])
    assert.equal((await book(...args)).status,422,args.join(','));
  assert.equal((await book(2,4)).status,201);
  assert.equal((await book(4,6)).status,201);
  assert.deepEqual(await check(2,6),{remaining:1,nights:4});
  const responses=await Promise.all([book(3,5),book(3,5)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
  const {ref}=await responses.find(r=>r.status===201).json();
  assert.deepEqual(JSON.parse(cli('list')).find(r=>r.id===ref).stay,{arrival:date(3),departure:date(5),guests:2});
  assert.equal((await check(2,6)).remaining,0);
  assert.equal((await check(5,6)).remaining,1);
  assert.equal((await check(6,7)).remaining,2);
  assert.equal((await admin({command:'confirm',id:ref})).status,200);
  assert.equal((await check(3,5)).remaining,0);
  assert.equal((await admin({command:'cancel',id:ref})).status,200);
  assert.equal((await check(3,5)).remaining,1);
});

test('Emlak başlangıcında fiyat ve alan bilgileri bağlı ilan adresine yansır',async t=>{
  const {industryProject}=runInNewContext(source+'\n;({industryProject})',{URL,TextEncoder,Blob,atob,structuredClone});
  for(const [index,slug] of [[0,'moda'],[2,'kordon']]){
    const p=industryProject('Emlak',index);
    const {admin,url}=await launch(t,p);
    const {records}=await (await admin()).json();
    assert.equal(records.length,2);
    const row=records[1];
    assert.equal(row.detail,'kayit-'+slug+'.html');
    const values=Object.fromEntries(row.fields.map(f=>[f.id,f.value]));
    values.f2='104.5';
    values.f3='Yeni tutar';
    assert.equal((await admin({command:'record',id:row.id,revision:0,values})).status,200);
    for(const path of ['',row.detail]){
      const html=await (await fetch(url+'/'+path)).text();
      assert.ok(html.includes('104,5')&&html.includes('Yeni tutar'));
      assert.ok(!html.includes(row.fields[2].value));
    }
  }
});

test('Panel kartının ayrıntı adresi, görünür alanları ve site haritası yayın durumunu izler',async t=>{
  const p=verifyProject({...fresh(3),url:'https://ornek.test/ofis/',inbox:true});
  const b=p.pages[0].blocks[1];
  b.recordFields=[{id:'f1',type:'text',label:'İlçe',visible:true}];
  const {admin,url}=await launch(t,p);
  const {createdRecord:id}=await (await admin({command:'record-create',id:b.layerId,title:'Kat'})).json();
  const path='kart.'+id+'.html';
  const get=()=>fetch(url+'/'+path);
  const edit={command:'record',id,title:'Kat <1>',tag:'Satılık',body:'Ofis',values:{f1:'Beyoğlu'},published:true};
  async function check(live){
    const res=await get();
    assert.equal(res.status,live?200:404);
    const index=await (await fetch(url+'/')).text();
    assert.equal(index.includes('href="'+path+'"'),live);
    const map=await (await fetch(url+'/sitemap.xml')).text();
    assert.equal(map.includes('<loc>'+p.url+path+'</loc>'),live);
    if(!live)return;
    assert.equal(res.headers.get('cache-control'),'no-store');
    const html=await res.text();
    assert.ok(html.includes('<link rel="canonical" href="'+p.url+path+'">'));
    assert.match(html,/<h1>Kat &lt;1&gt;<\/h1>/);
    assert.match(html,/<dd>Beyoğlu<\/dd>/);
    assert.match(html,/<p>Kat planı<\/p><p>&lt;özel&gt;<\/p>/);
    assert.doesNotMatch(html,/<özel>/);
  }
  for(const recordBody of [false,null,'x'.repeat(20001)])
    assert.equal((await admin({...edit,revision:0,recordBody})).status,422);
  const save=async(revision,fields)=>assert.equal((await admin({...edit,revision,...fields})).status,200);
  await save(0,{});
  await check(false);
  await save(1,{recordBody:'Kat planı\n\n<özel>',published:false});
  await check(false);
  await save(2,{});
  await check(true);
  await save(3,{published:false});
  await check(false);
  await save(4,{});
  await check(true);
  await save(5,{recordBody:'  '});
  await check(false);
});

test('Eski panel kartları ayrıntı alanı eklenirken aynı kimlik, metin ve sürümle korunur',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(':memory:');
  const init=runInNewContext(source+'\n;siteRecords',{URL,TextEncoder,Blob,atob,structuredClone});
  const rows=[{id:'l1',collection:'l2',kind:'features',section:'Ofisler',back:'index.html#part-1',fields:[]}];
  try{
    db.exec(`CREATE TABLE site_cards(id INTEGER PRIMARY KEY,collection TEXT NOT NULL,title TEXT NOT NULL,tag TEXT NOT NULL DEFAULT '',body TEXT NOT NULL DEFAULT '',published INTEGER NOT NULL DEFAULT 0);
      INSERT INTO site_cards VALUES(42,'l2','Çatı','Yeni','Teras',1);
      CREATE TABLE site_records(id TEXT PRIMARY KEY,revision INTEGER NOT NULL,changes TEXT NOT NULL);
      INSERT INTO site_records VALUES('d42',7,'{}')`);
    for(let i=0;i<2;i++){
      const records=init(db,rows,{brand:'Örnek',url:'',color:'#222222'});
      const card=records.list()[1];
      assert.equal(card.id,'d42');
      assert.equal(card.revision,7);
      assert.equal(card.title,'Çatı');
      assert.equal(card.body,'Teras');
      assert.equal(card.recordBody,'');
      assert.equal(card.published,1);
      assert.equal(records.page('kart.d42.html'),null);
    }
  }finally{db.close();}
});

test('Bakım kapatması yöneticiye özgü, gecelik, sürümlü ve oda talebiyle atomiktir',async t=>{
  const p=verifyProject({...fresh(3),sector:'Konaklama',lodging:true,rooms:2,roomSize:3});
  const {admin,url}=await launch(t,p);
  const {issued}=await (await admin({command:'grant',name:'Görevli',role:'operations'})).json();
  const date=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
  const hold={command:'maintenance',id:date(4),units:1,revision:0};
  const check=async(a,b)=>(await (await fetch(url+'/api/rooms?arrival='+date(a)+'&departure='+date(b)+'&guests=1')).json()).remaining;
  const book=()=>fetch(url+'/api/requests',{method:'POST',headers:{origin:'https://shop.example','content-type':'application/json'},
    body:JSON.stringify({kind:'lodging',arrival:date(3),departure:date(6),guests:1,name:'Kaya',email:'kaya@example.test'})});
  assert.equal((await admin(hold,issued)).status,403);
  assert.equal((await (await admin(undefined,issued)).json()).maintenance,undefined);
  for(const id of [date(-2),date(400),'2029-02-29','yarın'])
    assert.equal((await admin({...hold,id})).status,422);
  for(const units of [3,0.5,-1,'1'])
    assert.equal((await admin({...hold,units})).status,422);
  assert.equal((await admin(hold)).status,200);
  assert.equal((await admin(hold)).status,409);
  assert.equal(await check(3,4),2);
  assert.equal(await check(3,5),1);
  assert.equal(await check(5,6),2);
  const both=await Promise.all([book(),admin({...hold,revision:1,units:2})]);
  assert.deepEqual(both.map(r=>r.status).sort(),[both[0].status===201?201:200,409]);
  assert.equal(await check(3,6),0);
  assert.equal((await book()).status,409);
  const {maintenance}=await (await admin()).json();
  const {revision}=maintenance.nights[0];
  assert.equal((await admin({...hold,revision,units:0})).status,200);
  assert.equal(await check(3,6),both[0].status===201?1:2);
  assert.equal((await admin(hold)).status,409);
});

test('Oda tipi kimliği proje ve SQLite geçişinde kapasiteyi ayırır, geçmişteki adı korur',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {roomCalendar,templateProject}=runInNewContext(source+'\n;({roomCalendar,templateProject})',{URL,TextEncoder,Blob,atob,structuredClone});
  const suite={id:'r12345678',name:'Avlu süiti',rooms:2,roomSize:4};
  const p=verifyProject({...fresh(3),sector:'Konaklama',lodging:true,rooms:2,roomSize:2,roomTypes:[suite,suite,{id:'!'}]});
  assert.equal(verifyProject(JSON.parse(JSON.stringify(p))).roomTypes.length,1);
  assert.equal(templateProject(p).roomTypes,undefined);
  const db=new DatabaseSync(':memory:');
  const date=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
  const arrival=date(5),departure=date(6),base={arrival,departure,guests:2};
  const stay={...base,guests:4,roomType:suite.id};
  try{
    db.exec(`CREATE TABLE requests(id TEXT PRIMARY KEY,status TEXT);
      INSERT INTO requests VALUES('a','new'),('b','new');
      CREATE TABLE room_stays(ref TEXT PRIMARY KEY,arrival TEXT,departure TEXT,guests INTEGER);
      INSERT INTO room_stays VALUES('a','${arrival}','${departure}',2);
      CREATE TABLE room_maintenance(night TEXT PRIMARY KEY,units INTEGER NOT NULL,revision INTEGER NOT NULL);
      INSERT INTO room_maintenance VALUES('${arrival}',1,3)`);
    const rooms=roomCalendar(db,p);
    assert.equal(rooms.check(base).remaining,0);
    assert.equal(rooms.check(stay).remaining,2);
    assert.ok(rooms.check({...base,guests:4}).error);
    assert.ok(rooms.check({...stay,roomType:'yok'}).error);
    assert.equal(rooms.calendar().nights[0].revision,3);
    rooms.save('b',stay);
    assert.equal(rooms.check(stay).remaining,1);
    assert.equal(rooms.maintain({id:arrival,revision:0,units:1,roomType:suite.id}),undefined);
    p.roomTypes[0].name='Yeni ad';
    const reopened=roomCalendar(db,p);
    assert.equal(reopened.get('b').roomName,suite.name);
    assert.equal(reopened.check(stay).remaining,0);
    assert.equal(reopened.calendar().extra[0].nights[0].revision,1);
    assert.equal(reopened.check(base).remaining,0);
  }finally{db.close();}
});

test('Koleksiyon yayını oda, masa ve klinik kapasitesini değiştirmez, takvim ve özel alanlar ayrılır',async t=>{
  const {stayProject,clinicProject,diningProject}=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+
    '\n;({stayProject,clinicProject,diningProject})',{URL,TextEncoder,Blob,atob,structuredClone});
  const date=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
  const day=date(4),origin='https://shop.example';
  for(const [project,kind,title] of [
    [{...stayProject('coast'),lodging:true,rooms:1,roomSize:2},'story','Kıyı odası'],
    [clinicProject('dental'),'features','İlk muayene'],
    [diningProject('garden'),'menu','Fesleğenli börek'],
    [{...fresh(0),book:true},'schedule','Yıldız atölyesi']
  ])await t.test(project.sector,async t=>{
    const p=verifyProject({...project,url:origin+'/',closed:[],capacity:2,partyLimit:2});
    const b=p.pages[0].blocks.find(section=>section.kind===kind);
    b.recordFields=[{id:'f1',type:'date',label:'Tarih',visible:true},{id:'f2',type:'text',label:'İç not',visible:false}];
    b.rows[0].recordValues={f2:'Sadece işletme'};
    const {admin,url}=await launch(t,p);
    const get=path=>fetch(url+path);
    const post=(path,data)=>fetch(url+path,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
    const slots=async()=> (await get('/api/slots?day='+day+'&guests=2')).json();
    const rooms=async()=> (await (await get('/api/rooms?arrival='+day+'&departure='+date(6)+'&guests=2')).json()).remaining;
    const slot=p.lodging?null:(await slots())[0];
    if(p.lodging)assert.equal(await rooms(),1);
    else assert.ok(slot);
    const email='konuk@example.test';
    const booking=p.lodging?{kind:'lodging',arrival:day,departure:date(6),guests:2}:{kind:'book',slot,...(p.tables?{guests:2}:{})};
    const reserve=()=>post('/api/requests',{...booking,email,name:'Ekin'});
    const {createdRecord:id}=await (await admin({command:'record-create',id:b.layerId,title})).json();
    assert.ok(id);
    const publish=revision=>admin({command:'record',id,title,tag:'Yeni',body:'Açıklama',recordBody:'Ayrıntı metni',values:{f1:day},published:revision===0,revision});
    const [saved,request]=await Promise.all([publish(0),reserve()]);
    assert.equal(saved.status,200);
    assert.equal(request.status,201);
    const {ref}=await request.json();
    const detail='/kart.'+id+'.html';
    for(const path of ['/',detail]){
      const html=await (await get(path)).text();
      assert.ok(html.includes(title)&&html.includes(day),path);
      assert.doesNotMatch(html,/Sadece işletme|konuk@example/);
    }
    assert.equal((await admin({command:'confirm',id:ref})).status,200);
    const track=await (await post('/api/track',{ref,email})).json();
    if(!p.lodging)assert.match(track.calendar,/BEGIN:VCALENDAR/);
    if(p.tables||p.lodging)assert.equal((await reserve()).status,409);
    assert.equal((await publish(1)).status,200);
    assert.equal((await get(detail)).status,404);
    if(p.lodging)assert.equal(await rooms(),0);
    if(p.tables)assert.ok(!(await slots()).includes(slot));
    assert.equal((await admin({command:'cancel',id:ref})).status,200);
    if(p.lodging)assert.equal(await rooms(),1);
    else assert.ok((await slots()).includes(slot));
  });
});

test('Portfolyo görseli kart ve ayrıntıda korunur, bağlı görsel taslakta da silinemez',async t=>{
  const p=verifyProject({...fresh(3),url:'https://shop.example/',inbox:true});
  const b=p.pages[0].blocks[1];
  assert.equal(b.kind,'portfolio');
  b.recordFields=[{id:'f1',type:'text',label:'Proje',visible:true}];
  const {admin,url}=await launch(t,p);
  const upload=await fetch(url+'/api/admin?upload=1',{method:'POST',
    headers:{origin:p.url.slice(0,-1),authorization:'Bearer '+'only-for-fixtures-'.repeat(3),'Content-Type':'application/json'},
    body:JSON.stringify({command:'upload',name:'Kıyı',width:1,height:1,pixels:'AAAB/w=='})});
  const {path:image}=(await upload.json()).media.find(item=>item.name==='Kıyı');
  const {createdRecord:id}=await (await admin({command:'record-create',id:b.layerId,title:'İskele'})).json();
  const edit={command:'record',id,revision:0,title:'İskele',tag:'Yaz',body:'Sahil',recordBody:'Gezi',
    values:{f1:'Kıyı'},published:true,image,alt:'Vapur ve <iskele>'};
  for(const patch of [{image:'yok.png'},{alt:' '},{alt:'a'.repeat(301)}])
    assert.equal((await admin({...edit,...patch})).status,422);
  assert.equal((await admin(edit)).status,200);
  for(const path of ['/','/kart.'+id+'.html']){
    const html=await (await fetch(url+path)).text();
    assert.ok(html.includes('src="'+image+'" alt="Vapur ve &lt;iskele&gt;"'));
    if(path==='/')assert.ok(html.includes('data-row="'+id+'"'));
    else assert.ok(html.includes('property="og:image" content="'+p.url+image+'"'));
  }
  const remove=()=>admin({command:'remove-media',id:image});
  assert.equal((await remove()).status,409);
  assert.equal((await admin({...edit,published:false,revision:1})).status,200);
  assert.equal((await remove()).status,409);
  assert.equal((await admin({...edit,image:'',revision:2})).status,200);
  assert.equal((await remove()).status,200);
});

test('Sunucuda site sahibi yedek oluşturur ve doğrular, dosya web üzerinden sunulmaz',async t=>{
  const {dir,url,admin,send,cli}=await launch(t,shop(),false,65000,false,true);
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(join(dir,'requests.sqlite'));
  db.exec("CREATE TABLE bulletin_pending(id TEXT); INSERT INTO bulletin_pending VALUES('deneme')");
  db.close();
  const {issued}=await (await admin({command:'grant',role:'operations',name:'Ekip'})).json();
  assert.equal((await (await admin()).json()).serverBackup,true);
  assert.equal((await (await admin(null,issued)).json()).serverBackup,undefined);
  for(const command of ['server-backup','backup-list','backup-check'])
    assert.equal((await admin({command},issued)).status,403);
  assert.equal((await admin({command:'local-backup'})).status,403);
  const list=async()=> (await (await admin({command:'backup-list'})).json()).snapshots;
  assert.deepEqual(await list(),[]);
  const {ref}=await (await send()).json();
  const result=await admin({command:'server-backup'});
  assert.equal(result.status,201);
  const {filename,bytes,logged}=await result.json();
  assert.ok(logged&&bytes>0);
  const [item]=await list();
  assert.equal(item.filename,filename);
  assert.equal(item.bytes,bytes);
  assert.equal((await fetch(url+'/requests.sqlite.yedekler/'+filename)).status,404);
  const verify=id=>admin({command:'backup-check',id});
  assert.equal((await verify('yok.sqlite')).status,404);
  assert.equal((await (await verify(filename)).json()).verified,true);
  const file=join(dir,'requests.sqlite.yedekler',filename);
  cli('verify',file);
  const target=join(dir,'restore.sqlite');
  execFileSync(process.execPath,['server.mjs','restore',file],{cwd:dir,env:{...process.env,FORMA_DB:target},stdio:'pipe'});
  const restored=new DatabaseSync(target);
  assert.equal(restored.prepare('SELECT id FROM requests').get().id,ref);
  for(const table of ['staff_keys','bulletin_pending'])assert.equal(restored.prepare('SELECT count(*) AS n FROM '+table).get().n,0);
  restored.close();
  writeFileSync(file,'bozuk deneme kopyası');
  assert.equal((await verify(filename)).status,422);
  assert.equal((await admin()).status,200);
});

test('Yayın dosyaları istemcinin gzip tercihine uyar ve açıldığında aynı içeriği verir',async t=>{
  const {url}=await launch(t,shop());
  const get=encoding=>fetch(url,{headers:{'Accept-Encoding':encoding}});
  const plain=await get('identity');
  assert.equal(plain.status,200);
  assert.equal(plain.headers.get('content-encoding'),null);
  const expected=await plain.text();
  for(const [encoding,compressed] of [['gzip',true],['br, GZIP;q=0.5',true],['*;q=1,gzip;q=0',false],['br',false]]){
    const r=await get(encoding);
    assert.equal(r.headers.get('vary'),'Accept-Encoding');
    assert.equal(r.headers.get('content-encoding'),compressed?'gzip':null);
    assert.equal(await r.text(),expected);
  }
});

test('Site için dönen yedek sipariş ve stoğu taşır, yayın dizinini reddeder',async t=>{
  const {dir,send,cli}=await launch(t,shop());
  assert.equal((await send()).status,201);
  const {readdirSync}=await import('node:fs');
  assert.throws(()=>cli('rotate',join(dir,'public','yedek')));
  const target=join(dir,'snapshots');
  cli('rotate',target);
  const [name]=readdirSync(target);
  const restored=join(dir,'temiz.sqlite');
  execFileSync(process.execPath,['server.mjs','restore',join(target,name)],{cwd:dir,env:{...process.env,FORMA_DB:restored},stdio:'pipe'});
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(restored);
  assert.equal(db.prepare('SELECT count(*) n FROM requests').get().n,1);
  assert.equal(db.prepare('SELECT min(units) n FROM inventory').get().n,0);
  db.close();
});
