import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Kilitli paketlerin lisans bildirimleri ve bütünlük kayıtları güncel',()=>{
  const notice=readFileSync('docs/paket-lisanslari.txt','utf8');
  for(const folder of ['accounts','avif','viewer']){
    const {packages}=JSON.parse(readFileSync(folder+'/package-lock.json'));
    for(const [name,dep] of Object.entries(packages)){
      if(!name)continue;
      assert.ok(['MIT','MIT-0','Apache-2.0'].includes(dep.license),'Yeni lisansı incele · '+name);
      assert.match(dep.integrity,/^sha512-/);
      if(dep.optional){
        assert.ok(name.startsWith('node_modules/@esbuild/'),name);
        continue;
      }
      assert.ok(notice.includes(folder+' / '+name.split('node_modules/').at(-1)+'@'+dep.version+' · '+dep.license),name);
    }
  }
});
