// Generated CSS and optional browser behavior live together so portable exports
// need no CDN and server exports can use a separate script under their CSP.
const palettes={
  minimal:['#ffffff','#171819','#f5f5f3','#171819','#ffffff','Arial,sans-serif','0'],
  business:['#fafbff','#151d37','#edf1fa','#284fcc','#fff','Arial,sans-serif','18px'],
  luxury:['#fcf8ef','#223831','#15372f','#edcb93','#223831','Georgia,serif','0'],
  glass:['#13233e','#fff','#243859','#abeae2','#10213c','Arial,sans-serif','28px'],
  brutal:['#fff9e6','#151515','#ffc338','#151515','#fff','Arial,sans-serif','0'],
  retro:['#fff2d9','#542313','#f7b872','#a73519','#fff','Georgia,serif','24px'],
  future:['#071624','#d8f8ff','#11283b','#64eafa','#071624','monospace','3px'],
  bento:['#f4f2eb','#22221c','#e6e2d2','#344931','#fff','Arial,sans-serif','24px'],
  cinema:['#141414','#fff9eb','#201f20','#ffda98','#211c17','Georgia,serif','0'],
  nature:['#f6f5e8','#203e2b','#dfe5c9','#235939','#fff','Georgia,serif','32px'],
  neon:['#11101d','#faf9ff','#282041','#cbfa59','#141127','Arial,sans-serif','14px'],
  deco:['#152b2d','#ffeccc','#193234','#ecc372','#182b2d','Georgia,serif','0'],
  nordic:['#fbfaf7','#293d40','#e8ede8','#325452','#fff','Arial,sans-serif','6px'],
  swiss:['#fafafa','#101010','#eee','#c42416','#fff','Arial,sans-serif','0'],
  maximal:['#fff4cd','#331749','#ffb7d2','#55219c','#fff','Georgia,serif','48px'],
  soft:['#edf1f8','#283350','#e5ebf5','#495597','#fff','Arial,sans-serif','26px'],
  technical:['#0b1720','#daeff6','#102431','#63e1d4','#102431','monospace','4px'],
  press:['#fffdf5','#1d1b1a','#edeae0','#92261c','#fff','Georgia,serif','0']
};
function themeCSS(opts){
  const colors=palettes[opts.style];
  const distance=opts.motionAmount;
  const from={slide:'translateY('+distance+'px)',side:'translateX(-'+distance+'px)',fade:'none',zoom:'scale('+(1-distance/100)+')'}[opts.entrance];
  const dark=['glass','future','cinema','neon','deco','technical'].includes(opts.style);
  const [paper,fg,stage,accent,onAccent,font,radius]=colors||palettes.minimal;
  const heroInk=opts.style==='luxury'?'#fff4dc':fg;
  return `
body{--paper:${paper};--fg:${fg};--stage:${stage};--hero:${heroInk};--accent:${accent};--on:${onAccent};--font:${font};--round:${radius}}
body.alternate{--paper:${dark?'#fffaf2':'#13171c'};--fg:${dark?'#202222':'#faf4eb'};--stage:${dark?'#f1ebdd':'#1d262d'};--hero:var(--fg)}
body.styled,body.alternate{background:var(--paper);color:var(--fg);--r:var(--round)}
.styled.shell-auto header,.alternate header{background:var(--paper);color:var(--fg)}
.styled header>a{font:600 clamp(25px,2.6vw,44px)/1 var(--font);letter-spacing:-.05em}
.styled header>a:before{color:inherit}
.styled nav{align-items:center}
.styled .module h2{font:500 clamp(32px,3.8vw,74px)/1.1 var(--font);letter-spacing:-.045em}
.styled #intro,.alternate #intro{background:var(--stage);color:var(--hero)}
.styled #intro h1{font-family:var(--font);letter-spacing:-.055em;font-weight:500}
.styled #intro .action{background:var(--accent);color:var(--on);border-radius:var(--round)}
.styled .module:not(.free){background:var(--paper);color:var(--fg)}
.styled .shop .rows>article.plain{position:relative}
.styled .shop .rows>article.plain h3{font-family:var(--font);font-weight:500;font-size:1.4rem}
.styled .shop .rows>article.plain strong{font:600 1rem Arial,sans-serif}
.styled .module h2:after{content:'';display:block;width:48px;height:2px;margin-top:18px;background:var(--a)}
.styled .module.center h2:after{margin-inline:auto}
.styled footer{border-top:1px solid #8885}
.styled.wide #intro,.styled.cinema #intro{color:white;background:#101420}
.styled.wide #intro .copy,.styled.cinema #intro .copy{text-shadow:0 1px 8px #000}
.styled .visual{overflow:hidden}
.level-minimal #intro{background:var(--paper);color:var(--fg)}
.level-minimal .module h2:after{display:none}
.level-minimal header>a:before{display:none}
.level-modern #intro{margin:0 3%;border-radius:var(--round);overflow:hidden}
.level-modern .rows>article.plain,.level-rich .rows>article.plain,.look-bento .rows>article.plain{padding:18px;background:var(--paper);border:1px solid #82828238;border-radius:var(--round);box-shadow:0 8px 22px #10172509}
.level-rich #intro{margin:0 3%;border-radius:var(--round);overflow:hidden}
.level-rich .module,.level-experimental .module{padding-inline:4%}
.level-rich .shop .rows>article.plain,.look-bento .shop .rows>article.plain{background:var(--paper);padding:14px 14px 22px}
.level-rich .shop .rows>article.plain:nth-child(even){background:var(--stage);color:var(--hero)}
.level-premium header{padding-block:21px}
.level-premium .copy small{font-size:11px;letter-spacing:.24em}
.level-premium .copy .action{padding:16px 28px}
.level-premium.shelf #intro,.level-experimental.shelf #intro{flex-direction:row-reverse;padding:4.5% 6%;justify-content:space-between;align-items:stretch}
.level-premium.shelf #intro .copy,.level-experimental.shelf #intro .copy{width:44%;padding:3% 0}
.level-premium.shelf #intro .visual,.level-experimental.shelf #intro .visual{width:49%;min-height:32vw}
.level-premium.shelf #intro .visual{border-radius:50% 50% 4px 4px;border:7px solid var(--stage);box-shadow:0 0 0 1px var(--accent)}
.level-premium.shelf #intro h1{font-size:clamp(38px,6.7vw,114px);line-height:.98}
.level-premium .module .rows>article.plain{border-top:1px solid #8886;padding-top:15px}
.level-experimental #intro h1{font-weight:900;letter-spacing:-.065em;text-transform:uppercase}
.level-experimental.shelf #intro h1{font-size:clamp(30px,4.9vw,96px)}
.level-experimental.shelf #intro .visual{transform:rotate(3deg);box-shadow:9px 9px var(--accent);border-radius:var(--round)}
.level-experimental .module .rows>article.plain{padding:13px;border:1px solid currentColor;border-radius:var(--round)}
.look-deco .module h2,.look-deco header>a{text-transform:uppercase;letter-spacing:.08em;border-block:4px double;padding-block:.3em}
.look-nordic .module .rows{gap:clamp(18px,4vw,70px)}.look-nordic .copy h1{font-weight:300;letter-spacing:-.03em}
.look-swiss .module{border-top:6px solid}.look-swiss #intro h1{font-weight:900;letter-spacing:-.07em}
.look-swiss .module h2:before{content:'■ ';color:#d33320}
.look-maximal .module h2{font-style:italic;font-size:clamp(36px,6vw,108px)}.look-maximal #intro .action{box-shadow:5px 5px var(--fg)}
.look-soft .rows>article.plain{padding:22px;border-radius:26px;box-shadow:9px 9px 22px #21315a24,-7px -7px 20px #ffffff42}
.look-technical #intro{background-image:linear-gradient(#89ceff12 1px,transparent 1px),linear-gradient(90deg,#89ceff12 1px,transparent 1px);background-size:32px 32px}
.look-technical .module h2:before{content:'[+] ';color:var(--accent)}
.look-luxury header>a{font-weight:400;letter-spacing:.02em}
.look-luxury .copy h1{font-style:italic}
.look-luxury #intro .copy small{color:var(--accent)}
.look-luxury.level-minimal #intro .copy small,.look-luxury.alternate #intro .copy small{color:inherit}
.look-luxury .module h2:after{background:#bc9154}
.look-luxury #intro .action{letter-spacing:.04em}
.look-brutal header,.look-press header{border-block:3px solid}
.look-brutal #intro .action,.look-brutal article.plain{box-shadow:5px 5px currentColor;border:2px solid}
.look-brutal #intro h1,.look-press .module h2{text-transform:uppercase;font-weight:900}
.look-press .module{border-top:5px double}
.look-press .rows>article.plain{border-bottom:1px solid;padding-bottom:16px}
.look-glass #intro,.look-neon #intro,.look-future #intro{background-image:radial-gradient(ellipse at 12% 90%,#9068ff44,transparent 60%),radial-gradient(ellipse at 90% 2%,#08ebff35,transparent 45%)}
.look-glass .rows>article.plain,.look-glass .copy{background:#ffffff12;backdrop-filter:blur(18px);border:1px solid #ffffff59;border-radius:24px;padding:22px}
.look-neon .action{box-shadow:0 0 32px #b9fa5c47}
.look-future .module h2:before{content:'// ';color:var(--accent)}
.look-retro #intro h1,.look-nature #intro h1{font-style:italic}
.look-retro .action{box-shadow:4px 4px #51271f}
.look-nature #intro .visual{border-radius:50% 50% 10% 40%}
.look-cinema #intro{border-block:16px solid black}
.look-cinema #intro h1{font-style:italic}
.look-business header{border-bottom:1px solid #8883}
.look-business .action{box-shadow:0 8px 25px #173e9a28}
.look-minimal .module h2:after{display:none}
${opts.flags.gradient?`.fx-gradient #intro:before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 18%,#ee944922,#896aff22,transparent 80%);background-size:230% 100%;z-index:-1}
`:''}@media(prefers-reduced-motion:no-preference){
${opts.flags.gradient?` .fx-gradient #intro:before{animation:aurora 10s ease-in-out infinite alternate}
 @keyframes aurora{to{background-position:100% 0}}
`:''} ${opts.flags.motion?`.fx-motion .rows>*.arrive{animation:arrive ${opts.motionTime}ms ease-out ${opts.motionDelay}ms backwards}
 @keyframes arrive{from{transform:${from};opacity:${opts.entrance==='fade'?1-distance/50:.3}}}`:''}
}
@media(pointer:fine){.fx-cursor .visual{cursor:crosshair}.fx-cursor a:hover,.fx-cursor button:hover{cursor:cell}}
@media(max-width:680px){
 body.level-premium.shelf #intro,body.level-experimental.shelf #intro{flex-direction:column;align-items:stretch;padding:7%;gap:20px}
 body.level-premium.shelf #intro .visual,body.level-experimental.shelf #intro .visual{width:100%;height:65vw}
 body.level-premium.shelf #intro .copy,body.level-experimental.shelf #intro .copy{width:100%;padding:0}
 body.level-premium.shelf #intro h1{font-size:clamp(38px,12vw,66px)}
 body.level-experimental.shelf #intro h1{font-size:clamp(29px,9vw,54px)}
 .styled header{padding:16px 5%}
 .styled nav{font-size:13px;gap:6px 14px}
 .level-rich #intro,.level-modern #intro{margin:0 2%}
}
`;
}

function toolsCSS(opts,parts,badges){
  const shop=parts.includes(mountStore),gallery=parts.includes(mountGallery);
  return `
${opts.notice?`.announcement{background:var(--a);color:var(--ink);text-align:center;font-size:14px;font-weight:600;padding:10px 5%}
.announcement time{display:inline-block;margin-inline:12px;font-variant-numeric:tabular-nums}
`:''}[data-tools] button,.shop-tools input,.shop-tools select,.product-dialog button,.store-actions button,button.switch-mode,.player,.slidebar button{
  background:transparent;color:inherit;font:inherit;font-size:14px;cursor:pointer;border:1px solid #8888;border-radius:24px;min-height:40px;padding:9px 15px;max-width:100%}
.shop-tools,.store-actions,.slidebar,.categories{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
${shop?`.shop-tools{margin-top:24px}
.shop-tools input{cursor:text;flex:1;min-width:min(100%,180px)}
.shop-tools select{background:var(--paper);color:var(--fg)}
.shop-tools input::placeholder{color:inherit;opacity:.75}
.shop-tools .categories{width:100%;margin-top:6px}
.shop-tools output{display:block;width:100%;font-size:13px}
.store-actions{margin-top:14px}
.store-actions button svg,.slidebar button svg{display:block;margin:auto;pointer-events:none}
.store-actions button[aria-pressed=true] svg{fill:currentColor}
.store-actions button{padding:8px 12px;font-size:13px}
[data-tools] button[aria-pressed=true],.store-actions button[aria-pressed=true]{background:var(--a);color:var(--ink);border-color:transparent}
.shop .variant-picker{display:block;margin:14px 0;font:600 14px/1.4 system-ui;letter-spacing:normal;text-transform:none;text-align:start}
.shop .variant-picker select{display:block;width:100%;min-width:0;min-height:44px;padding:8px;margin-top:6px;border:1px solid currentColor;border-radius:6px;background:var(--paper);color:var(--fg);font:400 15px/1.35 system-ui}
.shop .variant-picker select:focus-visible{outline:3px solid currentColor;outline-offset:3px}
`:''}.shop [hidden],.slidebar[hidden],.announcement[hidden]{display:none!important}
${shop||badges?`.shop .rows>article{position:relative}
.product-label{position:absolute;top:22px;left:8px;z-index:1;display:inline-block;background:var(--a);color:var(--ink);padding:6px 10px;font-size:12px;margin-bottom:8px}
`:''}${gallery?`.slidebar{margin-top:22px;font-size:13px}
.slidebar span{font-variant-numeric:tabular-nums;font-size:12px;letter-spacing:.08em}
.slidebar button{width:42px;height:42px;padding:0;font-size:20px}
`:''}.slidebar button:hover,.store-actions button:hover,[data-tools] button:hover{border-color:currentColor}
${gallery?`.player{margin-top:12px}
.visual>video,.visual>.slide{width:100%;height:100%;object-fit:cover;display:block}
.visual>.slide svg,.visual>.slide img{width:100%;height:100%;object-fit:cover;display:block;margin:0}
`:''}${shop?`.product-dialog{width:min(840px,94%);max-height:86vh;border:0;padding:22px;background:var(--paper);color:var(--fg);overflow:auto;border-radius:16px}
.product-dialog::backdrop{background:#10121dbb}
.product-dialog>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:22px;margin-top:18px}
.product-dialog article{min-width:0;overflow-wrap:anywhere}
.product-dialog article>.more{display:inline-flex;align-items:center;gap:8px}
.product-dialog .more svg{width:1em;height:1em}
.product-dialog article>button.product-buy{display:block;width:100%;margin-top:18px;min-height:46px;background:var(--fg);color:var(--paper);font-weight:600}
.product-dialog .product-buy:disabled{opacity:.6;cursor:default}
.product-dialog article>img,.product-dialog article>svg{width:100%;max-height:45vh;object-fit:contain}
.product-dialog .spin{touch-action:pan-y;cursor:ew-resize;user-select:none}
.product-dialog .product-share{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:18px}
.product-share input{min-width:0;flex:1 1 100%;font:inherit;padding:10px;color:inherit;background:transparent;border:1px solid currentColor}
.product-dialog input[type=range]{width:100%;min-height:40px}
.product-dialog h3,.product-dialog p{margin:12px 0}
`:''}${opts.flags.menu?`.jump-menu{border:0;padding:0}.jump-menu summary{font-size:14px;cursor:pointer}
.jump-menu[open]{width:100%}.jump-menu[open] nav{margin-top:14px}
`:''}@media(max-width:680px){.shop-tools input{flex-basis:100%}.shop-tools button,.store-actions button{font-size:13px}.slidebar{margin-bottom:12px}}
`;
}

// No project object, editor state or user-provided JavaScript is serialized.
function mountExperience(doc,parts,onVariant){
  const context={onVariant};
  for(const mount of parts)mount(doc,context);
}
function mountTheme(doc){
  const button=doc.querySelector('.switch-mode');
  if(!button)return;
  const win=doc.defaultView;
  const key='forma:appearance:'+doc.querySelector('header>a').textContent.trim();
  const base=win.getComputedStyle(doc.body).backgroundColor.match(/\d+/g)?.map(Number);
  const original=base&&base[0]*.21+base[1]*.72+base[2]*.07<125?'night':'day';
  const system=win.matchMedia('(prefers-color-scheme: dark)');
  let saved;
  try{saved=win.localStorage.getItem(key);}catch{}
  const apply=()=>{
    const choice=['day','night'].includes(saved)?saved:button.dataset.start;
    const mode=choice==='system'?(system.matches?'night':'day'):choice;
    if(mode==='design'||(button.dataset.start==='design'&&mode===original&&!button.hasAttribute('data-'+mode)))delete doc.body.dataset.scheme;
    else doc.body.dataset.scheme=mode;
    const dark=(mode==='design'?original:mode)==='night';
    button.setAttribute('aria-pressed',String(dark));
    button.title=dark?'Gündüz moduna geç':'Gece moduna geç';
  };
  apply();
  if(button.dataset.start==='system')system.addEventListener('change',apply);
  button.onclick=()=>{
    saved=button.getAttribute('aria-pressed')==='true'?'day':'night';
    apply();
    try{win.localStorage.setItem(key,saved);}catch{}
  };
}
function mountCountdown(doc){
  const clock=doc.querySelector('.announcement time');
  if(clock){
    const tick=()=>{
      const remaining=Date.parse(clock.dateTime)-Date.now();
      if(!(remaining>0)){clock.parentElement.hidden=true;return;}
      const mins=Math.ceil(remaining/60000);
      clock.textContent=Math.floor(mins/1440)+' gün '+Math.floor(mins%1440/60)+' sa '+mins%60+' dk';
      doc.defaultView.setTimeout(tick,Math.min(remaining,30000));
    };
    tick();
  }
}
function mountMotion(doc){
  const win=doc.defaultView,body=doc.body;
  const use=k=>body.classList.contains('fx-'+k);
  const preference=win.matchMedia('(prefers-reduced-motion: reduce)');
  const visual=doc.querySelector('#intro .visual');
  const items=Array.from(doc.querySelectorAll('.module [data-row]'));
  let observer,frame;
  function depth(){
    if(frame||preference.matches)return;
    frame=win.requestAnimationFrame(()=>{
      frame=0;
      const child=visual.firstElementChild;
      if(child&&!preference.matches)child.style.transform='scale(1.1) translateY('+Math.max(-4,Math.min(4,-visual.getBoundingClientRect().top/60))+'%)';
    });
  }
  function sync(){
    if(preference.matches){
      observer?.disconnect();
      if(use('depth')&&visual){
        win.removeEventListener('scroll',depth);
        win.cancelAnimationFrame(frame);frame=0;
        visual.firstElementChild?.style.removeProperty('transform');
      }
      for(const card of items){
        card.classList.remove('arrive');
        if(use('tilt')){
          card.onpointermove=card.onpointerleave=null;
          card.style.removeProperty('transform');
        }
      }
      return;
    }
    if(use('motion')&&win.IntersectionObserver){
      observer=new win.IntersectionObserver(entries=>{
        if(preference.matches)return;
        for(const e of entries)if(e.isIntersecting){e.target.classList.add('arrive');observer.unobserve(e.target);}
      });
      items.forEach(n=>observer.observe(n));
    }
    if(use('depth')&&visual)win.addEventListener('scroll',depth,{passive:true});
    if(use('tilt')&&win.matchMedia('(pointer:fine)').matches){
      for(const card of items){
        card.onpointermove=e=>{
          const r=card.getBoundingClientRect();
          card.style.transform='perspective(900px) rotateY('+((e.clientX-r.left)/r.width*10-5)+'deg) rotateX('+(5-(e.clientY-r.top)/r.height*10)+'deg)';
        };
        card.onpointerleave=()=>card.style.removeProperty('transform');
      }
    }
  }
  preference.addEventListener?.('change',sync);
  sync();
}
function prepareMedia(doc,context){
  const node=(tag,label='')=>{const n=doc.createElement(tag);n.textContent=label;return n;};
  function copyMedia(card){
    const media=card.querySelector('img,.fallback');
    if(!media)return null;
    const clone=media.cloneNode(true);
    if(clone.tagName==='IMG')clone.loading='eager';
    const prefix='view-'+(++serial)+'-';
    for(const n of clone.querySelectorAll('[id]'))n.id=prefix+n.id;
    for(const n of clone.querySelectorAll('[fill],[filter],[stroke]'))for(const key of ['fill','filter','stroke']){
      const v=n.getAttribute(key);
      if(v&&v.startsWith('url(#'))n.setAttribute(key,v.replace('url(#','url(#'+prefix));
    }
    return clone;
  }
  let serial=0;
  Object.assign(context,{node,copyMedia});
}
function mountGallery(doc,{node,copyMedia}){
  const one=s=>doc.querySelector(s);
  const visual=one('#intro .visual');
  const items=Array.from(doc.querySelectorAll('.module [data-row]'));
  const slides=items.filter(card=>card.querySelector('img,.fallback'));
  const bar=one('.slidebar'),play=one('.player');
  if(visual?.firstElementChild&&(bar||play)){
    const first=visual.firstElementChild;
    let index=0;
    const update=()=>{
      if(play)play.textContent='Videoyu oynat';
      visual.replaceChildren(first);
      if(index){
        const media=copyMedia(slides[index-1]);
        const holder=node('div');holder.className='slide';holder.append(media);visual.replaceChildren(holder);
      }
      if(bar){
        const label=index?slides[index-1].querySelector('h3,summary,figcaption')?.textContent:'';
        bar.querySelector('span').textContent=(index+1)+' / '+(slides.length+1)+(label?' · '+label:'');
      }
    };
    if(bar&&slides.length){
      bar.hidden=false;
      bar.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
        index=(index+(i?1:slides.length))%(slides.length+1);update();
      });
      update();
    }
    if(play)play.onclick=()=>{
      if(visual.querySelector('video'))return update();
      const video=node('video');video.controls=true;video.playsInline=true;video.muted=true;
      video.src=play.dataset.src;visual.replaceChildren(video);
      play.textContent='Kapağa dön';video.play().catch(()=>{});
    };
  }
}
function mountStore(doc,{node,copyMedia,onVariant}){
  const win=doc.defaultView,body=doc.body;
  const use=k=>body.classList.contains('fx-'+k);
  const button=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b;};
  const lower=s=>s.toLocaleLowerCase('tr-TR');
  // Bir bağlantı yalnız tek ve yayımlanmış bir ürün kodunu hedefleyebilir.
  const products=new Map();
  if(use('quick')&&!onVariant&&['http:','https:'].includes(win.location.protocol)){
    for(const card of doc.querySelectorAll('.shop [data-product-key]')){
      const code=card.dataset.productKey;
      if(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(code))products.set(code,products.has(code)?null:card);
    }
  }
  function shareProduct(item,card){
    const code=card.dataset.productKey;
    if(products.get(code)!==card)return;
    const url=new URL(win.location.href);
    url.search='';url.username='';url.password='';url.hash='urun-'+code;
    const actions=node('div'),status=node('span');
    actions.className='product-share';
    status.setAttribute('role','status');
    const share=button('Ürün bağlantısını kopyala',async()=>{
      try{
        await win.navigator.clipboard.writeText(url.href);
        status.textContent='Bağlantı kopyalandı.';
      }catch{
        let input=actions.querySelector('input');
        if(!input){
          input=node('input');input.readOnly=true;input.value=url.href;
          input.setAttribute('aria-label','Ürün bağlantısı');
          actions.append(input);
        }
        status.textContent='Seçili bağlantıyı kopyalayabilirsin.';
        input.focus();input.select();
      }
    });
    actions.append(share,status);item.append(actions);
  }
  function show(cards,spin=false,route=''){
    const dialog=node('dialog');dialog.className='product-dialog';
    dialog.setAttribute('aria-label',cards.length>1?'Karşılaştır':'Hızlı görünüm');
    const close=button('Kapat ×',()=>{if(dialog.close)dialog.close();else dialog.remove();});
    const observers=[];
    const grid=node('div');dialog.append(close,grid);
    for(const card of cards){
      const item=node('article'),image=copyMedia(card);
      if(spin){
        const frames=Array.from(card.querySelector('template[data-spin]').content.querySelectorAll('img'));
        const photo=node('img'),range=node('input');
        photo.className='spin';photo.draggable=false;photo.alt=card.querySelector('h3').textContent;
        range.type='range';range.min=0;range.max=frames.length-1;range.value=0;
        range.setAttribute('aria-label','Ürünü döndür');
        range.oninput=()=>photo.src=frames[Number(range.value)].getAttribute('src');
        range.oninput();
        photo.onpointerdown=e=>{
          const left=e.clientX,start=Number(range.value);
          photo.setPointerCapture(e.pointerId);
          photo.onpointermove=event=>{
            const step=Math.round((event.clientX-left)*frames.length/Math.max(1,photo.clientWidth));
            range.value=((start+step)%frames.length+frames.length)%frames.length;
            range.oninput();
          };
        };
        photo.onlostpointercapture=()=>photo.onpointermove=null;
        item.append(photo,range);
      }else if(image)item.append(image);
      for(const n of card.querySelectorAll('h3,strong,p,.product-info,.direct,.more')){
        const copy=n.cloneNode(true);
        if(copy.tagName==='DETAILS')copy.open=true;
        item.append(copy);
      }
      if(!spin&&cards.length===1){
        const buy=card.querySelector('[data-buy]');
        if(buy){
          const add=button('',()=>{
            if(buy.disabled||!buy.isConnected)return;
            buy.click();
            close.click();
          });
          add.className='product-buy';
          const price=card.querySelector('strong');
          const sync=()=>{
            add.disabled=buy.disabled;
            add.textContent=buy.textContent;
            if(price)item.querySelector('strong').textContent=price.textContent;
          };
          sync();
          const observer=new win.MutationObserver(sync);
          observer.observe(buy,{attributes:true,attributeFilter:['disabled'],childList:true});
          if(price)observer.observe(price,{childList:true});
          observers.push(observer);
          item.append(add);
        }
        shareProduct(item,card);
      }
      grid.append(item);
    }
    dialog.onclose=()=>{
      for(const observer of observers)observer.disconnect();
      dialog.remove();
      if(route&&win.location.hash==='#'+route){
        try{win.history.replaceState(win.history.state,'',win.location.pathname+win.location.search);}catch{}
        cards[0].querySelector('.store-actions button')?.focus({preventScroll:true});
      }
    };
    body.append(dialog);
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    close.focus();
  }
  for(const shop of doc.querySelectorAll('.shop')){
    const rows=shop.querySelector('.rows'),cards=Array.from(rows.children);
    if(!cards.length)continue;
    const tools=node('div');tools.className='shop-tools';tools.dataset.tools='';
    const output=node('output'),compared=new Set();
    let query='',category='',favorites=false,sort='original';
    const facets=new Map();
    const liked=new Set();
    const groups=new Map();
    for(const card of cards){
      const key=card.dataset.variant;
      if(!key)continue;
      if(!groups.has(key))groups.set(key,{items:[],chosen:card});
      groups.get(key).items.push(card);
    }
    if(groups.size){
      const ordered=cards.flatMap(card=>{
        const group=groups.get(card.dataset.variant);
        return !group?[card]:group.chosen===card?group.items:[];
      });
      if(ordered.some((card,i)=>card!==cards[i])){
        cards.splice(0,cards.length,...ordered);
        rows.replaceChildren(...ordered);
      }
    }
    const favoriteKey=c=>JSON.stringify(['forma-like',doc.title,shop.id,c.dataset.productKey||c.querySelector('h3').textContent]);
    const filter=()=>{
      let count=0;
      for(const card of cards){
        card.hidden=[...facets].some(([key,select])=>select.value&&select.value!==card.dataset[key])||(favorites&&!liked.has(card))||(category&&category!==card.dataset.category)||
          !lower(card.dataset.search).includes(query);
        if(!card.hidden)count++;
      }
      for(const group of groups.values()){
        if(!group.select)continue;
        const {items,select,label}=group;
        const visible=items.filter(card=>!card.hidden);
        if(!visible.length)continue;
        if(!visible.includes(group.chosen))group.chosen=visible[0];
        const current=group.chosen;
        items.forEach((card,i)=>{
          select.options[i].disabled=card.hidden;
          card.hidden=card!==current;
        });
        select.selectedIndex=items.indexOf(current);
        if(label.parentNode!==current)current.querySelector('strong').after(label);
      }
      output.textContent=count?'':'Eşleşen ürün yok.';
    };
    if(use('search')){
      const input=node('input');input.type='search';input.placeholder='Ürün ara';input.setAttribute('aria-label','Ürün ara');
      input.oninput=()=>{query=lower(input.value.trim());filter();};
      const select=node('select');select.setAttribute('aria-label','Ürün sırası');
      for(const [key,label] of [['original','Önerilen sıra'],['asc','Artan fiyat'],['desc','Azalan fiyat'],['name','A → Z']]){
        const option=node('option',label);option.value=key;select.append(option);
      }
      select.onchange=()=>{
        sort=select.value;
        const sorted=cards.slice();
        if(sort!=='original')sorted.sort((a,b)=>{
          if(sort==='name')return a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent,'tr');
          const x=Number(a.dataset.minor),y=Number(b.dataset.minor);
          return !x||!y?Number(!x)-Number(!y):(x-y)*(sort==='asc'?1:-1);
        });
        rows.replaceChildren(...sorted);
      };
      tools.append(input,select);
    }
    let only;
    if(use('favorites')){
      only=button('Favoriler',()=>{favorites=!favorites;only.setAttribute('aria-pressed',String(favorites));filter();});
      only.setAttribute('aria-pressed','false');tools.append(only);
    }
    const compare=button('Karşılaştır',()=>show([...compared]));
    compare.disabled=true;
    if(use('compare'))tools.append(compare);
    const categories=[...new Set(cards.map(c=>c.dataset.category).filter(Boolean))];
    if(use('categories')&&categories.length){
      const list=node('div');list.className='categories';
      for(const cat of ['',...categories]){
        const b=button(cat||'Tümü',()=>{
          category=cat;
          if(facets.has('subcategory'))refreshSubcategories();
          for(const el of list.children)el.setAttribute('aria-pressed',String(el===b));
          filter();
        });
        b.setAttribute('aria-pressed',String(!cat));list.append(b);
      }
      tools.append(list);
    }
    function refreshSubcategories(){
      const select=facets.get('subcategory');
      const available=cards.filter(c=>!category||c.dataset.category===category);
      for(const option of select.options)option.hidden=!!option.value&&!available.some(c=>c.dataset.subcategory===option.value);
      select.value='';
    }
    if(use('categories'))for(const [key,label] of [['subcategory','Alt kategori'],['shade','Renk'],['size','Beden veya boyut']]){
      const values=new Set(cards.map(c=>c.dataset[key]).filter(Boolean));
      if(!values.size)continue;
      const select=node('select');select.setAttribute('aria-label',label);
      for(const value of ['',...values]){
        const option=node('option',value||label+' · Tümü');option.value=value;select.append(option);
      }
      select.onchange=filter;facets.set(key,select);tools.append(select);
    }
    if(tools.children.length){tools.append(output);shop.insertBefore(tools,rows);}
    for(const card of cards){
      const title=card.querySelector('h3').textContent;
      card.dataset.search=[title,card.dataset.category,card.dataset.subcategory,card.querySelector('p').textContent,card.querySelector('.product-label')?.textContent,card.dataset.productKey,card.querySelector('.product-info dl')?.textContent].join(' ');
      const actions=node('div');actions.className='store-actions';
      if(card.querySelector('template[data-spin]'))actions.append(button('360° döndür',()=>show([card],true)));
      if(use('quick'))actions.append(button('Hızlı bak',()=>show([card])));
      if(use('favorites')){
        const key=favoriteKey(card);
        try{if(win.localStorage.getItem(key)==='1')liked.add(card);}catch{}
        const draw=()=>like.setAttribute('aria-pressed',String(liked.has(card)));
        const like=button('',()=>{
          if(liked.has(card))liked.delete(card);else liked.add(card);
          try{if(liked.has(card))win.localStorage.setItem(key,'1');else win.localStorage.removeItem(key);}catch{}
          draw();filter();
        });
        like.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21 3.6 12.5A5.8 5.8 0 0 1 12 4.6a5.8 5.8 0 0 1 8.4 7.9Z"/></svg>');
        like.setAttribute('aria-label',title+' favori');draw();actions.append(like);
      }
      if(use('compare')){
        const add=button('+ Kıyasla',()=>{
          if(compared.has(card))compared.delete(card);
          else if(compared.size<3)compared.add(card);
          else {output.textContent='En fazla üç ürün seçebilirsin.';return;}
          add.textContent=compared.has(card)?'✓ Seçildi':'+ Kıyasla';
          add.setAttribute('aria-pressed',String(compared.has(card)));
          compare.textContent='Karşılaştır ('+compared.size+'/3)';compare.disabled=compared.size<2;filter();
        });
        add.setAttribute('aria-pressed','false');actions.append(add);
      }
      if(actions.children.length)card.append(actions);
    }
    for(const group of groups.values()){
      if(group.items.length<2)continue;
      const label=group.label=node('label','Ürün seçeneği');
      label.className='variant-picker';
      const select=group.select=node('select');
      label.append(select);
      group.items.forEach((card,i)=>{
        const title=card.querySelector('h3').textContent;
        const price=card.querySelector('strong').textContent;
        const option=node('option',title+' · '+price);
        option.value=String(i);
        select.append(option);
        onVariant?.(card,()=>{group.chosen=card;filter();});
      });
      select.onchange=()=>{
        group.chosen=group.items[select.selectedIndex];
        filter();
        select.focus({preventScroll:true});
        select.scrollIntoView({block:'nearest'});
      };
    }
    if(groups.size||products.size||shop.querySelector('.related-products')){
      const reveal=id=>{
        const product=id.startsWith('urun-')&&products.get(id.slice(5));
        const related=id.startsWith('related-')||product;
        const card=product||doc.getElementById(id)?.closest(related?'[data-row]':'[data-variant]');
        if(!card||!rows.contains(card))return;
        if(card.dataset.variant)groups.get(card.dataset.variant).chosen=card;
        filter();
        if(related&&card.hidden){
          query=category='';favorites=false;
          const input=tools.querySelector('input[type=search]');
          if(input)input.value='';
          only?.setAttribute('aria-pressed','false');
          tools.querySelectorAll('.categories button').forEach((button,i)=>button.setAttribute('aria-pressed',String(!i)));
          for(const select of facets.values())select.value='';
          if(facets.has('subcategory'))refreshSubcategories();
          if(card.dataset.variant)groups.get(card.dataset.variant).chosen=card;
          filter();
        }
        if(!card.hidden){
          card.scrollIntoView({block:'center'});
          if(product){
            doc.querySelector('dialog.product-dialog[open]')?.close();
            show([card],false,id);
          }else if(related)card.focus({preventScroll:true});
        }
      };
      filter();
      const follow=()=>reveal(win.location.hash.slice(1));
      if(win.location.hash)follow();
      win.addEventListener('hashchange',follow);
      shop.addEventListener('click',event=>{
        const link=event.target.closest('.related-products a');
        if(link&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)reveal(link.hash.slice(1));
      });
    }
  }
}

const compositionCSS=`
body.edition{background:var(--paper);color:var(--fg)}
.edition.shell-auto header{padding:18px 5%;border-bottom:1px solid #8884}
.edition.shell-auto header>a{display:flex;align-items:center;font:500 38px/1 Georgia,serif;letter-spacing:-.055em}
.edition.shell-auto header>a:before{display:none}
.edition header svg{width:35px;height:38px;margin-right:11px;flex:none}
.edition.shell-auto header nav{font:500 14px Arial,sans-serif;gap:34px}
.edition.shell-auto header nav a:last-child{border:1px solid;border-radius:60px;padding:11px 20px}
.edition #intro .copy small{font:600 11px/1.4 Arial,sans-serif;letter-spacing:.22em;color:inherit}
.edition #intro .copy p{font:400 clamp(16px,1.28vw,21px)/1.6 Arial,sans-serif;max-width:41ch}
.edition #intro .action{margin-top:26px;padding:17px 27px;border-radius:34px;font-weight:500}
.edition .module{padding:4.2% 5% 5.4%}
.edition .module h2{font:400 clamp(34px,4vw,74px)/1.1 Georgia,serif;letter-spacing:-.05em}
.edition .module h2:after{display:none}
.edition .module.auto .rows>article.plain{border:0;padding:0;box-shadow:none;background:transparent;color:inherit}
.edition .module.story.auto{background:var(--stage);color:var(--hero);display:grid;grid-template-columns:1fr 1.4fr;align-items:start}
.edition .story.auto .rows{margin:0}
.edition .story.auto h3{font:400 30px Georgia,serif}
body.atelier.shelf #intro{padding:0;flex-direction:row-reverse;gap:0;align-items:stretch;justify-content:space-between;background:var(--paper);color:var(--fg)}
body.atelier.shelf #intro .visual{width:52%;min-height:44vw;border:none;border-radius:0;box-shadow:none;transform:none}
body.atelier.shelf #intro .copy{width:48%;padding:4% 4% 4% 6%}
body.atelier.shelf #intro .copy small:before{display:inline-block;content:'';width:38px;height:1px;vertical-align:middle;background:currentColor;margin-right:16px}
body.atelier.shelf #intro h1{font:400 clamp(44px,7.5vw,152px)/.96 Georgia,serif;letter-spacing:-.062em;margin:.26em 0}
body.atelier.shelf #intro .action{background:var(--fg);color:var(--paper)}
.atelier .slidebar{margin-top:clamp(24px,3.8vw,62px)}
.atelier .slidebar button{width:38px;height:38px;min-height:38px}
.atelier .shop.auto{position:relative}
.atelier .shop.auto .shop-tools{margin-top:15px}
.atelier .shop.auto .shop-tools output:empty{display:none}
.atelier .shop.auto .rows{gap:2vw;margin-top:30px}
.atelier .shop.auto article.plain>img{aspect-ratio:1.1;border-radius:0}
.atelier .shop.auto .rows article.plain h3{font:400 28px Georgia,serif}
.atelier .shop.auto .rows article.plain strong{font-size:16px;margin:10px 0}
.atelier .shop.auto .rows article.plain p{margin:.25em 0}
.atelier .shop.auto article.plain .more{margin-top:12px}
.atelier .shop.auto article.plain .store-actions button[aria-label]{position:absolute;right:13px;top:13px;background:var(--paper);color:var(--fg);font-size:20px;line-height:1;width:42px;border:0}
@media(min-width:800px){
.atelier.fx-favorites:not(.fx-search):not(.fx-compare):not(.fx-categories) .shop.auto .shop-tools{position:absolute;right:5%;top:4.2vw;margin:0}
.atelier.fx-favorites:not(.fx-search):not(.fx-compare):not(.fx-categories) .shop.auto h2{padding-right:150px}
}
body.feast.table #intro{min-height:clamp(500px,45vw,800px);padding:6% 5%;justify-content:center;align-items:center;background:#181508;color:#fff9e9}
body.feast.table #intro .visual{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:0;overflow:hidden}
body.feast.table #intro .visual>*{border-radius:0}
body.feast.table #intro .visual:after{inset:0;opacity:1;transform:none;border:none;border-radius:0;background:radial-gradient(ellipse,#140e05bb,#120d055c),#120d052b}
body.feast.table #intro .copy{text-align:center;width:100%;text-shadow:0 2px 10px #0006}
body.feast.table #intro .copy p{margin:auto;opacity:1;max-width:48ch}
body.feast.table #intro h1{font:italic 400 clamp(55px,8.6vw,160px)/1 Georgia,serif;letter-spacing:-.055em;margin:.2em 0}
body.feast.table #intro .action{background:#fff7df;color:#382315}
.feast #intro .slidebar{justify-content:center}
.feast .menu.auto h2{text-align:center}
.feast .menu.auto h2:before,.feast .menu.auto h2:after{content:'✳';font:400 .4em Georgia,serif;vertical-align:middle;display:inline-block;margin:0 1em;background:none;height:auto;width:auto}
.feast .menu.auto .rows{grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:32px}
.feast .menu.auto .rows article.plain{display:block;text-align:center}
.feast .menu.auto .rows article.plain img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:50% 50% 5px 5px;margin:0 auto 24px}
.feast .menu.auto .rows article.plain p{margin:10px auto}
.feast .menu.auto .rows article.plain b{display:block;margin:12px auto;max-width:100%}
@media(max-width:680px){
.edition.shell-auto header{padding:15px 5%;gap:12px;justify-content:center}
.edition.shell-auto header nav{gap:12px;font-size:13px;justify-content:center}
.edition.shell-auto header nav a:last-child{padding:7px 11px}
.edition.shell-auto header>a{font-size:30px}
.edition header svg{height:29px;width:28px}
.edition .module{padding:38px 6%}
.edition .module.story.auto{display:block}
.edition .story.auto .rows{margin-top:24px}
body.atelier.shelf #intro{flex-direction:column}
body.atelier.shelf #intro .visual{width:100%;height:81vw}
body.atelier.shelf #intro .copy{width:100%;padding:28px 6%}
body.atelier.shelf #intro h1{font-size:clamp(48px,14vw,80px)}
.atelier .shop.auto .rows{gap:34px;grid-template-columns:minmax(0,1fr)}
body.feast.table #intro{padding:64px 6%;min-height:460px}
body.feast.table #intro h1{font-size:clamp(52px,16vw,84px)}
.feast .menu.auto h2:before,.feast .menu.auto h2:after{margin:0 .6em}
}
`;
function editionMark(key){
  const shape=key==='atelier'?
    '<path d="M14 4h12v6c0 6 10 7 10 16 0 6-4 10-8 11H12c-4-1-8-5-8-11 0-9 10-10 10-16zM7 19q13 8 26 0M5 24q15 8 30 0M14 8h12"/>':
    '<path d="M6 35Q19 29 30 6M13 30Q2 25 7 14q9 6 6 16M20 22Q10 15 16 7q8 5 4 15M24 16Q24 4 35 3q0 10-11 13M15 29q9-8 18-3-7 10-18 3M22 21q6-8 15-6-3 8-15 6"/>';
  return '<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">'+shape+'</svg>';
}

const viewerCSS=`
.portfolio button.photo-open{display:block;position:relative;width:100%;margin:0 0 18px;padding:0;border:0;background:none;cursor:zoom-in}
.portfolio button.photo-open img{display:block;width:100%;margin:0}
.portfolio button.photo-open:after{content:'+';position:absolute;bottom:10px;right:10px;width:36px;line-height:36px;border-radius:50%;font-size:22px;background:#101117d9;color:white}
dialog.photo-viewer{width:min(1080px,96vw);max-height:96vh;background:#151515;color:#fafafa;border:0;padding:16px;text-align:center;overflow:auto;overflow-wrap:anywhere}
dialog.photo-viewer::backdrop{background:#080809e6}
dialog.photo-viewer img{display:block;object-fit:contain;width:100%;height:65vh}
dialog.photo-viewer p{margin:12px auto}
dialog.photo-viewer div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
dialog.photo-viewer button{min-height:44px;padding:8px 13px;color:inherit;background:transparent;border:1px solid #aaa;cursor:pointer}
dialog.photo-viewer button:focus-visible,.photo-open:focus-visible{outline:3px solid #ffb347;outline-offset:3px}
`;

const stayCSS=`
#contact .stay{flex:1 0 100%;min-width:0;border-top:1px solid currentColor;padding-top:2rem}
#contact .stay-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:16px;align-items:end}
.stay label{display:grid;min-width:0;gap:8px;font-size:16px;font-weight:600}
.stay :is(input,button){min-width:0;width:100%;font:inherit;min-height:48px;padding:10px;border:1px solid currentColor;border-radius:4px;background:transparent;color:inherit}
.stay button{background:var(--ink);color:var(--a);border-color:var(--ink);cursor:pointer}
#contact .stay :is(p,a){font-size:16px;line-height:1.55;margin:12px 0;max-width:64ch}
#contact .stay a[hidden]{display:none}
.stay :focus-visible{outline:3px solid currentColor;outline-offset:3px}
`;
function mountStay(doc){
  const form=doc.querySelector('form.stay');
  if(!form)return;
  const {arrival,departure,guests}=form.elements;
  const result=form.querySelector('[role=status]'),link=form.querySelector('a');
  const today=()=>{
    const d=new Date();
    return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  };
  arrival.min=today();
  function clear(){
    result.textContent='';link.hidden=true;link.removeAttribute('href');
    departure.setCustomValidity('');
  }
  form.oninput=clear;
  form.onsubmit=event=>{
    event.preventDefault();clear();
    arrival.min=today();
    if(!form.reportValidity())return;
    const nights=(departure.valueAsNumber-arrival.valueAsNumber)/86400000;
    if(!(nights>0)){
      departure.setCustomValidity('Çıkış tarihi girişten sonra olmalı.');departure.reportValidity();return;
    }
    const date=input=>input.value.split('-').reverse().join('.');
    const text=date(arrival)+' giriş, '+date(departure)+' çıkış, '+nights+' gece, '+guests.value+' konuk için müsaitlik ve fiyat bilgisi alabilir miyim?';
    result.textContent=text;
    link.href='mailto:'+form.dataset.email+'?subject='+encodeURIComponent('Konaklama talebi')+'&body='+encodeURIComponent(text);
    link.hidden=false;
  };
}

function mountViewer(doc){
  const body=doc.body;
  const node=(tag,label='')=>{const n=doc.createElement(tag);n.textContent=label;return n;};
  const button=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b;};
  if(doc.body.classList.contains('fx-lightbox')){
    const pictures=[...doc.querySelectorAll('.portfolio [data-row] > img')];
    if(pictures.length){
      const dialog=node('dialog'),large=node('img'),caption=node('p'),tools=node('div');
      dialog.className='photo-viewer';dialog.setAttribute('aria-label','Fotoğraf gösterimi');
      caption.setAttribute('aria-live','polite');
      let index=0;
      function show(i){
        index=(i+pictures.length)%pictures.length;
        const image=pictures[index];
        large.src=image.src;large.alt=image.alt;
        caption.textContent=(index+1)+' / '+pictures.length+' · '+(image.closest('[data-row]').querySelector('h3')?.textContent||image.alt);
      }
      const close=button('Kapat',()=>dialog.close());
      if(pictures.length>1)tools.append(button('Önceki',()=>show(index-1)),button('Sonraki',()=>show(index+1)));
      tools.append(close);
      dialog.append(large,caption,tools);body.append(dialog);
      dialog.onkeydown=e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1));
        }
      };
      pictures.forEach((image,i)=>{
        const trigger=button('',()=>{show(i);dialog.showModal();close.focus();});
        trigger.className='photo-open';
        trigger.setAttribute('aria-label','Büyüt · '+(image.alt||'Fotoğraf '+(i+1)));
        trigger.setAttribute('aria-haspopup','dialog');
        image.replaceWith(trigger);trigger.append(image);
      });
    }
  }
}
function mountNavigation(doc){
  const header=doc.querySelector('header');
  const button=header?.querySelector('button[data-menu-limit]');
  const details=header?.querySelector('details.jump-menu');
  const toggle=button||details?.querySelector('summary');
  const nav=header?.querySelector('nav');
  if(!toggle||!nav)return;
  if(nav.hasAttribute('data-outline')&&!nav.querySelector('.menu-column')){
    const outline=new Map(JSON.parse(nav.dataset.outline));
    for(const link of [...nav.children]){
      const href=link.getAttribute('href');
      const column=doc.createElement('div');
      column.className='menu-column';
      link.replaceWith(column);
      column.append(link);
      const add=(url,title)=>{
        const child=doc.createElement('a');
        child.href=url;child.textContent=title;
        column.append(child);
      };
      for(const [anchor,title] of outline.get(href)||[])add(href+'#'+anchor,title);
      if(!href?.startsWith('#part-'))continue;
      const section=doc.getElementById(href.slice(1));
      if(!section||section.matches('.tabs,[data-record-search]')||section.querySelector('[data-variant]'))continue;
      for(const card of [...section.querySelectorAll('article[data-row]')].slice(0,5)){
        const title=card.querySelector('h3')?.textContent;
        if(!title)continue;
        if(!card.id)card.id=section.id+'-card-'+card.dataset.row;
        add('#'+card.id,title);
      }
    }
  }
  const compact=()=>!button||header.hasAttribute('data-compact');
  const expanded=()=>details?details.open:button.getAttribute('aria-expanded')==='true';
  function setOpen(value){
    if(details)details.open=value;
    else{
      button.setAttribute('aria-expanded',String(value));
      nav.hidden=compact()&&!value;
    }
  }
  let resize;
  if(button){
    const media=doc.defaultView.matchMedia('(max-width: '+button.dataset.menuLimit+'px)');
    const pending=header.querySelector('details.nav-pending');
    let last;
    function sync(){
      if(last===media.matches)return;
      const initial=last===undefined;
      last=media.matches;
      const inNav=nav.contains(doc.activeElement);
      const onToggle=doc.activeElement===button;
      header.toggleAttribute('data-compact',media.matches);
      button.hidden=!media.matches;
      const keepOpen=initial&&media.matches&&!!pending?.open;
      const transferFocus=initial&&pending?.contains(doc.activeElement);
      if(initial)pending?.remove();
      setOpen(keepOpen);
      if(media.matches&&(transferFocus||(inNav&&!keepOpen)))button.focus({preventScroll:true});
      if(!media.matches&&onToggle)nav.querySelector('a')?.focus({preventScroll:true});
    }
    button.addEventListener('click',()=>setOpen(!expanded()));
    resize=sync;
    media.addEventListener('change',sync);
    sync();
  }
  header.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!compact()||!expanded())return;
    event.preventDefault();
    setOpen(false);
    toggle.focus();
  });
  function outside(event){
    if(compact()&&expanded()&&!toggle.contains(event.target)&&!nav.contains(event.target))setOpen(false);
  }
  doc.addEventListener('click',outside);
  doc.addEventListener('focusin',outside);
  nav.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if(!link||!compact()||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const href=link.getAttribute('href');
    setOpen(false);
    if(!href?.startsWith('#'))return;
    const target=doc.getElementById(href.slice(1));
    if(!target)return;
    if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
    target.focus({preventScroll:true});
  });
  return resize;
}
function mountRecordSearch(doc){
  const node=(name,text='')=>{
    const el=doc.createElement(name);
    el.textContent=text;
    return el;
  };
  const normalize=value=>value.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
  for(const section of doc.querySelectorAll('section[data-record-search]')){
    const list=section.querySelector('.rows');
    const cards=[...list.querySelectorAll('article,figure,details')].filter(el=>el.parentElement.classList.contains('rows'));
    if(!cards.length)continue;
    const fields=new Map();
    const records=cards.map(card=>{
      const values=new Map();
      for(const dt of card.querySelectorAll('.record-fields dt')){
        const key=dt.textContent,value=dt.nextElementSibling.textContent;
        values.set(key,value);
        if(!fields.has(key))fields.set(key,new Set());
        fields.get(key).add(value);
      }
      const text=[...card.querySelectorAll('h3,summary,small,p,blockquote,figcaption,dd,strong,b')].map(el=>el.textContent).join(' ');
      return {card,values,text:normalize(text)};
    });
    const tools=node('div'),query=node('input'),clear=node('button','Temizle'),status=node('span');
    tools.className='record-search';
    tools.setAttribute('role','search');
    tools.setAttribute('aria-label',section.querySelector('h2').textContent||'Koleksiyon');
    query.type='search';
    query.placeholder='Başlık veya içerik ara';
    query.setAttribute('aria-label','Kartlarda ara');
    clear.type='button';
    status.setAttribute('role','status');
    tools.append(query);
    const filters=new Map();
    for(const [label,values] of fields){
      if(values.size<2||values.size>30||[...values].some(v=>v.length>64))continue;
      const select=node('select');
      select.setAttribute('aria-label',label+' filtresi');
      const all=node('option',label+' · Tümü');
      all.value='';
      select.append(all);
      for(const value of [...values].sort((a,b)=>a.localeCompare(b,'tr',{numeric:true}))){
        const option=node('option',value);
        option.value=value;
        select.append(option);
      }
      filters.set(label,select);
      tools.append(select);
    }
    tools.append(clear,status);
    list.before(tools);
    function update(){
      const terms=normalize(query.value).trim().split(/\s+/);
      const active=[...filters].filter(([,select])=>select.value);
      let count=0;
      for(const {card,values,text} of records){
        card.hidden=!terms.every(term=>text.includes(term))||active.some(([key,select])=>values.get(key)!==select.value);
        if(!card.hidden)count++;
      }
      for(const group of list.querySelectorAll('.row-group')){
        group.hidden=!records.some(r=>!r.card.hidden&&group.contains(r.card));
      }
      status.textContent=count?count+' / '+cards.length+' kayıt':'Eşleşen kayıt yok.';
      clear.disabled=!query.value&&!active.length;
    }
    query.oninput=update;
    for(const select of filters.values())select.onchange=update;
    clear.onclick=()=>{
      query.value='';
      for(const select of filters.values())select.value='';
      update();query.focus();
    };
    update();
  }
}
function experienceParts(opts,blocks,preview=false){
  const {flags}=opts,parts=[];
  if(flags.theme)parts.push(mountTheme);
  if(opts.notice.trim()&&opts.deadline)parts.push(mountCountdown);
  if(flags.motion||flags.depth||flags.tilt)parts.push(mountMotion);
  const gallery=flags.rail||opts.film;
  const tools=flags.search||flags.categories||flags.favorites||flags.compare||flags.quick;
  const store=blocks.some(b=>b.kind==='shop'&&(variantGroups(b).size||
    b.rows.some(r=>!r.hidden&&(tools||itemOptions(r).frames.length))));
  if(gallery||store)parts.push(prepareMedia);
  if(gallery)parts.push(mountGallery);
  if(store)parts.push(mountStore);
  if(!preview){
    if(flags.menu)parts.push(mountNavigation);
    if(blocks.some(hasRecordSearch))parts.push(mountRecordSearch);
    if(flags.lightbox)parts.push(mountViewer);
    if(flags.stay)parts.push(mountStay);
  }
  return parts;
}
function experienceScript(parts){
  return '('+mountExperience.toString()+')(document,['+parts.map(fn=>fn.toString()).join(',\n')+']);';
}

// Sekmeler etkinleştirilemezse bütün içerikler normal makaleler olarak okunur.
function mountTabs(doc,onPanel){
  for(const section of doc.querySelectorAll('section.module.tabs')){
    const cards=[...section.querySelectorAll('[data-row]')];
    if(cards.length<2||section.querySelector('[role="tablist"]'))continue;
    const list=doc.createElement('div');
    list.className='tab-strip';list.setAttribute('role','tablist');
    list.setAttribute('aria-label',section.querySelector('h2').textContent.trim()||'Sekmeler');
    const buttons=[];
    function activate(index,focus=false){
      cards.forEach((panel,i)=>{
        const active=i===index;
        panel.hidden=!active;
        buttons[i].tabIndex=active?0:-1;
        buttons[i].setAttribute('aria-selected',String(active));
      });
      if(focus)buttons[index].focus();
    }
    cards.forEach((panel,i)=>{
      const button=doc.createElement('button');
      button.type='button';
      button.textContent=panel.querySelector('h3').textContent.trim()||'Sekme '+(i+1);
      button.id=section.id+'-tab-'+i;
      panel.id=section.id+'-panel-'+i;
      button.setAttribute('role','tab');
      button.setAttribute('aria-controls',panel.id);
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',button.id);
      panel.tabIndex=0;
      button.addEventListener("click",()=>activate(i,true));
      button.addEventListener("keydown",event=>{
        const destination={ArrowRight:(i+1)%cards.length,ArrowLeft:(i+cards.length-1)%cards.length,Home:0,End:cards.length-1};
        if(!Object.hasOwn(destination,event.key)||event.altKey||event.ctrlKey||event.metaKey)return;
        event.preventDefault();activate(destination[event.key],true);
      });
      onPanel?.(panel,()=>activate(i));
      list.append(button);buttons.push(button);
    });
    section.querySelector('.rows').before(list);
    activate(0);
  }
}

// Yerleşik pencere desteği olmayan tarayıcılarda metin kartta okunmaya devam eder.
function mountPanels(doc,native=false){
  if(typeof doc.createElement('dialog').showModal!=='function')return;
  if(native&&!('commandForElement' in doc.createElement('button')))return;
  let index=0;
  for(const card of doc.querySelectorAll('.module:is(.modal,.drawer) article[data-row]')){
    const title=card.querySelector('h3'),copy=card.querySelector('p');
    if(!title||!copy||card.querySelector('.read-more'))continue;
    const trigger=doc.createElement('button');
    trigger.className='read-more';trigger.type='button';
    trigger.textContent='Ayrıntıları aç';
    trigger.setAttribute('aria-label','Ayrıntıları aç · '+title.textContent);
    trigger.setAttribute('aria-haspopup','dialog');
    const content=[...card.children].slice([...card.children].indexOf(copy));
    for(const node of content)node.hidden=true;
    card.append(trigger);
    const id='reading-'+(++index);
    function prepare(){
      const dialog=doc.createElement('dialog');
      dialog.id=id;
      dialog.className='reading-panel'+(card.closest('.drawer')?' side-panel':'');
      const close=doc.createElement('button');
      close.type='button';close.textContent='Kapat';close.autofocus=true;
      const heading=doc.createElement('h2');
      heading.id=id+'-title';heading.textContent=title.textContent;
      dialog.setAttribute('aria-labelledby',heading.id);
      dialog.append(close);
      const tag=card.querySelector('small');
      if(tag?.textContent)dialog.append(tag.cloneNode(true));
      dialog.append(heading);
      const image=card.querySelector('picture,img');
      if(image)dialog.append(image.cloneNode(true));
      for(const node of content){
        const clone=node.cloneNode(true);
        clone.hidden=false;
        dialog.append(clone);
      }
      doc.body.append(dialog);
      if(native){
        close.setAttribute('commandfor',id);close.setAttribute('command','close');
        return;
      }
      close.onclick=()=>dialog.close();
      dialog.onclose=()=>{
        dialog.remove();
        if(trigger.isConnected)trigger.focus({preventScroll:true});
      };
      dialog.onclick=event=>{
        if(event.target!==dialog)return;
        const box=dialog.getBoundingClientRect();
        if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
      };
      dialog.showModal();
    }
    if(native){
      prepare();
      trigger.setAttribute('commandfor',id);trigger.setAttribute('command','show-modal');
    }else trigger.onclick=prepare;
  }
}

function mountNewsletters(doc,preview=false){
  for(const form of doc.querySelectorAll('form.bulletin')){
    const {email:address,topic,server}=form.dataset;
    if(!address&&!server&&!preview)continue;
    const {choice,permission,email}=form.elements;
    const status=form.querySelector('output'),button=form.querySelector('button'),link=status.nextElementSibling;
    const label=form.closest('article').querySelector('h3').textContent;
    function reset(){
      const join=choice.value==='join';
      permission.disabled=permission.parentElement.hidden=!join;
      if(!join)permission.checked=false;
      status.textContent='';
      link.hidden=true;link.removeAttribute('href');
    }
    form.oninput=reset;
    choice.onchange=reset;
    form.onsubmit=async event=>{
      event.preventDefault();
      if(preview||button.disabled)return;
      reset();
      const join=choice.value==='join';
      if(!server){
        const subject=(join?'Bülten kayıt talebi':'Bültenden ayrılma talebi')+' · '+label;
        const body=email.value+' adresine '+(join?'bülten gönderilmesini istiyorum.':'bülten gönderilmesini durdurun.');
        link.href='mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
        status.textContent='Taslak hazır. Talebi e-posta uygulamanızdan gönderin.';
        link.hidden=false;
        return;
      }
      const payload={kind:'newsletter',topic,choice:choice.value,email:email.value,permission:permission.checked};
      button.disabled=email.disabled=choice.disabled=permission.disabled=true;
      status.textContent='Talep gönderiliyor…';
      try{
        const response=await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        const result=await response.json();
        if(response.status===202&&result.pending){
          form.reset();reset();
          status.textContent='İşlemi tamamlamak için e-postanızdaki bağlantıyı 30 dakika içinde açıp onaylayın.';
          return;
        }
        if(response.status!==201||!result.ref){status.textContent=result.error||'Talep kaydedilemedi.';return;}
        form.reset();reset();
        status.textContent='Talebiniz işletmeye iletildi. Takip kodu · '+result.ref;
      }catch{status.textContent='Gönderim doğrulanamadı. Bağlantınızı kontrol edin.';}
      finally{
        button.disabled=email.disabled=choice.disabled=false;
        permission.disabled=choice.value==='leave';
      }
    };
    if(server)button.textContent='Talebi gönder';
    if(preview){button.disabled=true;button.textContent='Önizlemede gönderim kapalı';}
    form.hidden=false;
    form.nextElementSibling.hidden=true;
  }
}

function mountModels(doc,native=false,loadViewer,loadModel){
  let serial=0;
  const element=(tag,label='')=>{
    const node=doc.createElement(tag);
    node.textContent=label;
    return node;
  };
  for(const template of doc.querySelectorAll('template[data-model]')){
    const button=element('button','3B incele');
    button.type='button';button.className='view-model';
    button.setAttribute('aria-haspopup','dialog');
    template.after(button);
    const shell=element('dialog');
    shell.className='product-model';
    doc.body.append(shell);
    if(native){
      shell.id='model-panel-'+(++serial);
      button.setAttribute('commandfor',shell.id);
      button.setAttribute('command','show-modal');
      new MutationObserver(()=>{
        if(shell.open)open();
        else shell.onclose?.();
      }).observe(shell,{attributes:true,attributeFilter:['open']});
    }else button.onclick=()=>{shell.showModal();open();};
    async function open(){
      const title=template.closest('article').querySelector('h3').textContent;
      const dialog=shell,close=element('button','Kapat'),home=element('button','Başa dön');
      const canvas=element('canvas'),status=element('p','Model yükleniyor…'),controls=element('form');
      dialog.setAttribute('aria-label',title+' · 3B görünüm');
      canvas.width=canvas.height=840;
      canvas.setAttribute('aria-label',title+' · sürükleyerek döndür');
      status.setAttribute('role','status');
      close.type=home.type='button';
      controls.hidden=true;
      dialog.append(close,element('h2',title),canvas,status,controls);
      let view,frame=0,drag,poll=0,disposed=false;
      const draw=()=>{
        if(frame||!view)return;
        frame=requestAnimationFrame(()=>{
          frame=0;
          view?.draw(Number(pitch.value)*Math.PI/180,Number(yaw.value)*Math.PI/180,zoom.value/100);
        });
      };
      function range(name,min,max,value){
        const label=element('label',name),input=element('input');
        input.type='range';input.min=min;input.max=max;input.defaultValue=value;input.oninput=draw;
        label.append(input);controls.append(label);return input;
      }
      const yaw=range('Döndür',-180,180,0),pitch=range('Eğim',-90,90,0),zoom=range('Yakınlık',55,220,100);
      home.onclick=()=>{pitch.value=yaw.value=0;zoom.value=100;draw();};
      controls.append(home);
      canvas.onpointerdown=e=>{
        if(!view)return;
        canvas.setPointerCapture(e.pointerId);
        drag={x:e.clientX,y:e.clientY,a:Number(yaw.value),b:Number(pitch.value),id:e.pointerId};
      };
      canvas.onlostpointercapture=()=>{drag=null;};
      canvas.onpointermove=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        const k=240/canvas.clientWidth;
        yaw.value=((drag.a+(e.clientX-drag.x)*k)%360+540)%360-180;
        pitch.value=drag.b+(e.clientY-drag.y)*k;draw();
      };
      close.onclick=()=>dialog.close();
      const cleanup=()=>{
        if(disposed)return;
        disposed=true;
        cancelAnimationFrame(poll);cancelAnimationFrame(frame);
        view?.dispose();dialog.replaceChildren();dialog.onclose=null;button.focus();
      };
      dialog.onclose=cleanup;
      if(native){
        close.setAttribute('commandfor',dialog.id);
        close.setAttribute('command','close');
        home.type='reset';
        canvas.style.cursor='default';canvas.style.touchAction='auto';
        canvas.setAttribute('aria-label',title);
        let prev='';
        function sync(){
          if(!doc.defaultView||!dialog.open){cleanup();return;}
          const state=[pitch.value,yaw.value,zoom.value].join('/');
          if(prev!==state){prev=state;draw();}
          poll=requestAnimationFrame(sync);
        }
        sync();
      }
      try{
        const openView=loadViewer?await loadViewer():createProductView;
        if(disposed||!dialog.open)return;
        const source=doc.getElementById(template.dataset.model);
        const data=source.dataset.file?await loadModel(source.dataset.file):source.content.textContent;
        if(disposed||!dialog.open)return;
        view=await openView(canvas,modelBytes(data));
        if(disposed||!dialog.open){view.dispose();return;}
        status.textContent=view.mode;
        controls.hidden=false;draw();
      }catch{
        canvas.hidden=true;
        status.textContent=loadViewer&&typeof createProductView!=='function'?'Görüntüleyici yüklenemedi. Pencereyi kapatıp tekrar deneyin.':'Bu model açılamadı. Dosyayı ve tarayıcının WebGL 2 desteğini kontrol edin.';
      }
    };
  }
}
function productViewerSource(){
  return [modelBytes,createProductView,mountModels].map(fn=>fn.toString()).join('\n')+'\nmountModels(document);';
}

// Klasörlü çıktılar ilk açılışta yalnızca düğme ve pencere kodunu yükler.
function startModelLoader(){
  const url=new URL('product-view.js',document.currentScript.src).href;
  let request;
  function load(){
    if(!request){
      request=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.onload=()=>typeof createProductView==='function'?resolve(createProductView):reject(Error());
        script.onerror=()=>reject(Error());
        script.src=url;
        document.head.append(script);
      }).catch(error=>{request=null;throw error;});
    }
    return request;
  }
  const files=new Map();
  function loadModel(path){
    if(!/^assets\/model-[0-9a-f]{8}(?:-\d+)?\.js$/.test(path))throw Error();
    if(!files.has(path)){
      const request=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.onload=()=>{
          script.remove();
          if(typeof script.modelData==='string')resolve(script.modelData);
          else reject(Error());
        };
        script.onerror=()=>{script.remove();reject(Error());};
        script.src=path;
        document.head.append(script);
      }).catch(error=>{files.delete(path);throw error;});
      files.set(path,request);
    }
    return files.get(path);
  }
  mountModels(document,false,load,loadModel);
}
function productLoaderSource(){
  return [modelBytes,mountModels,startModelLoader].map(fn=>fn.toString()).join('\n')+'\nstartModelLoader();';
}

// Fotoğraf dizileri. İçerik ve odak noktaları normal sayfa alanlarından gelir.
const photographyCSS={
  negative:`
body.negative{--r:0;background:#111316;color:#f3f2e9}
.negative.shell-dark header{background:#111316;padding:20px 4%;border-bottom:1px solid #ffffff38}
.negative header>a{font-weight:450;letter-spacing:-.06em;font-size:30px}
.negative header>a:before{content:"";display:inline-block;width:.66em;height:.66em;border-radius:50%;background:var(--a);box-shadow:inset -.18em .03em #111316;transform:rotate(-24deg)}
.negative nav a:last-child{border-radius:0;border-width:0 0 1px;padding:7px 0}
body.negative #intro{min-height:clamp(600px,80svh,1100px);align-items:flex-end;padding:8% 4% 4%;background:#101319;color:white}
.negative #intro .visual{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.negative .visual:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#080b11ed,transparent 80%)}
.negative #intro .copy{width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:22px;align-items:end}
.negative .copy small,.negative h1{grid-column:1/-1}
.negative #intro h1{font-size:clamp(52px,10.6vw,208px);line-height:1.07;letter-spacing:-.068em;font-weight:340;margin:0}
.negative .copy p{opacity:1;font-size:17px;max-width:48ch}
.negative #intro .action{margin:0;display:flex;gap:22px;align-items:center;border-radius:0}
.negative .module{padding:7% 4%}
.negative h2{font-weight:380}
.negative .articles .rows{border-top:1px solid #ffffff45;padding-top:32px;gap:6vw}
.negative .articles small{color:var(--a)}
.negative .articles h3{font-weight:420;font-size:clamp(26px,3vw,56px)}
@media(max-width:740px){
body.negative #intro{justify-content:flex-start;min-height:80svh;padding:130px 6% 36px}
.negative #intro .copy{display:flex;align-items:start;flex-direction:column;gap:18px}
.negative #intro h1{font-size:16vw;line-height:.98}
.negative .copy p{font-size:16px}
.negative .visual:after{background:linear-gradient(0deg,#080b11 2%,#080b1188 65%,transparent)}
}`,
  still:`
body.still{background:#221b17;color:#fff5e6;--r:0}
.still.shell-auto header{background:#211814;padding:20px 5%;border-bottom:1px solid #ffffff38}
.still header>a{font-size:clamp(22px,2.1vw,44px);font-weight:530;letter-spacing:-.068em}
.still header>a:not(:has(img)):before{content:"";display:inline-block;width:.72em;height:.72em;vertical-align:-.03em;border:2px solid;border-radius:50%;margin-right:.38em;box-shadow:inset .22em 0 var(--a)}
.still nav a:last-child{padding:0;border:0;border-bottom:1px solid;border-radius:0}
body.still #intro{display:flex;align-items:center;justify-content:flex-end;padding:7% 6%;min-height:clamp(560px,80svh,1040px);background:#201712;color:#fff8ee}
.still #intro .visual{position:absolute;inset:0;width:100%;height:100%}
.still #intro .visual:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 18%,#1d100951 42%,#1d1009af 55%,#1d1009e3)}
.still #intro .copy{width:44%;text-align:left}
.still .copy small{font-size:clamp(11px,1vw,16px);letter-spacing:.19em;font-weight:520}
.still #intro h1{font-size:clamp(58px,8.2vw,165px);font-weight:460;letter-spacing:-.067em;line-height:1.02;margin:.28em 0}
.still .copy p{font-size:clamp(16px,1.25vw,24px);max-width:38ch;opacity:1}
.still #intro .action{display:inline-flex;align-items:center;gap:24px;padding:17px 23px;font-weight:540;border-radius:3px}
.still .module{padding:6% 5%;border-bottom:1px solid #fff3}
.still .portfolio{background:#f5eadd;color:#291b12}
.still h2{font-weight:470;font-size:clamp(36px,5vw,86px)}
.still .portfolio .rows img{aspect-ratio:4/5}
.still .portfolio h3{font-weight:540}
@media(max-width:800px){
body.still #intro{min-height:0;flex-direction:column;gap:0;padding:0}
.still #intro .visual{position:relative;height:min(90vw,54svh)}
.still #intro .visual:after{background:linear-gradient(transparent 60%,#201712)}
.still #intro .copy{width:100%;padding:0 6% 40px;position:relative;margin-top:-28px}
.still #intro h1{font-size:clamp(44px,12vw,80px);margin:.3em 0}
.still .copy p{max-width:44ch}
.still #intro .action{margin-top:20px}
}`,
  kitchen:`
body.kitchen{background:#f9f2de;color:#832609;--r:0}
.kitchen.shell-print header{margin:0 4%;padding:22px 0;border:0;justify-content:space-between}
.kitchen.shell-print header>a{font-size:clamp(30px,3vw,68px);font-weight:680}
.kitchen.shell-print header nav{width:auto;border:0;padding:0}
body.kitchen #intro{padding:0;align-items:stretch;background:#832609;color:#fff5de;min-height:0}
.kitchen #intro .visual{position:relative;inset:auto;flex:1;min-height:48vw}
.kitchen .visual>*{position:absolute}
.kitchen #intro .copy{width:49%;align-self:center;padding:6% 4%}
.kitchen #intro h1{font-size:clamp(50px,7.4vw,162px);font-weight:450;letter-spacing:-.064em;line-height:.98;margin-block:.38em}
.kitchen .copy p{font-size:clamp(16px,1.4vw,26px);opacity:1;max-width:35ch}
.kitchen #intro .action{border-radius:0;background:var(--a);color:var(--ink);padding:17px 24px}
.kitchen .module h2{font-weight:430;font-size:clamp(40px,6vw,110px)}
.kitchen .portfolio .rows{gap:3vw}
@media(max-width:760px){
body.kitchen #intro{flex-direction:column}
.kitchen #intro .visual{width:100%;flex:none;height:76vw}
.kitchen #intro .copy{width:100%;padding:32px 6%}
.kitchen #intro h1{font-size:13vw}
}`
};

const portfolioCSS={
  printbook:`
body.printbook{background:#123c98;color:#fff1bf;--r:0}
.printbook.shell-auto header{padding:20px 5%;margin:0 1%;border-bottom:1px solid #fff1bf61}
.printbook header>a{display:flex;align-items:center;font-size:clamp(28px,2.7vw,52px);font-weight:780;letter-spacing:-.07em}
.printbook header>a:not(:has(img)):before{content:"";width:1.12em;height:1.12em;margin-right:.3em;background:repeating-conic-gradient(currentColor 0 11.25deg,transparent 11.25deg 22.5deg),radial-gradient(currentColor 44%,transparent 45%);border-radius:50%}
.printbook nav a:last-child{border:2px solid;padding:9px 20px}
body.printbook #intro{display:flex;flex-direction:row-reverse;align-items:center;justify-content:space-between;gap:4%;text-align:left;min-height:clamp(540px,52vw,1050px);padding:6%}
.printbook #intro .visual{position:relative;inset:auto;margin:0 1% 0 0;width:50%;height:auto;aspect-ratio:1.08;border-radius:0;overflow:hidden;transform:rotate(4deg);border:clamp(8px,1.1vw,22px) solid #fff1bf;box-shadow:1.2vw 1.3vw 0 #09286f}
.printbook #intro .visual>*{position:absolute;inset:0}
.printbook #intro .copy{width:45%}
.printbook #intro h1{font-weight:770;letter-spacing:-.061em;line-height:.99;font-size:clamp(60px,9vw,190px);margin:.26em 0}
.printbook .copy small{font-weight:580;letter-spacing:.21em}
.printbook .copy p{font-size:clamp(17px,1.42vw,25px);margin:0;max-width:32ch;opacity:1}
.printbook #intro .action{display:inline-flex;align-items:center;gap:18px;border-radius:40px;padding:17px 24px;background:#fff1bf;color:#102d77;font-weight:650}
.printbook .portfolio{background:#fff1bf;color:#102d77}
.printbook .portfolio .rows{gap:clamp(24px,4vw,72px)}
.printbook .portfolio .fallback{aspect-ratio:1.25}
.printbook .module h2{font-size:clamp(40px,5vw,92px);letter-spacing:-.065em}
@media(max-width:800px){
body.printbook #intro{padding:9% 6% 12%;flex-direction:column;align-items:start;gap:36px}
.printbook #intro .visual{width:92%;margin:auto;aspect-ratio:1.42}
.printbook #intro .copy{width:100%}
.printbook #intro h1{font-size:clamp(52px,14vw,98px)}
.printbook .copy p{max-width:40ch}
.printbook #intro .action{margin-top:22px}
}`,
  fieldwork:`
.fieldwork header>a:before{display:none}
body.fieldwork{background:#151d20;color:#f5f7ef;--r:0}
.fieldwork.shell-tech header{background:#151d20;color:var(--a);padding:20px 5%;border-bottom:1px solid #ffffff42}
body.fieldwork #intro{display:grid;grid-template-columns:1.12fr 1fr;gap:4%;align-items:center;background:#151d20;color:#f5f7ef;padding:6% 5%;min-height:0}
.fieldwork #intro .visual{position:relative;inset:auto;grid-column:2;grid-row:1;width:100%;height:42vw;overflow:hidden}
.fieldwork #intro .copy{grid-column:1;grid-row:1;width:100%}
.fieldwork #intro h1{font-size:6.45vw;line-height:1.04;text-transform:none;font-weight:500;margin:30px 0}
.fieldwork .copy small{color:var(--a);font-family:monospace}
.fieldwork .copy p{max-width:34ch;font-size:18px}
.fieldwork #intro .action{border-radius:0;box-shadow:none}
.fieldwork .module{border-top:1px solid #ffffff3b;padding:5%}
.fieldwork .module h2{color:var(--a);text-transform:none;font-weight:450}
@media(max-width:760px){
body.fieldwork #intro{display:flex;flex-direction:column-reverse;gap:32px;padding:38px 6%}
.fieldwork #intro .visual{height:66vw}
.fieldwork #intro h1{font-size:12vw}
}`,
  travelogue:`
body.travelogue{background:#ffdcab;color:#341b32;--r:0}
.travelogue.shell-print header{border:0;border-bottom:1px solid #3b1c343d;justify-content:space-between;margin:0 5%;padding:16px 0}
.travelogue.shell-print header>a{font-weight:540;font-size:clamp(32px,3.1vw,62px);font-style:italic;letter-spacing:-.07em}
.travelogue.shell-print nav{width:auto;border:0;padding:0}
.travelogue.shell-print nav a:last-child{border:1px solid;padding:8px 18px}
body.travelogue #intro{padding:5% 6% 15%;min-height:52vw;align-items:flex-start;display:flex;gap:0}
.travelogue #intro .visual{position:absolute;inset:0;width:100%;height:100%;border-radius:0;overflow:hidden}
.travelogue #intro .copy{width:48%}
@media(min-width:951px){
.travelogue #intro .visual:not(:has([data-landscape=railway])):after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#ffdcab 0%,#ffdcabec 45%,transparent 78%)}
}
.travelogue #intro h1{font-size:7.7vw;letter-spacing:-.065em;line-height:.96;font-weight:420;margin:.23em 0}
.travelogue .copy p{font:clamp(18px,1.57vw,30px)/1.42 Georgia,serif;max-width:32ch;opacity:1}
.travelogue #intro .action{display:inline-flex;align-items:center;gap:20px;padding:15px 23px;border-radius:32px;margin-top:1.6vw}
.travelogue .articles{background:#241c30;color:#ffdcab;padding:6%}
.travelogue .articles h2{font-weight:420;font-style:italic}
.travelogue .articles .rows{border-top:1px solid #ffdcab66;padding-top:24px}
.travelogue .articles h3{font-weight:400;font-size:clamp(26px,2.6vw,50px)}
@media(max-width:950px){
body.travelogue #intro{flex-direction:column-reverse;gap:0;padding:0}
.travelogue #intro .visual{position:relative;width:100%;height:68vw;margin-top:-8vw;mask-image:linear-gradient(transparent,#000 16%)}
.travelogue #intro .copy{width:100%;padding:8% 6% 0}
.travelogue #intro h1{font-size:clamp(48px,13vw,96px)}
.travelogue #intro .action{margin-top:20px}
}`

};

// Bir kapak için yalnız kullanılan düzenin kurallarını yayımla.
function directionCSS(p,q,mode,opts){
  const base=validColor(p.color)?p.color:'#244338';
  const immersive=mode==='wide'||mode==='cinema';
  const natural=['journal','table','shelf'].includes(mode);
  const bold=mode==='poster'||mode==='studio';
  const plain=opts.aesthetic==='auto'&&['classic','modern'].includes(opts.density);
  const mix=(other,weight)=>'#'+[1,3,5].map(i=>Math.round(
    parseInt(base.slice(i,i+2),16)*weight+parseInt(other.slice(i,i+2),16)*(1-weight)
  ).toString(16).padStart(2,'0')).join('');
  const paper=mix(natural?'#fff9eb':'#ffffff',.06);
  const dark=mix('#0a1019',.16);
  const saturated=bold||mode==='canvas';
  const background=immersive?dark:saturated?base:paper;
  const foreground=immersive?'#ffffff':saturated?ink(base):dark;
  const accent=cardContrast({color:base,background})>=3?base:foreground;
  // Başlığın uzunluğu ve en geniş sözcük için ayrı sınırlar.
  const title=String(q.title).trim();
  const words=title.split(/\s+/u);
  const width=word=>Array.from(word).reduce((sum,c)=>sum+
    (p.font==='mono'?.63:/[ilıİjtfr.,]/u.test(c)?.4:/[mMWwĞÜÖ]/u.test(c)?.97:/[A-ZÇĞÖŞÜ]/u.test(c)?.78:.68),0);
  const longest=words.reduce((n,word)=>Math.max(n,width(word)),1);
  const factor=Math.min(1,Math.sqrt(26/Math.max(1,title.length)));
  const size=(max,room)=>Math.min(max*factor,room/longest).toFixed(2)+'vw';
  const side=shellName(p)==='index'?.76:1;
  const [scale,room]=({
    wide:[7.6,40],journal:[7.6,39],grid:[6.6,39],poster:[8,41],cinema:[9.3,69],
    catalog:[6.7,47],canvas:[8.3,76],studio:[6.9,39],table:[7.5,38],shelf:[7,33]
  })[mode];
  const header=shellName(p);
  const shape=natural?'2px':bold?'0':'40px';
  const shared=`
body.${mode}{--cover-base:${background};--cover-ink:${foreground}}
body.${mode} #intro{margin:0;border-radius:0}
body.${mode} #intro h1{font-size:min(${size(scale*side,room*side)},186px);line-height:1.025;letter-spacing:${p.font==='mono'?'-0.055em':'-0.059em'};text-transform:none;text-wrap:balance;hyphens:manual}
body.${mode} #intro .copy p{font-size:clamp(16px,1.28vw,23px);line-height:1.58;max-width:41ch;text-wrap:pretty}
body.${mode} #intro .copy small{font-size:clamp(11px,.92vw,15px);line-height:1.5;letter-spacing:.15em}
body.${mode} #intro .action{display:inline-flex;align-items:center;gap:1.25em;min-height:46px;font-size:clamp(14px,1.05vw,19px);text-align:start}
body.${mode} #intro .action svg{flex:none}
@media(max-width:680px){
 body.${mode} #intro h1{font-size:clamp(24px,${size(12.6,84)},78px)}
 body.${mode} #intro .copy p{font-size:16px}
}
`;
  if(!plain)return shared;
  const chrome=['auto','center','print'].includes(header);
  const colors=`
body.${mode}:not(.alternate){--paper:${paper};--fg:${dark};--stage:var(--cover-base);--hero:var(--cover-ink);--accent:${accent};--on:${ink(accent)};--round:${shape};background:${paper};color:${dark}}
body.${mode}:not(.alternate) #intro{background:var(--cover-base);color:var(--cover-ink)}
body.${mode}:not(.alternate) #intro .copy small{color:inherit}
body.${mode}:not(.alternate) #intro .copy p{opacity:1}
body.${mode}:not(.alternate) #intro .action{background:${accent};color:${ink(accent)};border-radius:${shape};box-shadow:none;font-weight:600}
body.${mode} #intro h1{font-weight:${bold?710:natural?425:560}}
${chrome?`body.${mode}:not(.alternate) header{background:var(--cover-base);color:var(--cover-ink);border-bottom:1px solid color-mix(in srgb,currentColor 22%,transparent)}
body.${mode}:not(.alternate) header>a{letter-spacing:-.055em}
${header==='print'?`body.${mode}.shell-print:not(.alternate)>header{margin-inline:0;padding-inline:6%}`:''}
body.${mode}:not(.alternate) header nav a:last-child{border-radius:${shape}}`:''}
body.${mode} .module h2:after{display:none}
body.${mode} .module h2{line-height:1.1;letter-spacing:-.045em;text-wrap:balance}
body.${mode} .module:is(.features,.prices,.quotes,.team):not(.free)>.rows>article.plain{padding:22px 0;border:0;border-top:1px solid color-mix(in srgb,currentColor 32%,transparent);border-radius:0;background:none}
body.${mode} .module:not(.free)>.rows>article.plain h3{line-height:1.25;text-wrap:balance}
body.${mode}:not(.alternate) #contact{background:${dark};color:${paper};padding-block:clamp(56px,8vw,148px)}
body.${mode}:not(.alternate) #contact a:not(.direct){text-underline-offset:.32em}
`;
  return shared+colors+coverLayouts[mode];
}
const coverLayouts={
  wide:`
body.wide #intro{min-height:clamp(500px,48vw,940px)}
body.wide #intro .visual:after{background:linear-gradient(90deg,var(--cover-base),transparent 66%)}
@media(max-width:680px){
 body.wide #intro{min-height:0;gap:0}
 body.wide #intro .visual:after{background:linear-gradient(var(--cover-base),transparent 30%)}
}`,
  journal:`
body.journal #intro{gap:6%;padding:4% 6% 6%;min-height:0;flex-direction:row-reverse}
body.journal #intro .visual{border-radius:0;min-height:42vw}
body.journal #intro .copy{width:47%}
@media(max-width:680px){
 body.journal #intro{flex-direction:column;gap:28px;padding-bottom:44px}
 body.journal #intro .copy{width:100%}
 body.journal #intro .visual{height:64vw}
}`,
  grid:`
body.grid #intro{padding:5% 6% 6%;min-height:0}
body.grid #intro .visual{min-height:37vw}
body.grid #intro .visual>*{border-radius:0}
body.grid #intro .action{border-radius:8px}
`,
  poster:`
body.poster #intro{flex-direction:row-reverse;align-items:center;justify-content:space-between;gap:6%;padding:6%;min-height:0}
body.poster #intro .visual{width:48%;height:43vw;position:relative;inset:auto}
body.poster #intro .copy{width:46%}
body.poster #intro h1{letter-spacing:-.068em}
@media(max-width:680px){
 body.poster #intro{flex-direction:column-reverse;gap:32px;align-items:stretch}
 body.poster #intro .copy,body.poster #intro .visual{width:100%}
 body.poster #intro .visual{height:68vw}
}`,
  cinema:`
body.cinema #intro{min-height:clamp(550px,78svh,1080px);padding-bottom:5%}
body.cinema #intro .visual:after{background:linear-gradient(0deg,#090b11ef,transparent 94%),linear-gradient(90deg,#12111b80,transparent 85%)}
body.cinema #intro h1{font-style:normal}
body.cinema #intro .copy{max-width:88%}
@media(max-width:680px){body.cinema #intro .copy{max-width:100%}body.cinema #intro{padding-bottom:40px}}`,
  catalog:`
body.catalog #intro{padding:3% 5% 6%;gap:clamp(22px,3vw,58px)}
body.catalog #intro .visual{height:clamp(290px,33vw,740px)}
body.catalog #intro .copy{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:18px 5%}
body.catalog #intro .action{margin-top:12px}
`,
  canvas:`
body.canvas #intro{padding:5% 6%}
body.canvas #intro .visual{border-radius:0;width:min(72vw,1140px);height:clamp(280px,29vw,600px);margin-bottom:32px}
body.canvas #intro h1{margin:.18em auto}
body.canvas #intro .copy p{margin-inline:auto}
@media(max-width:680px){body.canvas #intro .visual{width:100%;height:60vw}}`,
  studio:`
body.studio #intro{min-height:0}
body.studio #intro .visual{min-height:45vw}
body.studio #intro .copy{padding:5%}
@media(max-width:680px){body.studio #intro .copy{padding:32px 6%}}`,
  table:`
body.table #intro .visual{border-radius:50% 50% 4px 4px;box-shadow:none;border-width:0}
body.table #intro h1{font-style:normal}
`,
  shelf:`
body.shelf #intro .visual{min-height:43vw}
body.shelf #intro .copy{padding-block:7%}
body.shelf #intro h1{font-weight:460}
`
};

// Şablon ve sihirbazın ortak sayfa ritmi. Kullanıcının bölüm ve kart kuralları daha sonra yazılır.
function editorialCSS(mode,shell,hasPhoto){
  const literary=['journal','table','shelf'].includes(mode);
  const contrast=['wide','cinema','poster'].includes(mode);
  const compact=shell==='index';
  return `
body header>a:first-child{font-size:clamp(22px,2.15vw,42px)}
body header nav a{font-size:clamp(14px,1.06vw,18px)}
body .module h2,body #contact h2{text-wrap:balance;line-height:1.06;letter-spacing:-.05em}
body .module h2{margin-bottom:0}
body .module:not(.free)>.rows{gap:clamp(18px,2.8vw,54px)}
body .module:is(.features,.quotes):not(.free)>.rows>.plain{border-radius:0;background:transparent;box-shadow:none;border:0;border-top:1px solid currentColor;padding:24px 0 0}
body .module:not(.free)>.rows>.plain h3{line-height:1.17;letter-spacing:-.035em;text-wrap:balance}
body .module:is(.portfolio,.features,.shop):not(.free)>.rows>.plain h3{font-size:clamp(23px,2.2vw,42px)}
body .module:not(.free)>.rows>.plain p{font:400 clamp(16px,1.2vw,20px)/1.58 system-ui,sans-serif;max-width:56ch}
body .module:not(.free)>.rows>.plain small{font:600 12px/1.5 system-ui,sans-serif;letter-spacing:.09em}
body .module .plain small:empty,body #contact p:empty{display:none}
body .module:is(.features,.portfolio):not(.free)>.rows>.plain>img{border-radius:0;aspect-ratio:${literary?'4/5':'3/2'}}
body .module:is(.menu,.schedule,.articles,.story,.timeline,.courses):not(.free)>.rows>article.plain{border:0;border-top:1px solid color-mix(in srgb,currentColor 28%,transparent);padding:clamp(18px,2vw,36px) 0 0;background:transparent;box-shadow:none;border-radius:0}
body .module.story:not(.free)>.rows>article.plain:has(img){border:0;padding:0;gap:6%}
body .module.story:not(.free)>.rows>article.plain img{border-radius:0;aspect-ratio:3/2;object-fit:cover}
body .module.story:not(.free)>.rows>article.plain h3{font-size:clamp(26px,3.2vw,62px);max-width:21ch}
body .module:is(.menu,.schedule,.courses):not(.free)>.rows>article.plain h3{font-size:clamp(21px,1.8vw,38px)}
body .module.schedule:not(.free)>.rows>article.plain strong{font-variant-numeric:tabular-nums;flex-basis:30%;min-width:min-content;max-width:46%;overflow-wrap:break-word}
body #content .module.timeline:not(.free)>.rows{border-inline-start-width:1px}
body #content .module.timeline:not(.free)>.rows>article.plain{border:0;padding:0}
body #content .module.timeline:not(.free)>.rows>article.plain::before{top:.35em;width:10px;height:10px;inset-inline-start:-31.5px}
@media(min-width:960px){
 body .module.story.auto>.rows>article.plain img{width:51%}
 body .module.story.auto>.rows>article.plain>div{flex:1}
 body .module.story.auto>.rows>article.plain:not(:has(img))>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.45fr);gap:8px 6%;width:100%}
 body .module.story.auto>.rows>article.plain:not(:has(img))>div>:is(small,h3){grid-column:1}
 body .module.story.auto>.rows>article.plain:not(:has(img))>div>p{grid-column:2;grid-row:1/3;align-self:center}
}
body .module+.module{border-top:1px solid color-mix(in srgb,currentColor 21%,transparent)}
body #contact{gap:28px;padding-block:clamp(48px,7vw,128px)}
body #contact h2{font-size:clamp(34px,${compact?4:5.3}vw,96px);max-width:16ch}
body #contact>div{max-width:100%;min-width:0}
body #contact a:not(.direct){font:500 clamp(19px,2vw,38px)/1.4 system-ui,sans-serif;letter-spacing:-.025em;text-decoration-thickness:1px;text-underline-offset:.27em}
body footer{padding-block:28px}
${hasPhoto?`
body #intro .visual picture{display:block}
body.table #intro .visual{border-radius:0}
body.poster #intro .visual picture{transform:none;border:0;box-shadow:none}
body.grid #intro .visual{overflow:hidden}
body.grid #intro .visual picture{border-radius:0}
body.cinema #intro .visual:after{background:linear-gradient(0deg,#08090ee6,transparent 86%),linear-gradient(90deg,#11131a61,transparent 78%)}
`:''}
@media(min-width:960px){
 body .module:is(.schedule,.faq,.courses,.menu,.articles):is(.auto,.stack):not([data-record-search]){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.85fr);gap:5%;align-items:start}
 body .module:is(.schedule,.faq,.courses,.menu,.articles):is(.auto,.stack):not([data-record-search])>.rows{margin-top:0;grid-column:2}
 body .module:is(.schedule,.faq,.courses,.menu,.articles):is(.auto,.stack) h2{font-size:clamp(30px,3.3vw,66px)}
 body .module.schedule.auto .rows strong{font-size:clamp(21px,2vw,38px)}
 body .module.menu.auto .rows img{aspect-ratio:1;width:20%;border-radius:0}
 body #contact:not(:has(form)){display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}
 ${literary?`
 body #contact:not(:has(form)){display:flex;flex-direction:column;text-align:center;align-items:center}
 body .module:is(.features,.portfolio):not(.free) h2{text-align:center;margin-bottom:4vw}
 body .module.portfolio.trio>.rows>article:nth-child(2){margin-top:3vw}
 `:contrast?`
 body #contact:not(:has(form)){grid-template-columns:minmax(0,1fr);gap:2vw}
 body #contact h2{max-width:22ch}
 body #contact a:not(.direct){font-size:clamp(24px,3vw,56px)}
 `:''}
}
@media(max-width:680px){
 body .module:not(.free)>.rows{gap:24px}
 body #contact{align-items:flex-start;flex-direction:column}
 body #contact h2{max-width:100%}
 body .module.menu.auto article{flex-wrap:wrap;gap:12px}
 body .module.menu.auto article img{flex-basis:100%;width:100%;aspect-ratio:2}
 body .module.menu.auto article>div{flex:1;min-width:0}
 body .module.menu.auto article>b{font-size:16px}
}`;
}

// Üst çubuk rengi menü yerleşiminden bağımsızdır. Ziyaretçi ayarı yalnız etkin sitelere eklenir.
function logoStyle(opts){
  const bg={light:'#fff',dark:'#12161c',custom:opts.logoColor}[opts.logoSurface];
  const height={small:32,normal:40,large:56,wide:48}[opts.logoSize];
  return `height:${height}px;max-width:min(100%,${opts.logoSize==='wide'?180:110}px);box-sizing:border-box;`+
    (bg?`background:${bg};padding:5px 8px;border-radius:6px;`:'');
}
function siteAppearanceCSS(opts,mode,color,editorial,toggle){
  const panoramic=['cinema','wide','negative'].includes(mode);
  const tone=opts.headerTone==='auto'&&editorial&&panoramic?'cover':opts.headerTone;
  const bg={light:'#ffffff',dark:'#11151c',custom:opts.headerColor,cover:panoramic?'#10141c':color}[tone];
  let css='';
  if(bg){
    const follow=tone==='cover'&&!panoramic;
    css=`body#top>header{background:${follow?'var(--cover-base,'+bg+')':bg};color:${follow?'var(--cover-ink,'+ink(bg)+')':ink(bg)}}
body#top>header>a:before{color:inherit}
body#top.shell-print>header{margin-inline:0;padding-inline:6%}
body#top>header nav a{color:inherit}`;
  }
  if(!toggle)return css;
  const scheme=(color,defaultColor,stage,fg)=>{
    if(color===defaultColor)return `--paper:${color};--stage:${stage};--fg:${fg}`;
    const text=ink(color);
    const surface=Array.from([1,3,5],i=>Math.round(parseInt(color.slice(i,i+2),16)*.92+(text==='#fff'?0:255*.08)).toString(16).padStart(2,'0')).join('');
    return `--paper:${color};--stage:#${surface};--fg:${text}`;
  };
  return css+`
header[data-compact] #site-navigation,.shell-print header>nav{order:2}
@media(min-width:681px){
 .shell-center header:not([data-compact]):has(.switch-mode){display:grid;grid-template-columns:44px minmax(0,1fr) 44px;row-gap:14px;justify-items:center}
 .shell-center header:not([data-compact])>a{grid-column:2;grid-row:1}
 .shell-center header:not([data-compact])>.switch-mode{grid-column:3;grid-row:1}
 .shell-center header:not([data-compact])>:is(nav,details){grid-column:1/-1;grid-row:2;max-width:100%}
}
body#top.shell-print[data-scheme]>header{margin-inline:0;padding-inline:6%}
header button.switch-mode{display:inline-grid;place-items:center;padding:0;width:44px;height:44px;flex:none;border:1px solid color-mix(in srgb,currentColor 38%,transparent);border-radius:50%;background:none;color:inherit}
header .switch-mode:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.switch-mode[aria-pressed=false] svg g,.switch-mode[aria-pressed=true] svg>path{display:none}
body#top[data-scheme=night]{color-scheme:dark;${scheme(opts.nightColor,'#12161c','#1b222b','#f5f6f8')}}
body#top[data-scheme=day]{color-scheme:light;${scheme(opts.dayColor,'#ffffff','#f4f5f7','#17202b')}}
body#top[data-scheme]{--hero:var(--fg);background:var(--paper);color:var(--fg)}
body[class][data-scheme] :is(.module,footer){background:var(--paper);color:var(--fg)}
body[class][data-scheme] #contact,body[data-scheme] .module:nth-of-type(odd){background:var(--stage);color:var(--fg)}
body[data-scheme] .module:not(.free) .rows>article.plain{background:transparent;color:inherit}
body[data-scheme] :is(.module article.plain,h2,footer,:where(#contact)) :is(a:not(.action,.direct),p,small,h3){color:inherit}
body[class][data-scheme] #intro .action{background:var(--fg);color:var(--paper)}
${panoramic?'body[class][data-scheme] #intro{color:white;background:#10141c}':`body[class][data-scheme] #intro{background:var(--stage);color:var(--fg)}
body[class][data-scheme] #intro .copy :where(p,small,h1){color:inherit}`}
${tone==='auto'?'body#top[data-scheme]>header{background:var(--stage);color:var(--fg)}':''}
`;
}

// Sayfa kapağı, seçilen sitenin renklerini, yazı ailesini ve bağlantılarını kullanır.
function coverFormatCSS(format,noImage){
  const root='body[class].cover-'+format+' #intro';
  const shared=`
${root}{margin:0;display:grid;align-items:center;justify-content:stretch;text-align:start;min-height:0;height:auto;gap:0;padding:clamp(32px,4.5vw,90px) 6%;border-radius:0}
${root} .copy{display:block;width:auto;max-width:none;min-width:0;position:relative;inset:auto;align-self:center;margin:0;padding:0;text-align:start;text-shadow:none}
${root} .copy p{max-width:44ch;margin:0;line-height:1.55}
${root} .copy h1{margin:.18em 0 .24em;max-width:100%;line-height:1.02;text-wrap:balance;overflow-wrap:anywhere;letter-spacing:-.052em}
${root} .copy small{display:block;margin:0;color:inherit}
${root} .action{margin:22px 0 0;max-width:100%;white-space:normal}
${root} .visual{display:block;position:relative;inset:auto;z-index:0;min-height:0;min-width:0;width:100%;max-width:100%;margin:0;padding:0;mask-image:none;transform:none;border:0;border-radius:0;box-shadow:none;overflow:hidden;align-self:center}
${root} .visual:after{display:none}
${root} .visual>*{border-radius:0;transform:none;box-shadow:none;border:0}
`;
  if(format==='portrait')return shared+`
${root}{grid-template-columns:minmax(0,1fr) minmax(0,.92fr);column-gap:8%;padding-inline:8%}
${root} .visual{grid-area:1/2;height:clamp(410px,43vw,780px);outline:1px solid color-mix(in srgb,currentColor 50%,transparent);outline-offset:10px}
${root} .copy{grid-area:1/1;border-top:1px solid currentColor;padding-top:22px}
${root} .copy h1{font-size:clamp(32px,5vw,112px);margin-block:.55em}
@media(max-width:800px){
 ${root}{display:flex;flex-direction:column;gap:30px;padding:32px 7% 42px}
 ${root} .visual{order:-1;height:clamp(230px,73vw,490px);outline:0}
 ${root} .copy small{display:flex;align-items:center;gap:14px}
 ${root} .copy small:not(:empty):after{content:"";height:1px;flex:1;background:currentColor;opacity:.38}
 ${root} .copy{width:100%;border:0;padding:0}
 ${root} .copy h1{font-size:clamp(26px,9vw,68px);margin-block:.32em}
}`;
  return shared+`
${root}{grid-template-columns:minmax(0,1fr);border-bottom:1px solid color-mix(in srgb,currentColor 20%,transparent)}
${root} .copy{grid-row:1}
${root} .copy h1{font-size:clamp(28px,${format==='band'?5.6:6.7}vw,128px)}
${root} .visual{grid-row:2;height:clamp(180px,${format==='band'?18:32}vw,660px);margin-top:clamp(24px,3vw,60px)}
@media(min-width:860px){
 ${root} .copy{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);align-items:end;column-gap:6%}
 ${root} .copy small{grid-area:1/1}
 ${root} .copy h1{grid-area:2/1/4/2;margin-bottom:0;align-self:center}
 ${root} .copy p{grid-area:2/2}
 ${root} .copy .action{grid-area:3/2;justify-self:start;align-self:start}
}
@media(max-width:859px){
 ${root} .copy h1{font-size:clamp(24px,9vw,74px);margin-block:.32em}
 ${root} .visual{height:60vw}
 ${format==='spread'? `${root}{padding:32px 0 0}
 ${root} .copy{padding-inline:6%}
 ${root} .visual{height:70vw}
 ${root} .copy h1{font-size:clamp(28px,11.4vw,80px)}`:''}
}
${noImage?`body[class].cover-band #intro .visual:empty{display:none}body.cover-band #intro+.module{padding-top:clamp(32px,4vw,76px)}`:''}`;
}
