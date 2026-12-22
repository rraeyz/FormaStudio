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
function siteEntries(project){
  const p=verifyProject(project),entries=new Map(),assets=new Map(),files=fileNames(p);
  files.forEach((file,i)=>{
    let html=render(p,i,false,"file").replace(/(src|srcset)="(data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+=*))"/g,(_,attr,url,ext,data)=>{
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
    const page=p.pages[i],base=baseURL(p),asset=assets.get(page.image);
    if(assets.has(p.logo))html=html.replace('<link rel="icon" href="'+p.logo+'">','<link rel="icon" href="'+assets.get(p.logo)+'">');
    if(base&&asset){
      const url=esc(base+asset);
      html=html.replace('</head>',()=>`<meta property="og:image" content="${url}"><meta property="og:image:alt" content="${esc(page.alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${url}"></head>`);
    }
    if(html.includes('<script src="experience.js" defer>'))entries.set('experience.js','('+mountExperience.toString()+')(document);');
    entries.set(file,html);
  });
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
  for(const name of fileNames(p)){
    const html=entries.get(name).replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>{
      if(!styles.has(css)){
        const path='css/site-'+(styles.size+1)+'.css';
        styles.set(css,path);entries.set(path,css);
      }
      return '<link href="'+styles.get(css)+'" rel="stylesheet">';
    });
    entries.set(name,html.replace('<script src="experience.js" defer>','<script src="js/experience.js" defer>'));
  }
  if(entries.has('experience.js')){
    entries.set('js/experience.js',entries.get('experience.js'));entries.delete('experience.js');
  }
  if(!entries.has('404.html')){
    const href=esc(baseURL(p)||'/');
    entries.set('404.html',`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sayfa bulunamadı · ${esc(p.brand)}</title>
<style>body{display:grid;place-items:center;min-height:90vh;font:18px system-ui;background:#151823;color:white;padding:1rem;overflow-wrap:anywhere}main{max-width:36rem}a{display:inline-block;background:${p.color};color:${ink(p.color)};padding:1em;border-radius:8px}</style>
<main><p>${esc(p.brand)} · 404</p><h1>Bu sayfayı bulamadık.</h1><a href="${href}">Ana sayfaya dön</a></main></html>`);
  }
  return entries;
}
