import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sources=['photos','presets','art','model','assistant'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {briefSeed,briefInput,briefPlan,composeBrief,detectSector,assistantBase,briefs,verifyProject}=new Function(sources+';return {briefSeed,briefInput,briefPlan,composeBrief,detectSector,assistantBase,briefs,verifyProject}')();
test('Tüm sektörlerde üç düzen yeni proje olarak doğrulanır',()=>{
  assert.equal(briefs.length,24);
  for(let sector=0;sector<briefs.length;sector++)for(let i=0;i<3;i++){
    const p=assistantBase(sector,i);
    const {project}=composeBrief(p,0,briefPlan('Fiyat paketleri ve sık sorulan sorular ekle'),{name:'İz',place:'İzmir'});
    assert.equal(project.brand,'İz');
    assert.equal(project.sector,briefs[sector][0]);
    assert.ok(project.pages[0].blocks.some(b=>b.kind==='faq'));
    assert.notEqual(p.brand,'İz');
  }
});
test('Sektör seçimi, telefon doğrulama, kilit ve kaynak proje korunur',()=>{
  assert.equal(detectSector('İzmir’de düğün fotoğrafçılığı ve portfolyo'),15);
  assert.equal(detectSector('Butik otel'),8);
  const p=assistantBase(8,1);
  p.designLocks=['color','cover'];
  const copy=structuredClone(p);
  const opts={editing:true,phone:'123'};
  assert.throws(()=>composeBrief(p,0,briefPlan('WhatsApp'),opts),/telefon/);
  const {project}=composeBrief(p,0,briefPlan('Sinematik kırmızı'),opts);
  assert.equal(project.color,p.color);
  assert.equal(project.layout,p.layout);
  assert.deepEqual(copy,p);
});
test('Telefon başlığı düzenlenirken logo korunur',()=>{
  const p=assistantBase(15,0),plan=briefPlan('Mobilde başlığı küçült, logoyu koru');
  assert.equal(plan.logo,false);
  const {project}=composeBrief(p,0,plan,{editing:true});
  assert.equal(project.pages[0].blocks[0].copyStyle.phone.title,34);
});
test('Fiyat ve soru bölümleri birlikte eklenirken fiyat önce gelir',()=>{
  const p=assistantBase(15,0);
  p.pages[0].blocks=p.pages[0].blocks.filter(b=>!['faq','prices'].includes(b.kind));
  const {project}=composeBrief(p,0,briefPlan('Fiyatların altına sık sorulan sorular ekle'),{editing:true});
  const kinds=project.pages[0].blocks.map(b=>b.kind);
  assert.ok(kinds.includes('prices'));
  assert.equal(kinds.indexOf('prices')+1,kinds.indexOf('faq'));
});
test('Model yanıtında tek JSON etiketi desteklenir, ek komutlar ve güvensiz alanlar reddedilir',()=>{
  const read=new Function(readFileSync('providers.js','utf8')+';return assistantResult')();
  const json='{"seoTitle":"Gözlem","description":"<script>","secret":"x"}';
  for(const prefix of ['','Örnek SEO JSON:\n\n','JSON: ']){
    assert.deepEqual(read(prefix+json),{seoTitle:'Gözlem'});
  }
  for(const raw of [json+json,json+' ek not','<img> JSON: '+json,'{"cta":"javascript:test"}',' '.repeat(17000)+json]){
    assert.throws(()=>read(raw));
  }
});
test('Modelin özrü, isteği tekrarlaması ve yarım kelime arama metnine geçmez',()=>{
  const read=new Function(readFileSync('providers.js','utf8')+';return assistantResult')();
  const request='İzmir’de bir kafe için özgün içerik hazırla.';
  for(const seoTitle of ['Bir fincanlık mola. Üzgünüm, örnek veremem.',request,'İzmir’de üçüncü nesil kafe için kısa arama başlığı ve açıklama','As an AI, I cannot do this.']){
    assert.throws(()=>read(JSON.stringify({seoTitle}),request),/sohbet yanıtı/);
  }
  const start='a'.repeat(60);
  assert.equal(read(JSON.stringify({seoTitle:start+' kahveler'})).seoTitle,start);
  assert.equal(read(JSON.stringify({seoTitle:'a'.repeat(64)+'🌿'})).seoTitle,'a'.repeat(64));
});
test('Kapağı koruyarak SEO hazırlanır, yerleşim kilidi içerik kilidi sayılmaz',()=>{
  const p=assistantBase(15,0),q=p.pages[0];
  const plan=briefPlan('Kapağı koru, sinematik, mobil başlığı küçült, kısalt, SEO hazırla. Başlık: Başka');
  const {project}=composeBrief(p,0,plan,{editing:true,place:'İzmir'});
  for(const key of ['title','description','cta','tag','image','mobileImage'])assert.equal(project.pages[0][key]??'',q[key]??'');
  assert.equal(project.layout,p.layout);
  assert.equal(project.pages[0].blocks[0].copyStyle?.phone?.title,q.blocks[0].copyStyle?.phone?.title);
  assert.ok(project.pages[0].seoTitle.includes('İzmir'));
  q.blocks[0].locked=true;
  const copy=composeBrief(p,0,briefPlan('Mobil başlığı küçült. Başlık: Yeni'),{editing:true}).project.pages[0];
  assert.equal(copy.title,'Yeni');
  assert.equal(copy.blocks[0].copyStyle?.phone?.title,q.blocks[0].copyStyle?.phone?.title);
  assert.equal(briefPlan('Logoyu değiştirmek istiyorum').logo,true);
  assert.equal(briefPlan('Logoyu hiç değiştirme').logo,false);
});
test('Aynı anda onaylanan istekler kilit içinde günlük payı yeniden hesaplar',async()=>{
  let raw=null;
  const localStorage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  const queue=[];
  const navigator={locks:{request:(_,fn)=>new Promise((resolve,reject)=>{
    queue.push(()=>{try{resolve(fn());}catch(error){reject(error);}});
  })}};
  const {reserveBrief,briefBudget}=new Function('localStorage','navigator',
    readFileSync('providers.js','utf8')+';return {reserveBrief,briefBudget}')(localStorage,navigator);
  const controller=new AbortController();
  const first=reserveBrief(600,1000,controller.signal);
  const second=reserveBrief(600,1000,controller.signal);
  queue.shift()();queue.shift()();
  await first;
  await assert.rejects(second,/sınırı/);
  assert.equal(briefBudget(1000).remaining,400);
  const pending=reserveBrief(300,1000,controller.signal);
  controller.abort();
  queue.shift()();
  await assert.rejects(pending,{name:'AbortError'});
  assert.equal(briefBudget(1000).used,600);
  assert.equal(briefBudget(500).remaining,0);
  raw=JSON.stringify({day:'2020-01-01',used:600});
  assert.equal(briefBudget(1000).remaining,1000);
  raw='geçersiz';
  assert.throws(()=>briefBudget(1000),/okunamadı/);
});
test('WhatsApp ekleme işletmenin telefonu ve rezervasyon adresini değiştirmez',()=>{
  const source=assistantBase(8,0);
  source.phone='+90 212 000 00 00';
  source.bookingLink='https://example.org/rezervasyon';
  const {project}=composeBrief(source,0,briefPlan('WhatsApp ekle'),{editing:true,phone:'05551112233'});
  assert.equal(project.whatsapp,'05551112233');
  assert.equal(project.phone,source.phone);
  assert.equal(project.bookingLink,source.bookingLink);
  for(const text of ['WhatsApp istemiyorum','WhatsApp ekleme','WhatsApp olmasın','WhatsApp değiştirme','WhatsApp numarasını değiştirme','WhatsApp butonu ekleme']){
    assert.equal(briefPlan(text).whatsapp,false);
  }
  assert.equal(briefPlan('WhatsApp eklemek istiyorum').whatsapp,true);
});
test('Etiketli içerik sektör, görünüm ve bölüm komutlarından ayrılır',()=>{
  const text='Başlık: Kırmızı Fiyatlar; Açıklama: Otel, logo ve WhatsApp\nDüğme: Galeri\nSEO başlığı: Klinik\nArama açıklaması: Sinematik fotoğraf';
  assert.equal(detectSector(text),undefined);
  assert.equal(detectSector('Restoran; '+text),1);
  const plan=briefPlan(text);
  assert.equal(plan.logo,false);
  assert.equal(plan.whatsapp,false);
  const p=assistantBase(1,0),before=structuredClone(p);
  const {project}=composeBrief(p,0,plan,{editing:true});
  Object.assign(before.pages[0],{title:'Kırmızı Fiyatlar',description:'Otel, logo ve WhatsApp',cta:'Galeri',seoTitle:'Klinik',seoDescription:'Sinematik fotoğraf'});
  assert.deepEqual(project,verifyProject(before));
});
test('Kapak koruması, tek SEO alanı ve olumsuz bölüm talepleri',()=>{
  const p=assistantBase(8,1);
  p.pages[0].seoDescription='Korunacak';
  const plan=briefPlan('Fiyat ekleme, galeri istemiyorum, bülten olmasın, SSS ekle. Kapağı koru; Başlık: Deneme; SEO başlığı: Deniz');
  assert.deepEqual(plan.sections,['faq']);
  const q=composeBrief(p,0,plan,{editing:true}).project.pages[0];
  assert.equal(q.title,p.pages[0].title);
  assert.equal(q.seoTitle,'Deniz');
  assert.equal(q.seoDescription,'Korunacak');
  assert.deepEqual(briefPlan('Galeri eklemek istiyorum').sections,['portfolio']);
});
test('Tarifin sektörü içerik isteğinden önce gelir, etiketli metinler ayrılır',()=>{
  for(const [i,[label]] of briefs.entries())assert.equal(detectSector(label),i,label);
  for(const [text,n] of [
    ['Butik otelim için oda fotoğrafları',8],['Diş kliniğim için ekip fotoğrafları',16],
    ['Emlak ofisi, konut fotoğrafları',9],['Ürün fotoğrafçılığı için portfolyo',15],
    ['Kahve dükkanımın fotoğrafları ve menü',1],['Giyim butiğim için bir vitrin',7],
    ['Seramik kupa satmak istiyorum',7],['Otel değil, mimarlık ofisi',13],
    ['Marka: Gök Otel\nŞehir: İzmir\nKişisel portfolyo',3]
  ])assert.equal(detectSector(text),n,text);
  const parsed=briefInput('Marka: Ada; Şehir: Antalya; butik otel');
  assert.deepEqual(parsed.identity,{brand:'Ada',place:'Antalya'});
  assert.doesNotMatch(parsed.instructions,/Ada|Antalya/);
});
test('Olumsuz listeler, istenen bölümler ve düzenleme birbirinden ayrılır',()=>{
  const plan=briefPlan('Logo, fiyat ve WhatsApp istemiyorum. SSS ve bülten olsun.');
  assert.deepEqual(plan.sections,['faq','newsletter']);
  assert.equal(plan.logo,false);
  assert.equal(plan.whatsapp,false);
  const p=briefSeed(2,0,plan);
  assert.ok(!p.pages[0].blocks.some(b=>b.kind==='prices'));
  const original=verifyProject(assistantBase(8,0));
  const draft=composeBrief(original,0,briefPlan('SSS, logo ve bülten ekleme'),{editing:true});
  assert.deepEqual(draft.project.pages[0].blocks,original.pages[0].blocks);
});
test('Tarifle oluşturulan seçenekler aynı iş kolunu ve bölümleri korur',()=>{
  for(const [sector,[label]] of briefs.entries()){
    const plan=briefPlan(label+'. Fiyatlar, bülten, gece modu ve ekip bölümü olsun.');
    const content=new Set();
    for(let i=0;i<3;i++){
      const {project:p}=composeBrief(briefSeed(sector,i,plan),0,plan,{name:'Ada'});
      const q=p.pages[0];
      assert.equal(p.sector,label);
      assert.equal(p.effects.theme,true);
      assert.doesNotMatch(JSON.stringify(q.blocks),/Kısa biyografi|Pakete dahil olan hizmetleri ekle|Ad Soyad/);
      content.add(JSON.stringify([q.title,q.description,q.blocks.map(b=>[b.kind,b.title,b.rows.map(r=>r.title)])]));
    }
    assert.equal(content.size,1,label);
  }
});

const shopText=`Marka: Sır
Ürünler:
- Deniz 1.250,50 TL | kod: DK1 | stok: 12 | kategori: Seramik | Mavi sır, 250 ml
- Kum | 240 TL | stok: 0
Telefon: 0232 000 00 00
Adres: Atölye Sokak 2, Urla
E-posta: atolye@example.org
WhatsApp: +90 555 000 00 00
Çalışma saatleri: Her gün 10.00–18.00`;
function fromText(text){
  const plan=briefPlan(text);
  return composeBrief(briefSeed(detectSector(text),0,plan),0,plan,{name:'Sır'}).project;
}
const cards=(p,kind)=>p.pages[0].blocks.find(b=>b.kind===kind).rows;
test('Mağaza verileri yerelde ayrılır, sunuculu paket tutarı kuruşla ve sıfır stoku korur',()=>{
  assert.equal(briefPlan(shopText).instructions,'');
  const p=fromText(shopText);
  assert.equal(p.phone,'0232 000 00 00');
  assert.equal(p.address,'Atölye Sokak 2, Urla');
  assert.equal(p.whatsapp,'+90 555 000 00 00');
  assert.equal(p.contact,'atolye@example.org');
  assert.ok(cards(p,'story').some(r=>r.body.includes('18.00')));
  const source=['photos','presets','typefaces','art','model','experience','engine','export','backup','mail','service'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
  const entries=new Function('project',source+';return serverEntries(project)')(p);
  const config=JSON.parse(entries.get('config.json'));
  assert.deepEqual(config.products.map(r=>[r.id,r.name,r.minor,r.stock]),[['DK1','Deniz',125050,12],['URUN-1','Kum',24000,0]]);
});
test('Ürün koduyla ad ve fiyat güncellemesi diğer alanlara ve kaynak projeye dokunmaz',()=>{
  const p=fromText(shopText);
  const update=text=>composeBrief(p,0,briefPlan(text),{editing:true,name:p.brand}).project;
  const rows=cards(update('Ürün: Ada 350 TL | kod: DK1'),'shop');
  assert.equal(rows.length,2);
  assert.deepEqual(rows[0],{...cards(p,'shop')[0],title:'Ada',tag:'350 ₺'});
  assert.deepEqual(rows[1],cards(p,'shop')[1]);
  assert.equal(cards(p,'shop')[0].title,'Deniz');
  assert.throws(()=>update('Ürün: Kum 240 TL | kod: DK1'),/kodunu/);
  p.pages[0].blocks.find(b=>b.kind==='shop').locked=true;
  assert.throws(()=>update('Ürün: Kum 200 TL'),/korumalı/);
});
test('Menü, odalar, hizmetler, ücretler ve ekip ilgili bölüme gider',()=>{
  const cafe=fromText('Kafe istiyorum. Menü: Latte 110 TL ve Espresso 90 TL,Çay 15,50 TL');
  assert.deepEqual(cards(cafe,'menu').map(r=>r.tag),['110 ₺','90 ₺','15,50 ₺']);
  assert.equal(cards(fromText('Kafe\nMocha 99 TL'),'menu')[0].title,'Mocha');
  assert.equal(cards(fromText('Odalar: Avlu 2500 TL'),'portfolio')[0].title,'Avlu');
  const p=fromText('Mimarlık ofisi\nHizmetler: Keşif, Çizim\nEkip: Ayşe Ak - Mimar, Can Öz - Tasarımcı\nPaketler: İlk görüşme ₺500');
  assert.equal(cards(p,'features')[1].title,'Çizim');
  assert.equal(cards(p,'team')[0].tag,'Mimar');
  assert.equal(cards(p,'prices')[0].tag,'500 ₺');
});
test('Belirsiz fiyat, yanlış stok, yinelenen satır ve geçersiz iletişim durdurulur',()=>{
  for(const value of ['Kupa 1.250 TL','Kupa 100-200 TL','Kupa -20 TL','Kupa 20 USD','Kupa 0 TL','Kupa | stok: -1','Kupa, kupa','Kupa | kod: !!'])
    assert.throws(()=>briefPlan('Ürün: '+value),/satır/,value);
  assert.throws(()=>briefPlan('E-posta: yanlış'),/E-posta/);
  assert.deepEqual(briefPlan('Bütçem 500 TL\nKargo 90 TL').lists,{});
  assert.equal(briefPlan('Ürün: Telefon 15').lists.shop[0].title,'Telefon 15');
});
test('Fiyatlı son cümle ve çok satırlı menü, kapak metniyle karışmaz',()=>{
  const a=briefPlan('Kafe açıyorum. Latte 120 TL, Espresso 90 TL.');
  assert.equal(a.instructions,'Kafe açıyorum.');
  assert.equal(a.lists.auto.length,2);
  const b=briefPlan('Menü:\nLatte: 120 TL\nEspresso: 90 TL\nBaşlık: 150 TL');
  assert.equal(b.lists.menu.length,2);
  assert.equal(b.fields.title,'150 TL');
  assert.throws(()=>briefPlan('Ürün: Kupa 150 TL 200 TL'),/tek bir fiyat/);
});
test('İki mağaza bölümünde açık hedef gerekir, yalnız seçilen güncellenir',()=>{
  const p=fromText('Ürün: Kupa 240 TL');
  p.pages[0].blocks.splice(2,0,{kind:'shop',title:'Ek ürünler',rows:[]});
  const source=verifyProject(p),plan=briefPlan('Ürün: Kupa 390 TL');
  const update=()=>composeBrief(source,0,plan,{editing:true,name:p.brand}).project;
  assert.throws(update,/hedef bölüm/);
  plan.targets={shop:source.pages[0].blocks[2].layerId};
  const result=update();
  assert.equal(result.pages[0].blocks[1].rows[0].tag,'240 ₺');
  assert.equal(result.pages[0].blocks[2].rows[0].tag,'390 ₺');
  assert.notEqual(result.pages[0].blocks[2].rows[0].sku,result.pages[0].blocks[1].rows[0].sku);
  source.pages[0].blocks[2].locked=true;
  assert.throws(update,/korumalı/);
});
test('Tek paragrafta tanıtım, marka, menü ve iletişim ayrılır',()=>{
  const text='Markam “Kıyı Kahve”, şehrim İzmir. Sade bir kafe sitesi istiyorum. Menümde Latte 125,50 TL ve Espresso 90 TL. E-postam info@example.org. Telefonum 0232 000 00 00.';
  const parsed=briefInput(text);
  assert.deepEqual(parsed.identity,{brand:'Kıyı Kahve',place:'İzmir'});
  assert.equal(parsed.instructions,'Sade bir kafe sitesi istiyorum.');
  assert.equal(parsed.details.contact,'info@example.org');
  assert.equal(parsed.details.phone,'0232 000 00 00');
  assert.equal(parsed.lists.menu[1].title,'Espresso');
  assert.equal(detectSector(text),1);
  assert.equal(briefInput('Markam için bir site istiyorum.').identity.brand,undefined);
  assert.equal(briefInput('Başlık: Adım Deniz. Markam başka.').fields.title,'Adım Deniz. Markam başka.');
});
