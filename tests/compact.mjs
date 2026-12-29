import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=['export','dashboard'].map(name=>readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8')).join('\n;');
const {compactWorkspace,unpackWorkspace,checksum}=runInNewContext(source+
  '\n;({compactWorkspace,unpackWorkspace,checksum:s=>crc32(utf8.encode(s))})',{TextEncoder});
const image='data:image/png;base64,AABB',model3d='data:model/gltf-binary;base64,CCDD';
const state={active:0,projects:[{logo:image,rows:[{model3d},{model3d}]}],media:[{src:image}],meta:[],templates:[],token:'dışarı çıkmamalı'};
const pack=()=>JSON.parse(compactWorkspace(state).text);

test('Kompakt yedek her kaynağı bir kez tutar ve özel tercihleri taşımaz',()=>{
  const data=pack(),{token,...fields}=state;
  assert.equal(data.assets.length,2);
  assert.equal(compactWorkspace(state).copies,2);
  const legacy={type:'forma-workspace-1',...fields};
  assert.deepEqual(structuredClone(unpackWorkspace(data)),legacy);
  for(const old of [legacy,state.projects[0]])assert.equal(unpackWorkspace(old),old);
});
test('Kompakt yedekte değişmiş, fazla, eksik ve yanlış sıralı kaynaklar reddedilir',()=>{
  for(const damage of [
    d=>d.manifest+=' ',d=>d.assets[0].data+='X',d=>d.assets.reverse(),
    d=>d.assets.pop(),d=>d.assets.push(d.assets[0]),
    d=>{d.manifest=d.manifest.replace('"$formaAsset":0','"$formaAsset":-1');d.crc=checksum(d.manifest)}
  ]){
    const data=pack();
    damage(data);
    assert.throws(()=>unpackWorkspace(data),/bozuk/);
  }
});
test('Tekrarlar açıldığındaki medya sınırı yazarken ve okurken uygulanır',()=>{
  const value=image+'A'.repeat(1024*1024);
  assert.throws(()=>compactWorkspace({projects:Array(257).fill(value)}),/256 MiB/);
  const data=pack(),manifest=JSON.parse(data.manifest);
  data.assets[0]={data:value,crc:checksum(value)};
  manifest.projects=Array(257).fill({$formaAsset:0,crc:data.assets[0].crc});
  data.assets.length=1;
  data.manifest=JSON.stringify(manifest);
  data.crc=checksum(data.manifest);
  assert.throws(()=>unpackWorkspace(data),/bozuk/);
});
