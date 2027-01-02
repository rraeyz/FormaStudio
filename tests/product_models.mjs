import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=['presets','art','model','modelviewer','experience','engine','export'].map(name=>readFileSync(name+'.js','utf8')).join('\n;');
const {verifyProject,fresh,render,siteEntries,sourceEntries,validateModel}=runInNewContext(
  source+'\n;({verifyProject,fresh,render,siteEntries,sourceEntries,validateModel})',
  {URL,TextEncoder,TextDecoder,Blob,atob,structuredClone});
const data=Buffer.from(new Float32Array([0,0,0,1,0,0,0,1,0]).buffer).toString('base64');
const sample={asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{mesh:0}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36,uri:'data:application/octet-stream;base64,'+data}],
  bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,count:3,componentType:5126,type:'VEC3',min:[0,0,0],max:[1,1,0]}]};
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64');
test('3B paket yalnız görünür model kullanan sayfa ve çıktıda yer alır',()=>{
  const p=fresh(7),row=p.pages[0].blocks[1].rows[0];
  assert.equal(siteEntries(p).has('product-view.js'),false);
  row.model3d=encode(sample);
  let saved=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.equal(saved.pages[0].blocks[1].rows[0].model3d,row.model3d);
  assert.match(render(saved),/function createProductView/);
  assert.match(siteEntries(saved).get('product-view.js'),/Copyright © 2010-2026 three.js authors/);
  const packaged=siteEntries(saved),source=sourceEntries(saved);
  assert.ok(source.has('js/product-view.js'));
  assert.ok(source.has('js/product-loader.js'));
  assert.match(source.get('index.html'),/src="js\/product-loader.js"/);
  assert.doesNotMatch(packaged.get('index.html'),/src="product-view.js"/);
  assert.ok(packaged.get('product-loader.js').length<12000);
  assert.doesNotMatch(packaged.get('product-loader.js'),/function createProductView/);
  row.hidden=true;
  saved=verifyProject(p);
  const entries=siteEntries(saved);
  assert.equal(entries.has('product-view.js'),false);
  assert.equal(entries.has('product-loader.js'),false);
  assert.ok(!entries.get('index.html').includes(row.model3d));
  assert.doesNotMatch(render(saved),/function createProductView/);
});
test('3B modellerde dış kaynaklar, döngüler ve boyut taşması reddedilir',()=>{
  for(const fields of [{asset:{version:'1.0'}},{nodes:[{children:[0]}]},{buffers:[{uri:'https://example.org/model.bin',byteLength:36}]},
    {images:[{uri:'../dosya.png'}]},{images:[{uri:'data:image/svg+xml;base64,AA=='}]},{accessors:[{count:99999999}]},
    {extensionsUsed:['KHR_draco_mesh_compression']}]){
    assert.throws(()=>validateModel(encode({...sample,...fields})));
  }
  assert.throws(()=>validateModel('x'.repeat(2800000)));
  assert.throws(()=>validateModel('eski'));
});

test('Aynı model sayfa başına tek kopya taşır, farklı ve gizli modeller birbirine karışmaz',()=>{
  const p=fresh(7),rows=p.pages[0].blocks[1].rows;
  const a=encode(sample),b=encode({...sample,extras:{name:'b'}});
  rows[0].model3d=rows[1].model3d=a;
  rows[2].model3d=b;
  const copy=verifyProject(JSON.parse(JSON.stringify(p)));
  const standalone=render(copy,0,true);
  for(const data of [a,b])assert.equal(standalone.split(data).length,2);
  const other=structuredClone(copy.pages[0]);
  other.name='Kopya';other.slug='kopya';
  copy.pages.push(other);
  for(const entries of [siteEntries(copy),sourceEntries(copy)]){
    const html=entries.get('index.html');
    const assets=[...entries.keys()].filter(file=>file.startsWith('assets/model-'));
    assert.equal(assets.length,2);
    for(const [i,path] of assets.entries()){
      const data=[a,b][i];
      assert.equal(entries.get(path),'document.currentScript.modelData='+JSON.stringify(data)+';');
      for(const name of ['index.html','kopya.html']){
        assert.ok(!entries.get(name).includes(data));
        assert.ok(entries.get(name).includes('data-file="'+path+'"'));
      }
    }
    assert.equal(html.split('data-model="model-data-0"').length,3);
    assert.equal(html.split('data-model="model-data-1"').length,2);
  }
  rows[0].hidden=rows[2].hidden=true;
  const html=render(p);
  assert.ok(html.includes(a));
  assert.ok(!html.includes(b));
  assert.equal(html.split('data-model="model-data-0"').length,2);
});

test('3B kaynakta 8 MiB dahil edilir ve tek bayt aşımı reddedilir',()=>{
  const atLimit=JSON.stringify(sample).padEnd(8*1024**2);
  const input=Buffer.from(atLimit).toString('base64');
  assert.ok(validateModel(input)===input);
  assert.throws(()=>validateModel(Buffer.from(atLimit+' ').toString('base64')));
});
