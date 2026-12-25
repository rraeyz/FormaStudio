import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
const src=['presets','art','model','experience','engine','export','backup','mail','service','review'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {fresh,generate,render,verifyProject,variants,collections,applyCollection,reviewFile,showcaseFile,showcaseUI,mergeRevision,revisionFields,serverEntries,siteEntries,placements,treatments,designScore,brandPalette}=
  runInNewContext(src+'\n;({fresh,generate,render,verifyProject,variants,collections,applyCollection,reviewFile,showcaseFile,showcaseUI,mergeRevision,revisionFields,serverEntries,siteEntries,placements,treatments,designScore,brandPalette})',
  {structuredClone,TextEncoder,Blob,atob,URL});
test('Portable build contains exactly one executable script and no external resources',()=>{
  const html=readFileSync('FormaStudio.html','utf8');
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length,1);
  assert.doesNotMatch(html,/<script defer src=|<link rel="stylesheet"/);
  new Script(scripts[0][1]);
});
test('Review exports contain no draft or internal fields and keep customer text inert',()=>{
  const p=fresh(1);
  p.brand='</script><script>alert(1)</script>';p.client='PRIVATE';p.notes='PRIVATE';
  Object.assign(p.pages[0].blocks[1].rows[1],{title:'DRAFT_ONLY',hidden:true});
  const html=reviewFile(p);
  assert.doesNotMatch(html,/DRAFT_ONLY|PRIVATE|<script>alert/);
  assert.equal((html.match(/<\/script>/g)||[]).length,2);
  new Script(html.split('<script>')[1].split('</script>')[0]);
  const content=JSON.parse(html.split('application/json">')[1].split('</script>')[0]);
  assert.equal(content[0].value,p.brand);
});
test('Text revisions never consume arbitrary paths or overwrite newer values',()=>{
  const p=fresh(0);p.notes='PRIVATE';
  const index=revisionFields(p).findIndex(f=>f.label==='Başlık');
  const f=revisionFields(p)[index];
  const packet={type:'forma-review-1',brand:p.brand,edits:[{index,section:f.section,original:f.value,text:'Yeni',path:['notes']}]};
  const updated=mergeRevision(p,packet);
  assert.equal(updated.pages[0].title,'Yeni');
  assert.equal(updated.notes,'PRIVATE');
  assert.equal(p.pages[0].title,f.value);
  assert.throws(()=>mergeRevision(updated,packet));
  packet.edits[0].index=-1;
  assert.throws(()=>mergeRevision(p,packet));
});
test('Draft rows stay out of catalog, server files and site output',()=>{
  const p=fresh(7);
  p.orders=true;
  Object.assign(p.pages[0].blocks[1].rows[1],{title:'DO_NOT_SHIP',hidden:true,link:'https://hidden.example/'});
  for(const entries of [serverEntries(p),siteEntries(p)]){
    for(const data of entries.values())assert.doesNotMatch(data,/DO_NOT_SHIP|hidden\.example/);
  }
  assert.equal(JSON.parse(serverEntries(p).get('config.json')).products.length,2);
});
test('HTTPS checkout link is optional. Draft or invalid links never render',()=>{
  const p=fresh(7),r=p.pages[0].blocks[1].rows[0];
  r.link='javascript:alert(1)';assert.doesNotMatch(render(p),/javascript:/);
  r.link='https://user:pwd@x.example';assert.doesNotMatch(render(p),/user:pwd/);
  r.link='https://pay.example/item?id=1&x=2';r.action='Satın al';
  assert.match(render(verifyProject(p)),/pay.example\/item\?id=1&amp;x=2/);
});
test('Each alternative keeps all visible content and preserves custom grid coordinates',()=>{
  const p=fresh(5),b=p.pages[0].blocks[1];
  b.placement='free';
  b.rows[0].offset=8;b.rows[0].span=9;
  const choices=variants(p);
  assert.equal(new Set(choices.map(v=>v.layout)).size,5);
  for(const alt of choices){
    const clean=verifyProject(alt);
    assert.equal(clean.pages[0].blocks[1].rows[0].offset,3);
    assert.match(render(clean),/--x:4;--w:9/);
  }
});
test('Section styles and placement persist after JSON round trip',()=>{
  const p=generate({sector:5});
  assert.equal(p.pages[1].blocks[1].rows[0].title,'Mimari proje');
  const b=p.pages[1].blocks[1];
  for(const placement of Object.keys(placements))for(const tone of Object.keys(treatments)){
    Object.assign(b,{tone,placement});
    const q=verifyProject(JSON.parse(JSON.stringify(p)));
    assert.equal(q.pages[1].blocks[1].tone,tone);
    assert.equal(q.pages[1].blocks[1].placement,placement);
    assert.match(render(q,1),new RegExp('module features '+placement));
  }
});
test('Palette ignores transparency, white backgrounds and duplicate colors',()=>{
  const values=new Uint8ClampedArray([255,255,255,255,100,80,0,0,240,60,60,255,240,60,60,255,0,40,180,255]);
  assert.deepEqual([...brandPalette(values)],['#f03c3c','#0028b4']);
});
test('Structural similarity is independent of brand and private notes',()=>{
  const p=fresh(7);
  assert.equal(designScore(p,{...p,brand:'Other',notes:'draft'}),100);
  assert.ok(designScore(p,fresh(3))<60);
});
for(const style of Object.keys(collections)){
  test('Round trip and export preset '+style,()=>{
    const p=generate({sector:3,multi:true});
    applyCollection(p,style);
    const q=verifyProject(JSON.parse(JSON.stringify(p)));
    const files=siteEntries(q);
    assert.equal(files.size,3);
    for(const html of files.values()){
      assert.ok(html.includes('shell-'+collections[style][7]));
      assert.ok(html.includes(collections[style][2]));
      assert.ok(!html.includes('undefined'));
    }
  });
}

test('Every sector offers five distinct navigation and cover combinations without losing copy',()=>{
  for(let sector=0;sector<24;sector++){
    const p=generate({sector}),original=structuredClone(p);
    const options=variants(p);
    assert.equal(new Set(options.map(v=>v.shell)).size,5);
    assert.equal(new Set(options.map(v=>v.layout)).size,5);
    for(const v of options){
      const clean=verifyProject(v);
      for(const [i,page] of clean.pages.entries()){
        assert.equal(page.title,p.pages[i].title);
        const html=render(clean,i);
        assert.match(html,/href="#content"/);
        assert.match(html,/id="content" tabindex="-1"/);
        for(const [,hash] of html.matchAll(/href="#([^"]+)"/g))
          assert.ok(html.includes('id="'+hash+'"'),hash);
      }
    }
    assert.deepEqual(structuredClone(p),original);
  }
});

test('Generated store exposes one basket even on pages without product cards',()=>{
  const p={...generate({sector:7}),orders:true};
  const files=serverEntries(p);
  for(const name of siteEntries(p).keys()){
    if(!name.endsWith('.html'))continue;
    const html=files.get('public/'+name);
    assert.equal(html.match(/id="basket"/g)?.length,1);
    assert.equal(html.match(/src="visitor.js"/g)?.length,1);
    assert.match(html,/id="cart-count"/);
  }
  assert.doesNotMatch(files.get('public/index.html'),/data-buy="/);
});

test('Offline selection file isolates a single public page and deduplicates cover photos',()=>{
  const p=generate({sector:1});
  p.notes='SECRET_NOTE';p.client='PRIVATE_NAME';p.pages[1].title='OTHER_PAGE';
  const q=p.pages[0];
  q.image=q.mobileImage='data:image/png;base64,YQ==';
  q.title='</script><script>alert(5)</script>';
  q.blocks[1].rows.push({...q.blocks[1].rows[0],hidden:true,title:'NOT_VISIBLE'});
  const html=showcaseFile(p,0);
  assert.doesNotMatch(html,/SECRET_NOTE|PRIVATE_NAME|OTHER_PAGE|NOT_VISIBLE|<script>alert/);
  assert.equal(html.match(/<\/script>/g).length,2);
  const data=JSON.parse(html.split('application/json">')[1].split('</script>')[0]);
  assert.deepEqual(data.photos,[q.image]);
  assert.equal(new Set(data.options.map(x=>x.label)).size,5);
  let doc=html.split('application/json">')[1].split('</script>')[0];
  const frame={},choice={selectedIndex:0,add(){}},phone={};
  runInNewContext(html.split('<script>')[1].split('</script>')[0],{
    Option:class {},document:{querySelector:s=>s==='iframe'?frame:{textContent:doc},getElementById:k=>k==='choice'?choice:phone}});
  for(let i=0;i<5;i++){
    choice.selectedIndex=i;choice.onchange();
    assert.equal(frame.title,data.options[i].label);
    assert.match(frame.srcdoc,/srcset="data:image\/png;base64,YQ=="/);
    assert.doesNotMatch(frame.srcdoc,/href="(?!#)|<script>/);
  }
});

test('Container sources belong to the non-root runtime user even for private checkouts',()=>{
  const site=serverEntries({...fresh(7),orders:true});
  for(const file of [readFileSync('Dockerfile','utf8'),site.get('Dockerfile')]){
    assert.match(file,/^USER node$/m);
    const copies=file.split('\n').filter(line=>line.startsWith('COPY '));
    assert.ok(copies.length>0);
    for(const line of copies)assert.match(line,/^COPY --chown=node:node /);
  }
});
