import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=['presets','art','model','experience','engine','export'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const {preset,fresh,generate,verifyProject,newPage,siteEntries,zip,render,fileNames,block,kinds,audit,design,variants,variantSettings,favoriteStyles,applyFavoriteStyle}=
  runInNewContext(source+'\n;({preset,fresh,generate,verifyProject,newPage,siteEntries,zip,render,fileNames,block,kinds,audit,design,variants,variantSettings,favoriteStyles,applyFavoriteStyle})',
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
for(let sector=0;sector<24;sector++)for(const multi of [true,false]){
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

test('Explicit addresses survive menu edits, automatic collisions and page moves',()=>{
  const p=fresh(1);
  p.url='https://demo.example/cafe/';
  const fixed={...newPage('Kış','menu'),slug:'İçecek & Çay'};
  p.pages.push(newPage('İçecek Çay','menu'),fixed);
  assert.deepEqual([...fileNames(p)],['index.html','icecek-cay-2.html','icecek-cay.html']);
  fixed.name='Yeni menü';
  p.pages.splice(1,0,p.pages.pop());
  const entries=siteEntries(verifyProject(p));
  assert.match(entries.get('index.html'),/href="icecek-cay.html" >Yeni menü/);
  assert.match(entries.get('icecek-cay.html'),/rel="canonical" href="https:\/\/demo.example\/cafe\/icecek-cay.html"/);
  assert.ok(entries.get('sitemap.xml').includes('/cafe/icecek-cay.html'));
  fixed.slug='../Panel';
  assert.equal(fileNames(p)[1],'panel-2.html');
});
test('Independent page metadata is escaped, audited and falls back to cover content',()=>{
  const p=fresh(1),q=p.pages[0];
  q.seoTitle='Yemek & <Mutfak>';
  q.seoDescription='"><script>bad()</script>';
  const html=render(verifyProject(p));
  assert.match(html,/<title>Yemek &amp; &lt;Mutfak&gt;<\/title>/);
  assert.match(html,/property="og:description" content="&quot;&gt;&lt;script&gt;/);
  assert.doesNotMatch(html,/<script>|bad\(\)<\/script>/);
  assert.ok(html.includes('<h1>'+q.title+'</h1>'));
  q.seoDescription='x'.repeat(161);
  assert.match(audit(p).join(' '),/SEO açıklaması/);
  q.seoTitle=q.seoDescription='   ';
  assert.ok(render(p).includes('<title>'+p.brand+' — '+q.title+'</title>'));
});
test('Mobile and desktop cover assets resolve independently and share duplicate media',()=>{
  const p=fresh(7),q=p.pages[0];
  Object.assign(q,{image:'data:image/png;base64,YQ==',mobileImage:'data:image/webp;base64,Yg==',
    focus:'left top',mobileFocus:'right bottom',alt:'Sanat & kil'});
  Object.assign(q.blocks[1].rows[0],{image:q.image,focus:'center top'});
  p.url='https://demo.example/shop/';
  const files=siteEntries(verifyProject(p)),html=files.get('index.html');
  assert.match(html,/--focus:left top;--phone:right bottom/);
  assert.match(html,/object-position:center top/);
  assert.equal([...files.keys()].filter(f=>f.startsWith('assets/')).length,2);
  const mobile=html.match(/srcset="(assets\/[^"]+)"/)[1];
  const desktop=html.match(/<img src="(assets\/[^"]+)" alt="Sanat/)[1];
  assert.equal(files.get(mobile)[0],98);
  assert.equal(files.get(desktop)[0],97);
  assert.ok(html.includes('property="og:image" content="'+p.url+desktop+'"'));
  assert.doesNotMatch(html,/data:image/);
  assert.match(render(p,0,true),/srcset="data:image\/webp;base64,Yg=="/);
  p.url='';
  assert.doesNotMatch(siteEntries(p).get('index.html'),/og:image/);
  q.focus='bad; display:none';
  assert.doesNotMatch(render(p),/bad;/);
  q.mobileImage='https://outside.example/picture.png';
  assert.throws(()=>verifyProject(p));
});

test('Changing a photo changes its URL, while page order alone does not',()=>{
  const p=fresh(1);
  p.pages.push(newPage('Menü','menu'));
  p.pages[0].image='data:image/png;base64,YQ==';
  p.pages[1].image='data:image/png;base64,Yg==';
  const urls=()=>[...siteEntries(p).keys()].filter(k=>k.startsWith('assets/')).sort();
  const before=urls();
  p.pages.reverse();
  assert.deepEqual(urls(),before);
  p.pages[1].image='data:image/png;base64,Yw==';
  assert.notDeepEqual(urls(),before);
});

test('Sofra and Raf have distinct defaults and leave saved layouts unchanged',()=>{
  assert.match(render(fresh(1)),/class="table shell-auto"/);
  assert.match(render(fresh(7)),/class="shelf shell-auto"/);
  const saved={...fresh(7),layout:'Dergi'};
  assert.equal(verifyProject(saved).layout,'Dergi');
  for(const layout of ['Sofra','Raf']){
    const p=generate({sector:7,layout,multi:true});
    assert.equal(verifyProject(p).layout,layout);
    assert.equal(siteEntries(p).size,3);
  }
});
test('Illustrations follow product rows and uploaded photos take precedence',()=>{
  const p=fresh(7),r=p.pages[0].blocks[1].rows;
  r.reverse();
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual([...clean.pages[0].blocks[1].rows].map(x=>x.illustration),['bowl','plate','cup']);
  const html=render(clean);
  assert.ok(html.indexOf('M166 276H734')<html.indexOf('M230 176H573'));
  r[0].illustration='none';
  r[1].image='data:image/png;base64,YQ==';
  r[2].illustration='cup';
  const next=render(p);
  assert.equal(next.match(/class="fallback"/g).length,1);
  assert.match(next,/M230 176H573/);
  assert.match(next,/data:image\/png;base64,YQ==/);
  r[2].illustration='invalid';
  assert.equal(verifyProject(p).pages[0].blocks[1].rows[2].illustration,'auto');
});

test('Presentation defaults and overrides survive project migration and export',()=>{
  const p=fresh(7);
  assert.equal(siteEntries(p).has('experience.js'),false);
  p.density='premium';p.aesthetic='retro';
  p.effects={theme:false,menu:true,unknown:true};
  const saved=verifyProject(p),html=render(saved);
  assert.equal(saved.effects.unknown,undefined);
  assert.match(html,/level-premium look-retro fx-rail fx-menu/);
  assert.doesNotMatch(html,/class="switch-mode"/);
  assert.match(html,/class="jump-menu"/);
  assert.match(html,/function mountExperience/);
  const files=siteEntries(saved);
  assert.match(files.get('index.html'),/<script src="experience.js" defer>/);
  assert.doesNotMatch(files.get('index.html'),/function mountExperience/);
  assert.doesNotThrow(()=>new Function(files.get('experience.js')));
  assert.doesNotMatch(render(saved,0,false,'preview'),/function mountExperience/);
});
test('All five densities can mix with all eighteen visual languages',()=>{
  const p=fresh(7);
  for(const density of ['minimal','modern','rich','premium','experimental']){
    for(const aesthetic of ['minimal','luxury','glass','brutal','retro','future','business','bento','cinema','nature','neon','press','deco','nordic','swiss','maximal','soft','technical']){
      const html=render({...p,density,aesthetic});
      assert.ok(html.includes('level-'+density+' look-'+aesthetic));
      assert.ok(html.includes(p.pages[0].title));
    }
  }
});
test('Optional merchandising content is encoded and hidden products stay private',()=>{
  const p=fresh(7),[first,second]=p.pages[0].blocks[1].rows;
  p.notice='<img onerror="oops">';p.deadline='2028-02-29T19:20';p.film='javascript:alert(0)';
  first.category='A" <b>';first.badge='A & B';
  second.hidden=true;second.category='never-publish';
  const html=render(p);
  assert.match(html,/datetime="2028-02-29T19:20\+03:00"/);
  assert.match(html,/data-category="A&quot; &lt;b&gt;"/);
  assert.match(html,/A &amp; B/);
  assert.doesNotMatch(html,/never-publish|javascript:alert|<img onerror/);
});
test('Spin frames use local assets, respect visibility and reject non-images',()=>{
  const p=fresh(7),card=p.pages[0].blocks[1].rows[0];
  card.frames=['data:image/png;base64,YQ==','data:image/png;base64,Yg=='];
  const files=siteEntries(p);
  assert.ok(files.has('experience.js'));
  assert.match(files.get('index.html'),/<template data-spin><img src="assets\//);
  assert.equal([...files.keys()].filter(f=>f.startsWith('assets/')).length,2);
  card.hidden=true;
  assert.equal(siteEntries(p).has('experience.js'),false);
  card.hidden=false;card.frames.push('https://example.org/not-an-image');
  assert.doesNotMatch(render(p),/<template data-spin>/);
});

const examples=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+
  '\n;({photoProject,variants,applyCollection,collections})',{URL,TextEncoder,Blob,atob,structuredClone});
for(const [key,scene] of [['suma','feast'],['torna','atelier']]){
  test(key+' starter survives edits, export and content filtering',()=>{
    const p=verifyProject(examples.photoProject(key));
    assert.equal(p.composition,scene);
    assert.ok(render(p).includes('edition '+scene));
    const rows=p.pages[0].blocks[1].rows;
    assert.ok(rows.every(r=>r.image.startsWith('data:image/webp;base64,')&&r.alt));
    const files=siteEntries(p);
    assert.equal([...files.keys()].filter(f=>f.startsWith('assets/')).length,4);
    assert.doesNotMatch(files.get('index.html'),/data:image|photos\.js/);
    rows[0].hidden=true;
    assert.equal(render(p).includes(rows[0].image),false);
    assert.equal(examples.photoProject(key).pages[0].blocks[1].rows[0].hidden,undefined);
    assert.equal(verifyProject({...p,composition:'<img>'}).composition,'standard');
    assert.ok(examples.variants(p).every(v=>v.composition==='standard'));
    examples.applyCollection(p,Object.keys(examples.collections)[0]);
    assert.equal(p.composition,'standard');
  });
}

test('Seeds are reproducible, preserve locked modules and span three layouts',()=>{
  const {seededDirections,briefs,applyCollection,collections}=runInNewContext(source+'\n;({seededDirections,briefs,applyCollection,collections})',{URL,structuredClone,TextEncoder,Blob,atob});
  assert.equal(briefs.length,24);
  for(let sector=0;sector<briefs.length;sector++){
    const p=generate({sector,multi:false});
    Object.assign(p.pages[0].blocks[1],{locked:true,placement:'pair',tone:'soft'});
    const saved=verifyProject(p);
    const options=seededDirections(saved,'42');
    assert.deepEqual(options,seededDirections(saved,'42'));
    assert.notEqual(options[0].layout,seededDirections(saved,'43')[0].layout);
    assert.equal(new Set(options.map(v=>v.layout)).size,3);
    for(const v of options){
      assert.deepEqual(structuredClone(verifyProject(v).pages[0].blocks[1]),structuredClone(saved.pages[0].blocks[1]));
      applyCollection(v,Object.keys(collections)[0]);
      assert.deepEqual(structuredClone(verifyProject(v).pages[0].blocks[1]),structuredClone(saved.pages[0].blocks[1]));
    }
  }
});

test('Structured metadata safely round-trips titles and shares a single logo asset',()=>{
  const p=fresh(0);
  p.url='https://demo.example/';
  p.pages[0].seoTitle='</script><script>bad()</script>';
  p.logo='data:image/png;base64,YQ==';
  const entries=siteEntries(p),html=entries.get('index.html');
  assert.doesNotMatch(html,/<script>bad|data:image\/png/);
  const schema=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]);
  assert.equal(schema.name,p.pages[0].seoTitle);
  assert.equal(schema.url,p.url);
  assert.ok(html.includes('rel="icon" href="assets/image-'));
  assert.equal(entries.size,4);
});
test('Animation controls are bounded and optional on export',()=>{
  const p=verifyProject({...fresh(0),density:'modern',entrance:'zoom',motionAmount:30,motionTime:800,motionDelay:200});
  const html=render(p);
  assert.match(html,/arrive 800ms ease-out 200ms backwards/);
  assert.match(html,/transform:scale\(0.7\)/);
  assert.match(html,/prefers-reduced-motion:no-preference/);
  assert.doesNotMatch(render({...p,effects:{motion:false}}),/@keyframes arrive/);
  assert.equal(verifyProject({...p,motionTime:-1}).motionTime,100);
});

test('Source archive separates styles, keeps optional scripts and respects an existing 404 slug',()=>{
  const {sourceEntries}=runInNewContext(source+'\n;({sourceEntries})',{URL,TextEncoder,Blob,atob,structuredClone});
  const p=fresh(0);
  assert.ok(!sourceEntries(p).has('js/experience.js'));
  p.density='modern';
  p.url='https://demo.example/shop/';
  const files=sourceEntries(p);
  assert.match(files.get('404.html'),/href="https:\/\/demo.example\/shop\/"/);
  assert.ok(files.has('css/site-1.css')&&files.has('js/experience.js'));
  assert.doesNotMatch(files.get('index.html'),/<style>/);
  p.pages.push({...newPage('Yardım','faq'),slug:'404'});
  assert.match(sourceEntries(p).get('404.html'),/Yardım/);
});

test('Card styles validate each device and follow visible rows through JSON and CSS exports',()=>{
  const p=fresh(0),rows=p.pages[0].blocks[1].rows;
  rows[0].cardStyle={base:{padding:0,radius:15,stroke:'#123456',shadow:'evil',color:'invalid'},
    phone:{title:21,text:-5,align:'center'},tablet:{title:27},desktop:{title:80}};
  rows[1].hidden=true;
  rows[1].cardStyle={base:{color:'#f013ac'}};
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(structuredClone(clean.pages[0].blocks[1].rows[0].cardStyle),
    {base:{padding:0,radius:15,stroke:'#123456'},phone:{title:21,align:'center'},tablet:{title:27}});
  const {sourceEntries}=runInNewContext(source+'\n;({sourceEntries})',{URL,TextEncoder,Blob,atob,structuredClone});
  for(const html of [render(clean),siteEntries(clean).get('index.html'),sourceEntries(clean).get('css/site-1.css')]){
    assert.match(html,/padding:0px;border-radius:15px;border-color:#123456/);
    assert.match(html,/font-size:21px/);
    assert.doesNotMatch(html,/#f013ac|evil/);
  }
});

test('Contrast warnings include inherited colors and exclude unpublished cards',()=>{
  const p=fresh(0),r=p.pages[0].blocks[1].rows[0];
  r.cardStyle={base:{background:'#ffffff',color:'#000000'},phone:{color:'#eeeeee'}};
  const issues=audit(p).filter(s=>s.includes('kontrastı'));
  assert.equal(issues.length,1);
  assert.match(issues[0],/Telefon/);
  r.hidden=true;
  assert.ok(!audit(p).some(s=>s.includes('kontrastı')));
});

test('Card effects preserve zero overrides and discard invalid device values',()=>{
  const p=fresh(0),row=p.pages[0].blocks[1].rows[0];
  row.cardStyle={base:{tracking:2,opacity:85,font:'serif',hover:'lift',grayscale:60,brightness:88},
    phone:{tracking:0,grayscale:0,opacity:3,brightness:400,hover:'invalid',font:'invalid'}};
  const copy=verifyProject(JSON.parse(JSON.stringify(p)));
  const styles=copy.pages[0].blocks[1].rows[0].cardStyle;
  assert.deepEqual(structuredClone(styles.phone),{tracking:0,grayscale:0});
  const html=render(copy);
  for(const value of ['letter-spacing:0px','opacity:0.85','--photo-gray:0%','--photo-light:88%',
    'font-family:Georgia,serif','prefers-reduced-motion:no-preference','translate:0 -4px'])
    assert.ok(html.includes(value),value);
});

test('Independent card breakpoints survive import and reject unordered limits',()=>{
  const p=fresh(0),rows=p.pages[0].blocks[1].rows;
  for(const row of rows)row.cardStyle={phone:{title:18},tablet:{title:26}};
  rows[0].cardBreaks={phone:820,tablet:1120};
  rows[1].cardBreaks={phone:940,tablet:810};
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(structuredClone(clean.pages[0].blocks[1].rows[1].cardBreaks),{phone:680,tablet:1024});
  const html=render(clean);
  assert.ok(html.includes('@media(min-width:821px) and (max-width:1120px)'));
  assert.ok(html.includes('@media(max-width:820px)'));
  assert.ok(!html.includes('@media(max-width:940px)'));
});

test('Project-only card presets retain allowed styles without leaking into published files',()=>{
  const p=fresh(0);
  const sample={name:'İç stil 123',notes:'özel',cardStyle:{base:{radius:18,shadow:'bad'}},cardBreaks:{phone:500,tablet:950}};
  p.cardPresets=[sample,{...sample,name:'iç stil 123'},null,{name:'Boş'}];
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(structuredClone(clean.cardPresets),[{name:sample.name,cardStyle:{base:{radius:18}},cardBreaks:sample.cardBreaks}]);
  assert.ok(!render(clean).includes(sample.name));
  for(const file of siteEntries(clean).values())if(typeof file==='string')assert.ok(!file.includes(sample.name));
});

test('Photography projects keep three independent compositions and package their own media',()=>{
  const structures=new Set();
  for(const key of ['negative','still','kitchen']){
    const p=verifyProject(examples.photoProject(key));
    const page=p.pages[0],gallery=page.blocks.find(b=>b.kind==='portfolio');
    assert.equal(p.sector,'Fotoğrafçılık');
    structures.add(page.blocks.map(b=>b.kind).join('-'));
    assert.ok(gallery.rows.every(r=>r.alt&&r.image));
    const entries=siteEntries(p);
    assert.match(entries.get('index.html'),/fx-lightbox/);
    assert.ok(entries.has('experience.js'));
    assert.ok([...entries.keys()].filter(k=>k.startsWith('assets/')).length>=3);
    assert.doesNotMatch(entries.get('index.html'),/data:image|photos\.js/);
    p.effects.lightbox=false;
    assert.doesNotMatch(render(p),/photo-viewer|fx-lightbox/);
  }
  assert.equal(structures.size,3);
});

test('Lodging starters use distinct editable structures and include only the selected optional runtime',()=>{
  const {stayProject,stayStarters}=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+
    '\n;({stayProject,stayStarters})',{URL,TextEncoder,Blob,atob,structuredClone});
  const plans=new Set();
  for(const key in stayStarters){
    const p=verifyProject(stayProject(key));
    assert.equal(p.sector,'Konaklama');
    plans.add(p.pages[0].blocks.map(b=>b.kind).join('-'));
    const entries=siteEntries(p);
    assert.match(entries.get('index.html'),/class="stay"/);
    assert.match(entries.get('experience.js'),/function mountStay/);
    assert.doesNotMatch(entries.get('experience.js'),/function mountViewer/);
    p.effects.stay=false;
    assert.doesNotMatch(render(p),/class="stay"|function mountStay/);
    p.effects.stay=true;p.contact='';
    assert.doesNotMatch(render(p),/class="stay"/);
  }
  assert.equal(plans.size,3);
  assert.doesNotMatch(siteEntries(examples.photoProject('negative')).get('experience.js'),/function mountStay/);
});

test('Industry catalog exports independent, editable designs with distinct section orders',()=>{
  const {industryCatalog,industryProject}=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+
    '\n;({industryCatalog,industryProject})',{URL,TextEncoder,Blob,atob,structuredClone});
  assert.equal(Object.keys(industryCatalog).length,20);
  for(const [sector,entries] of Object.entries(industryCatalog)){
    assert.equal(entries.length,3);
    const projects=entries.map((entry,i)=>{
      const p=industryProject(sector,i);
      assert.equal(p.sector,sector);
      const q=p.pages[0];
      assert.equal(q.title,entry.title);
      q.blocks[1].rows[0].title='Düzenlenmiş başlık';
      const copy=verifyProject(JSON.parse(JSON.stringify(p)));
      assert.equal(render(copy),render(p));
      assert.ok(siteEntries(copy).get('index.html').includes('Düzenlenmiş başlık'));
      assert.notEqual(industryProject(sector,i).pages[0].blocks[1].rows[0].title,'Düzenlenmiş başlık');
      assert.equal(copy.orders,sector==='E-ticaret vitrini');
      if(copy.orders){
        const products=copy.pages[0].blocks.find(b=>b.kind==='shop').rows;
        assert.equal(new Set(products.map(r=>r.sku)).size,3-i);
        assert.ok(products.every(r=>r.sku&&r.stock==='12'&&r.image&&r.alt));
      }
      return p;
    });
    for(const key of ['layout','shell','footer'])assert.equal(new Set(projects.map(p=>p[key])).size,3,sector);
    assert.equal(new Set(projects.map(p=>p.pages[0].blocks.map(b=>b.kind).join(','))).size,3,sector);
  }
});

test('Independent style locks survive generation, collections and project round trips',()=>{
  const {variants,seededDirections,applyCollection}=runInNewContext(source+'\n;({variants,seededDirections,applyCollection})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const base={...fresh(0),shell:'index',font:'mono',color:'#ab3456',art:'terrace'};
  const keys=['color','font','shell','art'];
  for(let mask=0;mask<16;mask++){
    const locked=keys.filter((_,i)=>mask&(1<<i));
    const p=verifyProject({...base,designLocks:[...locked,...locked,'layout','unknown']});
    assert.deepEqual([...p.designLocks],locked);
    const styled=structuredClone(p);
    applyCollection(styled,'hotel');
    const options=[styled,design(p),...variants(p),...seededDirections(p,'23')];
    for(const option of options){
      const copy=verifyProject(JSON.parse(JSON.stringify(option)));
      for(const key of locked)assert.equal(copy[key],base[key]);
      assert.notEqual(copy.layout,base.layout);
    }
    for(const key of keys.filter(k=>!locked.includes(k)))assert.ok(options.some(v=>v[key]!==base[key]));
  }
  assert.equal(verifyProject({...base,designLocks:'font'}).designLocks.length,0);
});

test('Section alternatives respect locks, groups, invisible cards and manual grid',()=>{
  const {sectionAlternatives}=runInNewContext(source+'\n;({sectionAlternatives})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const b=block('portfolio');
  b.rows=['one','two','three'].map(layerId=>({layerId}));
  assert.ok(sectionAlternatives(b).some(a=>a.placement==='mosaic'));
  b.groups=[{items:['one','two']}];
  assert.ok(sectionAlternatives(b).every(a=>['stack','pair'].includes(a.placement)));
  b.rows[2].hidden=true;
  const original=JSON.stringify(b);
  const choices=sectionAlternatives(b);
  assert.ok(choices.length>=3&&choices.every(a=>a.placement==='stack'));
  assert.equal(JSON.stringify(b),original);
  for(const patch of [{locked:true},{placement:'free'},{kind:'intro'},{kind:'contact'}])
    assert.equal(sectionAlternatives({...b,...patch}).length,0);
});

test('Kapak düzeni ve alt bilgi üretim, hazır stil ve yedek dönüşünde bağımsız kalır',()=>{
  const {variants,seededDirections,applyCollection}=runInNewContext(source+'\n;({variants,seededDirections,applyCollection})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  for(const footer of ['auto','directory','center','signature']){
    const p=verifyProject({...fresh(7),composition:'atelier',shell:'dark',footer,designLocks:['cover','footer']});
    const preset=structuredClone(p);
    applyCollection(preset,'hotel');
    const options=[preset,design(p),...variants(p),...seededDirections(p,'35')];
    assert.ok(options.some(v=>v.shell!==p.shell));
    for(const option of options){
      const saved=verifyProject(JSON.parse(JSON.stringify(option)));
      assert.equal(saved.layout,p.layout);
      assert.equal(saved.composition,'atelier');
      assert.ok(render(saved).includes('class="foot-'+(footer==='auto'?'dark':footer)+'"'));
    }
  }
  const p=verifyProject({...fresh(7),footer:'directory',designLocks:['footer']});
  assert.ok(variants(p).every(v=>v.layout!==p.layout&&v.footer==='directory'));
  assert.equal(verifyProject({...p,footer:'bad'}).footer,'auto');
});

test('Site sınırları kart ve bölüm aralıklarına uygulanır, kart sınırları önceliklidir',()=>{
  const p=fresh(0),section=p.pages[0].blocks[1];
  p.siteBreaks={phone:580,tablet:940};
  section.phonePad=3;section.tabletPad=9;
  for(const r of section.rows)r.cardStyle={phone:{title:17},tablet:{title:23}};
  section.rows[0].cardBreaks={phone:712,tablet:1111};
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  const html=render(clean);
  assert.ok(html.includes('@media(min-width:581px) and (max-width:940px){#part-1{padding-block:clamp(20px,9vw'));
  assert.ok(html.includes('@media(max-width:580px){#part-1 .rows>[data-row="1"]'));
  assert.ok(html.includes('@media(max-width:712px){#part-1 .rows>[data-row="0"]'));
  assert.deepEqual(structuredClone(verifyProject({...p,siteBreaks:{phone:800,tablet:400}}).siteBreaks),{phone:680,tablet:1024});
});

test('Menü sınırı yalnızca tanımlı aralıkta tutulur ve tüm sayfalara uygulanır',()=>{
  const p=fresh(0);
  p.pages.push(newPage('İkinci','features'));
  for(const menuLimit of [0,319,1441,600.5,'768',true,null]){
    const q=verifyProject({...p,menuLimit});
    assert.equal(q.menuLimit,undefined);
    assert.doesNotMatch(render(q),/data-menu-limit/);
  }
  for(const menuLimit of [320,719,1440]){
    const q=verifyProject({...p,menuLimit});
    const files=siteEntries(q);
    assert.equal(q.menuLimit,menuLimit);
    for(const name of ['index.html','ikinci.html']){
      assert.ok(files.get(name).includes('data-menu-limit="'+menuLimit+'"'));
      assert.match(files.get(name),/aria-controls="site-navigation"/);
    }
    assert.match(files.get('experience.js'),/function mountNavigation/);
    assert.match(render(q,0,true),/function mountNavigation/);
  }
  assert.doesNotMatch(render({...p,density:'rich'}),/function mountNavigation/);
});

test('Kart boyutları, konumu ve başlık aralığı tüm site paketlerinde korunur',()=>{
  const p=fresh(0);
  p.inbox=true;
  const base={minHeight:325,maxWidth:83,placement:'center',titleLeading:133,marginTop:14,marginBottom:6,zIndex:3,
    fill:'linear',gradientAngle:40,background:'#001122',gradientEnd:'#113344',hover:'lift',transitionMs:700};
  p.pages[0].blocks[1].rows[0].cardStyle={base,phone:{minHeight:0,maxWidth:100,placement:'end'},
    tablet:{minHeight:9999,maxWidth:-1,placement:'bad-rule',titleLeading:99,gradientAngle:361,
      transitionMs:5000,marginTop:-1,marginBottom:201,zIndex:1000,fill:'bad-rule',gradientEnd:'url(bad-rule)'}};
  const copy=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(structuredClone(copy.pages[0].blocks[1].rows[0].cardStyle),
    {base,phone:{minHeight:0,maxWidth:100,placement:'end'}});
  const {sourceEntries,serverEntries}=runInNewContext(source+'\n'+readFileSync('backup.js','utf8')+'\n'+
    readFileSync('service.js','utf8')+'\n;({sourceEntries,serverEntries})',{URL,TextEncoder,Blob,atob,structuredClone});
  for(const data of [render(copy),siteEntries(copy).get('index.html'),sourceEntries(copy).get('css/site-1.css'),
      serverEntries(copy).get('public/index.html')]){
    assert.ok(data.includes('background-image:linear-gradient(40deg,#001122,#113344)'));
    assert.ok(data.includes('margin-top:14px;margin-bottom:6px;position:relative;z-index:3'));
    assert.ok(data.includes('transition:translate 700ms ease'));
    assert.match(data,/min-height:325px;max-width:83%;margin-inline:auto/);
    assert.match(data,/min-height:0px;max-width:100%;margin-inline:auto 0/);
    assert.match(data,/line-height:1\.33/);
    assert.doesNotMatch(data,/bad-rule/);
  }
});

test('Kart kenar çizgisi ve odak halkası yalnızca izin verilen değerleri kullanır',()=>{
  const p=fresh(0);
  p.pages[0].blocks[1].rows[0].cardStyle={
    base:{border:3,borderStyle:'double',focusRing:'contrast'},
    tablet:{border:4,focusRing:'none'},phone:{borderStyle:'evil',focusRing:'dashed'}
  };
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  const style=clean.pages[0].blocks[1].rows[0].cardStyle;
  assert.deepEqual(structuredClone(style.phone),{focusRing:'dashed'});
  assert.deepEqual(structuredClone(style.tablet),{border:4});
  for(const html of [render(clean),siteEntries(clean).get('index.html')]){
    assert.match(html,/border-width:4px;border-style:double/);
    assert.match(html,/:focus-visible\{outline:3px dashed currentColor/);
    assert.doesNotMatch(html,/border-style:evil/);
  }
});

test('Bağlı biçim tüm sayfalara yayılır, silinince görünüm korunur',()=>{
  const p=fresh(0),id='c'+'ab'.repeat(16);
  p.pages.push(structuredClone(p.pages[0]));
  const variant={id,name:'İç tasarım',cardStyle:{base:{radius:27},phone:{border:2}},cardBreaks:{phone:421,tablet:900}};
  p.cardPresets=[variant,{...variant,name:'Başka'}];
  for(const page of p.pages){
    const rows=page.blocks[1].rows;
    rows[0].cardPresetId=id;
    rows[1].cardPresetId='c'+'cd'.repeat(16);
    rows[2].cardPresetId='geçersiz';
  }
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.equal(clean.cardPresets[1].id,undefined);
  for(const page of clean.pages){
    const [linked,missing,bad]=page.blocks[1].rows;
    assert.equal(linked.cardStyle.base.radius,27);
    assert.equal(linked.cardBreaks.phone,421);
    assert.equal(missing.cardPresetId,undefined);
    assert.equal(bad.cardPresetId,undefined);
  }
  clean.cardPresets[0].cardStyle.base.radius=23;
  const changed=verifyProject(clean);
  for(const page of changed.pages)assert.equal(page.blocks[1].rows[0].cardStyle.base.radius,23);
  for(const value of siteEntries(changed).values())if(typeof value==='string'){
    assert.ok(!value.includes(id)&&!value.includes(variant.name));
  }
  delete changed.cardPresets;
  const detached=verifyProject(changed);
  const row=detached.pages[1].blocks[1].rows[0];
  assert.equal(row.cardPresetId,undefined);
  assert.equal(row.cardStyle.base.radius,23);
});

test('Mobil kart fotoğrafı ekran sınırını izler ve paketlerde ayrı dosya olur',()=>{
  const p=fresh(0),row=p.pages[0].blocks[1].rows[0];
  const [main,mobile]=['bWFpbg==','bW9iaWxl'].map(v=>'data:image/webp;base64,'+v);
  Object.assign(row,{image:main,mobileImage:mobile,alt:'Atölye'});
  p.siteBreaks={phone:550,tablet:900};
  assert.ok(render(p).includes('media="(max-width:550px)" srcset="'+mobile+'"'));
  row.cardBreaks={phone:490,tablet:910};
  const copy=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.equal(copy.pages[0].blocks[1].rows[0].mobileImage,mobile);
  const files=siteEntries(copy),html=files.get('index.html');
  const [,small,large]=html.match(/media="\(max-width:490px\)" srcset="([^"]+)"><img loading="lazy" src="([^"]+)"/);
  assert.notEqual(small,large);
  for(const path of [small,large])assert.ok(files.has(path));
  row.image='';
  assert.equal(verifyProject(p).pages[0].blocks[1].rows[0].mobileImage,undefined);
  row.image=main;row.mobileImage='https://invalid.example/bad';
  assert.equal(verifyProject(p).pages[0].blocks[1].rows[0].mobileImage,undefined);
  assert.ok(!render(p).includes(row.mobileImage));
});

test('Sekme betiği ancak en az iki görünür panel varsa eklenir',()=>{
  const p=fresh(0),tabs=block('tabs');
  p.pages[0].blocks.splice(1,0,tabs,block('timeline'));
  const entries=siteEntries(p);
  assert.ok(entries.has('tabs.js'));
  assert.match(entries.get('index.html'),/src="tabs.js"/);
  tabs.rows[1].hidden=tabs.rows[2].hidden=true;
  assert.ok(!siteEntries(p).has('tabs.js'));
  assert.doesNotMatch(render(p),/Çalışma masası|mountTabs/);
});

test('Kart dönüşü cihaz sınırlarını ve geçersiz açıları doğrular',()=>{
  const p=fresh(0);
  p.pages[0].blocks[1].rows[0].cardStyle={base:{rotation:-12},tablet:{rotation:181},phone:{rotation:0}};
  const clean=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(structuredClone(clean.pages[0].blocks[1].rows[0].cardStyle),{base:{rotation:-12},phone:{rotation:0}});
  for(const html of [render(clean),siteEntries(clean).get('index.html')]){
    assert.match(html,/rotate:-12deg/);
    assert.match(html,/rotate:0deg/);
    assert.doesNotMatch(html,/rotate:181deg/);
  }
});

test('Tasarım favorileri yalnızca doğrulanmış görünüm alanlarını taşır',()=>{
  const first=fresh(0);
  const [v]=variants(first);
  const style=variantSettings.get(v);
  const favorites=favoriteStyles([{...style,notes:'özel'},style,{...style,color:'geçersiz'},null]);
  assert.equal(favorites.length,1);
  assert.equal('notes' in favorites[0],false);
  const target=fresh(1);
  target.designLocks=['cover','color','shell','font','footer','art'];
  const applied=applyFavoriteStyle(target,favorites[0]);
  for(const field of ['brand','layout','color','font','art'])assert.equal(applied[field],target[field]);
  assert.deepEqual(applied.pages[0].blocks[1].rows,structuredClone(target.pages[0].blocks[1].rows));
});

test('İlgili ürünler yalnızca aynı bölümdeki tekil ve görünür kodlara bağlanır',()=>{
  const p=fresh(7),rows=p.pages[0].blocks[1].rows;
  rows[0].sku='ana';
  rows[0].related=['ana',{},'"><','tabak','tabak','taslak','yok','fazla'];
  Object.assign(rows[1],{sku:'tabak',title:'Kırmızı <tabak>'});
  Object.assign(rows[2],{sku:'taslak',hidden:true});
  const saved=verifyProject(p);
  assert.deepEqual([...saved.pages[0].blocks[1].rows[0].related],['ana','tabak','taslak','yok']);
  assert.match(render(saved),/href="#related-part-1-1">Kırmızı &lt;tabak&gt;/);
  assert.equal(render(saved).match(/href="#related-/g).length,1);
  rows.reverse();
  assert.match(render(p),/class="related-products"/);
  Object.assign(rows[0],{hidden:false,sku:'tabak'});
  assert.doesNotMatch(render(p),/class="related-products"/);
});

test('Bölüm biçiminde cihazlar, kayıt dönüşü ve izinli değerler',()=>{
  const p=fresh(7),section=p.pages[0].blocks[1];
  p.siteBreaks={phone:530,tablet:970};
  section.sectionStyle={
    base:{title:42,background:'#192722',fill:'linear',gradientEnd:'#508266',gap:20,shadow:'soft',radius:8,rotation:40},
    phone:{title:24,gap:80,color:'red;display:none'},tablet:{border:2,borderStyle:'solid'},watch:{title:18}
  };
  const clean=verifyProject(p);
  assert.deepEqual(JSON.parse(JSON.stringify(clean.pages[0].blocks[1].sectionStyle)),{
    base:{title:42,background:'#192722',fill:'linear',gradientEnd:'#508266',gap:20,shadow:'soft',radius:8},
    tablet:{border:2,borderStyle:'solid'},phone:{title:24}
  });
  const html=render(clean);
  assert.match(html,/#part-1>h2\{font-size:42px/);
  assert.match(html,/@media\(max-width:530px\)\{#part-1>h2\{font-size:24px/);
  assert.match(html,/linear-gradient\(135deg,#192722,#508266\)/);
  assert.doesNotMatch(html,/red;display:none/);
  assert.equal(render(verifyProject(JSON.parse(JSON.stringify(clean)))),html);
});

test('Bölüm varyantı sadece görünüm ayarlarını taşır ve özel adını yayımlamaz',()=>{
  const p=fresh(7),source=p.pages[0].blocks[1];
  const name='Yalnız ekip için görünüm';
  const look={...source,locked:true,reusable:true,sectionStyle:{phone:{title:22},base:{gap:18}}};
  p.sectionVariants=[{kind:'shop',name,look},{kind:'shop',name,look},{kind:'shop',name:'Serbest',look:{placement:'free'}}];
  const clean=verifyProject(p);
  assert.equal(clean.sectionVariants.length,1);
  const saved=clean.sectionVariants[0];
  assert.equal(saved.look.sectionStyle.phone.title,22);
  for(const key of ['title','rows','layerId','locked','reusable','groups'])assert.ok(!(key in saved.look));
  assert.ok(!render(clean).includes(name));
  for(const [,data] of siteEntries(clean))if(typeof data==='string')assert.ok(!data.includes(name));
});

test('Kapak ve iletişim biçimleri kendi başlıklarını ve kapsayıcılarını hedefler',()=>{
  const p=fresh(7);
  for(const b of p.pages[0].blocks){
    if(['intro','contact'].includes(b.kind))b.sectionStyle={base:{gap:21,title:47},phone:{title:26}};
  }
  p.sectionVariants=['intro','contact'].map(kind=>({kind,name:'Sade',look:{sectionStyle:{base:{gap:21}}}}));
  const copy=verifyProject(p);
  assert.equal(copy.sectionVariants.length,2);
  const html=render(copy);
  for(const selector of ['#content>#intro>.copy>h1','#content>#contact>h2']){
    for(const size of [47,26])assert.ok(html.includes(selector+'{font-size:'+size+'px}'));
  }
  assert.ok(html.includes('#content>#intro{gap:21px}'));
  assert.ok(html.includes('#content>#contact{gap:21px}'));
});

test('Kapak düğmesi yalnızca izinli değerleri alır ve bölüm varyantına taşınır',()=>{
  const p=fresh(7);
  const actionStyle={base:{title:19,hover:'lift',focusRing:'dashed',gap:20,rotation:20,color:'red;display:none'},phone:{title:15}};
  for(const b of p.pages[0].blocks)b.actionStyle=actionStyle;
  p.sectionVariants=[{kind:'intro',name:'Sade',look:{actionStyle}}];
  const copy=verifyProject(p);
  const intro=copy.pages[0].blocks.find(b=>b.kind==='intro');
  assert.deepEqual(JSON.parse(JSON.stringify(intro.actionStyle)),{base:{title:19,hover:'lift',focusRing:'dashed'},phone:{title:15}});
  assert.deepEqual(copy.sectionVariants[0].look.actionStyle,intro.actionStyle);
  for(const b of copy.pages[0].blocks)if(b!==intro)assert.ok(!b.actionStyle);
  const html=render(copy);
  assert.ok(html.includes('#content>#intro>.copy>.action:focus-visible{outline:3px dashed'));
  assert.ok(!html.includes('red;display:none'));
});

test('Kapak açıklaması, adres ve iletişim bağlantıları kendi ayarlarını taşır',()=>{
  const p=fresh(7);
  const copyStyle={base:{title:18,titleLeading:155,maxWidth:80,hover:'lift',color:'red;display:none'},phone:{title:16}};
  const linkStyle={base:{title:25,focusRing:'contrast',marginTop:10},tablet:{title:22}};
  for(const b of p.pages[0].blocks)Object.assign(b,{copyStyle,linkStyle});
  p.sectionVariants=[{kind:'contact',name:'Telefon',look:{copyStyle,linkStyle}}];
  const copy=verifyProject(p);
  const contact=copy.pages[0].blocks.find(b=>b.kind==='contact');
  for(const b of copy.pages[0].blocks){
    assert.equal(!!b.linkStyle,b.kind==='contact');
    assert.equal(!!b.copyStyle,['intro','contact'].includes(b.kind));
  }
  assert.deepEqual(copy.sectionVariants[0].look.linkStyle,contact.linkStyle);
  assert.deepEqual(copy.sectionVariants[0].look.copyStyle,contact.copyStyle);
  assert.equal(contact.copyStyle.base.hover,undefined);
  const html=render(copy);
  assert.ok(html.includes('#content>#contact>div>a:focus-visible{outline:3px solid #101820'));
  assert.ok(html.includes('#content>#intro>.copy>p{'));
  assert.ok(!html.includes('red;display:none'));
});

test('Üst yazı ve görsel biçimleri kapakla sınırlıdır, ekran aralıkları bağımsızdır',()=>{
  const p=fresh(7);
  for(const b of p.pages[0].blocks){
    b.visualStyle={base:{brightness:105,grayscale:20,opacity:90,color:'#112233',background:'#ffffff',radius:24},phone:{radius:8,grayscale:0,opacity:-1}};
    b.tagStyle={base:{title:14,tracking:2,opacity:90,hover:'lift'}};
  }
  const copy=verifyProject(p);
  const intro=copy.pages[0].blocks.find(b=>b.kind==='intro');
  assert.deepEqual(JSON.parse(JSON.stringify(intro.visualStyle)),{base:{radius:24,brightness:105,grayscale:20,opacity:90},phone:{radius:8,grayscale:0}});
  assert.deepEqual(JSON.parse(JSON.stringify(intro.tagStyle)),{base:{title:14,tracking:2}});
  for(const b of copy.pages[0].blocks)if(b!==intro)assert.ok(!b.tagStyle&&!b.visualStyle);
  const html=render(copy);
  assert.ok(html.includes('#content>#intro>.visual{'));
  assert.ok(html.includes('#content>#intro>.copy>small{'));
  assert.ok(html.includes('--photo-gray:0%'));
});

test('Pencere ve çekmece betiği yalnızca görünür kartlı çıktılara katılır',()=>{
  const p=fresh(7);
  assert.ok(!siteEntries(p).has('panels.js'));
  const modal=block('modal'),drawer=block('drawer');
  p.pages[0].blocks.splice(1,0,modal,drawer);
  assert.ok(render(verifyProject(p)).includes('mountPanels'));
  const entries=siteEntries(p);
  assert.ok(entries.has('panels.js'));
  assert.equal(entries.get('index.html').split('src="panels.js"').length,2);
  for(const card of [...modal.rows,...drawer.rows])card.hidden=true;
  assert.ok(!siteEntries(p).has('panels.js'));
  assert.ok(!render(p).includes('Tornada ilk gün'));
});

test('Geniş menü açık tercih gerektirir ve diğer sayfalardaki bölüm hedeflerini taşır',()=>{
  const p=fresh(7);
  p.pages.push(newPage('Çizimler','features'));
  p.pages[1].blocks[1].title='Soru & yanıt <kaynak>';
  assert.equal(verifyProject({...p,megaMenu:'true'}).megaMenu,undefined);
  assert.equal(verifyProject({...p,menuLimit:600,megaMenu:true}).megaMenu,undefined);
  const q=verifyProject({...p,megaMenu:true});
  assert.equal(q.megaMenu,true);
  const entries=siteEntries(q);
  assert.match(entries.get('index.html'),/class="jump-menu mega-menu"/);
  assert.match(entries.get('index.html'),/Soru &amp; yanıt &lt;kaynak&gt;/);
  assert.doesNotMatch(render(q,0,true),/Soru &amp; yanıt/);
  assert.match(entries.get('experience.js'),/menu-column/);
});

test('Bülten betiği yalnız görünür formda yer alır ve statik sitede sunucuya bağlı değildir',()=>{
  const p=fresh(7),news=block('newsletter');
  assert.ok(!siteEntries(p).has('newsletter.js'));
  p.pages[0].blocks.push(news);
  const entries=siteEntries(p);
  assert.ok(entries.has('newsletter.js'));
  assert.ok(render(p).includes('mountNewsletters'));
  assert.ok(!entries.get('index.html').includes('data-server="true"'));
  news.rows[0].hidden=true;
  assert.ok(!siteEntries(p).has('newsletter.js'));
});

test('Etkileşim betiği sadece gereken modülleri ve çok sayfada ortak bağımlılıkları içerir',()=>{
  const project=fresh(0);
  const size=key=>siteEntries({...project,effects:{[key]:true}}).get('experience.js')||'';
  for(const key of ['cursor','gradient','quick'])assert.equal(size(key),'');
  assert.match(size('theme'),/function mountTheme/);
  assert.doesNotMatch(render({...project,effects:{theme:true}}),/@keyframes aurora|\.product-dialog\{width:/);
  // Cihaz tercihi, kalıcı seçim ve erişilebilir düğme dahil.
  assert.ok(Buffer.byteLength(size('theme'))<2048);
  assert.doesNotMatch(size('theme'),/mountStore|mountMotion|mountGallery|mountNavigation/);
  assert.doesNotMatch(size('menu'),/mountStore|mountMotion|mountGallery/);
  assert.doesNotMatch(size('motion'),/mountStore|mountNavigation|mountTheme/);
  assert.doesNotMatch(render({...project,effects:{gradient:true}}),/<script src="experience.js"|function mountExperience/);
  const shop=fresh(7).pages[0];
  shop.name='Butik';shop.slug='butik';
  project.pages.push(shop);
  project.effects={quick:true,theme:true};
  const files=siteEntries(project);
  assert.match(files.get('experience.js'),/function mountStore/);
  assert.match(files.get('experience.js'),/function mountTheme/);
  assert.doesNotMatch(render(project,0),/function mountStore/);
  assert.match(render(project,1),/function mountStore/);
});

test('Düğme durumlarında yalnız geçerli renkler aktarılır ve düşük kontrast aralığa göre bildirilir',()=>{
  const p=fresh(7);
  const intro=p.pages[0].blocks.find(b=>b.kind==='intro');
  intro.actionStyle={base:{background:'#102020',color:'#ffffff',focusColor:'#FfFfFf',hoverBackground:'url(x)',focusBackground:['#ffffff']},
    phone:{hoverBackground:'#fafafa',hoverColor:'#ffffff',focusBackground:'#eeeeee'}};
  const copy=verifyProject(p);
  const {base}=copy.pages[0].blocks.find(b=>b.kind==='intro').actionStyle;
  assert.equal(base.focusColor,'#FfFfFf');
  assert.equal(base.hoverBackground,undefined);
  assert.equal(base.focusBackground,undefined);
  const warnings=audit(copy);
  assert.ok(warnings.some(v=>v.includes('Telefon · Üzerine gelince · Yazı ve zemin kontrastı düşük')));
  assert.ok(warnings.some(v=>v.includes('Telefon · Klavye odağı · Yazı ve zemin kontrastı düşük')));
  assert.ok(!warnings.some(v=>v.includes('Ortak · Klavye odağı')));
  const html=render(copy);
  assert.ok(html.includes('.action:hover:not(:focus-visible){color:#ffffff;background:#fafafa}'));
  assert.ok(!html.includes('url(x)'));
});

test('Dışa aktarılan stil yalnız seçili kapak düzeninin ana kurallarını içerir',()=>{
  const {layouts}=runInNewContext(source+'\n;({layouts})',{URL,TextEncoder,Blob,atob,structuredClone});
  const marks=['.wide header,.wide #intro','.cinema{background:', '.catalog{background:',
    '.canvas{background:', '.studio{--r:0', '.table{background:', '.shelf{background:'];
  const selected=[0,-1,-1,-1,1,2,3,4,5,6];
  for(const [i,layout] of layouts.entries()){
    const p=verifyProject({...fresh(7),layout});
    for(const html of [render(p,0,true),siteEntries(p).get('index.html')]){
      for(const [key,style] of marks.entries())assert.equal(html.includes(style),key===selected[i],layout+' '+style);
    }
  }
  for(const [composition,mode] of [['atelier','shelf'],['feast','table']]){
    const html=render({...fresh(7),layout:'Sinema',composition});
    assert.ok(html.includes('.'+mode+'{background:'));
    assert.ok(!html.includes('.cinema{background:'));
  }
});

test('Alt öğe biçimleri yalnız ilgili bölümde geçerli, önizleme ve yayın aynı eşikleri kullanır',()=>{
  const p=fresh(0);
  const controls=['tabs','modal','drawer','newsletter','features'].map(kind=>block(kind));
  for(const b of controls)for(const key of ['entryStyle','activeTabStyle','controlStyle'])
    b[key]={base:{color:'#555555',background:'#555555',title:19,selector:'gecersizSecici'},
      tablet:{title:17},phone:{title:16,focusBackground:'gizliRenk'}};
  p.siteBreaks={phone:580,tablet:970};
  p.contact='ders@example.test';
  p.pages[0].blocks.splice(1,1,...controls);
  const clean=verifyProject(p);
  const [tabs,modal,drawer,newsletter,features]=clean.pages[0].blocks.slice(1);
  assert.ok(tabs.activeTabStyle&&tabs.controlStyle&&!tabs.entryStyle);
  assert.ok(modal.controlStyle&&drawer.controlStyle&&!drawer.activeTabStyle&&!modal.entryStyle);
  assert.ok(newsletter.entryStyle&&newsletter.controlStyle&&!newsletter.activeTabStyle);
  assert.ok(!features.entryStyle&&!features.activeTabStyle&&!features.controlStyle);
  assert.doesNotMatch(JSON.stringify(clean),/gecersizSecici|gizliRenk/);
  assert.ok(audit(clean).some(w=>w.includes('Seçili sekme')&&w.includes('kontrast')));
  for(const html of [render(clean,0,false,'preview'),siteEntries(clean).get('index.html')]){
    assert.ok(html.includes('#part-4 .bulletin button[type=submit]'));
    assert.ok(html.includes('max-width:580px'));
    assert.ok(!html.includes('#part-5 .read-more'));
  }
});
test('Logo ve sekme simgesi bağımsız doğrulanır ve paketlenir',()=>{
  const p=fresh(0);
  p.logo='data:image/png;base64,YQ==';
  p.favicon='data:image/png;base64,Yg==';
  p.mark={symbol:98,ink:'red',pixels:'x'};
  const q=verifyProject(p);
  assert.equal(q.mark.symbol,0);
  assert.equal(q.mark.pixels,'0'.repeat(64));
  assert.ok(render(q).includes('<link rel="icon" href="'+p.favicon+'">'));
  const files=siteEntries(q);
  const path=files.get('index.html').match(/<link rel="icon" href="([^"]+)"/)[1];
  assert.equal(files.get(path)[0],98);
  assert.throws(()=>verifyProject({...p,favicon:'https://example.com/favicon.png'}));
});
test('WhatsApp yalnız geçerli numarayla eklenir, eski ve yeni randevu adresleri korunur',()=>{
  const p=fresh(0);
  p.phone='+90 212 000 00 00';
  p.bookingLink='https://example.org/randevu';
  for(const whatsapp of ['0555 111 22 33','+90 (555) 111-22-33','00905551112233']){
    const copy=verifyProject(JSON.parse(JSON.stringify({...p,whatsapp})));
    const html=siteEntries(copy).get('index.html');
    assert.match(html,/href="https:\/\/wa\.me\/905551112233">WhatsApp/);
    assert.ok(html.includes('href="https://example.org/randevu"'));
    assert.ok(html.includes('href="tel:+902120000000"'));
  }
  for(const whatsapp of ['123','+9a05551112233','0905551112233','+905551112233?text=x','1234567890123456']){
    const copy={...p,whatsapp};
    assert.ok(!render(copy).includes('wa.me/'));
    assert.ok(audit(copy).some(s=>s.includes('WhatsApp')));
  }
  const old=verifyProject({...p,bookingLink:'https://wa.me/905551112233'});
  assert.equal(old.bookingLink,'https://wa.me/905551112233');
  assert.equal(render({...old,whatsapp:'05551112233'}).split('href="https://wa.me/905551112233"').length,2);
});
test('Kapak dilleri alan bazında korunur ve yalnız tanınan kodlar dışa aktarılır',()=>{
  const p=fresh(1);
  const first=p.pages[0];
  const original=render(p);
  first.copyLanguages={title:'tr',description:'xx',cta:'fr" onclick="foo',extra:'en'};
  assert.equal(render(p),original);
  assert.equal(verifyProject(p).pages[0].copyLanguages,undefined);
  Object.assign(first,{title:'Bonjour',description:'مرحبا',cta:'Go',copyLanguages:{title:'fr',description:'ar',cta:'en'}});
  const restored=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual({...restored.pages[0].copyLanguages},first.copyLanguages);
  for(const html of [render(restored,0,true),siteEntries(restored).get('index.html')]){
    assert.match(html,/<html lang="tr">/);
    assert.match(html,/<h1 lang="fr" dir="auto">Bonjour<\/h1><p lang="ar" dir="auto">مرحبا<\/p>/);
    assert.match(html,/<a class="action" [^>]*lang="en" dir="auto">Go /);
  }
});

test('Yerel yazılar HTML içine gömülür, ZIP ve kaynak paketinde doğru dizinden okunur',()=>{
  const api=runInNewContext(['photos','typefaces'].map(f=>readFileSync(f+'.js','utf8')).join('\n')+
    '\n'+source+'\n;({photoProject,sourceEntries,siteEntries,render})',{URL,TextEncoder,Blob,atob,structuredClone});
  for(const key of ['negative','still','kitchen']){
    const sample=api.photoProject(key),html=api.render(sample);
    assert.equal(html.match(/data:font\/woff2/g).length,2);
    assert.match(html,/SIL OPEN FONT LICENSE/i);
    assert.doesNotMatch(html,/url\(\.\/files/);
    for(const files of [api.siteEntries(sample),api.sourceEntries(sample)]){
      const path=key==='still'?'css/sora.css':'css/fraunces.css';
      assert.ok(files.get('index.html').includes('href="'+path+'"'));
      assert.equal(files.get(path).match(/data:font\/woff2/g).length,2);
      assert.doesNotMatch(files.get('index.html'),/data:font/);
    }
    const hosted=api.siteEntries(sample,[]);
    const fonts=[...hosted.keys()].filter(k=>k.endsWith('.woff2'));
    assert.equal(fonts.length,2);
    for(const font of fonts){
      const page=hosted.get('index.html');
      assert.ok(page.includes('url('+font+')'));
      const hint=`<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin>`;
      assert.equal(page.split(hint).length,2);
      assert.ok(page.indexOf(hint)<page.indexOf('<style>'));
    }
  }
});

test('Sektör motoru 24 başlangıçta üç ayrı çizim üretir, kilitli seçimleri ve eski belgeleri korur',()=>{
  const {sectorArt,briefs,arts,seededDirections}=runInNewContext(source+
    '\n;({sectorArt,briefs,arts,seededDirections})',{URL,TextEncoder,Blob,atob,structuredClone});
  for(const [i,[name]] of briefs.entries()){
    const p=verifyProject(generate({sector:i,multi:false,density:'modern'}));
    assert.equal(p.visualVersion,1);
    assert.equal(p.art,sectorArt[name][0]);
    assert.ok(sectorArt[name].every(key=>Object.hasOwn(arts,key)),name);
    const options=seededDirections(p,'ilk');
    assert.equal(new Set(options.map(v=>v.art)).size,3,name);
    for(const v of options){
      assert.ok(sectorArt[name].includes(v.art));
      assert.match(render(v),/--cover-ink:/);
    }
    p.designLocks=['art','color','font'];
    for(const v of seededDirections(p,'kilit')){
      assert.equal(v.color,p.color);
      assert.equal(v.art,p.art);
      assert.equal(v.font,p.font);
    }
    delete p.visualVersion;
    assert.doesNotMatch(render(verifyProject(p)),/--cover-ink:/);
    assert.equal(verifyProject({...p,visualVersion:'1'}).visualVersion,undefined);
  }
});

test('Sihirbaz tüm sektörlerde içerikli seçki sunar ve görsel seçimini korur',()=>{
  const api=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+
    '\n;({generate,verifyProject,briefs,render,photoSets,siteEntries})',{URL,TextEncoder,Blob,atob,structuredClone});
  const covers=new Set();
  for(const [sector,[name]] of api.briefs.entries()){
    const p=api.verifyProject(JSON.parse(JSON.stringify(api.generate({sector,density:'modern'}))));
    const [home,detail]=p.pages;
    const section=home.blocks[1];
    assert.equal(p.editorial,1);
    assert.ok(['story','timeline','faq'].includes(home.blocks[2].kind));
    assert.equal(api.generate({sector,extended:false}).pages[0].blocks.length,3);
    assert.equal(api.generate({sector,multi:false}).pages.length,1);
    assert.ok(section.rows.length>=2,name);
    assert.equal(section.rows[0].title,detail.blocks[1].rows[0].title);
    assert.notEqual(section.kind,'shop');
    assert.ok(!covers.has(home.image||p.art),name);
    covers.add(home.image||p.art);
    assert.ok(home.image?home.alt.trim():p.art);
    const html=api.render(p);
    assert.ok(html.includes(home.blocks.at(-1).title));
    assert.ok(!html.includes('photoSets'));
    const art=api.generate({sector,samples:'art'}).pages[0];
    assert.equal(art.image,'');
    assert.ok(art.blocks[1].rows.every(r=>!r.image));
  }
  const mine=api.photoSets.torna[1];
  const p=api.generate({sector:15,cover:mine,alt:'Kendi çekimim'});
  assert.equal(api.generate({sector:15,density:'modern'}).pages[0].coverFormat,'portrait');
  assert.notEqual(api.generate({sector:15,density:'modern',cover:mine}).pages[0].coverFormat,'portrait');
  assert.equal(p.pages[0].image,mine);
  assert.equal(p.pages[0].alt,'Kendi çekimim');
  p.pages[0].blocks.at(-1).title='<form> & görüşme';
  assert.match(api.render(p),/&lt;form&gt; &amp; görüşme/);
  const files=api.siteEntries(p);
  assert.equal([...files.keys()].filter(k=>k.startsWith('assets/image-')).length,6);
  const [,boat]=files.get('index.html').match(/srcset="(assets[^"]+)"><img loading="lazy"/);
  assert.equal(Buffer.from(files.get(boat)).toString('base64'),api.photoSets.smallCovers.boat.split(',')[1]);
});

test('Koyu kapakta kısa beyaz düğme rengi siyah yazı alır',()=>{
  const {ink}=runInNewContext(source+'\n;({ink})',{URL,TextEncoder,Blob,atob,structuredClone});
  for(const code of ['fff','000','abc','124']){
    assert.equal(ink('#'+code),ink('#'+code.replace(/./g,'$&$&')));
  }
  const p=generate({sector:3,density:'modern'});
  assert.match(render(p),/#intro \.action\{background:#fff;color:#000;/);
});

test('Sihirbaz ve üç sektör seçeneği 96 ayrı kapak kullanır',()=>{
  const api=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+'\n'+readFileSync('assistant.js','utf8')+'\n;({generate,briefs,assistantBase})',{URL,TextEncoder,Blob,atob,structuredClone});
  const seen=new Set();
  api.briefs.forEach((_,sector)=>{
    const projects=[api.generate({sector,density:'modern'}),...[0,1,2].map(i=>api.assistantBase(sector,i))];
    for(const project of projects){
      const page=project.pages[0];
      const key=page.image||project.art;
      if(page.image)assert.ok(page.alt?.trim(),project.brand);
      assert.ok(key&&!seen.has(key),project.brand);
      seen.add(key);
    }
  });
  assert.equal(seen.size,96);
});

test('Üst çubuk ve ziyaretçi tercihi proje ile taşınır, geçersiz renk CSS içine girmez',()=>{
  const p={...fresh(0),headerTone:'custom',headerColor:'#123456',visitorMode:'system',effects:{theme:true}};
  const saved=verifyProject(JSON.parse(JSON.stringify(p)));
  assert.match(render(saved),/body#top>header\{background:#123456;color:#fff/);
  assert.match(render(saved),/data-start="system"/);
  const bad=verifyProject({...p,headerTone:'x',visitorMode:'x',headerColor:'red}body{display:none'});
  assert.equal(bad.headerTone,'auto');
  assert.equal(bad.visitorMode,'design');
  assert.equal(bad.headerColor,'#14181e');
  assert.doesNotMatch(render({...saved,effects:{theme:false}}),/data-start="system"|mountTheme/);
});

test('Logo zemini ve iki görünümün renkleri doğrulanır, görsel yoksa marka görünür',()=>{
  const p=fresh(0);
  const saved=verifyProject({...p,logoOnly:true,logoSurface:'custom',logoColor:'#ffccee',logoSize:'wide',
    dayColor:'#fafafa',nightColor:'#131323',effects:{theme:true}});
  assert.doesNotMatch(render(saved),/class="brand-label"/);
  saved.logo='data:image/png;base64,YQ==';
  const html=render(verifyProject(JSON.parse(JSON.stringify(saved))));
  assert.match(html,/class="brand-label"/);
  assert.match(html,/background:#ffccee;padding:5px/);
  assert.match(html,/--paper:#131323/);
  assert.match(html,/--paper:#fafafa/);
  const bad=verifyProject({...saved,logoOnly:'true',logoSurface:'unknown',logoColor:'red;',logoSize:'100%',
    dayColor:['#123456'],nightColor:'url(test)'});
  assert.equal(bad.logoOnly,false);
  assert.equal(bad.logoSurface,'none');
  assert.equal(bad.logoSize,'normal');
  assert.equal(bad.logoColor,'#ffffff');
  assert.equal(bad.dayColor,'#ffffff');
  assert.equal(bad.nightColor,'#12161c');
});

test('24 sektörde iç sayfalar ve seçilen arayüz renkleri proje sınırlarını korur',()=>{
  const api=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+
    '\n;({generate,verifyProject,briefs,render,seededDirections,variantSettings,applyFavoriteStyle})',{URL,TextEncoder,Blob,atob,structuredClone});
  for(const [sector,[name]] of api.briefs.entries()){
    const p=api.verifyProject(api.generate({sector,density:'modern'}));
    const [home,...others]=p.pages;
    for(const page of others){
      assert.equal(page.coverFormat,'band',name);
      assert.notEqual(page.description,home.description,name);
      assert.ok(page.blocks[1].rows.length>=2,name);
      assert.doesNotMatch(JSON.stringify(page.blocks[1]),/Pakete dahil olan hizmetleri ekle|İletişim bölümünden bize yazabilirsin/);
    }
    if(home.image){
      const variants=api.seededDirections(p,'90');
      assert.equal(new Set(variants.map(v=>v.pages[0].coverFormat)).size,3);
      for(const v of variants){
        const applied=api.applyFavoriteStyle(p,api.variantSettings.get(v));
        assert.equal(applied.pages[0].coverFormat,v.pages[0].coverFormat);
        assert.equal(applied.pages[1].coverFormat,'band');
      }
      p.designLocks=['cover'];
      assert.ok(api.seededDirections(p,'91').every(v=>v.pages[0].coverFormat===home.coverFormat));
    }
    Object.assign(others[0],{headerColor:'#452366',visitorMode:'night',nightColor:'#18342c'});
    Object.assign(others[1],{coverFormat:'bad',headerColor:'url(a)',visitorMode:'html',nightColor:'red'});
    const q=api.verifyProject(JSON.parse(JSON.stringify(p)));
    assert.ok(api.render(q,1).includes('background:#452366'));
    assert.ok(!api.render(q).includes('background:#452366'));
    for(const field of ['coverFormat','headerColor','visitorMode','nightColor'])assert.equal(q.pages[2][field],undefined);
  }
});

test('Yüksek çözünürlüklü örneklerin küçük sürümü pakete girer, proje ve kişisel kapaklar korunur',()=>{
  const api=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+'\n;({generate,stayProject,siteEntries,render})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  for(const p of [...[1,3,4,7,8,9,12,13,14,15,19,20,23].map(sector=>api.generate({sector})),api.stayProject('summit')]){
    const q=p.pages[0],old=q.mobileImage;
    const files=api.siteEntries(p);
    const html=files.get('index.html');
    const [,small,large]=html.match(/srcset="(assets\/[^"]+)"><img src="(assets\/[^"]+)"/);
    assert.ok(files.get(small).length<files.get(large).length/2);
    assert.equal(q.mobileImage,old);
    assert.ok(!api.render(p).includes('srcset='));
    q.mobileImage='data:image/png;base64,YQ==';
    const custom=api.siteEntries(p);
    assert.ok(!custom.has(small));
    assert.ok(custom.get('index.html').includes('srcset="assets/image-'));
  }
});

test('Küçük kapak kopyaları kartlarda da kullanılır ve projeye yazılmaz',()=>{
  const api=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+'\n;({generate,photoSets,siteEntries})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  const p=api.generate({sector:5,multi:true});
  const row=p.pages[0].blocks.flatMap(b=>b.rows||[]).find(r=>r.image===api.photoSets.editorial.lounge);
  const old=row.mobileImage;
  const mobile=project=>{
    const files=api.siteEntries(project);
    const [,path]=files.get('index.html').match(/srcset="(assets\/[^"]+)"><img loading="lazy"/);
    return Buffer.from(files.get(path)).toString('base64');
  };
  assert.equal(mobile(p),api.photoSets.smallCovers.lounge.split(',')[1]);
  assert.equal(row.mobileImage,old);
  row.mobileImage=api.photoSets.smallCovers.brunch;
  assert.equal(mobile(p),row.mobileImage.split(',')[1]);
});

test('Sihirbazın bağlı ana sayfasında takvim ve fiyatlar tek kaynaktan yayımlanır',()=>{
  const p=verifyProject(generate({sector:11,homeLink:'both'}));
  const [home,schedule,prices]=p.pages;
  assert.equal(home.blocks[1].recordSource,schedule.blocks[1].layerId);
  assert.equal(home.blocks[2].recordSource,prices.blocks[1].layerId);
  schedule.blocks[1].rows[0].tag='Pazar 16.30';
  prices.blocks[1].rows[0].tag='1729 ₺';
  const saved=verifyProject(JSON.parse(JSON.stringify(p)));
  const html=siteEntries(saved).get('index.html');
  assert.match(html,/Pazar 16.30/);
  assert.match(html,/1729 ₺/);
  for(const sector of [4,7,17])assert.equal(generate({sector,homeLink:'primary'}).pages[0].blocks[1].recordSource,undefined);
  for(const sector of [0,1,2,6,9,11,15,20]){
    const source=verifyProject(generate({sector,homeLink:'primary'}));
    assert.equal(source.pages[0].blocks[1].recordSource,source.pages[1].blocks[1].layerId);
    assert.equal(source.pages[0].blocks[1].rows.length,0);
    assert.equal(generate({sector}).pages[0].blocks[1].recordSource,undefined);
  }
});

test('Sektör kapakları mobil pakete daha küçük WebP kopyasıyla girer',()=>{
  const api=runInNewContext(readFileSync('photos.js','utf8')+'\n'+source+'\n;({generate,photoSets,siteEntries})',
    {URL,TextEncoder,Blob,atob,structuredClone});
  for(const [sector,name] of [[10,'hair'],[11,'sprint'],[16,'clinic'],[17,'library'],[18,'coupe']]){
    const project=api.generate({sector,multi:false,density:'modern'});
    const cover=api.photoSets.editorial[name],small=api.photoSets.smallCovers[name];
    const bytes=data=>Buffer.from(data.split(',')[1],'base64');
    assert.equal(project.pages[0].image===cover,true,name);
    assert.ok(bytes(cover).readUInt16LE(26)>=760,name);
    assert.ok(bytes(small).length<bytes(cover).length,name);
    const files=api.siteEntries(project);
    const mobile=[...files].find(([k,v])=>k.endsWith('.webp')&&Buffer.from(v).equals(bytes(small)));
    assert.ok(mobile,name);
    assert.ok(files.get('index.html').includes('srcset="'+mobile[0]+'"'),name);
  }
});

test('Seçenekleri Türkçe tekilleştir, proje genelinde kodları koru ve fazla kombinasyonu engelle',()=>{
  const plan=runInNewContext(source+'\n;planProductVariants',{URL,TextEncoder,Blob,atob,structuredClone});
  const row={sku:'kupa',shade:'İnci',size:'M'},block={kind:'shop',rows:[row]};
  const project={pages:[{blocks:[block]},{blocks:[{kind:'shop',rows:[{sku:'KUPA-v1'}]}]}]};
  const result=plan(project,block,0,'İnci,inci, Kum','S, M','4');
  assert.equal(result.options.length,3);
  assert.equal(result.options[0].sku,'kupa-V2');
  assert.equal(result.options[2].stock,'4');
  assert.equal(row.variantGroup,undefined);
  assert.throws(()=>plan(project,block,0,'İnci','M','4'));
  assert.throws(()=>plan(project,block,0,'A','M','-1'));
  assert.throws(()=>plan(project,block,0,'A,B,C,D,E,F,G','1,2,3,4,5,6','1'));
});
