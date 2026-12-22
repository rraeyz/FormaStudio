import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=['presets','art','model','engine','export'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {preset,fresh,generate,verifyProject,newPage,siteEntries,zip,render,fileNames,block,kinds,audit,design}=
  runInNewContext(source+'\n;({preset,fresh,generate,verifyProject,newPage,siteEntries,zip,render,fileNames,block,kinds,audit,design})',
    {URL,TextEncoder,Blob,atob,structuredClone});
test('Legacy content and section order survive migration',()=>{
  const p=preset(1);
  p.order=['contact','list','intro'];
  const migrated=verifyProject(p);
  assert.equal(migrated.pages[0].blocks[1].rows[0].title,'Muhammara');
  assert.equal(migrated.pages[0].blocks[0].kind,'contact');
  assert.equal(render(p),render(migrated));
});
test('Project validation rejects broken structure and external images',()=>{
  const p=fresh(0);
  for(const patch of [{color:'red'}, {version:10}, {logo:'https://site.com/a'}, {pages:[]},
    {pages:[{...p.pages[0],blocks:[block('intro')]}]}]){
    assert.throws(()=>verifyProject({...p,...patch}));
  }
});
test('Unique and portable file names',()=>{
  const p=fresh(1);
  for(const name of ['Özel Menü','Özel Menü','../index','aux','🍊'])p.pages.push(newPage(name,'menu'));
  assert.deepEqual([...fileNames(p)],['index.html','ozel-menu.html','ozel-menu-2.html','index-2.html','sayfa-aux.html','sayfa.html']);
});
test('Navigation links all pages and private fields stay private',()=>{
  const p=fresh(3);
  p.notes='PRIVATE_NOTE';p.client='PRIVATE_CLIENT';p.projectName='PRIVATE_NAME';
  p.pages.push(newPage('Ürünler','shop'),newPage('Sık sorulanlar','faq'));
  const files=siteEntries(p);
  for(const [filename,html] of files){
    assert.doesNotMatch(html,/PRIVATE_/);
    for(const path of files.keys())assert.ok(html.includes('href="'+path+'"'),filename+' -> '+path);
  }
  assert.doesNotMatch(render(p,1,true),/href="[^"]+\.html"/);
});
test('Sitemap paths, gallery assets and ZIP integrity',async()=>{
  const p=fresh(0);
  p.url='https://site.example/atolye';
  p.pages.push(newPage('İkinci','portfolio'));
  p.logo=p.pages[0].image='data:image/png;base64,YQ==';
  const files=siteEntries(p);
  assert.equal([...files.keys()].filter(f=>f.startsWith('assets/')).length,1);
  assert.match(files.get('sitemap.xml'),/https:\/\/site.example\/atolye\/ikinci.html/);
  assert.match(files.get('robots.txt'),/atolye\/sitemap.xml/);
  const data=Buffer.from(await zip(files).arrayBuffer());
  assert.equal(data.readUInt32LE(0),0x04034b50);
  assert.equal(data.readUInt32LE(data.length-22),0x06054b50);
  assert.equal(data.readUInt16LE(data.length-12),files.size);
  p.url='javascript:alert(1)';
  assert.ok(audit(p).some(x=>x.includes('https')));
  assert.equal(siteEntries(p).has('sitemap.xml'),false);
});
test('All blocks escape special characters, IDs are unique',()=>{
  const p=fresh(2);
  for(const kind of Object.keys(kinds)){
    if(['intro','contact'].includes(kind))continue;
    const b=block(kind);
    b.rows[0].title='<script>alert(1)</script>';
    p.pages[0].blocks.push(b);
  }
  const html=render(verifyProject(p));
  assert.doesNotMatch(html,/<script>/);
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
});
test('Alternatives retain content',()=>{
  const p=fresh(5);
  const variants=Array.from({length:8},(_,i)=>design(p,i));
  assert.equal(new Set(variants.map(v=>v.layout)).size,8);
  for(const v of variants)assert.deepEqual(v.pages,p.pages);
});
for(let sector=0;sector<15;sector++)for(const multi of [true,false]){
  test('Wizard sector '+sector+' multi='+multi,()=>{
    const p=verifyProject(generate({sector,brand:'A & B',description:'Örnek',contact:'ok@domain.org',multi}));
    assert.equal(p.pages.length,multi?3:1);
    const entries=siteEntries(p);
    for(const [file,html] of entries){
      assert.ok(html.includes('A &amp; B'));
      for(const [,href] of html.matchAll(/href="([^"]*)"/g)){
        if(href.startsWith('mailto:'))continue;
        if(href.startsWith('#'))assert.ok(html.includes('id="'+href.slice(1)+'"'));
        else assert.ok(entries.has(href),file+' => '+href);
      }
    }
    assert.deepEqual([...audit(p)],[]);
  });
}

test('Page slugs cannot overwrite payment and operator pages',()=>{
  const p=fresh(0);
  p.pages.push(newPage('Panel','story'),newPage('Checkout','story'));
  assert.deepEqual(Array.from(fileNames(p)),['index.html','panel-2.html','checkout-2.html']);
});

test('Publication audit covers server paths, empty catalogs and duplicate checkout routes',()=>{
  const p={...fresh(7),orders:true,paytr:true,url:'https://store.example/demo/'};
  const rows=p.pages[0].blocks[1].rows;
  rows[0].link='https://checkout.example/item';
  const warnings=audit(p).join(' ');
  for(const term of ['gizlilik','kökünde','harici ürün'])assert.ok(warnings.includes(term));
  rows.forEach(r=>r.hidden=true);
  assert.match(audit(p).join(' '),/görünür ürün/);
});
