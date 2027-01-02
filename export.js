// ZIP32, UTF-8 names and stored entries. No dependency or network needed.
const utf8=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for(let n=0;n<8;n++)i=(i>>>1)^((i&1)?0xedb88320:0);
  return i;
});
function crc32(data){
  let crc=-1;
  for(const byte of data)crc=(crc>>>8)^crcTable[(crc^byte)&255];
  return (crc^-1)>>>0;
}
function zip(entries){
  const files=[],directory=[];
  let offset=0,size=0;
  if(entries.size>65535)throw Error('ZIP dosya sayısı sınırı aşıldı.');
  for(const [path,value] of entries){
    const name=utf8.encode(path);
    const bytes=typeof value==='string'?utf8.encode(value):value;
    const crc=crc32(bytes);
    for(const central of [false,true]){
      const h=new DataView(new ArrayBuffer(central?46:30));
      const d=central?2:0;
      h.setUint32(0,central?0x02014b50:0x04034b50,true);
      if(central)h.setUint16(4,20,true);
      h.setUint16(4+d,20,true);
      h.setUint16(6+d,0x800,true);
      h.setUint16(12+d,33,true);
      h.setUint32(14+d,crc,true);
      h.setUint32(18+d,bytes.length,true);
      h.setUint32(22+d,bytes.length,true);
      h.setUint16(26+d,name.length,true);
      if(central){
        h.setUint32(42,offset,true);
        directory.push(h.buffer,name);
        size+=46+name.length;
      }else files.push(h.buffer,name,bytes);
    }
    offset+=30+name.length+bytes.length;
    if(offset+size>0xffffffff)throw Error('ZIP boyutu sınırı aşıldı.');
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,entries.size,true);
  end.setUint16(10,entries.size,true);
  end.setUint32(12,size,true);
  end.setUint32(16,offset,true);
  return new Blob([...files,...directory,end.buffer],{type:'application/zip'});
}
function articleDocument(p,{row:r,path,section,back,record=false,facts,recordId},asset){
  const {meta,content,tags}=record?{meta:'',content:recordText(r.recordBody),tags:''}:postDetails(r),base=baseURL(p),canonical=base?base+path:'';
  const title=r.title.trim()||section||(record?'Kayıt':'Yazı'),description=r.body.trim()||(record?r.recordBody:r.articleBody).slice(0,160);
  const schema={'@context':'https://schema.org','@type':record?'WebPage':'BlogPosting',...(record?{name:title}:{headline:title}),description,inLanguage:'tr',
    ...(canonical?{url:canonical}:{}),...(r.articleAuthor?{author:{'@type':'Person',name:r.articleAuthor}}:{}),
    ...(r.articleDate?{datePublished:r.articleDate}:{}),...(!record&&r.tag?{articleSection:r.tag}:{}),
    ...(r.articleTags?{keywords:r.articleTags}:{}),...(base&&asset?{image:base+asset}:{})};
  const font={mono:'monospace',sans:'Arial,sans-serif'}[p.font]||'Georgia,serif';
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${esc(p.brand)}</title><meta name="description" content="${esc(description)}">
<meta property="og:type" content="${record?'website':'article'}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
${canonical?`<link rel="canonical" href="${esc(canonical)}"><meta property="og:url" content="${esc(canonical)}">`:''}
${asset&&base?`<meta property="og:image" content="${esc(base+asset)}"><meta property="og:image:alt" content="${esc(r.alt)}">`:''}
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
<style>
*{box-sizing:border-box}body{margin:auto;padding:0 6vw;background:#faf9f6;color:#202127;font:17px/1.65 system-ui,sans-serif;overflow-wrap:anywhere}
header,footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:22px 0;border-bottom:1px solid #bbb}
a{color:inherit;text-underline-offset:4px}a:focus-visible{outline:3px solid currentColor;outline-offset:4px}
header a:first-child{font-weight:750;letter-spacing:-.04em;font-size:24px;text-decoration:none}
main{max-width:960px;margin:clamp(32px,7vw,110px) auto}article>div,article>p,h1{max-width:720px;margin:1.3em auto}
h1{font:normal clamp(38px,6.3vw,84px)/1.03 ${font};letter-spacing:-.045em;text-wrap:balance;margin:.32em auto}
article>p{font:clamp(18px,1.65vw,22px)/1.72 ${font}}article>p.lead{font:clamp(19px,1.9vw,24px)/1.52 system-ui;color:#45484c}
img{width:100%;display:block;margin:36px 0}.category{font-size:13px;letter-spacing:.14em;text-transform:uppercase;font-weight:650}
.category:before{content:'';display:inline-block;width:32px;height:6px;margin-right:12px;background:${p.color};vertical-align:middle}
.post-info,.post-tags,footer{font-size:14px}.post-tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:36px}.post-tags span{border:1px solid #bbb;padding:4px 12px}
footer{border-top:1px solid #bbb;border-bottom:none}
${recordId||facts?.length?`.record-fields{max-width:720px;margin:32px auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:20px}
.record-fields div{border-top:1px solid #8b8982;padding-top:10px;min-width:0}
.record-fields dt{font-size:14px;color:#56554f}.record-fields dd{margin:4px 0;font-size:21px;font-weight:600}`:''}
</style></head><body id="top"><header><a href="index.html">${esc(p.brand)}</a><a href="${back}">← ${esc(section||(record?'Koleksiyon':'Yazılar'))}</a></header>
<main><article><div class="category">${esc(r.tag||section)}</div><h1>${esc(title)}</h1>${meta}
${r.body?`<p class="lead">${esc(r.body)}</p>`:''}${asset?`<img src="${asset}" alt="${esc(r.alt)}">`:''}
${recordFacts(facts)}${content}${tags}</article></main><footer><a href="${back}">${record?'Listeye dön':'Yazılara dön'}</a><a href="#top">Yukarı ↑</a></footer></body></html>`;
}
// Tek HTML ve proje yedeği küçük kopyayı taşımaz. Paketlerde kullanıcı seçimi önceliklidir.
function packageMobileCover(page){
  if(page.mobileImage||!page.image||typeof photoSets==='undefined')return page.mobileImage||'';
  for(const [name,small] of Object.entries(photoSets.smallCovers||{})){
    if(page.image===photoSets.editorial[name])return small;
  }
  return '';
}
function siteEntries(project,posts,assets=new Map(),records){
  const fontFiles=new Map();
  const p=verifyProject(project),entries=new Map(),files=fileNames(p);
  for(const page of p.pages){
    page.mobileImage=packageMobileCover(page);
    for(const block of page.blocks)for(const row of block.rows||[]){
      const mobile=packageMobileCover(row);
      if(mobile)row.mobileImage=mobile;
    }
  }
  const articles=articleFiles(p,files,true);
  // Model verisini ZIP içinde sayfalar arasında paylaş. Yerel dosyalarda da
  // çalışması için doğrulanmış Base64 metnini ayrı bir klasik betikte tut.
  const models=new Map();
  articles.modelAsset=data=>{
    if(!models.has(data)){
      const stem='assets/model-'+crc32(utf8.encode(data)).toString(16).padStart(8,'0');
      let path=stem+'.js';
      for(let n=2;entries.has(path);n++)path=stem+'-'+n+'.js';
      entries.set(path,'document.currentScript.modelData='+JSON.stringify(data)+';');
      models.set(data,path);
    }
    return models.get(data);
  };
  if(records){
    articles.recordKeys=new Map();
    for(const [i,page] of p.pages.entries())for(const [j,block] of page.blocks.entries()){
      if(!supportsRecordPage(block.kind)||block.recordSource)continue;
      const schema=recordSchema(block).filter(field=>field.visible);
      if(!schema.length)continue;
      for(const row of block.rows){
        if(row.hidden)continue;
        const id=row.layerId;
        articles.recordKeys.set(row,id);
        const detail=articles.get(row);
        if(detail)detail.recordId=id;
        const fields=schema.map(({id,label,type})=>({id,label,type,value:row.recordValues?.[id]||''}));
        records.push({id,back:files[i]+'#part-'+j,collection:block.layerId,kind:block.kind,detail:detail?.path,title:row.title,section:page.name+' / '+block.title,fields});
      }
    }
  }
  if(posts)for(const post of articles.values())if(!post.record)post.hosted=true;
  files.forEach((file,i)=>{
    let html=render(p,i,false,"file",articles).replace(/(src|srcset|<link rel="icon" href)="(data:image\/(png|jpeg|webp|avif);base64,([A-Za-z0-9+/]+=*))"/g,(_,attr,url,ext,data)=>{
      if(!assets.has(url)){
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
        const stem='assets/image-'+crc32(bytes).toString(16).padStart(8,'0');
        let path=stem+'.'+ext;
        for(let n=2;entries.has(path);n++)path=stem+'-'+n+'.'+ext;
        entries.set(path,bytes);
        assets.set(url,path);
      }
      return `${attr}="${assets.get(url)}"`;
    });
    const pageFonts=new Set();
    // file:// altında ayrı yazı dosyaları köken denetimine takılır.
    // Statik pakette ortak CSS yazıyı veri adresi olarak taşır.
    if(!posts&&typeof bundledType!=='undefined'){
      for(const [key,css] of Object.entries(bundledType)){
        if(!html.includes(css))continue;
        const path='css/'+key+'.css';
        entries.set(path,css);
        html=html.replace(css,'').replace('<style>','<link href="'+path+'" rel="stylesheet"><style>');
      }
    }else html=html.replace(/url\(data:font\/woff2;base64,([A-Za-z0-9+/]+=*)\)/g,(_,data)=>{
      if(!fontFiles.has(data)){
        const path='assets/type-'+fontFiles.size+'.woff2';
        entries.set(path,Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
        fontFiles.set(data,path);
      }
      pageFonts.add(fontFiles.get(data));
      return 'url('+fontFiles.get(data)+')';
    });
    if(pageFonts.size){
      const preload=[...pageFonts].map(path=>`<link rel="preload" href="${path}" as="font" type="font/woff2" crossorigin>`).join('');
      html=html.replace('<style>',preload+'<style>');
    }
    const page=p.pages[i],base=baseURL(p),asset=assets.get(page.image);

    if(base&&asset){
      const url=esc(base+asset);
      html=html.replace('</head>',()=>`<meta property="og:image" content="${url}"><meta property="og:image:alt" content="${esc(page.alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${url}"></head>`);
    }
    if(html.includes('<script src="product-loader.js" defer>')){
      entries.set('product-loader.js',productLoaderSource());
      entries.set('product-view.js',createProductView.toString());
    }
    if(html.includes('<script src="newsletter.js" defer>'))entries.set('newsletter.js','('+mountNewsletters.toString()+')(document);');
    if(html.includes('<script src="panels.js" defer>'))entries.set('panels.js','('+mountPanels.toString()+')(document);');
    if(html.includes('<script src="tabs.js" defer>'))entries.set('tabs.js','('+mountTabs.toString()+')(document);');
    if(!entries.has('experience.js')&&html.includes('<script src="experience.js" defer>')){
      entries.set('experience.js',experienceScript(experienceParts(experience(p),p.pages.flatMap(q=>q.blocks))));
    }
    entries.set(file,html);
  });
  for(const post of articles.values()){
    if(posts&&!post.record){
      const {path,back,section,row,facts}=post;
      const {title,body,tag,alt}=row;
      posts.push({path,back,section,facts,asset:assets.get(row.image),row:{title,body,tag,alt,...articleFields(row)}});
    }
    entries.set(post.path,articleDocument(p,post,assets.get(post.row.image)));
    files.push(post.path);
  }
  if(p.siteSearch){
    const args=posts?'null,'+publicSearchRows.toString():JSON.stringify(files.flatMap(path=>publicSearchRows(entries.get(path),path)));
    entries.set('site-search.js','('+mountSiteSearch.toString()+')(document,'+args+');');
  }
  const base=baseURL(p);
  if(base){
    entries.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${files.map((f,i)=>`<url><loc>${esc(base+(i?f:''))}</loc></url>`).join('\n')}
</urlset>`);
    entries.set('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');
  }
  return entries;
}

// Keep page-specific styles in separate files. Reuse identical CSS across pages.
function sourceEntries(project){
  const p=verifyProject(project),entries=siteEntries(p),styles=new Map();
  for(const name of [...entries.keys()].filter(key=>key.endsWith('.html'))){
    const html=entries.get(name).replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>{
      if(!styles.has(css)){
        const path='css/site-'+(styles.size+1)+'.css';
        styles.set(css,path);entries.set(path,css);
      }
      return '<link href="'+styles.get(css)+'" rel="stylesheet">';
    });
    entries.set(name,html.replace(/<script src="(site-search|experience|tabs|panels|newsletter|product-loader)\.js" defer>/g,'<script src="js/$1.js" defer>'));
  }
  for(const path of ['site-search.js','experience.js','tabs.js','panels.js','newsletter.js','product-loader.js','product-view.js'])if(entries.has(path)){
    entries.set('js/'+path,entries.get(path));entries.delete(path);
  }
  if(!entries.has('404.html')){
    const href=esc(baseURL(p)||'/');
    entries.set('404.html',`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sayfa bulunamadı · ${esc(p.brand)}</title>
<style>body{display:grid;place-items:center;min-height:90vh;font:18px system-ui;background:#151823;color:white;padding:1rem;overflow-wrap:anywhere}main{max-width:36rem}a{display:inline-block;background:${p.color};color:${ink(p.color)};padding:1em;border-radius:8px}</style>
<main><p>${esc(p.brand)} · 404</p><h1>Bu sayfayı bulamadık.</h1><a href="${href}">Ana sayfaya dön</a></main></html>`);
  }
  return entries;
}
