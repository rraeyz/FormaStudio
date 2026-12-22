// A minimal DOM adapter for testing editor state transitions without a browser.
// Real viewport, pointer, file dialogs and IndexedDB checks live in browser.py.
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
class Element {
  constructor(tag){this.tag=tag;this.value='';this.dataset={};this.children=[];this.style={};this.classList={toggle(){}};}
  prepend(...nodes){this.children.unshift(...nodes);}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  add(node){this.append(node);}
  insertAdjacentHTML(){}
  setAttribute(k,v){this[k]=v;}
  showModal(){this.open=true;}
  close(){this.open=false;}
  all(){return [this,...this.children.flatMap(x=>x.all())];}
  click(){assert.ok(!this.disabled);this.onclick();}
}
const html=readFileSync('index.html','utf8');
const code=[...html.matchAll(/script defer src="([^"]+)"/g)].map(m=>readFileSync(m[1],'utf8')).join('\n');
function session(localStorage){
  const ids=Object.fromEntries([...html.matchAll(/<(\w+)[^>]* id="([^"]+)"/g)].map(m=>[m[2],new Element(m[1])]));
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
