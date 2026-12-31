// A minimal DOM adapter for testing editor state transitions without a browser.
// Real viewport, pointer, file dialogs and IndexedDB checks live in browser.py.
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
class Element {
  get firstElementChild(){return this.children[0]??null;}
  constructor(tag){this.tag=tag;this.value='';this.dataset={};this.children=[];this.style={};this.classList={toggle(){}};}
  prepend(...nodes){this.children.unshift(...nodes);}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  add(node){this.append(node);}
  insertAdjacentHTML(){}
  setAttribute(k,v){this[k]=v;}
  focus(){this.focused=true;}
  showModal(){this.open=true;}
  close(){this.open=false;}
  all(){return [this,...this.children.flatMap(x=>x.all())];}
  click(){assert.ok(!this.disabled);this.onclick();}
}
const html=readFileSync('studio.html','utf8');
const code=[...html.matchAll(/script defer src="([^"]+)"/g)].map(m=>readFileSync(m[1],'utf8')).join('\n');
function session(localStorage){
  const ids=Object.fromEntries([...html.matchAll(/<(\w+)[^>]* id="([^"]+)"/g)].map(m=>[m[2],new Element(m[1])]));
  const main=new Element("main");
  main.style.setProperty=(name,value)=>{main.style[name]=value;};
  ids["preview-divider"].parentNode=main;
  const document={createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t),
    getElementById:k=>ids[k],querySelector:()=>new Element('div'),querySelectorAll:()=>[]};
  const done=runInNewContext(code.replace('start();','const done=start();')+'\ndone;',
    {document,window:{},localStorage,Option:Element,structuredClone,TextEncoder,Blob,URL,atob,confirm:()=>true});
  const find=(label,tag='button')=>{
    const roots=ids.dialog.open?[ids.modal]:[ids.tabs,ids.panel];
    const node=roots.flatMap(r=>r.all()).find(n=>n.tag===tag&&n.textContent===label);
    assert.ok(node,label);
    return node;
  };
  const type=(label,value)=>{
    const input=find(label,'label').children[0];input.value=value;
    (input.oninput||input.onchange)();
  };
  return {ids,done,click:s=>find(s).click(),type};
}
test('Wizard, edits, saved project, reordering and undo',async()=>{
  const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
  const {ids,done,click,type}=session(memory);
  await done;
  assert.match(ids.preview.srcdoc,/Geceyi keşfet/);
  click('+ Yeni site oluştur');
  type('Sektör','1');type('Marka adı','Menekşe');type('İletişim adresi','demo@domain.org');
  click('Siteyi oluştur →');
  assert.match(ids.preview.srcdoc,/href="menu.html"/);
  assert.equal(ids.jump.children.length,3);
  click('Sayfalar');click('Menü');type('Menü adı','Yemekler');
  assert.match(ids.preview.srcdoc,/yemekler.html/);
  click('Bölümler');click('+ Bölüm ekle');click('Sık sorulan sorular');
  type('Soru','Açık mısınız?');
  assert.match(ids.preview.srcdoc,/Açık mısınız/);
  ids.undo.click();assert.doesNotMatch(ids.preview.srcdoc,/Açık mısınız/);
  ids.redo.click();click('← Tüm bölümler');
  click('↓');
  assert.ok(ids.preview.srcdoc.indexOf('id="part-0"')<ids.preview.srcdoc.indexOf('id="intro"'));
  click('Tasarım');click('Stüdyo');click('Yeni kombinasyon ↻');
  click('Müşteri');type('Müşteri','PRIVATE_FIELD');click('Sürüm kopyası kaydet');
  assert.equal(JSON.parse(memory['formastudio.v2']).projects.length,3);
  const second=session(memory);
  await second.done;
  assert.match(second.ids.preview.srcdoc,/Menekşe/);
  second.click('Sayfalar');second.click('Yemekler');
  assert.match(second.ids.preview.srcdoc,/Açık mısınız/);
  assert.doesNotMatch(second.ids.preview.srcdoc,/PRIVATE_FIELD/);
  second.click('Kontrol');second.ids.export.click();
  assert.ok(second.ids.dialog.open);
});

test('Compare mobile and desktop without mutating the project, then configure a calendar',async()=>{
  const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
  const {ids,done,click,type}=session(memory);
  await done;
  const original=ids.preview.srcdoc;
  click('Tasarım');click('5 alternatifi karşılaştır');
  const previews=ids.modal.all().filter(n=>n.tag==='iframe');
  assert.equal(previews.length,5);
  click('Mobil görünüm');click('Masaüstü görünümü');click('Vazgeç');
  assert.equal(ids.preview.srcdoc,original);
  click('Site');type('Randevu takvimi','yes');type('Randevu süresi','45');
  click('Pazar');type('Kapalı tarihler · Her satıra bir tarih (2027-01-01)','2027-01-01');
  const project=JSON.parse(memory['formastudio.v2']).projects[0];
  assert.deepEqual(project.closed,[0]);
  assert.equal(project.duration,45);
  assert.equal(project.exceptions,'2027-01-01');
});

test('Workspace import appends validated copies and keeps the selected project',async()=>{
  const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
  const {done,ids,type}=session(memory);
  await done;
  type('Marka adı','Original');
  const [project]=JSON.parse(memory['formastudio.v2']).projects;
  const payload={type:'forma-workspace-1',active:1,projects:[project,{...project,brand:'Restored'}]};
  payload.meta=[{}, {edited:1700000000000,folder:'Arşivim',starred:true}];
  ids.files.click();
  const file=ids.modal.all().find(n=>n.type==='file');
  file.files=[{text:async()=>JSON.stringify(payload)}];
  await file.onchange();
  const state=JSON.parse(memory['formastudio.v2']);
  assert.equal(state.active,2);
  assert.equal(state.meta[2].edited,1700000000000);
  assert.equal(state.meta[2].folder,"Arşivim");
  assert.equal(state.meta[2].starred,true);
  assert.deepEqual(state.projects.map(p=>p.brand),['Original','Original','Restored']);
});

test('Editor persists SEO and fixed URLs and clears the address on duplicate',async()=>{
  const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
  const {done,click,type,ids}=session(memory);
  await done;
  click('Sayfalar');click('+ Sayfa ekle');type('Sayfa adı','Tatlar');type('Başlangıç içeriği','menu');click('Sayfayı oluştur');
  type('Sabit adres (uzantısız)','Akşam Menü');
  type('Menü adı','Yeni ad');
  type('SEO başlığı','Mutfak');
  type('SEO açıklaması','Yöresel yemekler');
  const fresh=session(memory);
  await fresh.done;
  fresh.click('Sayfalar');fresh.click('Yeni ad');
  assert.match(fresh.ids.preview.srcdoc,/<title>Mutfak<\/title>/);
  assert.match(fresh.ids.preview.srcdoc,/href="aksam-menu.html"/);
  assert.match(fresh.ids.preview.srcdoc,/name="description" content="Yöresel yemekler"/);
  click('Sayfayı çoğalt');
  assert.match(ids.preview.srcdoc,/href="yeni-ad-2.html"/);
});

test('Named history survives reopening, preserves customer terms and allows undo after restore',async()=>{
  const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
  const first=session(memory);
  await first.done;
  first.type('Marka adı','Birinci');
  first.click('Müşteri');first.type('Bakım paketi','PRIVATE_PLAN');
  first.click('Sürüm geçmişi');first.click('Sürümü kaydet');
  assert.equal(first.ids.modal.firstElementChild.focused,true);
  first.ids.dialog.close();first.click('Site');first.type('Marka adı','İkinci');
  const second=session(memory);
  await second.done;
  second.click('Müşteri');second.click('Sürüm geçmişi');second.click('Geri yükle');
  const state=JSON.parse(memory['formastudio.v2']);
  assert.equal(state.projects[0].brand,'Birinci');
  assert.equal(state.projects[0].maintenance,'PRIVATE_PLAN');
  assert.equal(state.meta[0].history.length,2);
  assert.doesNotMatch(second.ids.preview.srcdoc,/PRIVATE_PLAN/);
  second.ids.undo.click();
  assert.match(second.ids.preview.srcdoc,/İkinci/);
});

test('Custom pages preserve free names, reserved paths, and distinct addresses',async()=>{
  const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
  const {done,click,type,ids}=session(memory);
  await done;click('Sayfalar');
  for(const slug of ['panel','panel']){
    click('+ Sayfa ekle');type('Sayfa adı','  Ay & Güneş <2027>  ');
    type('Sabit adres (isteğe bağlı)',slug);click('Sayfayı oluştur');
  }
  assert.match(ids.preview.srcdoc,/Ay &amp; Güneş &lt;2027&gt;/);
  assert.match(ids.preview.srcdoc,/href="panel-2.html"/);
  assert.match(ids.preview.srcdoc,/href="panel-3.html"/);
  const pages=JSON.parse(memory['formastudio.v2']).projects[0].pages;
  assert.equal(pages[1].name,'Ay & Güneş <2027>');
  assert.equal(pages[1].title,pages[1].name);
  assert.deepEqual(pages[1].blocks.map(b=>b.kind),['intro','contact']);
});

test('Birlikte taşınan kartların aralıkları, genişlikleri ve ızgara sınırları korunur',()=>{
  const {selectionBox,shiftCards,snapGridBox}=runInNewContext(
    ['presets','model','layers'].map(name=>readFileSync(name+'.js','utf8')).join('\n;')+
    '\n;({selectionBox,shiftCards,snapGridBox})',{URL,atob,TextDecoder});
  for(let offset=0;offset<9;offset++){
    const selected=[{layerId:'a',offset,span:1},{layerId:'b',offset:offset+2,span:2}];
    const area=selectionBox(selected);
    assert.equal(area.offset,offset);
    assert.equal(area.span,4);
    for(const delta of [-14,-2.4,-1,0,1,3.3,15]){
      const result=snapGridBox(area,delta,false,new Set([0,4,7,12]));
      const untouched={layerId:'c',offset:4,span:2};
      const block={rows:structuredClone([...selected,untouched])};
      shiftCards(block,new Set(['a','b']),result.offset-area.offset);
      const [a,b,c]=block.rows;
      assert.ok(a.offset>=0&&b.offset+b.span<=12);
      assert.equal(b.offset-a.offset,2);
      assert.equal(a.span,1);
      assert.equal(b.span,2);
      assert.deepEqual(c,untouched);
    }
  }
});
