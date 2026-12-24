import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=['presets','model'].map(file=>readFileSync(file+'.js','utf8')).join('\n');
const {fresh,verifyWorkspace,recoverWorkspace}=runInNewContext(
  source+'\n;({fresh,verifyWorkspace,recoverWorkspace})',{URL,structuredClone});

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
