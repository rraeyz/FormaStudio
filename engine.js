const directionIcon='<svg width=".8em" height=".8em" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M3 3h10v10"/></svg>';
const modes=['wide','journal','grid','poster','cinema','catalog','canvas','studio','table','shelf'];
function cardRules(block,id,limits){
  let css='';
  block.rows.forEach((row,index)=>{
    if(row.hidden||!row.cardStyle)return;
    const selector='#'+id+' .rows>[data-row="'+index+'"]';
    css+=elementRules(selector,cleanCardStyle(row.cardStyle),row.cardBreaks||limits);
  });
  return css;
}
function elementRules(selector,styles,limits,section=false){
  const shadows={none:'none',soft:'0 6px 20px #14204a1c',deep:'0 12px 32px #14204a33',hard:'5px 5px 0 #14204a66'};
  const fonts={sans:'Arial,sans-serif',serif:'Georgia,serif',mono:'monospace'};
  const {phone,tablet}=cardBreaks(limits);
  let css='';
  const ranges={base:'',tablet:`(min-width:${phone+1}px) and (max-width:${tablet}px)`,phone:`(max-width:${phone}px)`};
  for(const [device,style] of Object.entries(styles)){
    const box=[],title=[],text=[],image=[];
    const visual=section==='visual';
    if(style.font){
      const family='font-family:'+fonts[style.font];
      box.push(family);title.push(family);text.push(family);
    }
    if(style.tracking!=null)title.push('letter-spacing:'+style.tracking+'px');
    if(style.rotation!=null)box.push('rotate:'+style.rotation+'deg');
    if(style.opacity!=null)box.push('opacity:'+style.opacity/100);
    if(style.brightness!=null)box.push('--photo-light:'+style.brightness+'%');
    if(style.grayscale!=null)box.push('--photo-gray:'+style.grayscale+'%');
    if(style.brightness!=null||style.grayscale!=null)
      (visual?box:image).push('filter:brightness(var(--photo-light,100%)) grayscale(var(--photo-gray,0%))');
    if(style.maxWidth!=null||style.placement)box.push('box-sizing:border-box','width:100%');
    if(style.minHeight!=null)box.push('min-height:'+style.minHeight+'px');
    if(style.maxWidth!=null)box.push('max-width:'+style.maxWidth+'%');
    if(style.placement)box.push('margin-inline:'+({start:'0 auto',center:'auto',end:'auto 0'})[style.placement]);
    if(style.titleLeading!=null)title.push('line-height:'+style.titleLeading/100);
    if(style.padding!=null)box.push('padding:'+style.padding+'px');
    if(style.radius!=null)box.push('border-radius:'+style.radius+'px');
    if(visual&&style.radius!=null)box.push('overflow:hidden');
    if(style.marginTop!=null)box.push('margin-top:'+style.marginTop+'px');
    if(style.marginBottom!=null)box.push('margin-bottom:'+style.marginBottom+'px');
    if(style.zIndex!=null)box.push('position:relative','z-index:'+style.zIndex);
    if(style.background)box.push('background:'+style.background);
    const effective={...styles.base,...style};
    const changedFill=style.fill||style.background||style.gradientEnd||style.gradientAngle!=null;
    if(changedFill&&effective.fill==='linear'&&effective.background&&effective.gradientEnd){
      box.push('background-image:linear-gradient('+(effective.gradientAngle??135)+'deg,'+effective.background+','+effective.gradientEnd+')');
    }else if(style.fill==='solid')box.push('background-image:none');
    if(style.color){box.push('color:'+style.color);text.push('opacity:1');}
    if(style.align)box.push('text-align:'+style.align);
    if(style.shadow)box.push('box-shadow:'+shadows[style.shadow]);
    if(style.border!=null)box.push('border-width:'+style.border+'px');
    if(style.borderStyle||style.border!=null)
      box.push('border-style:'+(style.borderStyle||styles.base?.borderStyle||'solid'));
    if(style.stroke)box.push('border-color:'+style.stroke);
    if(style.title)title.push('font-size:'+style.title+'px');
    if(style.weight)title.push('font-weight:'+style.weight);
    if(style.text)text.push('font-size:'+style.text+'px');
    if(style.leading)text.push('line-height:'+style.leading/100);
    const rule=(suffix,list)=>list.length?selector+suffix+'{'+list.join(';')+'}':'';
    const action=section==='action',copy=section==='copy';
    if(copy){
      box.push('overflow-wrap:anywhere');
      if(style.color)box.push('opacity:1');
    }
    if(action)box.push('max-width:100%','min-height:24px','overflow-wrap:anywhere');
    const heading=action||copy?'':section==='intro'?'>.copy>h1':section?'>h2':' :is(h3,summary,figcaption)';
    let rules=rule('',box)+rule(heading,title);
    if(!section&&style.background&&!effective.color){
      rules+=':where(body[data-scheme]) '+rule('',['color:'+ink(style.background)]);
    }
    if(copy&&selector.endsWith('>small'))rules+=rule('',['display:block'])+rule(':empty',['display:none']);
    if(visual&&style.radius!=null)rules+=rule('>*',['border-radius:inherit']);
    if(!copy&&!action&&!visual)rules+=rule(' :is(p,blockquote)',text)+rule(' img',image);
    if(section&&style.gap!=null)rules+=rule(['intro','contact'].includes(section)?'':'>.rows',['gap:'+style.gap+'px']);
    if(action){
      for(const [key,pseudo] of [['hover',':hover:not(:focus-visible)'],['focus',':focus-visible']]){
        const color=style[key+'Color'],background=style[key+'Background'],values=[];
        if(color)values.push('color:'+color);
        if(background)values.push('background:'+background);
        rules+=rule(pseudo,values);
      }
    }
    if(style.focusRing){
      const ring=style.focusRing==='contrast'
        ?['outline:3px solid #101820','outline-offset:2px','box-shadow:0 0 0 2px #fff']
        :['outline:3px '+style.focusRing+' currentColor','outline-offset:4px'];
      rules+=rule(action?':focus-visible':' :focus-visible',ring);
    }
    if(style.hover||style.transitionMs!=null&&effective.hover){
      const active=action?':hover:not(:focus-visible)':':is(:hover,:focus-within)';
      const lift=effective.hover==='lift';
      rules+=rule(active,['outline:'+(effective.hover==='outline'?'2px solid currentColor':'revert'),'outline-offset:3px']);
      rules+='@media(prefers-reduced-motion:no-preference){'+
        rule('',['transition:translate '+(effective.transitionMs??180)+'ms ease'])+
        rule(active,['translate:'+(lift?'0 -4px':'none')])+'}';
    }
    css+=ranges[device]?'@media'+ranges[device]+'{'+rules+'}':rules;
  }
  return css;
}
const rowGroupCSS=phone=>`
#content .module>.rows>.row-group{grid-column:1/-1;grid-row:auto}
#content .module .rows.row-group{margin:0;padding:0;gap:var(--gap);min-width:0;max-width:100%;overflow-wrap:anywhere}
#content .module .row-group>*{grid-column:auto;grid-row:auto;min-width:0}
#content .module .group-grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr))}
#content .module .group-flex{display:flex;flex-wrap:wrap;align-items:stretch}
#content .module .group-flex>*{flex:1 1 min(220px,100%)}
#content .module .row-group article{display:block}
#content .module .row-group article img{width:100%}
@media(max-width:${phone}px){
  #content .module .group-grid{grid-template-columns:1fr}
  #content .module .group-flex>*{flex-basis:100%}
}
`;
function postDetails(row){
  const {articleDate:date,articleAuthor:author,articleTags:tags,articleBody:body}=articleFields(row);
  const minutes=body?Math.ceil(body.trim().split(/\s+/).length/200):0;
  const info=[author?.trim()?esc(author.trim()):'',date?`<time datetime="${date}">${date.split('-').reverse().join('.')}</time>`:'',
    minutes?minutes+' dk okuma':''].filter(Boolean).join(' · ');
  const labels=[...new Set((tags||'').split(',').map(s=>s.trim()).filter(Boolean))];
  return {
    meta:info?`<div class="post-info">${info}</div>`:'',
    content:body?body.trim().split(/\r?\n\s*\n/).map(text=>'<p>'+esc(text).replace(/\r?\n/g,'<br>')+'</p>').join(''):'',
    tags:labels.length?'<div class="post-tags">'+labels.map(tag=>'<span>'+esc(tag)+'</span>').join('')+'</div>':''
  };
}
function publishedCard(row,path){
  const title=esc(row.title);
  return `<small>${esc(row.tag)}</small><h3>${title}</h3><p>${esc(row.body)}</p>${postDetails(row).meta}<a class="post-link" href="${path}" aria-label="Yazıyı oku · ${title}">Yazıyı oku →</a>`;
}
function recordText(body){
  return body.trim().split(/\r?\n\s*\n/).map(text=>'<p>'+esc(text).replace(/\r?\n/g,'<br>')+'</p>').join('');
}
function recordFacts(facts,recordId){
  if(recordId)return '<template data-facts="'+recordId+'"></template>'+recordFacts(facts);
  if(!facts?.length)return '';
  const entries=facts.map(({label,type,value})=>{
    const text=type==='date'?`<time datetime="${esc(value)}">${esc(value.split('-').reverse().join('.'))}</time>`:
      esc(type==='number'?value.replace('.',','):value);
    return `<div><dt>${esc(label)}</dt><dd>${text}</dd></div>`;
  }).join('');
  return `<dl class="record-fields">${entries}</dl>`;
}
function variantGroups(block){
  const groups=new Map(),seen=new Set();
  if(block.kind==='shop')for(const row of block.rows){
    if(row.hidden)continue;
    const key=variantGroup(row);
    if(!key)continue;
    if(seen.has(key)&&!groups.has(key))groups.set(key,groups.size+1);
    seen.add(key);
  }
  return groups;
}
function productDetailsHTML(values){
  const {sku,shade,size}=values;
  if(!values.specs&&!values.care&&!values.dispatch)return '';
  const list=[['Ürün kodu',sku],['Renk',shade],['Boyut',size],['Teknik özellikler',values.specs],
    ['Kullanım ve bakım',values.care],['Hazırlık ve teslimat',values.dispatch]];
  const rows=list.filter(([,v])=>v).map(([label,v])=>`<dt>${label}</dt><dd>${esc(v)}</dd>`).join('');
  return `<details class="product-info"><summary>Ürün ayrıntıları</summary><dl>${rows}</dl></details>`;
}
function renderBlock(b,id,p,articles,modelIds){
  const kind=b.kind,style=styling(b);
  const variants=variantGroups(b);
  const targets=kind==='shop'?relatedTargets(b.rows):new Map();
  const related=kind==='shop'?b.rows.map((row,i)=>row.hidden?[]:relatedCodes(row)
    .map(code=>targets.get(code)).filter(index=>index!==undefined&&index!==i)):[];
  const linked=new Set(related.flat());
  const anchor=i=>'related-'+id+'-'+i;
  const cards=b.rows.map((r,i)=>{
    if(r.hidden)return '';
    const {span,offset,link,action,illustration,mobileImage}=itemOptions(r);
    const direct=link?`<a class="direct" rel="noopener noreferrer" href="${esc(link)}">${esc(action||'Ayrıntılar')} ${directionIcon}</a>`:'';
    const tag=esc(r.tag),title=esc(kind==='shop'?productName(r):r.title),copy=esc(r.body);
    const fullPhoto=validImage(r.image)?`<img loading="lazy" src="${r.image}" alt="${esc(r.alt)}" style="object-position:${imageFocus(r.focus)}">`:'';
    const photo=fullPhoto&&mobileImage?
      `<picture style="display:contents"><source media="(max-width:${cardBreaks(r.cardBreaks||p.siteBreaks).phone}px)" srcset="${mobileImage}">${fullPhoto}</picture>`:fullPhoto;
    const fallbackArt=p.visualVersion===1?sectorArt[p.sector]:null;
    const graphic=illustration!=='auto'?illustration:kind==='shop'?p.art:
      fallbackArt?fallbackArt[(i+1)%fallbackArt.length]:Object.keys(arts)[i%3];
    const image=photo||(graphic!=='none'&&['portfolio','shop','team'].includes(kind)?
      `<div class="fallback">${artwork(graphic,p.color).replaceAll('id="',`id="${id}-${i}-`).replaceAll('url(#',`url(#${id}-${i}-`)}</div>`:'');
    const {category,subcategory,shade,size,badge,sku,frames}=itemOptions(r);
    let model='';
    if(kind==='shop'&&r.model3d){
      if(!modelIds.has(r.model3d))modelIds.set(r.model3d,'model-data-'+modelIds.size);
      model='<template data-model="'+modelIds.get(r.model3d)+'"></template>';
    }
    const spin=kind==='shop'&&frames.length?'<template data-spin>'+frames.map(src=>`<img src="${src}" alt="">`).join('')+'</template>':'';
    const group=variants.get(variantGroup(r));
    const destination=linked.has(i)?` id="${anchor(i)}" tabindex="-1"`:'';
    const attributes=kind==='shop'?`${destination} data-category="${esc(category.trim())}" data-subcategory="${esc(subcategory)}" data-shade="${esc(shade)}" data-size="${esc(size)}" data-product-key="${esc(sku)}" data-minor="${priceInKurus(r.tag)||0}"${group?' data-variant="'+group+'"':''}`:'';
    function recommendations(){
      if(!related[i]?.length)return '';
      const links=related[i].map(index=>{
        const row=b.rows[index];
        return `<a href="#${anchor(index)}">${esc([productName(row),row.tag].filter(Boolean).join(' · '))}</a>`;
      });
      return '<details class="related-products"><summary>Birlikte keşfet</summary>'+links.join('')+'</details>';
    }
    const details=recordFacts(publicFacts(b,r),articles?.recordKeys?.get(r));
    let more='';
    if(supportsRecordPage(kind)&&r.recordBody?.trim()){
      const file=articles?.get(r);
      more=file?`<a class="record-more" href="${file.path}" aria-label="Ayrıntıları incele · ${title}">Ayrıntıları incele →</a>`:
        `<details class="record-more"><summary>Ayrıntıları incele</summary>${recordText(r.recordBody)}</details>`;
    }
    const about=`<small>${tag}</small><h3>${title}</h3><p>${copy}</p>`;
    const order=validEmail(p.contact)?`<a class="more" href="mailto:${esc(p.contact)}?subject=${encodeURIComponent(productName(r).toWellFormed?.()??r.title)}">Bilgi al ${directionIcon}</a>`:'';
    const card=()=>{switch(kind){
      case 'newsletter':{
        const email=validEmail(p.contact)?esc(p.contact):'';
        const privacy=safeLink(p.privacy)?`<a href="${esc(p.privacy)}" rel="noopener noreferrer">Gizlilik bildirimi</a>`:p.privacyText?'<a href="#legal-info">Kişisel verilerin işlenmesi</a>':'';
        const fallback=email?`<a href="mailto:${email}">Bülten için e-posta gönder</a>`:'Bülten talepleri için işletmeyle iletişime geçin.';
        return `<article>${image}${about}
          <form class="bulletin" data-topic="${id}-${i}" data-email="${email}" method="post" aria-label="${title}" hidden>
          <label>E-posta adresi<input required type="email" autocomplete="email" name="email" maxlength="254"></label>
          <label>Talep<select name="choice"><option value="join">Bültene katıl</option><option value="leave">Bültenden ayrıl</option></select></label>
          <label class="permission"><input type="checkbox" required name="permission">Bu adrese bülten gönderilmesini istiyorum.</label>
          ${privacy}<button type="submit">E-posta taslağı hazırla</button>
          <output aria-live="polite"></output><a hidden>E-posta uygulamasında aç</a></form>
          <div class="bulletin-alt">${fallback}</div></article>`;
      }
      case 'courses':case 'faq':
        return `<details><summary><small>${tag}</small> ${title}</summary>${image}<p>${copy}</p></details>`;
      case 'menu':return `<article>${image}<div><h3>${title}</h3><p>${copy}</p>${details}${more}</div><b>${tag}</b></article>`;
      case 'quotes':return `<figure>${image}<blockquote>“${copy}”</blockquote><figcaption>${title} · ${tag}</figcaption></figure>`;
      case 'schedule':return `<article><strong>${tag}</strong><div>${image}<h3>${title}</h3><p>${copy}</p>${details}${more}</div></article>`;
      case 'articles':{
        const {meta,content,tags}=postDetails(r);
        const file=articles?.get(r);
        if(file){
          const card=publishedCard(r,file.path);
          const html=file.hosted?`<!--blog:${file.path}-->${card}<!--end-blog-->`:card;
          return `<article>${image}<div>${html}</div></article>`;
        }
        const more=content?`<details class="post-full"><summary>Yazıyı oku</summary>${content}${tags}</details>`:tags;
        return `<article>${image}<div>${about}${meta}${more}</div></article>`;
      }
      case 'story':return `<article>${image}<div>${about}${details}${more}</div></article>`;
      case 'prices':case 'shop':return `<article>${kind==='shop'&&badge?`<span class="product-label">${esc(badge)}</span>`:''}${image}<h3>${title}</h3><strong>${tag}</strong><p>${copy}</p>${kind==='shop'?productDetailsHTML({...productFields(r),sku,shade,size})+recommendations():''}${order}</article>`;
      default:return `<article>${image}${about}</article>`;
    }
    };
    const cls=style.tone==='line'?'lined':style.tone;
    const rendered=card().replace(/^<(article|figure|details)>/,(_,tagName)=>`<${tagName} class="${cls}" data-row="${i}"${attributes} data-sku="${id}-${i}" style="--x:${offset+1};--w:${span}">`)
      .replace(/<\/(article|figure|details)>$/,end=>(['menu','schedule','story'].includes(kind)?'':details+more)+direct+spin+model+end);
    const post=kind==='articles'&&articles?.get(r);
    return post?.hosted?`<!--entry:${post.path}-->${rendered}<!--end-entry-->`:rendered;
  });
  function groupMarkup(nodes){
    return nodes.map(node=>{
      if(node.row)return cards[node.index];
      const inner=groupMarkup(node.children);
      if(!inner)return '';
      const {mode,columns,gap}=node.layout;
      return `<div class="rows row-group group-${mode}" style="--cols:${columns};--gap:${gap}px">${inner}</div>`;
    }).join('');
  }
  const feed=kind==='articles'&&b.rows.some(row=>articles?.get(row)?.hosted)?`<!--feed:${id}-->`:'';
  const source=b.recordSource||b.layerId;
  const insert=articles?.recordKeys&&b.rows.some(row=>articles.recordKeys.has(row))?'<template data-collection="'+source+'"></template>':'';
  const body=(b.groups?.length?groupMarkup(layoutTree(b)):cards.join(''))+insert;
  return `<section id="${id}"${hasRecordSearch(b)?' data-record-search':''} class="module ${kind} ${style.placement} ${style.center?'center':''}" style="--pad:${style.spacing}vw;--align:${style.center?'center':'left'}"><h2>${esc(b.title)}</h2><div class="rows">${feed}${body}</div></section>`;
}
// Yalnız dışa aktarılan, ziyaretçinin okuyabildiği metinler. Proje nesnesi dizine girmez.
function publicSearchRows(html,path){
  const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
  const visible=main.replace(/<(template|script|style|form|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ');
  const text=value=>value.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
    .replace(/&(lt|gt|amp|quot|#39|#x27);/g,(_,code)=>({lt:'<',gt:'>',amp:'&',quot:'"','#39':"'",'#x27':"'"}[code]));
  const title=text(visible.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||'');
  const rows=[];
  for(const part of visible.split(/(?=<section\b)/i)){
    if(!part.trim())continue;
    const id=part.match(/^<section\b[^>]*\bid="([a-z0-9_-]+)"/i)?.[1];
    if(id==='requests')continue;
    const heading=text(part.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i)?.[1]||'');
    const copy=text(part);
    if(copy)rows.push([path+(id?'#'+id:''),[title,heading!==title?heading:''].filter(Boolean).join(' · ')||path||'Sayfa',copy]);
  }
  return rows;
}
function mountSiteSearch(doc,index,extract){
  const box=doc.querySelector('.site-search');
  if(!box)return;
  const form=box.querySelector('form'),input=form.querySelector('input'),status=box.querySelector('output'),list=box.querySelector('ol');
  const normalize=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ı','i');
  let task;
  box.hidden=false;
  box.addEventListener('toggle',()=>{
    if(box.open)input.focus();
    else task?.abort();
  });
  box.addEventListener('keydown',e=>{
    if(e.key==='Escape'){box.open=false;box.querySelector('summary').focus();}
  });
  list.addEventListener('click',e=>{if(e.target.closest('a'))box.open=false;});
  form.onsubmit=async e=>{
    e.preventDefault();
    task?.abort();
    const controller=task=new AbortController(),signal=controller.signal;
    const query=normalize(input.value.trim()).split(/\s+/);
    list.replaceChildren();
    if(!query[0]){status.textContent='Aranacak kelimeyi gir.';return;}
    status.textContent='Aranıyor…';
    let rows=index,incomplete=false;
    if(!rows){
      try{
        const get=async path=>{
          const res=await fetch(path,{credentials:'omit',redirect:'error',cache:'no-store',signal});
          if(!res.ok)throw Error();
          return res;
        };
        const paths=await (await get('/api/search-pages')).json();
        const chunks=[];
        let cursor=0;
        async function worker(){
          while(cursor<paths.length&&!signal.aborted){
            const pos=cursor++,path=paths[pos];
            if(!/^(?:sayfa\.)?[a-z0-9_-]+\.html$/i.test(path))continue;
            try{chunks[pos]=extract(await (await get('/'+path)).text(),path);}
            catch{incomplete=true;}
          }
        }
        await Promise.all([worker(),worker(),worker()]);
        rows=chunks.flat();
      }catch{incomplete=true;rows=[];}
    }
    if(signal.aborted)return;
    let count=0;
    for(const [href,label,copy] of rows){
      const hay=normalize(copy);
      if(!query.every(word=>hay.includes(word)))continue;
      if(++count>40)continue;
      const start=Math.max(0,hay.indexOf(query[0])-36);
      const item=doc.createElement('li'),a=doc.createElement('a'),note=doc.createElement('span');
      a.href=href||'#content';
      a.textContent=label;
      note.textContent=(start?'…':'')+copy.slice(start,start+155)+(copy.length>start+155?'…':'');
      item.append(a,note);list.append(item);
    }
    status.textContent=(count>40?count+' sonuçtan ilk 40 tanesi gösteriliyor.':count?count+' sonuç bulundu.':'Sonuç bulunamadı.')+
      (incomplete?' Bazı sayfalar okunamadı.':'');
  };
}
function legalText(p){
  const fields=[['privacyText','Kişisel verilerin işlenmesi'],['termsText','Kullanım koşulları'],['salesText','Satış ve iade koşulları']];
  const body=fields.filter(([k])=>p[k]?.trim()).map(([k,title])=>
    `<details><summary>${title}</summary><p>${esc(p[k])}</p></details>`).join('');
  return body?`<aside id="legal-info" aria-label="Yasal bilgiler" tabindex="-1">${body}</aside>`:'';
}
function render(project,index=0,standalone=false,runtime="inline",articles){
  const p=project.version?project:migrate(project);
  const sourcePage=p.pages[index];
  const q={...sourcePage,blocks:sourcePage.blocks.map(b=>resolveSection(p,b))},color=validColor(p.color)?p.color:'#ffb476';
  let mode=modes[layouts.indexOf(p.layout)];
  const name=esc(p.brand),title=esc(q.title),description=esc(q.description);
  const opts=experience(p),flags=opts.flags;
  const edition=['atelier','feast'].includes(opts.composition);
  const photo=['negative','still','kitchen'].includes(opts.composition);
  const portfolio=Object.hasOwn(portfolioCSS,opts.composition);
  if(portfolio)mode=({printbook:"canvas",fieldwork:"poster",travelogue:"journal"})[opts.composition];
  if(photo)mode=opts.composition;
  if(edition)mode=opts.composition==='atelier'?'shelf':'table';
  const styled=opts.style!=='auto',enabled=Object.keys(flags).filter(k=>flags[k]);
  const modelIds=new Map();
  const modelTemplate=([data,id])=>runtime==='file'&&articles?.modelAsset
    ?`<template id="${id}" data-file="${articles.modelAsset(data)}"></template>`
    :`<template id="${id}">${esc(data)}</template>`;
  const models=q.blocks.some(b=>b.kind==='shop'&&b.rows.some(r=>!r.hidden&&r.model3d));
  const viewer=!models||runtime==='off'||runtime==='preview'?'':runtime==='file'?'<script src="product-loader.js" defer></script>':
    '<script>'+productViewerSource()+'</script>';
  const newsletter=q.blocks.some(b=>b.kind==='newsletter'&&b.rows.some(r=>!r.hidden));
  const newsScript=!newsletter||runtime==='off'||runtime==='preview'?'':runtime==='file'?'<script src="newsletter.js" defer></script>':
    '<script type="module">('+mountNewsletters.toString()+')(document);</script>';
  const panels=q.blocks.some(b=>['modal','drawer'].includes(b.kind)&&b.rows.some(r=>!r.hidden));
  const panelScript=!panels||runtime==='off'||runtime==='preview'?'':runtime==='file'?'<script src="panels.js" defer></script>':
    '<script type="module">('+mountPanels.toString()+')(document);</script>';
  const tabs=q.blocks.some(b=>b.kind==='tabs'&&b.rows.filter(r=>!r.hidden).length>1);
  const tabScript=!tabs||runtime==='off'||runtime==='preview'?'':runtime==='file'?'<script src="tabs.js" defer></script>':
    '<script type="module">('+mountTabs.toString()+')(document);</script>';
  const parts=experienceParts(opts,q.blocks);
  const dynamic=parts.length>0,records=parts.includes(mountRecordSearch);
  const classes=[...(portfolio?[opts.composition]:[]),...(edition?['edition',opts.composition]:[]),...(styled?['styled','level-'+opts.density,'look-'+opts.style]:[]),...enabled.map(k=>'fx-'+k)];
  const badges=q.blocks.some(b=>b.kind==='shop'&&b.rows.some(r=>!r.hidden&&r.badge));
  const enhanced=edition||styled||dynamic||enabled.length||opts.notice||badges;
  const script=!dynamic||runtime==='off'||runtime==='preview'?'':runtime==='file'?'<script src="experience.js" defer></script>':
    '<script>'+experienceScript(parts)+'</script>';
  const end=opts.deadline+'+03:00';
  const clock=opts.deadline&&Number.isFinite(Date.parse(end))?`<time datetime="${esc(end)}"></time>`:'';
  const notice=opts.notice.trim()?`<div class="announcement">${esc(opts.notice)}${clock}</div>`:'';
  const meta=metadata(p,q);
  const cover=pageOptions(q);
  if(cover.headerColor){opts.headerTone='custom';opts.headerColor=cover.headerColor;}
  for(const key of ['dayColor','nightColor','visitorMode'])if(cover[key])opts[key]=cover[key];
  const band=cover.coverFormat==='band'&&!validImage(q.image)&&!opts.film;
  if(cover.coverFormat)classes.push('cover-'+cover.coverFormat);
  function speech(key){
    const lang=cover.copyLanguages?.[key];
    return lang?' lang="'+lang+'" dir="auto"':'';
  }
  const phone=validImage(cover.mobileImage)?`<source media="(max-width:680px)" srcset="${cover.mobileImage}">`:'';
  const visual=band?'':validImage(q.image)?
    `<picture style="--focus:${cover.focus};--phone:${cover.mobileFocus}">${phone}<img src="${q.image}" alt="${esc(q.alt)}" fetchpriority="high"></picture>`:artwork(p.art,color);
  const ids=q.blocks.map((b,i)=>['intro','contact'].includes(b.kind)?b.kind:'part-'+i);
  const first=ids.find(k=>k.startsWith('part-'))||(ids.includes('contact')?'contact':'');
  const files=fileNames(p),multi=!standalone&&files.length>1;
  const nav=multi?p.pages.map((page,i)=>`<a href="${files[i]}" ${index===i?'aria-current="page"':''}>${esc(page.name)}</a>`).join(''):
    q.blocks.map((b,i)=>ids[i].startsWith('part-')?`<a href="#${ids[i]}">${esc(b.title)}</a>`:'').join('');
  const canonical=baseURL(p)?baseURL(p)+(index?files[index]:''):'';
  const schema=canonical?JSON.stringify({'@context':'https://schema.org','@type':'WebPage',
    name:meta.title,description:meta.description,url:canonical,inLanguage:'tr',
    isPartOf:{'@type':'WebSite',url:baseURL(p),name:p.brand}}).replaceAll('<','\\u003c'):'';
  const favicon=validImage(p.favicon)?p.favicon:validImage(p.logo)?p.logo:'';
  const logo=validImage(p.logo)?`<img src="${p.logo}" alt="">`:'';
  const brandLabel=logo&&opts.logoOnly?`<span class="brand-label">${name}</span>`:name;
  const target=multi&&q.next?files[(index+1)%files.length]:first?'#'+first:'';
  const gallery=flags.rail?`<div class="slidebar" hidden><button aria-label="Önceki görsel"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button><button aria-label="Sonraki görsel"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button><span aria-live="polite"></span></div>`:'';
  const player=opts.film&&runtime!=='off'?`<button class="player" data-src="${esc(opts.film)}">Videoyu oynat</button>`:'';
  const toggle=flags.theme&&runtime!=='off'?`<button type="button" class="switch-mode" data-start="${opts.visitorMode}"${opts.dayColor!=='#ffffff'?' data-day':''}${opts.nightColor!=='#12161c'?' data-night':''} aria-label="Gece modu" aria-pressed="false" title="Gece moduna geç"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z"/><g><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g></svg></button>`:'';
  const outline=opts.megaMenu&&multi?p.pages.map((page,i)=>[files[i],page.blocks.flatMap((block,j)=>
    ['intro','contact'].includes(block.kind)||!block.title.trim()?[]:[['part-'+j,block.title]])]):[];
  const mega=opts.megaMenu?' aria-label="Ana menü" data-outline="'+esc(JSON.stringify(outline))+'"':'';
  const links=`<nav${mega}${opts.menuLimit?' id="site-navigation" aria-label="Ana menü"':''}>${nav}${ids.includes('contact')?`<a href="#contact">İletişim ${directionIcon}</a>`:''}</nav>`;
  // Ayrı betik beklenirken de aynı menü bağlantıları klavyeyle açılabilsin.
  const menuLabel='<span aria-hidden="true"></span>Menü';
  const search=p.siteSearch&&runtime!=='off'?`<details class="site-search" hidden><summary>Sitede ara</summary><form role="search"><label>Arama metni<input type="search" maxlength="120" required></label><button type="submit">Ara</button></form><output aria-live="polite"></output><ol></ol></details>`:'';
  const legal=legalText(p);
  const searchScript=!search||runtime==='preview'?'':runtime==='file'?'<script src="site-search.js" defer></script>':
    '<script>('+mountSiteSearch.toString()+')(document,('+publicSearchRows.toString()+')(document.querySelector("main").outerHTML,""));</script>';
  const pendingMenu=opts.menuLimit&&runtime==='file'?
    `<details class="nav-pending"><summary aria-controls="site-navigation">${menuLabel}</summary></details>`:'';
  const navigation=opts.menuLimit?`<button hidden type="button" class="nav-trigger" aria-controls="site-navigation" aria-expanded="false" data-menu-limit="${opts.menuLimit}">${menuLabel}</button>${pendingMenu}${links}`:flags.menu?`<details class="jump-menu${opts.megaMenu?' mega-menu':''}"><summary>Menü</summary>${links}</details>`:links;
  const intro=`<section id="intro"><div class="visual">${visual}</div><div class="copy"><small>${esc(q.tag)}</small><h1${speech('title')}>${title}</h1><p${speech('description')}>${description}</p>${target?`<a class="action" href="${target}"${speech('cta')}>${esc(q.cta)} ${directionIcon.replace('<path','<path transform="rotate(90 8 8)"')}</a>`:''}${player}${gallery}</div></section>`;
  const inquiry=flags.stay&&validEmail(p.contact)&&runtime!=='off'?`<form class="stay" data-email="${esc(p.contact)}">
    <h3>Konaklama talebi</h3>
    <p>Müsaitlik ve fiyat sormak için e-posta taslağı hazırla. Rezervasyon için işletmenin yanıtını bekle.</p>
    <div class="stay-fields"><label>Giriş tarihi<input type="date" name="arrival" required></label>
    <label>Çıkış tarihi<input type="date" name="departure" required></label>
    <label>Konuk sayısı<input type="number" name="guests" required min="1" max="99" value="2"></label>
    <button type="submit">Talebi hazırla</button></div>
    <p role="status"></p><a hidden>E-posta uygulamasında aç</a></form>`:'';
  const booking=safeLink(p.bookingLink),number=whatsAppNumber(p.whatsapp);
  const chat=number?'https://wa.me/'+number:'';
  const contactTitle=q.blocks.find(b=>b.kind==='contact')?.title||'İletişim';
  const contact=`<section id="contact"><h2>${esc(contactTitle)}</h2><div>
    ${validEmail(p.contact)?`<a href="mailto:${esc(p.contact)}">${esc(p.contact)} ${directionIcon}</a>`:esc(p.contact)}
    ${/^\+?[\d ()-]{6,25}$/.test(p.phone)?`<a href="tel:${p.phone.replace(/[^\d+]/g,'')}">${esc(p.phone)}</a>`:''}
    <p>${esc(p.address)}</p>
    ${booking&&booking!==chat?`<a class="direct" rel="noopener noreferrer" href="${esc(booking)}">Randevu al ${directionIcon}</a>`:''}${chat?`<a class="direct" rel="noopener noreferrer" href="${chat}">WhatsApp ${directionIcon}</a>`:''}</div>${inquiry}</section>`;
  const directed=p.visualVersion===1&&opts.composition==='standard';
  const automaticType=directed&&p.font==='auto'&&opts.aesthetic==='auto'&&opts.density==='modern';
  const bookType=automaticType&&['journal','table','shelf','cinema'].includes(mode);
  const family=typeof bundledType==='undefined'?'':(photo||edition||styled||p.font==='sans'||p.font==='serif')?
    (p.font==='serif'||edition||bookType?'fraunces':p.font==='mono'?'':'sora'):'';
  const font={serif:family?'"Fraunces Variable",Georgia,serif':'Georgia,serif',sans:family?'"Sora Variable",Arial,sans-serif':'Arial,sans-serif',mono:'monospace',auto:''}[p.font];
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)}</title><meta name="description" content="${esc(meta.description)}">
<meta name="twitter:title" content="${esc(meta.title)}"><meta name="twitter:description" content="${esc(meta.description)}">
${schema?`<script type="application/ld+json">${schema}</script>`:''}
${favicon?`<link rel="icon" href="${favicon}">`:''}
<meta property="og:title" content="${esc(meta.title)}"><meta property="og:description" content="${esc(meta.description)}"><meta property="og:locale" content="tr_TR"><meta property="og:site_name" content="${name}"><meta property="og:type" content="website">
${canonical?`<link rel="canonical" href="${esc(canonical)}"><meta property="og:url" content="${esc(canonical)}">`:''}
<style>
*{box-sizing:border-box}body{margin:0;--a:${color};--ink:${ink(color)};background:#faf9f6;color:#181921;font:16px Arial,sans-serif;overflow-wrap:anywhere}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}header,nav,footer,#contact{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
header,footer{padding:24px 6%;font-size:14px}header>a{font-size:23px;font-weight:700;letter-spacing:-1px;max-width:100%}
nav{gap:2em}nav a:last-child{border:1px solid;border-radius:30px;padding:10px 18px}
section{padding:6%}#intro{position:relative;isolation:isolate;display:flex;align-items:center;min-height:clamp(480px,53vw,800px)}
.visual{position:absolute;inset:0 0 0 29%;z-index:-1}.visual>*{display:block;width:100%;height:100%;object-fit:cover}
${mode==='wide'?`.wide header,.wide #intro{background:#0a0d19;color:white}.wide header>a:before,.wide .copy small{color:var(--a)}
.wide .visual{mask-image:linear-gradient(to right,transparent,black 35%)}.wide .copy{width:47%;text-shadow:0 1px 10px #000}
${p.font==='mono'?'.wide h1{font-size:clamp(44px,7.25vw,140px)}':''}
.wide .visual:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0a0d19 0%,transparent 55%)}`:''}
small{font:600 clamp(11px,1.22vw,15px) Arial;letter-spacing:.13em;text-transform:uppercase}
h1,h2,h3,p{margin:0}h1{margin:.24em 0;font-size:clamp(52px,9.4vw,160px);line-height:.96;letter-spacing:-.066em;text-wrap:balance}
p{line-height:1.6;opacity:.84;max-width:52ch}.action{display:inline-block;margin-top:30px;padding:16px 24px;background:var(--a);color:var(--ink);font-weight:bold;font-size:14px;border-radius:40px;text-shadow:none}
h2{font-size:clamp(32px,4vw,72px);letter-spacing:-.05em}h3{font-size:1.38em;letter-spacing:-.03em}
.rows{margin-top:34px}
#contact{background:var(--a);color:var(--ink)}#contact a{font-size:clamp(18px,3vw,50px);text-decoration:underline}
${mode==='journal'||mode==='grid'||mode==='poster'?`.journal{background:#f5efdf}.journal :is(h1,h2,h3,header>a){font-family:Georgia,serif;font-weight:400}
.journal #intro,.grid #intro{gap:6%;padding-top:3%}.journal .visual,.grid .visual{position:relative;inset:auto;width:47%;align-self:stretch}
:is(.journal,.grid) .visual>*{position:absolute}.journal .visual{border-radius:50% 50% 0 0;overflow:hidden}
:is(.journal,.grid) .copy{width:47%}:is(.journal,.grid) h1{font-size:clamp(40px,6.7vw,120px)}
.journal .action,.poster .action{border-radius:0}.grid #intro{flex-direction:row-reverse}.grid .visual>*{border-radius:28px}`:''}
${mode==='poster'?`.poster #intro{background:var(--a);color:var(--ink);flex-direction:column-reverse;align-items:stretch;gap:30px}.poster h1{text-transform:uppercase;font-size:10vw}
.poster .visual{position:static;height:36vw}.poster .action{background:var(--ink);color:var(--a)}.poster article{border:2px solid;border-radius:0}
`:''}
header>a:has(img):before{display:none}header>a img{height:40px;max-width:110px;object-fit:contain;vertical-align:middle;margin-right:12px}
nav{gap:1.3em}nav a[aria-current]{text-decoration:underline;text-underline-offset:.45em}
header,nav,section,article,article>*,.copy,#contact div,.rows>*{min-width:0}
p{white-space:pre-line}#contact a{display:block;margin-bottom:8px}
section+section.module{border-top:1px solid #8884}
.module{padding-block:clamp(44px,6vw,120px)}
.rows{display:grid;gap:22px}
.rows h3{margin:.45em 0}.rows p{max-width:68ch}
.rows img,.fallback{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;margin-bottom:20px;overflow:hidden;border-radius:var(--r,4px)}
.fallback svg{display:block;width:100%;height:100%}
:is(.features,.portfolio,.shop,.prices,.team,.stats,.quotes) .rows{grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))}
:is(.features,.prices,.quotes) :is(article,figure){margin:0;padding:28px;border-radius:var(--r,10px);border:1px solid #8885;background:#8881}
:is(.shop,.prices) strong{display:block;font-size:1.5rem;margin:12px 0}
.more{display:inline-block;margin-top:22px;border-bottom:1px solid;padding-bottom:4px}
.menu article,.schedule article,.articles article,.story article{border-top:1px solid #8885;display:flex;gap:4%;align-items:center;padding-top:24px}
.menu img{width:18%;margin:0}.menu b{margin-left:auto;font-size:1.25rem;flex-shrink:0;max-width:34%}
.schedule strong{flex:0 0 22%;font-size:clamp(22px,3vw,50px);letter-spacing:-.04em}
.schedule article{align-items:baseline}.schedule article div{flex:1}
.poster :is(.menu,.schedule,.articles,.story) article.plain{padding:clamp(16px,2.5vw,32px);border:2px solid currentColor}
:is(.articles,.story) img{width:42%;margin:0}.story article:nth-child(even){flex-direction:row-reverse}
:is(.articles,.story) h3{font-size:clamp(22px,3vw,52px)}
details{border-bottom:1px solid #8885;padding-bottom:20px}
summary{font-weight:bold;font-size:1.25rem;cursor:pointer}summary small{margin-right:1rem}
details p,details img{margin-top:20px}details img{max-width:480px}
blockquote{font:italic 1.6rem/1.3 Georgia,serif;margin:0 0 28px}
.stats h3{font-size:clamp(44px,6vw,100px);letter-spacing:-.06em}
.team img,.team .fallback{aspect-ratio:1;border-radius:50%}
${mode==='wide'?`.wide .copy small,.wide header>a:before{color:${ink(color)==='#000'?color:'#fff'}}
.wide .visual:after{background:linear-gradient(90deg,#0a0d19 0%,#0a0d1999 29%,transparent 54%)}`:''}
.grid{--r:18px;background:#f5f6fb}.grid .features article{background:#fff;border:0}
.poster{--r:0}.poster .module{border-top:2px solid}
${mode==='cinema'?`.cinema{background:#121312;color:#fdf9ee;--r:0}
.cinema #intro{min-height:70vh;align-items:flex-end}
.cinema .visual{inset:0;opacity:.84}
.cinema .visual:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#101010ef 3%,#10101099 53%,transparent)}
.cinema h1,.cinema h2{font:italic 400 clamp(50px,8vw,160px)/1 Georgia;letter-spacing:-.05em}
.cinema h2{font-size:clamp(32px,5vw,85px)}
.cinema .copy{max-width:86%}`:''}
${mode==='catalog'?`.catalog{background:#fff;--r:0}.catalog header{border-bottom:1px solid}
.catalog #intro{flex-direction:column;gap:40px;align-items:stretch;padding-top:3%}
.catalog .visual{position:static;height:32vw}.catalog .copy{display:grid;grid-template-columns:1.6fr 1fr;gap:20px;align-items:center}
.catalog small{grid-column:1/-1}.catalog h1{font-size:7vw;grid-row:2/4;margin:0}
.catalog .action{margin:0;justify-self:start;border-radius:0}`:''}
${mode==='canvas'?`.canvas{background:#f0efe8}.canvas #intro{display:block;text-align:center;padding-top:3%}
.canvas .visual{position:relative;inset:auto;width:min(52vw,600px);height:min(36vw,450px);border-radius:100%;overflow:hidden;margin:0 auto 28px}
.canvas h1{font:400 clamp(54px,8vw,155px)/1 Georgia;letter-spacing:-.06em}.canvas .copy p{margin:auto}`:''}
${mode==='studio'?`.studio{--r:0;background:#fbfaf7}.studio #intro{align-items:stretch;padding:0;gap:0;background:var(--a);color:var(--ink);min-height:48vw}
.studio .visual{position:relative;inset:auto;width:50%}.studio .visual>*{position:absolute}
.studio .copy{width:50%;padding:6%;align-self:center}.studio h1{font-size:6vw}
.studio .action{background:var(--ink);color:var(--a);border-radius:0}.studio small{font-family:monospace}`:''}
${font?`body :is(h1,h2,h3),body header>a{font-family:${font}!important}`:''}
@media(prefers-reduced-motion:no-preference){
.action,.rows img{transition:transform .25s}.action:hover,.rows img:hover{transform:translateY(-4px)}
}
@media(max-width:680px){
header{padding:20px 6%}nav{gap:12px;font-size:13px}nav a:last-child{padding:7px 12px}
body[class] #intro{display:flex;flex-direction:column-reverse;align-items:stretch;gap:24px;padding:32px 6%;min-height:auto}
#intro .copy,#intro .visual{width:100%;max-width:100%}#intro .visual{position:relative;inset:auto;height:68vw;mask-image:none}
.wide #intro{padding-bottom:0!important}.wide #intro .visual{width:112%;max-width:none;margin:0 -6%}.wide .visual:after{background:linear-gradient(#0a0d19,transparent 25%)}
#intro h1{font-size:clamp(40px,11vw,74px)}#contact{padding:44px 6%}
.catalog .copy{display:block}.catalog .action,.catalog p{margin-top:16px}
.studio .copy{padding:0}.canvas .visual{margin:0}
.articles article,.story article,.story article:nth-child(even){display:block}
:is(.articles,.story) img{width:100%;margin-bottom:20px}
.schedule article{display:block}.menu article{flex-wrap:wrap;gap:12px}.menu article div{flex:1}
}@media(max-width:680px){
  nav{width:100%;gap:12px 18px;justify-content:flex-start}
  nav a{max-width:100%}
}

.module{text-align:var(--align,left);padding-block:clamp(20px,var(--pad),180px)}
.module .rows>*{min-width:0;max-width:100%}
.module.center p{margin-inline:auto}
.module .rows>.lined{border:1px solid currentColor;padding:24px;border-radius:0}
.module .rows>.soft{background:#8882;padding:26px;border:0;border-radius:25px}
.module .rows>.ink{background:#181921;color:#fff;padding:28px;border:0}
.module .rows>.accent{background:var(--a);color:var(--ink);padding:28px;border:0;border-radius:var(--r,8px)}
.module .rows>.paper{background:#f2e8d2;color:#38291a;padding:26px;border:0;font-family:Georgia,serif}
.module .rows>.shadow{background:white;color:#202430;padding:26px;border-radius:14px;border:0;box-shadow:0 15px 35px #14204a19}
.module .rows>.badge{background:var(--a);color:var(--ink);padding:22px;border:2px solid;box-shadow:5px 5px currentColor;border-radius:0}
.more{display:inline-block;margin-top:15px;font-size:15px;font-weight:600}
.rows .direct{display:inline-block;padding:12px 18px;border:1px solid;border-radius:24px;margin-top:18px}
.module .rows>article:has(>.direct){flex-wrap:wrap}
.module .rows .item-photo{max-width:100%}
.module .rows>* :is(p,h3,div){min-width:0}
@media(min-width:681px){
  .module.stack .rows{grid-template-columns:1fr}
  .module.pair .rows{grid-template-columns:repeat(2,minmax(0,1fr))}
  .module.trio .rows,.module.mosaic .rows{grid-template-columns:repeat(3,minmax(0,1fr))}
  .module.mosaic .rows>:first-child{grid-column:span 2;grid-row:span 2}
  .module.free .rows{grid-template-columns:repeat(12,minmax(0,1fr));column-gap:1.5%}
  .module.free .rows>*{grid-column:var(--x) / span var(--w);align-self:start}
  .module:not(.auto):not(.stack) article{display:block}
  .module:not(.auto):not(.stack) article img{width:100%;margin-bottom:14px}
  .module:not(.auto) .rows>*{overflow-wrap:anywhere}
}
@media(max-width:680px){
  .module:not(.auto) .rows{grid-template-columns:minmax(0,1fr)}
  .module.menu article{display:block}
  .module.menu img{width:100%}
}


.shell-dark header,footer.foot-dark{background:#0d1019;color:white}
.shell-dark header>a:before{color:${ink(color)==='#000'?color:'#fff'}}
${footerName(p)==='signature'?`
footer.foot-signature{display:flex;align-items:center;justify-content:flex-start;gap:1.5rem;padding-block:clamp(24px,5vw,74px);border-top:4px double currentColor}
.foot-signature .signature{flex:1 1 100%;font:400 clamp(42px,9vw,160px)/1 ${font||'Georgia,serif'};letter-spacing:-.055em;overflow-wrap:anywhere;border-bottom:1px solid currentColor;padding-bottom:.22em}
.foot-signature a:last-child{margin-left:auto}
`:''}
footer.foot-center{flex-direction:column;text-align:center;gap:14px;padding-block:42px;border-top:1px solid #8886}
footer.foot-directory{border-top:2px solid;align-items:baseline;gap:24px;padding-block:40px}
.foot-directory .foot-links{flex:1 1 280px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:14px}
.foot-links a{text-decoration:underline;text-underline-offset:4px}
.shell-center header{flex-direction:column;gap:20px;text-align:center}.shell-center nav{justify-content:center}
.shell-center header>a{font-size:clamp(24px,3vw,46px)}
.shell-tech header,footer.foot-tech{font:13px monospace;letter-spacing:.04em;text-transform:uppercase;border-block:1px dashed}
.shell-tech :is(.action,nav a:last-child){border-radius:0}
.shell-tech header>a:before{content:'[+]';font:18px monospace}
.shell-print header{border-block:4px double;justify-content:center;margin-inline:6%;padding-inline:0}
.shell-print header>a{font:700 clamp(28px,4vw,72px)/1 Georgia;letter-spacing:-.04em}
.shell-print header>a:before{display:none}.shell-print nav{border-top:1px solid;width:100%;padding-top:12px;justify-content:center}
.shell-print nav a:last-child{padding:0;border:0}
.shell-float header{margin:16px 4%;padding:15px 3%;position:sticky;top:10px;z-index:3;border-radius:24px;background:#fffffff2;color:#1d2030;box-shadow:0 4px 32px #17162b18}
@media(max-width:680px){.shell-float header{position:static}}
@media(min-width:1000px){
 .shell-index{display:grid;grid-template-columns:minmax(210px,20%) minmax(0,1fr)}
 .shell-index header{position:sticky;top:0;align-self:start;padding:34px 10%;align-items:flex-start;flex-direction:column;gap:42px}
 .shell-index nav{flex-direction:column;align-items:flex-start;gap:22px}
 .shell-index footer{grid-column:1/-1;border-top:1px solid #8884}
 .shell-index main{min-width:0;border-left:1px solid #8884}
 .shell-index #intro h1{font-size:6vw}
}

.visual picture img{display:block;width:100%;height:100%;object-fit:cover;object-position:var(--focus)}
.visual picture{overflow:hidden}
@media(max-width:680px){.visual picture img{object-position:var(--phone)}}
${mode==='table'?`
.table{background:#fff8e8;color:#253f32}
.table header>a,.table h1,.table h2,.table h3{font:400 2em/1 Georgia,serif;letter-spacing:-.045em}
.table header>a{font-size:36px;font-style:italic}
.table header>a:before{content:'✽';font:normal .75em Georgia,serif}
.table.shell-auto header{border-bottom:1px solid #24453440}
.table #intro{flex-direction:row-reverse;justify-content:space-between;padding-block:4.5%;min-height:0}
.table #intro .copy{width:46%}
.table .copy small{font-size:12px;letter-spacing:.18em}
.table h1{font-size:${/\S{10}/u.test(q.title)?'clamp(42px,7.2vw,126px)':'clamp(56px,9vw,150px)'};line-height:.94;font-style:italic;margin:.22em 0}
.table .copy p{max-width:37ch;font-size:clamp(16px,1.3vw,22px)}
.table .visual{position:relative;inset:auto;width:48%;height:min(42vw,750px);border-radius:50%;padding:10px;border:1px solid}
.table .visual>*{border-radius:50%}
.table .visual:after{content:'';position:absolute;top:-7px;left:-7px;right:-7px;bottom:-7px;border:1px dashed;border-radius:50%;opacity:.55;pointer-events:none}
.table .action{padding:17px 30px}
.table h2{font-size:clamp(38px,5vw,94px)}
.table .menu{background:#f6efdc}
.table .menu .rows>article.plain{border-top:1px dashed #253f3270}
.table .menu h3{font-size:clamp(23px,2.2vw,40px)}
.table .menu b{font:italic 1.35em Georgia,serif}
@media(max-width:680px){
  body.table #intro{padding:38px 7%;gap:0}
  body.table #intro .copy{width:100%}
  body.table #intro h1{font-size:clamp(48px,13vw,80px)}
  body.table #intro .visual{width:80vw;height:80vw;align-self:center;margin-top:32px}
}
@media(prefers-reduced-motion:no-preference) and (hover:hover){
  .table .visual:after{transition:transform 1.4s}
  .table .visual:hover:after{transform:rotate(12deg)}
}` : ''}
${mode==='shelf'?`
.shelf{background:#fff;color:#22211f;--r:0}
.shelf header>a{font-size:30px;letter-spacing:-.065em}
.shelf header>a:before{display:none}
.shelf.shell-auto header{border-bottom:1px solid #27242028}
.shelf.shell-auto nav a:last-child{border:none;border-radius:0;border-bottom:1px solid;padding:5px 0}
.shelf #intro{padding:0;background:#f1eee8;align-items:stretch;min-height:0}
.shelf .visual{position:relative;inset:auto;width:57%;min-height:35vw}
.shelf .visual>*{position:absolute}
.shelf .copy{width:43%;padding:5% 5% 5% 4%;align-self:center}
.shelf small{font:500 12px monospace;letter-spacing:.12em}
.shelf h1{font-size:clamp(36px,5.5vw,110px);font-weight:500;line-height:1.01;letter-spacing:-.06em;margin:.35em 0}
.shelf .action{border-radius:0;padding:16px 24px;background:#22211f;color:white}
.shelf .shop{padding-top:4vw}
.shelf .shop h2{font-weight:500;font-size:clamp(28px,3.1vw,64px)}
.shelf .shop .rows{margin-top:22px}
.shelf .shop article.plain h3{font-size:1.18em;margin-bottom:0}
.shelf .shop article.plain strong{font-size:1rem;font-weight:500;margin:6px 0}
@media(max-width:680px){
  body.shelf #intro{flex-direction:column;padding:0;gap:0}
  body.shelf #intro .visual{height:69vw;min-height:0}
  body.shelf #intro .copy{padding:28px 6% 36px}
  .shelf .shop{padding-top:32px}
}
@media(prefers-reduced-motion:no-preference) and (hover:hover){
  .shelf .shop .fallback svg{transition:transform .5s}
  .shelf .shop article:hover .fallback svg{transform:scale(1.045)}
}` : ''}

/* Use distinct compositions even on narrow screens. */
a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid currentColor;outline-offset:4px}
.skip{position:absolute;top:-200px;background:white;color:black;padding:14px;z-index:5}
.skip:focus{top:12px;left:12px}
nav a,.action,.direct,.more{max-width:100%}
nav a{display:inline-flex;align-items:center;min-height:40px}
.module .rows>.accent p,.module .rows>.badge p,#contact p,.poster .copy p,.studio .copy p{opacity:1}
.journal .menu .rows>article.plain{border-top:1px dashed #79654988}
.journal .menu b{font:italic 1.45rem Georgia,serif}
.catalog .module:not(.free) .rows{gap:36px 20px}
.poster .module h2{text-transform:uppercase}
@media(max-width:680px){
  body.cinema #intro{position:relative;min-height:78svh;justify-content:flex-start;padding-block:48px}
  .cinema #intro .visual{position:absolute;inset:0;height:100%}
  .cinema .visual:after{background:linear-gradient(0deg,#0a0c0ff7,#0a0c0fbf 55%,#0a0c0f44)}
  body.catalog #intro,body.canvas #intro{flex-direction:column}
  .catalog #intro .visual{height:51vw}
  .canvas #intro .visual{width:74vw;height:55vw;margin:auto}
  body.studio #intro{padding:0;gap:0}
  .studio #intro .copy{padding:9% 6%}
  .studio #intro .visual{height:76vw}
  .journal #intro .visual{height:84vw}
  .poster #intro h1{font-size:clamp(36px,12vw,80px)}
  nav{gap:4px 16px}
  .module .rows{gap:18px}
  .module .rows>*:not(.plain){padding:clamp(14px,5vw,26px)}
  .menu b{display:block;max-width:100%;margin-top:12px}
  .module.menu img{margin-bottom:14px}
}
${enhanced?themeCSS(opts)+toolsCSS(opts,parts,badges):''}
${edition?compositionCSS:''}
${newsletter?`
.newsletter .bulletin{display:grid;gap:16px;margin-top:24px;max-width:620px;min-width:0;text-align:left}
.newsletter .bulletin [hidden],.newsletter .bulletin[hidden],.newsletter .bulletin-alt[hidden]{display:none!important}
.bulletin label{display:grid;gap:6px;font:600 15px/1.5 system-ui;min-width:0}
.bulletin :is(input:not([type=checkbox]),select,button){width:100%;min-width:0;padding:12px 14px;min-height:46px;font:400 16px/1.4 system-ui;border:1px solid currentColor;border-radius:6px;background:transparent;color:inherit}
.bulletin option{color:#161616;background:white}
.bulletin label.permission{display:flex;align-items:center;gap:10px;font-weight:400}
.bulletin .permission input{width:22px;height:22px;flex:none}
.newsletter .bulletin button[type=submit]{background:var(--a);color:var(--ink);border:1px solid currentColor;font-weight:700;cursor:pointer}
.newsletter .bulletin button[type=submit]:focus-visible{outline:3px solid currentColor;box-shadow:0 0 0 5px var(--a)}
.newsletter.auto>.rows>article:only-child{grid-column:1/-1}
@media(min-width:900px){
.newsletter.auto>.rows>article:only-child:has(>.bulletin:not([hidden])){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-content:start;align-items:start;column-gap:7%}
.newsletter.auto>.rows>article:only-child>:not(form){grid-column:1}
.newsletter.auto>.rows>article:only-child>form{grid-column:2;grid-row:1/span 10;margin-top:0;width:100%}
.newsletter.auto>.rows>article:only-child>h3{font-size:clamp(26px,3vw,44px);letter-spacing:-.03em;line-height:1.12}
}
.bulletin button:disabled{cursor:wait}
.bulletin :focus-visible{outline:3px solid currentColor;outline-offset:3px}
.bulletin output:empty{display:none}
.bulletin a,.bulletin-alt a{text-decoration:underline;text-underline-offset:4px}
`:''}
${panels?`
.module:is(.modal,.drawer) article>[hidden]{display:none!important}
.read-more,.reading-panel button{font:600 15px/1.4 system-ui;min-height:44px;padding:10px 18px;border:1px solid currentColor;border-radius:6px;background:transparent;color:inherit;cursor:pointer}
.read-more{margin-top:18px}
.read-more:after{content:' →'}
.read-more:focus-visible,.reading-panel :focus-visible{outline:3px solid currentColor;outline-offset:3px}
html:has(.reading-panel[open]){overflow:hidden}
dialog.reading-panel{box-sizing:border-box;position:fixed;inset:0;width:min(570px,94vw);max-width:none;max-height:90vh;max-height:90dvh;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;margin:auto;padding:clamp(22px,4vw,48px);border:0;border-radius:14px;background:var(--paper,#fff);color:var(--fg,#171c21);box-shadow:0 28px 80px #0003}
dialog.reading-panel::backdrop{background:#101820a8}
dialog.reading-panel.side-panel{margin:0 0 0 auto;width:min(480px,100vw);height:100%;max-height:100%;border-radius:0}
.reading-panel button{display:block;margin:0 0 28px auto}
.reading-panel h2{font:inherit;font-size:clamp(28px,4vw,46px);line-height:1.1;letter-spacing:-.035em;margin:12px 0 22px}
.reading-panel p{max-width:none;opacity:1;line-height:1.65}
.reading-panel img{display:block;width:100%;max-height:35vh;object-fit:cover}
.reading-panel a{display:inline-block;text-decoration:underline;padding-block:12px}
`:''}
${tabs?`
.module.tabs .tab-strip{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid #8886;margin:0 0 24px}
.module.tabs .tab-strip>*{background:none;border:0;border-bottom:3px solid transparent;padding:12px 16px;min-height:46px;max-width:100%;color:inherit;font:inherit;cursor:pointer;overflow-wrap:anywhere}
.module.tabs [role=tab][aria-selected=true]{border-color:currentColor;font-weight:700}
.module.tabs :is([role=tab],[role=tabpanel]):focus-visible{outline:3px solid currentColor;outline-offset:2px}
.module.tabs [role=tabpanel][hidden]{display:none!important}
#content .module.tabs .tab-strip~.rows,#content .module.tabs .tab-strip~.rows .row-group{display:block}
`:''}
${q.blocks.some(b=>b.kind==='timeline')?`
#content .module.timeline>.rows{display:grid;grid-template-columns:minmax(0,1fr);padding-inline-start:26px;border-inline-start:2px solid #8887;gap:28px}
#content .module.timeline>.rows>[data-row]{position:relative;grid-column:1;grid-row:auto;overflow:visible}
.module.timeline>.rows>[data-row]::before{content:"";position:absolute;inset-inline-start:-34px;top:1em;background:currentColor;width:14px;height:14px;border-radius:50%}
.module.timeline>.rows>[data-row].ink::before{background:var(--a)}
`:''}
${q.blocks.some(b=>b.kind==='shop'&&b.rows.some(r=>!r.hidden&&relatedCodes(r).length))?`
.shop .related-products{margin-block:12px;font:normal 15px/1.5 system-ui;text-align:start;overflow-wrap:anywhere}
.shop .related-products :is(a,summary){min-height:44px;padding-block:11px;cursor:pointer;border-top:1px solid currentColor}
.shop .related-products summary{font-weight:600}
.shop .related-products a{display:block;color:inherit;text-decoration:underline;text-underline-offset:3px}
.shop [id^="related-"]{scroll-margin-block:110px}
.shop [id^="related-"]:focus{outline:3px solid currentColor;outline-offset:3px}`:''}
${flags.lightbox?viewerCSS:''}
${models?`
.view-model,.product-model button{display:block;width:fit-content;padding:.7em 1em;min-height:44px;margin-top:12px;background:var(--ink);color:var(--a);border:0;border-radius:6px;font:inherit;cursor:pointer}
.product-model{width:min(94vw,580px);max-width:100%;max-height:94dvh;border:0;padding:20px;background:#fcfcfa;color:#18222c;border-radius:12px;overflow:auto}
.product-model::backdrop{background:#10151caa}
.product-model>button{float:right;margin:0 0 12px 10px}
.product-model h2{font-size:1.3rem;line-height:1.3;margin:.4em 0;overflow-wrap:anywhere}
.product-model canvas{clear:both;display:block;width:min(100%,52dvh);height:auto;margin:0 auto;background:#e4e8ed;cursor:grab;touch-action:none;border-radius:8px}
.product-model canvas:active{cursor:grabbing}
.product-model [hidden]{display:none}
.product-model p{font-size:.875rem;margin:8px 0}
.product-model label{display:grid;grid-template-columns:6em minmax(0,1fr);align-items:center;min-height:36px}
.product-model input{width:100%;accent-color:currentColor}
.product-model :focus-visible,.view-model:focus-visible{outline:3px solid currentColor;outline-offset:3px}`:''}
${inquiry?stayCSS:''}
${q.blocks.some(b=>b.kind==='shop'&&b.rows.some(r=>!r.hidden&&Object.keys(productFields(r)).some(key=>key!=='variantGroup'&&key!=='related')))?`
:is(.shop,.product-dialog) .product-info{margin-block:14px;border-block:1px solid currentColor;font:normal 15px/1.55 system-ui;text-align:start;overflow-wrap:anywhere}
:is(.shop,.product-dialog) .product-info summary{padding-block:12px;cursor:pointer;font-weight:600}
:is(.shop,.product-dialog) .product-info dl{margin:0 0 16px}:is(.shop,.product-dialog) .product-info dt{font-weight:600;margin-top:12px}
:is(.shop,.product-dialog) .product-info dd{margin:2px 0;white-space:pre-line}`:''}
${q.blocks.some(b=>b.kind==='articles'&&b.rows.some(r=>!r.hidden&&(r.articleBody||r.articleTags||r.articleAuthor||r.articleDate)))?`
.articles .post-info,.articles .post-tags{font:normal 14px/1.5 system-ui;margin-block:14px}
.articles .post-tags{display:flex;flex-wrap:wrap;gap:8px}.post-tags span{padding:3px 10px;border:1px solid currentColor}
.articles .post-link,.articles .post-full summary{font:600 16px/1.5 system-ui;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.articles .post-link{display:inline-block;padding:8px 0}.articles .post-full p{margin-top:1em}.articles article>div{min-width:0}`:''}
${q.blocks.some(b=>supportsRecordPage(b.kind)&&b.rows.some(r=>!r.hidden&&r.recordBody?.trim()))?`
.module .record-more{display:block;margin-top:16px;font:normal 16px/1.6 system-ui;overflow-wrap:anywhere}
.module a.record-more,.module .record-more summary{font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:4px;padding:10px 0}
.module .record-more p{margin:12px 0}`:''}
${records?`
[data-record-search] [hidden]{display:none!important}
.record-search{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:18px 0 26px;font:normal 16px/1.5 system-ui;min-width:0}
.record-search :is(input,select,button){font:inherit;min-width:0;max-width:100%;background:transparent;border:1px solid currentColor;color:inherit;border-radius:5px;padding:10px 12px}
.record-search input{flex:2 1 220px}.record-search input::placeholder{color:inherit;opacity:.85}
.record-search select{flex:1 1 155px}.record-search option{background:white;color:#161616}
.record-search button{cursor:pointer}.record-search button:disabled{opacity:.55;cursor:default}
@media(max-width:560px){.record-search select,.record-search input{flex-basis:100%}}
.record-search span{font-size:14px}.record-search :focus-visible{outline:3px solid currentColor;outline-offset:3px}`:''}
${q.blocks.some(b=>b.recordFields?.some(field=>field.visible))?`
.module .record-fields{display:block;font:normal 15px/1.5 system-ui;margin:16px 0;min-width:0;text-align:start;overflow-wrap:anywhere}
.module .record-fields>div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 14px;border-top:1px solid currentColor;padding:8px 0}
@media(min-width:761px){.module.articles article>.record-fields{margin-inline-start:auto;flex:0 1 320px}}
.module .record-fields dt{font-weight:600}.module .record-fields dd{margin:0}`:''}
${family?bundledType[family]+(family==='sora'?'body,body small{font-family:"Sora Variable",sans-serif}':'body.edition :is(h1,h2,h3),body.edition header>a,body.'+mode+' :is(h1,h2,h3){font-family:"Fraunces Variable",Georgia,serif}') :''}
${automaticType&&family?'body.'+mode+'{--font:"'+(bookType?'Fraunces Variable':'Sora Variable')+'"}':''}
${directed?directionCSS(p,q,mode,opts):''}
${photo?photographyCSS[mode]:''}
${portfolio?portfolioCSS[opts.composition]:''}
${p.editorial===1&&p.visualVersion===1?editorialCSS(mode,shellName(p),validImage(q.image)):''}
${logo?`header>a img{${logoStyle(opts)}${opts.logoOnly?'margin-right:0;':''}}
header>a .brand-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`:''}
${siteAppearanceCSS(opts,mode,color,p.editorial===1,!!toggle)}
${cover.coverFormat?coverFormatCSS(cover.coverFormat,band):''}
${q.blocks.some(b=>b.groups?.length)?rowGroupCSS(cardBreaks(p.siteBreaks).phone):''}
${q.blocks.map((b,i)=>{
  const {tabletPad,phonePad,radius}=styling(b);
  const {phone,tablet}=cardBreaks(p.siteBreaks);
  const pad=(range,value)=>value<0?'':'@media('+range+'){#'+ids[i]+'{padding-block:clamp(20px,'+value+'vw,180px)}}';
  const selector=(['intro','contact'].includes(b.kind)?'#content>':'')+'#'+ids[i];
  const section=b.sectionStyle?elementRules(selector,cleanSectionStyle(b.sectionStyle),p.siteBreaks,b.kind):'';
  const action=b.kind==='intro'&&b.actionStyle
    ?elementRules(selector+'>.copy>.action',cleanActionStyle(b.actionStyle),p.siteBreaks,'action'):'';
  const copy=b.copyStyle&&['intro','contact'].includes(b.kind)
    ?elementRules(selector+(b.kind==='intro'?'>.copy>p':'>div>p'),cleanCopyStyle(b.copyStyle),p.siteBreaks,'copy'):'';
  const links=b.kind==='contact'&&b.linkStyle
    ?elementRules(selector+'>div>a',cleanActionStyle(b.linkStyle),p.siteBreaks,'action'):'';
  const tag=b.kind==='intro'&&b.tagStyle
    ?elementRules(selector+'>.copy>small',cleanCopyStyle(b.tagStyle),p.siteBreaks,'copy'):'';
  const visual=b.kind==='intro'&&b.visualStyle
    ?elementRules(selector+'>.visual',cleanVisualStyle(b.visualStyle),p.siteBreaks,'visual'):'';
  const controls=Object.entries(componentControls(b.kind)).map(([key,[,target]])=>{
    const style=b[key+'Style'];
    return style?elementRules(selector+target,cleanActionStyle(style),p.siteBreaks,'action'):'';
  }).join('');
  const cards=cardRules(b,ids[i],p.siteBreaks);
  const css=runtime==='preview'&&b.rows.length
    ?'</style><style data-card-rules="'+i+'">'+cards+'</style><style>':cards;
  return pad(`min-width:${phone+1}px) and (max-width:${tablet}px`,tabletPad)+pad(`max-width:${phone}px`,phonePad)
    +(radius<0?'':'#'+ids[i]+' .rows>[data-row]{border-radius:'+radius+'px}')+section+copy+links+action+tag+visual+css+controls;
}).join('')}
${opts.megaMenu?`
header .mega-menu{min-width:0;max-width:100%;margin-inline-start:auto}
header .mega-menu summary{display:list-item;width:fit-content;margin-inline-start:auto;min-height:44px;padding:11px 18px;border:1px solid currentColor;border-radius:6px;font:600 15px/1.4 system-ui}
header .mega-menu[open]{flex-basis:100%;width:100%}
header .mega-menu[open] nav{display:grid;width:100%;max-height:65vh;overflow:auto;overscroll-behavior:contain;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));align-items:start;gap:18px 28px;padding-block:12px}
header .mega-menu .menu-column{display:grid;min-width:0;border-top:1px solid currentColor;padding-top:8px}
header .mega-menu nav a{display:block;max-width:100%;white-space:normal;overflow-wrap:anywhere;font:inherit;line-height:1.4;letter-spacing:normal;padding:10px 6px;min-height:42px;border:none;border-radius:0}
header .mega-menu nav a:first-child{font-size:18px;font-weight:700}
header .mega-menu nav a[aria-current]{text-decoration:underline;text-underline-offset:5px}
header .mega-menu :is(summary,a):focus-visible{outline:2px solid currentColor;outline-offset:-2px}
`:''}
${opts.menuLimit?`
header .nav-trigger[hidden],header #site-navigation[hidden]{display:none!important}
header :is(.nav-trigger,.nav-pending summary){display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:44px;padding:9px 14px;border:1px solid currentColor;color:inherit;background:transparent;border-radius:6px;font:600 15px/1.3 system-ui;cursor:pointer}
:is(.nav-trigger,.nav-pending summary) span{position:relative;width:18px;height:14px}
:is(.nav-trigger,.nav-pending summary) span:before,:is(.nav-trigger,.nav-pending summary) span:after{content:"";position:absolute;left:0;right:0;top:3px;border-top:2px solid currentColor}
:is(.nav-trigger,.nav-pending summary) span:after{top:10px}
.nav-trigger[aria-expanded=true] span:before{top:6px;transform:rotate(45deg)}
.nav-trigger[aria-expanded=true] span:after{top:6px;transform:rotate(-45deg)}
@media(max-width:${opts.menuLimit}px){
body[class] header:has(>button[data-menu-limit]){position:relative;top:auto;flex-flow:row wrap;align-items:center;justify-content:space-between;gap:14px}
header:has(>button[data-menu-limit])>a{flex:1 1 120px;overflow-wrap:anywhere;text-align:start}
}
${pendingMenu?`
header .nav-pending{display:none;border:0;padding:0;margin:0}
@media(max-width:${opts.menuLimit}px) and (scripting:enabled){
  header .nav-pending{display:block}
  header .nav-pending summary::-webkit-details-marker{display:none}
  header .nav-pending:not([open]) + #site-navigation{display:none!important}
  header .nav-pending[open] + #site-navigation{flex-basis:100%}
}`:''}
header[data-compact] #site-navigation{display:flex;flex-flow:column nowrap;align-items:stretch;justify-content:flex-start;flex:1 0 100%;gap:0;max-height:60vh;overflow-y:auto;border:0;padding:4px 0;text-align:start}
header[data-compact] #site-navigation a{display:flex;align-items:center;gap:8px;min-height:46px;padding:10px 5px;border:0;border-top:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:0;font:500 16px/1.45 system-ui;overflow-wrap:anywhere}
header[data-compact] #site-navigation a:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
header :is(.nav-trigger,.nav-pending summary):focus-visible,header .jump-menu summary:focus-visible{outline:3px solid currentColor;outline-offset:3px}
`:''}
${mode==='cinema'&&p.art==='vows'&&!validImage(q.image)?`
.cinema #intro .visual:after{background:linear-gradient(90deg,#110d17df 0%,#110d17a8 40%,transparent 72%)}
@media(max-width:850px){
  body.cinema #intro{display:flex;flex-direction:column;align-items:stretch;padding:0;min-height:0}
  .cinema #intro .visual{position:relative;height:75vw;min-height:220px}
  .cinema #intro .visual:after{background:none}
  .cinema #intro .copy{padding:28px 6% 42px;max-width:100%}
}
`:''}
${q.canvas&&!q.showHeader?'body#top{display:block}body#top main{margin-inline:0;border-inline:0}':''}
${search?`
body .site-search{padding:10px 5%;border-bottom:1px solid color-mix(in srgb,currentColor 20%,transparent);font:16px/1.5 system-ui;text-align:left}
.site-search[hidden]{display:none}
.site-search summary{font:600 15px/1.6 system-ui;cursor:pointer}
.site-search form{display:flex;gap:12px;align-items:end;flex-wrap:wrap;margin:14px 0}
.site-search label{flex:1 1 200px;min-width:0}
.site-search :is(input,button){display:block;font:inherit;padding:10px 14px;border:1px solid currentColor;background:transparent;color:inherit;border-radius:6px}
.site-search input{width:100%;margin-top:4px}
.site-search button{cursor:pointer}
.site-search ol{padding:0;list-style:none;max-height:50vh;overflow:auto;overflow-wrap:anywhere}
.site-search li{padding:12px 3px}
.site-search a{font-weight:bold;text-decoration:underline}
.site-search span{display:block;font-size:15px}`:''}
${legal?`#legal-info{padding:24px 5%;font:16px/1.6 system-ui;overflow-wrap:anywhere;text-align:left}
#legal-info details{padding:12px 0}
#legal-info p{white-space:pre-wrap;max-width:72ch;color:inherit;font:inherit}`:''}
</style></head><body id="top" class="${mode} shell-${shellName(p)}${classes.length?' '+classes.join(' '):''}">${notice}<a class="skip" href="#content">İçeriğe geç</a>${q.canvas&&!q.showHeader?'':`<header><a href="${multi?'index.html':'#top'}">${logo||(edition&&shellName(p)==='auto'?editionMark(opts.composition):'')}${brandLabel}</a>${nav||ids.includes('contact')?navigation:''}${toggle}</header>`}
${search}<main id="content" tabindex="-1">${q.blocks.map((b,i)=>b.kind==='intro'?intro:b.kind==='contact'?contact:renderBlock(b,ids[i],p,articles,modelIds)).join('')}${Array.from(modelIds,modelTemplate).join('')}</main>
${legal}${q.canvas&&!q.showFooter?'':`<footer class="foot-${footerName(p)}">${footerName(p)==='signature'?`<span class="signature">${name}</span>`:'© '+name}${footerName(p)==='directory'&&nav?`<div role="navigation" aria-label="Alt bilgi" class="foot-links">${nav}</div>`:''}${safeLink(p.privacy)?`<a href="${esc(safeLink(p.privacy))}">Gizlilik</a>`:''}<a href="#top">Yukarı ↑</a></footer>`}${searchScript}${script}${tabScript}${panelScript}${newsScript}${viewer}</body></html>`;
}
