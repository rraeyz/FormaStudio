import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sources=['photos','presets','art','model','assistant'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {briefPlan,composeBrief,detectSector,assistantBase,briefs}=new Function(sources+';return {briefPlan,composeBrief,detectSector,assistantBase,briefs}')();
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
