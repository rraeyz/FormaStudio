// Kurulu paketlerden dağıtım metnini yeniden üretir. Ağ bağlantısı kullanmaz.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=path=>readFileSync(path,'utf8');
const notices=new Map();
for(const folder of ['accounts','avif','viewer']){
  const lock=JSON.parse(read(folder+'/package-lock.json'));
  for(const [name,dep] of Object.entries(lock.packages)){
    if(!name||dep.optional)continue;
    const root=folder+'/'+name+'/';
    const meta=JSON.parse(read(root+'package.json'));
    assert.equal(meta.version,dep.version,name);
    assert.equal(meta.license,dep.license,name);
    const file=readdirSync(root).find(n=>/^(license|copying)(\.|$)/i.test(n));
    assert.ok(file,'Lisans dosyası bulunamadı · '+name);
    const body=read(root+file).replaceAll('\r','').replace(/[ \t]+$/gm,'').trim();
    assert.match(body,dep.license==='Apache-2.0'?/Apache License/i:/Permission is hereby granted/i,name);
    const entries=notices.get(body)||[];
    entries.push(folder+' / '+meta.name+'@'+dep.version+' · '+dep.license);
    notices.set(body,entries);
  }
}
const result='FormaStudio · Paket lisansları\n\n'+[...notices].map(([body,entries])=>
  entries.join('\n')+'\n\n'+body+'\n').join('\n-------------------------------------\n\n');
const path='docs/paket-lisanslari.txt';
if(process.argv.includes('--check'))assert.ok(result===read(path),'Lisans dosyasını node tools/licenses.mjs ile yenile.');
else writeFileSync(path,result);
console.log([...notices.values()].flat().length+' paket, '+notices.size+' farklı lisans metni.');
