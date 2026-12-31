import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=['presets','model'].map(file=>readFileSync(file+'.js','utf8')).join('\n');
const {fresh,verifyWorkspace,recoverWorkspace,verifyTemplate}=runInNewContext(
  source+'\n;({fresh,verifyWorkspace,recoverWorkspace,verifyTemplate})',{URL,structuredClone});

test('An incomplete backup cannot silently import only a subset',()=>{
  const saved={active:1,projects:[{version:999},fresh(0)],meta:[{}, {folder:'Galeri'}]};
  assert.throws(()=>verifyWorkspace(saved));
  const recovered=recoverWorkspace(saved);
  assert.equal(recovered.active,0);
  assert.equal(recovered.meta[0].folder,'Galeri');
  assert.equal(saved.projects.length,2);
  assert.equal(recoverWorkspace({projects:[null,{}]}),null);
});

test('Recovery prefers an unarchived project and retains its original versions',()=>{
  const saved={active:0,projects:[null,fresh(1),fresh(2)],meta:[{}, {archived:true},
    {edited:1200,history:[{time:1000,title:'Sağlam',project:fresh(3)}]}]};
  const recovered=recoverWorkspace(saved);
  assert.equal(recovered.active,1);
  assert.equal(recovered.meta[0].archived,true);
  assert.equal(recovered.meta[1].history[0].title,'Sağlam');
  assert.equal(recovered.meta[1].edited,1200);
});

test('Older workspace metadata remains optional and active projects stay visible',()=>{
  const data={active:0,projects:[fresh(0),fresh(1)]};
  const clean=verifyWorkspace(data);
  assert.equal(clean.meta[1].archived,false);
  data.meta=[{archived:true},{archived:'false',starred:1}];
  assert.equal(verifyWorkspace(data).meta[0].archived,false);
  assert.equal(verifyWorkspace(data).meta[1].archived,false);
  assert.equal(verifyWorkspace(data).meta[1].starred,false);
  assert.throws(()=>verifyWorkspace({...data,active:3}));
});

test('Reusable templates omit private fields, hidden rows and live service settings',()=>{
  const raw=fresh(7);
  for(const key of ['projectName','client','notes','quote','maintenance','plan','handover',
    'url','address','phone','contact','privacy','bookingLink','exceptions','deadline'])raw[key]='PRIVATE';
  Object.assign(raw,{book:true,inbox:true,orders:true,customers:true,paytr:true});
  const row=raw.pages[0].blocks[1].rows[0];
  row.hidden=true;row.body='PRIVATE';
  raw.whatsapp='+90 555 111 22 33';
  const template=verifyTemplate({name:'  Vitrin  ',project:raw});
  assert.equal(template.name,'Vitrin');
  assert.equal(template.project.whatsapp,undefined);
  assert.doesNotMatch(JSON.stringify(template),/PRIVATE/);
  assert.equal(template.project.orders,false);
  assert.equal(template.project.customers,false);
  assert.equal(template.project.paytr,false);
  assert.equal(raw.client,'PRIVATE');
  assert.equal(raw.pages[0].blocks[1].rows[0].body,'PRIVATE');
  const restored=verifyWorkspace({active:0,projects:[fresh(0)],templates:[template]});
  assert.equal(restored.templates[0].name,'Vitrin');
  assert.throws(()=>verifyTemplate({name:' ',project:raw}));
});

test('Activity imports are bounded and exclude arbitrary fields and unknown events',()=>{
  const events=[null,{type:'toString',time:2},{type:'moved',time:-1},
    {type:'archived',time:123,notes:'ÖZEL'},...Array.from({length:110},(_,i)=>({type:'renamed',time:i+1}))];
  const workspace=verifyWorkspace({active:0,projects:[fresh(0),fresh(1)],meta:[{activity:events}]});
  assert.equal(workspace.meta[0].activity.length,100);
  assert.deepEqual(structuredClone(workspace.meta[0].activity[0]),{type:'archived',time:123});
  assert.equal(workspace.meta[1].activity.length,0);
  assert.ok(!JSON.stringify(workspace.projects).includes('"activity"'));
});

test('Layer IDs survive JSON, reordering and copies without collisions',()=>{
  const {verifyProject,copyLayer,moveLayers}=runInNewContext(source+'\n;({verifyProject,copyLayer,moveLayers})',{URL,structuredClone});
  const original=verifyProject(fresh(0)),page=original.pages[0],block=page.blocks[1];
  const ids=block.rows.map(r=>r.layerId);
  block.rows=moveLayers(block.rows,new Set(ids.slice(0,2)),1);
  page.blocks.unshift(copyLayer(block));
  const saved=verifyProject(JSON.parse(JSON.stringify(original)));
  const all=saved.pages.flatMap(q=>[q,...q.blocks,...q.blocks.flatMap(b=>b.rows)]).map(node=>node.layerId);
  assert.equal(new Set(all).size,all.length);
  assert.deepEqual([...saved.pages[0].blocks[2].rows.map(r=>r.layerId)],[ids[2],ids[0],ids[1]]);
  saved.pages[0].blocks[0].layerId=page.layerId;
  saved.pages[0].blocks[1].layerId='invalid';
  const filled=verifyProject(saved);
  assert.ok(filled.pages[0].blocks.every(b=>/^l\d+$/.test(b.layerId)&&b.layerId!==page.layerId));
});

test('Layer clipboard never duplicates shop inventory and only moves to a matching section',()=>{
  const {verifyProject,pasteLayers,copyLayer}=runInNewContext(source+'\n;({verifyProject,pasteLayers,copyLayer})',{URL,structuredClone});
  const project=verifyProject(fresh(7)),page=project.pages[0],shop=page.blocks[1];
  const original=shop.rows[0];
  Object.assign(original,{sku:'urun1',stock:'5'});
  const clip={kind:'shop',rows:[original],cut:true};
  assert.equal(pasteLayers(project,page,clip,page.blocks[0].layerId).length,0);
  assert.ok(shop.rows.includes(original));
  const [id]=pasteLayers(project,page,{...clip,cut:false},shop.layerId);
  const copy=shop.rows.at(-1);
  assert.equal(copy.layerId,id);
  assert.notEqual(id,original.layerId);
  assert.deepEqual([copy.sku,copy.stock,copy.hidden],['','',true]);
  assert.ok(copyLayer(shop).rows.every(r=>r.hidden&&!r.sku&&!r.stock));
  pasteLayers(project,page,clip,shop.layerId);
  assert.equal(shop.rows.at(-1),original);
  assert.deepEqual([original.sku,original.stock],['urun1','5']);
});

test('Container ranges preserve nesting, reject intersections and remap cloned references',()=>{
  const {verifyProject,copyLayer,layoutTree,layoutRanges,moveGroupedRows}=runInNewContext(
    source+'\n;({verifyProject,copyLayer,layoutTree,layoutRanges,moveGroupedRows})',{URL,structuredClone});
  const p=verifyProject(fresh(0)),b=p.pages[0].blocks[1];
  const ids=b.rows.map(row=>row.layerId);
  b.groups=[{items:ids,mode:'flex',gap:1000},{items:ids.slice(0,2),columns:3},{items:ids.slice(1)},{items:ids}];
  const ranges=layoutRanges(b);
  assert.equal(ranges.length,2);
  assert.equal(ranges[0].layout.gap,60);
  assert.equal(layoutTree(b)[0].children[0].layout.columns,3);
  const moved=moveGroupedRows(b,new Set(ids.slice(0,2)),1);
  assert.deepEqual([...moved].map(r=>r.layerId),[ids[2],ids[0],ids[1]]);
  p.pages[0].blocks.splice(2,0,copyLayer(b));
  const saved=verifyProject(JSON.parse(JSON.stringify(p))),copy=saved.pages[0].blocks[2];
  assert.equal(layoutRanges(copy).length,2);
  assert.ok(copy.groups[0].items.every(id=>!ids.includes(id)));
  assert.equal(layoutRanges({...b,kind:'shop'}).length,0);
});

test('Removing, cutting and filtering drafts preserve surviving nested layouts',()=>{
  const {verifyProject,removeLayerRows,templateProject,pasteLayers}=runInNewContext(
    source+'\n;({verifyProject,removeLayerRows,templateProject,pasteLayers})',{URL,structuredClone});
  const p=verifyProject(fresh(0)),page=p.pages[0],b=page.blocks[1];
  const ids=b.rows.map(row=>row.layerId);
  b.groups=[{items:ids,mode:'flex'},{items:ids.slice(0,2),mode:'grid'}];
  b.rows[2].hidden=true;
  const filtered=templateProject(p).pages[0].blocks[1];
  assert.equal(filtered.groups.length,1);
  assert.equal(filtered.groups[0].mode,'grid');
  pasteLayers(p,page,{kind:b.kind,rows:[b.rows[0]],cut:true},b.layerId);
  assert.equal(b.groups.length,1);
  assert.deepEqual([...b.groups[0].items],[...ids.slice(1)]);
  removeLayerRows(b,new Set([ids[1]]));
  assert.equal(b.groups,undefined);
});

test('Grid alignment fits whole tracks and distributes gaps within one track',()=>{
  const align=runInNewContext(source+'\n;alignGridRows');
  for(let n=2;n<=13;n++){
    const rows=Array.from({length:n},()=>({span:1}));
    const equal=align(rows,'equal'),spread=align(rows,'spread');
    assert.equal(equal.length,12%n?0:n);
    if(n>12){assert.equal(spread.length,0);continue;}
    assert.equal(spread.at(-1).offset,11);
    const gaps=spread.slice(1).map((r,i)=>r.offset-spread[i].offset-1);
    assert.ok(Math.min(...gaps)>=0&&Math.max(...gaps)-Math.min(...gaps)<=1);
  }
  assert.equal(align([{span:5}],'center')[0].offset,3);
  assert.equal(align([{span:5}],'right')[0].offset,7);
});

test('Free grid snaps moving edges and resize handles within available tracks',()=>{
  const snap=runInNewContext(source+'\n;snapGridBox');
  const row={offset:0,span:4};
  assert.equal(snap(row,1.34,false,[6]).offset,2);
  assert.equal(snap(row,1.34,false,[]).offset,1);
  assert.equal(snap(row,1.34,true,[6]).span,6);
  assert.equal(snap(row,10,true,[6]).span,12);
  assert.equal(snap(row,-8,true,[0]).span,1);
  assert.equal(snap(row,-0.3,false,[0]).guide,0);
});

test('Şablon gizli alanları ve oda ayarlarını ayırır, asıl kayıt korunur',()=>{
  const p={...fresh(0),sector:'Konaklama',lodging:true,rooms:4,roomSize:3};
  const block=p.pages[0].blocks[1];
  block.recordFields=[{id:'f1',type:'text',label:'Özel not',visible:false},{id:'f2',type:'number',label:'Alan',visible:true}];
  block.rows[0].recordValues={f1:'Özel değer',f2:'50'};
  block.rows[1].recordValues={f1:'Özel bilgi'};
  const {project}=verifyTemplate({name:'Otel',project:p});
  assert.doesNotMatch(JSON.stringify(project),/Özel not|Özel değer|Özel bilgi/);
  assert.equal(project.lodging,undefined);
  assert.equal(project.rooms,undefined);
  assert.equal(project.pages[0].blocks[1].rows[0].recordValues.f2,'50');
  assert.equal(project.pages[0].blocks[1].rows[1].recordValues,undefined);
  assert.equal(block.rows[0].recordValues.f1,'Özel değer');
});
