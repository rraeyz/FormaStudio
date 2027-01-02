'use strict';
const $=id=>document.getElementById(id);
const frame=$('preview'),panel=$('panel'),modal=$('modal');
const tabs={
  site:['Site','M3 4h18v16H3z M3 9h18 M9 9v11'],
  pages:['Sayfalar','M7 3h10l4 4v12H7z M16 3v5h5 M3 6v16h14'],
  blocks:['Bölümler','M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5'],
  design:['Tasarım','M4 3h16v9H4z M8 12v3h3v6h2v-6h3v-3 M9 3v4 M14 3v6'],
  client:['Müşteri','M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 5 0 0 1 16 0v2z'],
  audit:['Kontrol','M21 12a9 9 0 1 1-9-9 M8 11l4 4L22 4']
};
let state={preferences:{},media:[],templates:[],meta:[],active:0,projects:[fresh(0)]},page=0,tab='site',selected=-1;
let saving=false,temporary=false,lastKey='',lastAt=0,dirty=false,storage,version=0,dragged=null;
const before=[],after=[];
const current=()=>state.projects[state.active];
const sheet=()=>current().pages[page];
const projectTitle=p=>p.projectName||p.brand||'Adsız proje';
const listOptions=values=>Object.fromEntries(values.map(x=>[x,x]));

// Short-lived history is scoped to the active project. Snapshots are ordinary projects.
function connect(){
  return new Promise((resolve,reject)=>{
    const db=indexedDB.open('forma-studio',1);
    db.onupgradeneeded=()=>db.result.createObjectStore('workspace');
    db.onerror=()=>reject(db.error);
    db.onsuccess=()=>resolve(db.result);
  });
}
let revision=0,saveWarning='',damagedRecord=null;
let localSnapshot=null;
function localRecord(){
  return localStorage.getItem('formastudio.v2')??localStorage.getItem('formastudio.v1')??null;
}
function read(){
  return new Promise((resolve,reject)=>{
    const tx=storage.transaction('workspace'),store=tx.objectStore('workspace');
    const data=store.get('v2'),stamp=store.get('revision');
    tx.onabort=()=>reject(tx.error);
    tx.oncomplete=()=>{
      revision=stamp.result??0;
      resolve(data.result);
    };
  });
}
function recordStatus(text,short,warning=false){
  $('status').textContent=text;
  const files=$('files');
  files.dataset.record=short;
  files.classList.toggle('record-warning',warning);
}
function saveStatus(text,warning=''){
  recordStatus(text,warning?(temporary?'Çakışma':'Kayıt hatası'):'Kayıtlı',!!warning);
  saveWarning=warning;
  const notice=$('save-warning');
  if(notice){
    notice.hidden=!warning;
    notice.textContent=warning;
  }
  const rescue=$('save-rescue');
  if(rescue)rescue.hidden=!warning;
  const retry=$('save-retry');
  if(retry)retry.hidden=!warning||temporary;
}
function save(changed=true){
  if(teamEnabled){if(changed)unsaved.add(state.active);teamStatus();return;}
  if(changed)(state.meta[state.active]??=projectMeta()).edited=Date.now();
  if(temporary)return;
  const id=++version;
  const done=()=>{
    if(id!==version)return;
    dirty=false;saving=false;
    saveStatus('✓ Bu cihazda kayıtlı');
  };
  const fail=error=>{
    if(id!==version)return;
    saving=false;
    const reason=temporary?'Başka bir sekme daha yeni bir kayıt oluşturdu. Bu sekmede otomatik kayıt durdu. Yedek alıp sayfayı yenile.':
      error?.name==='QuotaExceededError'?'Depolama alanı dolu. JSON yedeği al, alan aç ve tekrar dene.':
      'Yerel kayıt başarısız. Çıkmadan önce Projeler menüsünden JSON yedeği al.';
    saveStatus(temporary?'Kayıt çakışması':'Kaydedilemedi',reason);
    const notify=!dirty;
    dirty=true;
    if(notify)alert(reason);
  };
  try{
    saving=true;
    recordStatus('Kaydediliyor…','Yazılıyor…');
    if(!storage){
      const write=()=>{
        if(id!==version)return;
        if(localRecord()!==localSnapshot){
          temporary=true;
          fail();
          return;
        }
        const text=JSON.stringify(state);
        localStorage.setItem('formastudio.v2',text);
        localSnapshot=text;
        done();
      };
      // Destekleyen tarayıcılarda karşılaştırma ve yazma tek kilit altında gerçekleşir.
      let locks;
      try{locks=navigator.locks;}catch{}
      if(locks?.request)locks.request('formastudio.v2',write).catch(fail);
      else write();
      return;
    }
    // Read and advance the stamp inside the same serialized write transaction.
    const tx=storage.transaction('workspace','readwrite'),store=tx.objectStore('workspace');
    const stamp=store.get('revision');
    let next,writeError;
    tx.oncomplete=()=>{
      if(next!==undefined){revision=next;done();}
    };
    tx.onabort=()=>fail(writeError||tx.error);
    stamp.onsuccess=()=>{
      if(id!==version)return;
      if((stamp.result??0)!==revision){
        temporary=true;tx.abort();return;
      }
      try{
        next=revision+1;
        store.put(state,'v2');
        store.put(next,'revision');
      }catch(error){writeError=error;tx.abort();}
    };
  }catch(error){fail(error);}
}
window.onbeforeunload=e=>{if(dirty||saving){e.preventDefault();e.returnValue=true;}};
function snapshot(){return {p:current(),page,selected,tab};}
function change(fn,key='',reset=false){
  const newStep=!key||key!==lastKey||Date.now()-lastAt>850;
  if(newStep)before.push(snapshot());
  if(before.length>40)before.shift();
  lastKey=key;lastAt=Date.now();after.length=0;
  const next=structuredClone(current());
  fn(next,next.pages[page]);
  if(newStep&&next.projectName!==current().projectName)recordActivity('renamed');
  state.projects[state.active]=next;
  refresh(!key,reset);save();
}
function travel(source,dest){
  if(!source.length)return;
  dest.push(snapshot());
  const old=source.pop();
  state.projects[state.active]=old.p;page=old.page;selected=old.selected;tab=old.tab;lastKey='';
  refresh();save();
}
function openProject(i,added=false){
  clearLayerState();
  $('dialog').close();state.active=i;page=0;selected=-1;
  before.length=after.length=0;lastKey='';tab=sheet().canvas&&!sheet().blocks.length?'blocks':'site';
  refresh(true,true);save(added);
}
function recordActivity(type,i=state.active){
  if(teamEnabled)return;
  const meta=state.meta[i]??=projectMeta();
  meta.activity.unshift({type,time:Date.now()});
  if(meta.activity.length>activityLimit)meta.activity.pop();
}
function add(p,type='created'){
  const i=state.projects.push(p)-1;
  recordActivity(type,i);
  openProject(i,true);
}
function openPage(i){
  clearLayerState();
  page=i;selected=-1;lastKey='';tab=sheet().canvas&&!sheet().blocks.length?'blocks':'pages';refresh(true,true);
}
function switchTab(name,index=-1){
  tab=name;selected=index;lastKey='';
  controls();document.querySelector('aside').scrollTop=0;
}
// WebKit does not always dispatch media query changes inside a sandboxed preview.
// Native popovers keep keyboard and pointer access when the sandbox blocks listeners.
function previewPageLinks(doc,project){
  const names=fileNames(project),targets=[];
  const hint=doc.querySelector('main[data-empty]>:is(button,a)');
  if(hint){
    // Korumalı çerçevede tıklama dinleyicisi çalışmazsa yerel bağlantıyı izle.
    const link=doc.createElement('a');
    link.append(...hint.childNodes);
    link.href='about:srcdoc#forma-preview-1';
    targets.push({library:true});
    hint.replaceWith(link);
  }
  for(const link of doc.querySelectorAll('a[href]:not(main[data-empty]>a)')){
    const [path,anchor]=link.getAttribute('href').split('#');
    if(!path){
      if(anchor)link.href='about:srcdoc#'+anchor;
      continue;
    }
    const index=names.indexOf(path);
    if(index<0){link.removeAttribute('href');continue;}
    targets.push({index,anchor});
    link.href='about:srcdoc#forma-preview-'+targets.length;
  }
  if(!targets.length)return;
  // Korumalı belgede hashchange engellense bile :target boyut değişimini üst sayfa görebilir.
  const style=doc.createElement('style');
  style.textContent='.preview-route{display:none}.preview-route:target{display:block;position:fixed;inset:0 auto auto 0;width:1px;height:1px;pointer-events:none}';
  doc.head.append(style);
  const observer=new ResizeObserver(entries=>{
    if(frame.contentDocument!==doc){observer.disconnect();return;}
    const active=entries.find(item=>item.contentRect.width&&item.target.matches(':target'));
    if(!active)return;
    observer.disconnect();
    const target=targets[Number(active.target.dataset.route)];
    if(target.library){
      focusLibrary();
      if(frame.contentDocument===doc)frame.srcdoc=frame.srcdoc;
      return;
    }
    openPage(target.index);
    if(target.anchor)frame.addEventListener('load',()=>frame.contentDocument?.getElementById(target.anchor)?.scrollIntoView(),{once:true});
  });
  targets.forEach((_,index)=>{
    const marker=doc.createElement('span');
    marker.className='preview-route';
    marker.id='forma-preview-'+(index+1);
    marker.dataset.route=index;
    doc.body.append(marker);
    observer.observe(marker);
  });
  stageInput.signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
}
function previewNavigation(doc){
  const button=doc.querySelector('.nav-trigger');
  const nav=doc.getElementById('site-navigation');
  if(!button||!frame.hasAttribute('data-parent-input'))return mountNavigation(doc);
  if(!('showPopover' in nav))return;
  const header=button.parentElement;
  const css=doc.createElement('style');
  css.textContent=`
    header[data-compact] #site-navigation[popover]:not(:popover-open){display:none}
    header[data-compact] #site-navigation:popover-open{position:fixed;inset:var(--nav-top) 5% auto;margin:0;
      width:90%;padding:8px 14px;border:1px solid currentColor;background:var(--nav-bg);color:var(--nav-fg);border-radius:8px}
    header:has(:popover-open) .nav-trigger span:before{top:6px;transform:rotate(45deg)}
    header:has(:popover-open) .nav-trigger span:after{top:6px;transform:rotate(-45deg)}`;
  doc.head.append(css);
  button.removeAttribute('aria-expanded');
  function sync(){
    const compact=doc.defaultView.innerWidth<=Number(button.dataset.menuLimit);
    header.toggleAttribute('data-compact',compact);
    button.hidden=!compact;
    if(compact){
      button.setAttribute('popovertarget',nav.id);
      nav.setAttribute('popover','auto');
      const style=doc.defaultView.getComputedStyle(header);
      const background=style.backgroundColor==='rgba(0, 0, 0, 0)'?doc.defaultView.getComputedStyle(doc.body).backgroundColor:style.backgroundColor;
      nav.style.setProperty('--nav-bg',background);
      nav.style.setProperty('--nav-fg',style.color);
      nav.style.setProperty('--nav-top',Math.min(doc.defaultView.innerHeight*.35,button.offsetTop+button.offsetHeight+12)+'px');
    }else{
      button.removeAttribute('popovertarget');
      nav.removeAttribute('popover');
    }
  }
  sync();
  return sync;
}
// Korumalı çerçeve olayları engellediğinde tarayıcının yerleşik seçim davranışını kullan.
function previewTabs(doc){
  if(!frame.hasAttribute('data-parent-input')){
    mountTabs(doc,(card,reveal)=>variantActions.set(card,reveal));
    return;
  }
  const css=doc.createElement('style');
  const rules=['.module.tabs label:has(:checked){font-weight:700;border-color:currentColor}',
    '.module.tabs label:focus-within{outline:3px solid currentColor}',
    '.module.tabs label input{position:absolute;opacity:0;width:1px;height:1px}'];
  doc.querySelectorAll('section.module.tabs').forEach((section,n)=>{
    const cards=[...section.querySelectorAll('[data-row]')];
    if(cards.length<2)return;
    const list=doc.createElement('div');
    list.setAttribute('role','group');
    list.setAttribute('aria-label',section.querySelector('h2').textContent);
    list.className='tab-strip';
    cards.forEach((card,i)=>{
      const label=doc.createElement('label'),input=doc.createElement('input');
      input.type='radio';input.name='tab-strip-'+n;input.checked=i===0;
      input.id='preview-choice-'+n+'-'+i;
      label.textContent=card.querySelector('h3').textContent.trim()||'Sekme '+(i+1);
      label.prepend(input);
      list.append(label);
      card.id='preview-card-'+n+'-'+i;
      rules.push('.module.tabs:not(:has(#'+input.id+':checked)) #'+card.id+'{display:none!important}');
      variantActions.set(card,()=>{input.checked=true;});
    });
    section.querySelector('.rows').before(list);
  });
  css.textContent=rules.join('\n');
  doc.head.append(css);
}
let resizeNavigation;
if(typeof ResizeObserver==='function')new ResizeObserver(()=>resizeNavigation?.()).observe(frame);
function refresh(sync=true,reset=false){
  const p=current();
  if(sync){assignLayers(p);controls();}
  $('undo').disabled=!before.length;
  $('redo').disabled=!after.length;
  const notice=$('filename');
  if(notice)notice.textContent='Dosya · '+fileNames(p)[page];
  if(tab==='pages'){
    updateSearchPreview(p);
    const active=panel.querySelector?.('.line .grow.active');
    if(active){
      const label=sheet().name||'Adsız';
      active.textContent=label;active.title=label;active.setAttribute('aria-label',label);
      active.nextElementSibling.setAttribute('aria-label',label+' yukarı');
      active.nextElementSibling.nextElementSibling.setAttribute('aria-label',label+' aşağı');
    }
  }
  $('jump').replaceChildren(...p.pages.map((q,i)=>new Option(q.name||'Sayfa '+(i+1),i,false,i===page)));
  let scroll=0;
  try{if(!reset)scroll=frame.contentWindow.scrollY;}catch{}
  frame.onload=()=>{
    try{
      const doc=frame.contentDocument;
      attachPreviewEditor(doc);
      attachLayerMarquee(doc);
      drawMeasures(doc);
      renderCardDraft?.();
      resizeNavigation=previewNavigation(doc);
      if(frame.hasAttribute('data-parent-input'))previewPageLinks(doc,p);
      if(doc.querySelector('.module.tabs'))previewTabs(doc);
      if(doc.querySelector('.module:is(.modal,.drawer)'))mountPanels(doc,frame.hasAttribute('data-parent-input'));
      if(doc.querySelector('.site-search'))mountSiteSearch(doc,publicSearchRows(doc.querySelector('main').outerHTML,''));
      if(doc.querySelector('[data-record-search]'))mountRecordSearch(doc);
      if(doc.body.classList.contains('fx-lightbox'))mountViewer(doc);
      if(doc.querySelector('form.bulletin'))mountNewsletters(doc,true);
      if(doc.querySelector('template[data-model]'))mountModels(doc,frame.hasAttribute('data-parent-input'));
      if(doc.querySelector('form.stay'))mountStay(doc);
      if(doc.querySelector('body[class*="fx-"],.player,.announcement time,template[data-spin],[data-variant]'))mountExperience(doc,experienceParts(experience(p),sheet().blocks,true),(card,reveal)=>variantActions.set(card,reveal));
      paintLayers(doc);
      frame.contentWindow.scrollTo(0,scroll);
      doc.addEventListener('click',e=>{
        if(tab==='layers'&&pickLayer(e))return;
        if(e.target.closest('button,input,select,summary,.variant-picker'))return;
        const link=e.target.closest('a');
        if(link){
          e.preventDefault();
          const href=link.getAttribute('href');
          if(href.startsWith('#'))doc.getElementById(href.slice(1))?.scrollIntoView();
          else{
            const [path,anchor]=href.split('#');
            const target=fileNames(p).indexOf(path);
            if(target>=0){
              openPage(target);
              if(anchor)frame.addEventListener('load',()=>frame.contentDocument?.getElementById(anchor)?.scrollIntoView(),{once:true});
            }
          }
        }else{
          if(e.target.closest('dialog'))return;
          const section=e.target.closest('main section');
          if(section&&!document.querySelector('section.full')){
            switchTab('blocks',[...doc.querySelectorAll('main section')].indexOf(section));
          }
        }
      });
    }catch{/* File origins can prevent direct interaction in the frame. */}
  };
  const output=render(p,page,false,'preview');
  if(reset||frame.srcdoc!==output)frame.srcdoc=output;
}
function el(tag,text='',cls=''){
  const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
}
function group(...nodes){const n=el('div','','group');n.append(...nodes);return n;}
function button(text,fn,cls='',label=''){
  const b=el('button',text,cls);b.type='button';b.onclick=fn;
  if(label){b.title=label;b.setAttribute('aria-label',label);}
  return b;
}
function field(label,value,fn,kind='text',options={}){
  const box=el('label',label);
  const input=el(kind==='select'?'select':kind==='area'?'textarea':'input');
  if(kind==='select')Object.entries(options).forEach(([k,v])=>input.add(new Option(v,k)));
  else if(kind==='area')input.rows=3;
  else input.type=kind;
  input.value=value;
  input[(kind==='select'||kind==='color')?'onchange':'oninput']=()=>fn(input.value);
  box.append(input);return box;
}
const select=(label,value,options,fn)=>field(label,value,fn,'select',options);
function property(label,key,scope='site',kind='text'){
  const obj=scope==='site'?current():sheet();
  return field(label,obj[key]??'',v=>change((p,q)=>{(scope==='site'?p:q)[key]=v;},scope+page+key),kind);
}
const photoTypes=['image/jpeg','image/png','image/webp','image/avif'];
async function compressPhoto(f,limit){
  if(!photoTypes.includes(f.type)||f.size>12000000)throw Error();
  const bitmap=await createImageBitmap(f);
  try{return scaledPhoto(bitmap,limit);}
  finally{bitmap.close();}
}
function scaledPhoto(image,limit){
  const scale=Math.min(1,limit/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  const encoded=canvas.toDataURL('image/webp',.86);
  if(!validImage(encoded))throw Error();
  return encoded;
}
function mobilePhotoControl(index=null){
  const card=index!==null;
  const source=q=>card?q.blocks[selected].rows[index]:q;
  const group=el('div'),status=el('p');
  status.setAttribute('role','status');
  if(card&&source(sheet()).mobileImage){
    const row=source(sheet());
    const limit=cardBreaks(row.cardBreaks||current().siteBreaks).phone;
    const saved=Math.round((1-row.mobileImage.length/row.image.length)*100);
    group.append(el('p',limit+' px ve altında mobil kopya'+(saved>0?' · %'+saved+' daha küçük':'')),
      button('Mobil kopyayı kaldır',()=>change((p,q)=>delete source(q).mobileImage),'wide'));
    return group;
  }
  const create=button(card?'Kart için mobil kopya oluştur':'Kapaktan mobil kopya oluştur',async()=>{
    const original=sheet();
    const image=new Image();
    const target=source(original);
    image.src=target.image;
    create.disabled=true;
    status.textContent='Mobil kopya hazırlanıyor…';
    try{
      await image.decode();
      if(!group.isConnected||sheet()!==original)return;
      if(Math.max(image.width,image.height)<=960){
        status.textContent='Görsel zaten 960 piksel veya daha küçük.';return;
      }
      const copy=scaledPhoto(image,960);
      if(copy.length>=target.image.length){
        status.textContent='Küçültülen dosya daha az yer kaplamadığı için ana görsel korundu.';return;
      }
      change((p,q)=>{
        source(q).mobileImage=copy;
        if(!card)q.mobileFocus=imageFocus(q.focus);
      });
    }catch{status.textContent='Mobil kopya oluşturulamadı.';}
    finally{create.disabled=false;}
  },'wide');
  group.append(create,status);
  return group;
}
function modelPicker(value,save){
  const box=el('details'),file=el('input'),note=el('p');
  file.type='file';file.accept='.glb,.gltf';
  file.setAttribute('aria-label','Yerel 3B model');
  note.setAttribute('role','status');
  box.append(el('summary','3B ürün modeli'+(value?' · yüklendi':'')),
    el('p','GLB veya glTF 2.0 · en fazla 8 MiB. Dosyaları ve dokuları modelin içine göm. Modelin tamamı yayımlanır.'),file,note);
  file.onchange=async()=>{
    const old=current(),oldPage=page,oldBlock=selected,asset=file.files[0];
    if(!asset)return;
    file.disabled=true;
    try{
      if(asset.size>8*1024*1024)throw Error();
      const input=new Uint8Array(await asset.arrayBuffer());
      const chunks=[];
      for(let i=0;i<input.length;i+=16384)chunks.push(String.fromCharCode(...input.subarray(i,i+16384)));
      const data=validateModel(btoa(chunks.join('')));
      if(current()===old&&oldPage===page&&oldBlock===selected&&file.isConnected)save(data);
    }catch{note.textContent='Model yüklenemedi. Boyut, sürüm ve gömülü kaynakları kontrol et.';}
    finally{file.value='';file.disabled=false;}
  };
  if(value)box.append(button('3B modeli kaldır',()=>save(''),'wide'));
  return box;
}
function spinPicker(frames,save){
  const box=el('details'),file=el('input');
  file.type='file';file.multiple=true;file.accept=photoTypes.join(',');
  box.append(el('summary','360° ürün görünümü'+(frames.length?' · '+frames.length+' kare':'')),
    el('p','Aynı ürünü farklı açılardan gösteren 2–36 fotoğraf seç. Dosyalar adlarına göre sıralanır.'),file);
  file.onchange=async()=>{
    const old=current(),oldPage=page,oldBlock=selected,photos=Array.from(file.files);
    if(!photos.length)return;
    file.disabled=true;
    try{
      if(photos.length<2||photos.length>36)throw Error();
      const urls=[];
      for(const f of photos.sort((a,b)=>a.name.localeCompare(b.name,'tr',{numeric:true}))){
        urls.push(await compressPhoto(f,800));
        if(current()!==old||page!==oldPage||selected!==oldBlock)throw Error();
      }
      save(urls);
    }catch{alert('Yükleme tamamlanamadı. Her biri en fazla 12 MB olan 2–36 JPEG, PNG, WebP veya tarayıcının desteklediği AVIF seç ve yüklenmesini bekle.');}
    finally{file.value='';file.disabled=false;}
  };
  if(frames.length)box.append(button('Kareleri kaldır',()=>save([]),'wide'));
  return box;
}
function picture(label,value,fn,altText=()=>''){
  const box=el('div');
  const file=el('input');file.type='file';file.accept=photoTypes.join(',');
  file.onchange=async()=>{
    const f=file.files[0];if(!f)return;
    const old=current(),oldPage=page,oldBlock=selected;
    try{
      const url=await compressPhoto(f,1800);
      if(current()!==old||oldPage!==page||oldBlock!==selected)throw Error();
      fn(url);
    }catch{alert('Yükleme tamamlanamadı. En fazla 12 MB JPEG, PNG, WebP veya tarayıcının desteklediği AVIF seç ve yüklenmesini bekle.');}
    file.value='';
  };
  const l=el('label',label);l.append(file);box.append(l);
  if(!teamEnabled)box.append(button('Kütüphaneden seç',()=>mediaDialog(fn),'wide',label+' için kütüphaneden seç'));
  if(value){
    const img=el('img','','preview-photo');img.src=value;img.alt=label;
    const close=()=>$('dialog').close();
    const crop=button('Kırp',()=>cropDialog(value,src=>{
      close();fn(src,altText());
    },close),'wide',label+' görselini kırp');
    box.append(img,crop,button('Görseli kaldır',()=>fn(''),'wide'));
  }
  return box;
}
function move(array,from,to){array.splice(to,0,array.splice(from,1)[0]);}
function sortLine(i,count,label,open,reorder,active){
  const line=el('div','','line');line.draggable=true;
  line.append(el('span','⠿','grip'),button(label,open,'grow'+(active?' active':''),label));
  for(const d of [-1,1]){
    const b=button(d<0?'↑':'↓',()=>reorder(i,i+d),'',label+(d<0?' yukarı':' aşağı'));
    b.disabled=i+d<0||i+d>=count;
    line.append(b);
  }
  line.ondragstart=e=>{dragged=i;e.dataTransfer.setData('text/plain',String(i));};
  line.ondragover=e=>{if(dragged!==null){e.preventDefault();line.classList.add('over');}};
  line.ondragleave=()=>line.classList.remove('over');
  line.ondragend=()=>{dragged=null;line.classList.remove('over');};
  line.ondrop=e=>{
    e.preventDefault();line.classList.remove('over');
    const src=dragged;dragged=null;
    if(src!==null&&src!==i)reorder(src,i);
  };
  return line;
}
function showDialog(title,...nodes){
  const heading=el('h2',title);heading.id='dialog-title';
  $('dialog').setAttribute('aria-labelledby',heading.id);
  modal.replaceChildren(heading,...nodes);
  if(!$('dialog').open)$('dialog').showModal();
  else{
    heading.tabIndex=-1;
    $('dialog').scrollTop=0;
    heading.focus({preventScroll:true});
  }
}
function chooseBlock(title,fn){
  const grid=el('div','','grid');
  for(const [k,v] of Object.entries(kinds)){
    if(k!=='intro'&&k!=='contact')grid.append(button(v,()=>{$('dialog').close();fn(k);}));
  }
  showDialog(title,grid);
}
function heroFields(){
  const languages=el('details','','options');
  languages.append(el('summary','Kapak metinlerinin dili'),el('p','Ekran okuyucunun her metni hangi dilde seslendireceğini seç. Bu ayar metni çevirmez.'));
  for(const [key,label] of Object.entries({title:'Başlığın dili',description:'Açıklamanın dili',cta:'Düğmenin dili'})){
    languages.append(select(label,coverLanguage(sheet().copyLanguages?.[key]),coverLanguages,
      v=>change((p,q)=>setCoverLanguage(q,key,v),'lang'+page+key)));
  }
  return [select('Sayfa kapak düzeni',sheet().coverFormat||'inherit',coverFormats,v=>change((n,q)=>{
    if(v==='inherit')delete q.coverFormat;else q.coverFormat=v;
  })),property('Üst bilgi','tag','page'),property('Ana başlık','title','page'),
    property('Kapak açıklaması','description','page','area'),property('Düğme metni','cta','page'),languages,
    picture('Sayfa kapağı',sheet().image,(v,alt='')=>change((p,q)=>{
      q.image=v;q.alt=alt;q.focus='center center';
      if(!v){q.mobileImage='';q.mobileFocus='';}
    }),()=>sheet().alt),
    ...(sheet().image?[
      property('Görsel açıklaması','alt','page'),
      select('Masaüstü odağı',imageFocus(sheet().focus),focusOptions,v=>change((p,q)=>q.focus=v)),
      picture('Mobil kapak (isteğe bağlı)',sheet().mobileImage,v=>change((p,q)=>q.mobileImage=v)),
      ...(!sheet().mobileImage?[mobilePhotoControl()]:[]),
      select('Mobil odak',pageOptions(sheet()).mobileFocus,focusOptions,v=>change((p,q)=>q.mobileFocus=v)),
      el('p','680 piksel ve altında mobil kapak kullanılır. Ayrı fotoğraf seçmezsen ana görsel kullanılır. İki görsel de aynı açıklamayı paylaşır.')
    ]:[])];
}
function contactFields(){
  return [property('E-posta','contact','site','email'),property('Telefon','phone','site','tel'),
    property('WhatsApp (ülke koduyla)','whatsapp','site','tel'),
    property('Adres ve çalışma saatleri','address','site','area')];
}
function quickFields(info,moreOnly=false){
  function input(label,key,type='text',auto='off'){
    const box=field(label,info[key]||'',v=>info[key]=v,type);
    box.children[0].autocomplete=auto;
    return box;
  }
  const more=[input('Telefon numarası','phone','tel','tel'),input('WhatsApp (ülke koduyla)','whatsapp','tel'),
    input('Açık adres','address','text','street-address')];
  return moreOnly?more:[
    input('Marka veya ad soyad','brand','text','organization'),input('Sayfa başlığı','title'),
    input('Kısa açıklama','description','area'),input('E-posta adresi','contact','email','email'),...more
  ];
}
function quickInfo({initial,sample,back}={}){
  const q=sample?sample.pages[0]:sheet();
  const info=initial?{...initial}:{...(sample||current()),title:q.title,description:q.description};
  const form=el('form','','quick-info'),error=el('p');
  error.setAttribute('role','alert');
  const inputs=quickFields(info);
  const submit=button(initial?'Boş sayfayı aç':sample?'Siteyi oluştur':'Değişiklikleri kaydet',null,'wide primary');
  submit.type='submit';
  form.append(...inputs,error,submit);
  if(back)form.append(button('Önizlemeye dön',back,'wide'));
  form.oninput=()=>error.textContent='';
  form.noValidate=true;
  form.onsubmit=e=>{
    e.preventDefault();
    const [brand,title,description,contact,phone,whatsapp,address]=inputs.map(box=>box.children[0].value.trim());
    const fail=(i,message)=>{error.textContent=message;inputs[i].children[0].focus();};
    if(contact&&!validEmail(contact))return fail(3,'E-posta adresini kontrol et.');
    if(phone&&!/^\+?[\d ()-]{6,25}$/.test(phone))return fail(4,'Telefon numarasını kontrol et.');
    if(whatsapp&&!whatsAppNumber(whatsapp))return fail(5,'WhatsApp numarasını ülke koduyla yaz.');
    const site={brand,contact,phone,whatsapp,address};
    if(initial)return add(blankProject({...site,title,description}));
    const apply=(p,page)=>{Object.assign(p,site);Object.assign(page,{title,description});};
    if(sample){
      const copy=structuredClone(sample);
      apply(copy,copy.pages[0]);
      return add(copy);
    }
    $('dialog').close();
    change(apply);
  };
  showDialog(initial?'Boş sayfayla başla':'Bilgileri düzenle',
    el('p',initial?'Tüm alanlar isteğe bağlı. Kapak ve iletişim eklediğinde bu bilgileri kullanacağız.':
      'Başlık ve açıklama bu sayfada, marka ve iletişim bilgileri tüm sitede kullanılır.'),form);
}
function sitePanel(p){
  const heading=el('div','','site-heading');
  heading.append(el('h2','Site bilgileri'),button('+ Yeni site oluştur',wizard));
  panel.append(heading,button('Bilgileri düzenle',()=>quickInfo(),'wide'),
    button('Tarifle oluştur veya düzenle',()=>briefDialog(true),'wide brief-open'),
    ...(sheet().blocks.some(sortableCards)?[button('Kartları sürükleyerek sırala',startCardMove,'wide')]:[]),
    select('Site türü',p.sector,listOptions(briefs.map(b=>b[0])),v=>add(fresh(briefs.findIndex(b=>b[0]===v)))),
    el('p','Tür değişince yeni bir proje açılır. Mevcut çalışman Projeler’de kalır.'),
    property('Marka adı','brand'),el('hr'),el('h3',sheet().name+' · Kapak'),...heroFields(),
    el('hr'),el('h3','Ortak bilgiler'),property('Randevu bağlantısı (HTTPS)','bookingLink','site','url'),property('Gizlilik bağlantısı (HTTPS)','privacy','site','url'),...contactFields(),
    property('Site adresi (https://…)','url','site','url'),button('Logo ve favicon tasarla',brandStudio,'wide'),
    picture('Marka logosu',p.logo,v=>change(n=>{n.logo=v;delete n.mark;})),
    ...(p.logo?logoSettings(p):[]),
    picture('Sekme simgesi (favicon)',p.favicon||'',v=>change(n=>n.favicon=v)));
  const legal=el('details','','options');
  legal.append(el('summary','Yasal bilgiler'),el('p','Doldurduğun metinler her sayfanın sonunda herkese açık görünür. İşletmene uygun metinleri yayımlamadan önce incelet.'),
    property('Kişisel verilerin işlenmesi','privacyText','site','area'),property('Kullanım koşulları','termsText','site','area'),
    property('Satış ve iade koşulları','salesText','site','area'));
  panel.append(select('Site genelinde arama',p.siteSearch?'on':'off',{off:'Kapalı',on:'Açık'},v=>change(project=>project.siteSearch=v==='on')),legal);
  serviceControls(p);
}
function logoSettings(p){
  const opts=visualOptions(p);
  const preview=el('div','','logo-surfaces');
  for(const [label,bg] of [['Açık zeminde','#f5f5f5'],['Koyu zeminde','#12161c']]){
    const sample=el('div'),img=el('img');
    sample.style.background=bg;
    img.alt=label+' logo';
    img.src=p.logo;
    img.style.cssText=logoStyle(opts);
    sample.append(img);preview.append(sample);
  }
  return [preview,
    select('Başlıkta marka',opts.logoOnly?'logo':'both',{both:'Logo ve marka adı',logo:'Yalnız logo'},v=>change(n=>n.logoOnly=v==='logo')),
    select('Logo boyutu',opts.logoSize,logoSizes,v=>change(n=>n.logoSize=v)),
    select('Logo zemini',opts.logoSurface,logoSurfaces,v=>change(n=>n.logoSurface=v)),
    ...(opts.logoSurface==='custom'?[field('Logo zemin rengi',opts.logoColor,v=>change(n=>n.logoColor=v),'color')]:[])];
}
function updateSearchPreview(p){
  const box=$('search-preview');
  if(!box)return;
  const meta=metadata(p,p.pages[page]),base=baseURL(p);
  const url=(base||'https://ornek.com/')+(page?fileNames(p)[page]:'');
  box.replaceChildren(el('small',url),el('div',meta.title),el('p',meta.description),
    el('small',meta.title.length+' karakter · Açıklama '+meta.description.length+'/160'));
}
function createPageDialog(){
  let name='',slug='',kind='contact';
  const file=el('p');
  file.setAttribute('aria-live','polite');
  const create=button('Sayfayı oluştur',()=>{
    if(!name)return;
    const next=newPage(name,kind);
    next.slug=slug;
    $('dialog').close();
    change(n=>{page=n.pages.push(next)-1;selected=-1;if(next.canvas)tab='blocks';},'',true);
    document.querySelector('aside').scrollTop=0;
  },'primary wide');
  const update=()=>{
    create.disabled=!name;
    const pages=[...current().pages,{name,slug}];
    file.textContent=name?'Dosya · '+fileNames({pages}).at(-1):'Sayfa adı menüde ve ilk kapak başlığında görünür.';
  };
  const title=field('Sayfa adı','',v=>{name=v.trim();update();});
  const input=title.children[0];
  input.placeholder='Örn. Gözlem Günlüğü';
  input.required=true;
  const address=field('Sabit adres (isteğe bağlı)','',v=>{slug=v.trim();update();});
  address.children[0].placeholder='Sayfa adından otomatik oluşur';
  for(const control of [input,address.children[0]])control.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(!create.disabled)create.click();}
  };
  const options={blank:'Boş sayfa',contact:'Sadece kapak ve iletişim'};
  for(const [k,label] of Object.entries(kinds))if(k!=='intro'&&k!=='contact')options[k]=label;
  update();
  showDialog('Yeni sayfa',title,address,file,
    select('Başlangıç içeriği',kind,options,v=>kind=v),
    el('p','Daha sonra Bölümler sekmesinden istediğin içeriği ekleyebilirsin.'),create);
  input.focus?.();
}
function pageAppearance(p,q){
  const opts=experience(p);
  const box=el('div','','page-appearance');
  function fieldColor(key,label,defaultColor){
    return field(label,q[key]||defaultColor,v=>change((n,s)=>s[key]=v),'color');
  }
  box.append(el('h3','Bu sayfanın görünümü'),
    select('Üst çubuk tercihi',q.headerColor?'page':'site',{site:'Siteyle aynı',page:'Sayfaya özel'},v=>change((n,s)=>{
      if(v==='site')delete s.headerColor;
      else s.headerColor=opts.headerTone==='custom'?opts.headerColor:p.color;
    })));
  if(q.headerColor){
    box.append(fieldColor('headerColor','Sayfanın üst çubuk rengi',p.color));
    if(q.image)box.append(headerPalette(q.image,{headerTone:'custom',headerColor:q.headerColor},true));
  }
  if(opts.flags.theme){
    box.append(select('Sayfa teması',q.visitorMode?'page':'site',{site:'Siteyle aynı',page:'Sayfaya özel'},v=>change((n,s)=>{
      if(v==='site'){delete s.dayColor;delete s.nightColor;delete s.visitorMode;}
      else Object.assign(s,{dayColor:opts.dayColor,nightColor:opts.nightColor,visitorMode:opts.visitorMode==='design'?'day':opts.visitorMode});
    })));
    if(q.visitorMode)box.append(
      select('Sayfanın ilk görünümü',q.visitorMode,visitorModes,v=>change((n,s)=>s.visitorMode=v)),
      fieldColor('dayColor','Sayfanın gündüz zemini',opts.dayColor),
      fieldColor('nightColor','Sayfanın gece zemini',opts.nightColor),
      el('p','Ziyaretçi görünümü değiştirdiğinde diğer sayfalarda da kendi seçimi geçerli olur.'));
  }else box.append(el('p','Sayfaya özel tema için Tasarım bölümünde gündüz / gece düğmesini göster.'));
  return box;
}
function pagePanel(p,q){
  panel.append(el('h2','Sayfalar'),el('p','İlk sayfa ana sayfadır. Menü, sayfa sırasını takip eder.'));
  p.pages.forEach((s,i)=>panel.append(sortLine(i,p.pages.length,s.name||'Adsız',()=>openPage(i),(a,b)=>{
    change(n=>{const keep=n.pages[page];move(n.pages,a,b);page=n.pages.indexOf(keep);});
  },page===i)));
  panel.append(button('+ Sayfa ekle',createPageDialog,'wide primary'),property('Menü adı','name','page'),
    ...(page?[property('Sabit adres (uzantısız)','slug','page'),el('p','Boş bırakırsan adres menü adından oluşur. Aynı adreslerde dosya adına sayı eklenir.')]:[]),
    Object.assign(el('p','Dosya · '+fileNames(p)[page]),{id:'filename'}),
    select('Kapak düğmesi',q.next?'next':'local',{local:'İlk içerik bölümüne git',next:'Sonraki sayfaya geç'},v=>change((n,s)=>s.next=v==='next')),
    ...heroFields(),pageAppearance(p,q),
    el('h3','Arama ve paylaşım'),
    el('p','Boş alanlarda marka ve kapak metinleri kullanılır. Arama sonucu örneği aşağıda.'),
    property('SEO başlığı','seoTitle','page'),property('SEO açıklaması','seoDescription','page','area'),
    Object.assign(el('div','','search-preview'),{id:'search-preview'}),
    button('Sayfayı çoğalt',()=>change(n=>{
      const copy=copyLayer(n.pages[page]);copy.name+=' (2)';copy.slug='';page=n.pages.push(copy)-1;
    }),'wide'));
  updateSearchPreview(p);
  if(p.pages.length>1)panel.append(button('Sayfayı kaldır',()=>{
    const count=linkedViews(p,q.blocks).length;
    if(confirm(q.name+' sayfası kaldırılsın mı?'+(count?' '+count+' bağlı bölüm bağımsız kopyaya dönüşecek.':'')))change(n=>{
      for(const link of linkedViews(n,n.pages[page].blocks))detachSection(n,link);
      n.pages.splice(page,1);page=Math.max(0,page-1);
    });
  },'wide danger'));
}

function sharedRecords(p,b){
  const targets=p.pages.filter(q=>q!==sheet());
  const links=linkedViews(p,[b]);
  const box=el('details','','options');
  box.append(el('summary','Başka sayfada göster · '+links.length),
    el('p','Bağlı bölümlerde kayıtlar ve özel alanlar buradan güncellenir. Başlık ve yerleşim sayfaya özeldir.'));
  if(!targets.length)box.append(el('p','Önce Sayfalar sekmesinden ikinci bir sayfa ekle.'));
  else{
    let target=targets[0].layerId;
    const options=Object.fromEntries(targets.map(q=>[q.layerId,q.name||'Adsız sayfa']));
    box.append(select('Hedef sayfa',target,options,v=>target=v),
      button('Bağlı bölüm ekle',()=>change((next,sourcePage)=>{
        const source=sourcePage.blocks[selected];
        page=next.pages.findIndex(q=>q.layerId===target);
        const dest=next.pages[page];
        selected=dest.blocks.findIndex(item=>item.kind==='contact');
        if(selected<0)selected=dest.blocks.length;
        dest.blocks.splice(selected,0,linkedSection(source));
      },'',true),'wide primary'));
  }
  for(const link of links){
    const index=p.pages.findIndex(q=>q.blocks.includes(link));
    box.append(button(p.pages[index].name+' · '+link.title,()=>{
      openPage(index);
      switchTab('blocks',p.pages[index].blocks.indexOf(link));
    },'wide'));
  }
  panel.append(box);
}
function linkedControls(p,b,edit){
  const {block:source,page:origin}=collectionSource(p,b.recordSource);
  const pageIndex=p.pages.indexOf(origin);
  const set=(key,value)=>edit(item=>item[key]=value);
  panel.append(el('h3','Bağlı koleksiyon'),el('p',origin.name+' · '+source.title+' · '+source.rows.filter(r=>!r.hidden).length+' yayında'),
    button('Kaynak kayıtları düzenle',()=>{
      openPage(pageIndex);
      switchTab('blocks',origin.blocks.indexOf(source));
    },'wide primary'),
    field('Bölüm başlığı',b.title,value=>edit(item=>item.title=value,'section'+selected)),
    select('Yerleşim',b.placement,placements,v=>set('placement',v)),
    select('Kart stili',b.tone,treatments,v=>set('tone',v)),
    ...(b.kind==='tabs'?[]:[select('Kartlarda arama',hasRecordSearch(b)?'on':'off',{off:'Kapalı',on:'Arama ve filtreleri göster'},v=>set('recordSearch',v==='on'))]),
    button('Bağımsız kopyaya dönüştür',()=>change((next,q)=>detachSection(next,q.blocks[selected])),'wide'),
    el('p','Bağımsız kopya mevcut kayıtları korur. Sonraki kaynak değişiklikleri buraya yansımaz.'),
    button('Bağlı bölümü kaldır',()=>change((n,s)=>{s.blocks.splice(selected,1);selected=-1;}),'danger wide'));
}
function collectionPanel(block,edit){
  const definitions=recordSchema(block);
  const box=el('details','','options collection-settings');
  box.append(el('summary','Koleksiyon alanları · '+definitions.length),
    el('p','Her öğeye aynı alanlar eklenir. Yeni alanlar yalnızca projede saklanır. Kartlarda göstermek için yayın görünürlüğünü değiştir.'));
  function commit(fn){
    edit(fn);
    const next=panel.querySelector('.collection-settings');
    next.open=true;
    next.querySelector('summary').focus({preventScroll:true});
  }
  if(!['shop','tabs'].includes(block.kind))box.append(select('Kartlarda arama',hasRecordSearch(block)?'on':'off',
    {off:'Kapalı',on:'Arama ve filtreleri göster'},value=>commit(b=>b.recordSearch=value==='on')));
  for(const [i,definition] of definitions.entries()){
    const item=el('div','','tile');
    const name=field('Alan adı',definition.label,()=>{});
    const input=name.children[0];
    input.maxLength=80;
    input.oninput=()=>input.setCustomValidity('');
    const rename=button('Adı güncelle',()=>{
      const value=input.value.trim();
      if(!value||definitions.some((d,j)=>j!==i&&d.label.toLocaleLowerCase('tr')===value.toLocaleLowerCase('tr'))){
        input.setCustomValidity('Benzersiz bir alan adı gir.');input.reportValidity();return;
      }
      commit(b=>b.recordFields[i].label=value);
    });
    const remove=button('Sil',()=>{
      if(!confirm(definition.label+' alanı tüm öğelerdeki değerleriyle silinsin mi?'))return;
      commit(b=>{
        b.recordFields.splice(i,1);
        for(const row of b.rows)if(row.recordValues)delete row.recordValues[definition.id];
        if(!b.recordFields.length)delete b.recordFields;
      });
    },'danger',definition.label+' alanını sil');
    item.append(el('h3',recordTypes[definition.type]),name,group(rename,remove),
      select(definition.label+' görünürlüğü',definition.visible?'public':'local',
        {local:'Yalnızca projede',public:'Kartta göster'},value=>commit(b=>b.recordFields[i].visible=value==='public')));
    box.append(item);
  }
  if(definitions.length<24){
    const form=el('form');
    const name=field('Yeni alan adı','',()=>{}),input=name.children[0];
    input.required=true;input.maxLength=80;input.placeholder='Ör. Teslim tarihi';
    input.oninput=()=>input.setCustomValidity('');
    const type=select('Alan türü','text',recordTypes,()=>{});
    const add=el('button','Alan ekle','wide primary');
    add.type='submit';
    form.append(name,type,add);
    form.onsubmit=e=>{
      e.preventDefault();
      const label=input.value.trim();
      if(!label||definitions.some(d=>d.label.toLocaleLowerCase('tr')===label.toLocaleLowerCase('tr'))){
        input.setCustomValidity('Benzersiz bir alan adı gir.');input.reportValidity();return;
      }
      let n=1;
      while(definitions.some(field=>field.id==='f'+n))n++;
      commit(b=>(b.recordFields??=[]).push({id:'f'+n,label,type:type.children[0].value,visible:false}));
    };
    box.append(form);
  }else box.append(el('p','Bu bölümde 24 alan kullanılıyor.'));
  return box;
}
function collectionInputs(card,b,row,i,edit){
  for(const {id,label,type,visible} of recordSchema(b)){
    const control=field(label+(visible?'':' · yalnızca projede'),row.recordValues?.[id]??'',value=>{
      if(!input.validity.valid){input.reportValidity();return;}
      edit(item=>{
        const target=item.rows[i];
        if(value)(target.recordValues??={})[id]=value;
        else if(target.recordValues)delete target.recordValues[id];
      },'record-'+b.layerId+'-'+row.layerId+'-'+id);
    },type);
    const input=control.children[0];
    if(type==='number')input.step='any';
    if(type==='text')input.maxLength=2000;
    if(type==='date')input.max='9999-12-31';
    card.append(control);
  }
}
function blockPanel(p,q){
  const b=q.blocks[selected];
  if(!b){
    panel.append(el('h2','Bölümler'),button('Katmanları aç',()=>switchTab('layers'),'wide'),el('p','Sırayı sürükleyerek değiştir. Önizlemede başlığa veya metne çift tıklayarak düzenleyebilirsin.'));
    if(q.canvas){
      panel.append(button('Bilgileri düzenle',()=>quickInfo(),'wide'));
      const controls=group();
      for(const [key,label] of [['showHeader','Üst bilgi'],['showFooter','Alt bilgi']]){
        const toggle=button(label,()=>change((n,s)=>s[key]=!s[key]));
        toggle.setAttribute('aria-pressed',String(q[key]));
        controls.append(toggle);
      }
      panel.append(controls);
    }
    q.blocks.forEach((item,i)=>panel.append(sortLine(i,q.blocks.length,item.title||kinds[item.kind],
      ()=>switchTab('blocks',i),(a,b)=>change((n,s)=>move(s.blocks,a,b)),false)));
    if(!q.canvas)panel.append(button('+ Bölüm ekle',()=>chooseBlock('Bölüm seç',kind=>{
      change((n,s)=>{
        const target=s.blocks.findIndex(b=>b.kind==='contact');
        selected=target>0?target:s.blocks.length;s.blocks.splice(selected,0,block(kind));
      });
    }),'wide primary'));
    const library=sectionLibrary(q);
    if(q.canvas)library.open=true;
    panel.append(library);
    if(q.blocks.some(item=>item.kind==='shop')){
      for(const [kind,title] of [['story','Marka hikâyesi'],['quotes','Müşteri değerlendirmeleri'],['portfolio','Instagram galerisi']]){
        panel.append(button('+ '+title,()=>change((n,s)=>{
          const section=block(kind);section.title=title;
          if(kind==='portfolio')section.rows=[row(['','Gönderi',''])];
          const contact=s.blocks.findIndex(item=>item.kind==='contact');
          selected=contact<0?s.blocks.length:contact;
          s.blocks.splice(selected,0,section);
        }),'wide'));
      }
      panel.append(el('p','Instagram için fotoğraf ve gönderi bağlantılarını elle ekle.'));
    }
    return;
  }
  panel.append(button('← Tüm bölümler',()=>switchTab('blocks'),'back'),el('h2',kinds[b.kind]));
  const edit=(fn,key)=>change((n,s)=>fn(s.blocks[selected]),key);
  if(b.placement!=='free')panel.append(button('Bölüm varyantları',()=>variantDialog(sheet().blocks[selected],edit),'wide'));
  if(b.kind==='intro'||b.kind==='contact'){
    if(q.canvas&&!b.locked)panel.append(button('Bölümü kaldır',()=>change((n,s)=>{
      s.blocks.splice(selected,1);selected=-1;
    }),'wide'));
    panel.append(sectionInspector(edit));
    if(b.kind==='intro')panel.append(sectionInspector(edit,'tag'),sectionInspector(edit,'visual'));
    panel.append(sectionInspector(edit,'copy'));
    if(b.kind==='intro')panel.append(sectionInspector(edit,'action'),...heroFields());
    else panel.append(field('İletişim başlığı',b.title,v=>edit(item=>item.title=v,'contact-title')),sectionInspector(edit,'link'),...contactFields());
    return;
  }
  const subInspectors=()=>Object.keys(componentControls(b.kind)).map(type=>sectionInspector(edit,type));
  if(b.recordSource){linkedControls(p,b,edit);panel.append(sectionInspector(edit),...subInspectors());return;}
  if(supportsRecordPage(b.kind))sharedRecords(p,b);
  sectionSettings(b,edit);
  panel.append(...subInspectors());
  const labels={
    newsletter:['Gönderim sıklığı','Bülten adı','Bülten açıklaması'],
    modal:['Üst bilgi','Pencere başlığı','Pencere metni'],drawer:['Üst bilgi','Çekmece başlığı','Çekmece metni'],
    tabs:['Üst bilgi','Sekme başlığı','İçerik'],timeline:['Tarih veya aşama','Başlık','Açıklama'],
    schedule:['Saat','Etkinlik'],menu:['Fiyat','Yemek'],shop:['Fiyat','Ürün'],
    faq:['Kategori','Soru','Yanıt'],courses:['Hafta','Ders'],prices:['Fiyat','Paket'],
    quotes:['Unvan','İsim','Yorum'],team:['Görev','İsim'],stats:['Birim','Değer'],
    portfolio:['Yıl','Proje'],articles:['Kategori','Başlık','Yazı']
  }[b.kind]||[];
  panel.append(field('Bölüm başlığı',b.title,v=>edit(item=>item.title=v,'section'+selected)));
  if(b.kind==='newsletter')panel.append(el('p','Sunuculu sitede mesaj kutusu açıksa talepler buraya gelir. Bülten doğrulaması ayarlıysa ziyaretçiye onay bağlantısı gönderilir. Diğer çıktılarda ziyaretçi e-posta taslağını kendisi gönderir. Bülten dağıtımı otomatik değildir.'));
  panel.append(collectionPanel(b,edit));
  const bounds=[];
  function markSiblings(nodes){
    nodes.forEach((node,i)=>{
      if(node.children)markSiblings(node.children);
      else bounds[node.index]={first:i===0,last:i===nodes.length-1};
    });
  }
  const top=layoutTree(b);
  markSiblings(top);
  const freeRows=top.filter(node=>node.row).map(node=>node.row);
  const grouped=new Set(layoutRanges(b).flatMap(g=>g.layout.items));
  b.rows.forEach((r,i)=>{
    const card=el('div','','tile');
    const rowField=(k,label,kind)=>field(label,r[k]??'',v=>edit(item=>item.rows[i][k]=v,'row'+selected+'-'+i+k),kind);
    function reorder(item,step){
      item.rows=moveGroupedRows(item,new Set([r.layerId]),step);
    }
    const up=button('↑',()=>edit(item=>reorder(item,-1)),'','Satırı yukarı al');
    const down=button('↓',()=>edit(item=>reorder(item,1)),'','Satırı aşağı al');
    up.disabled=bounds[i].first;down.disabled=bounds[i].last;
    card.append(el('h3','Öğe '+(i+1)),rowField('tag',labels[0]||'Etiket'),
      rowField('title',labels[1]||'Başlık'),rowField('body',labels[2]||'Açıklama','area'),
      picture('Fotoğraf',r.image,(v,alt='')=>edit(item=>{item.rows[i].image=v;delete item.rows[i].mobileImage;item.rows[i].alt=alt;item.rows[i].focus='center center';}),()=>sheet().blocks[selected].rows[i].alt));
    if(b.kind==='articles'){
      const post=el('details','','options');
      post.append(el('summary','Yazı ayrıntıları'),el('p','Yukarıdaki yazı liste özetidir. Tam metin girersen ZIP paketinde ayrı bir sayfa oluşur. Paragraflar arasında boş satır bırak.'),
        rowField('articleBody','Tam metin','area'),rowField('articleAuthor','Yazar'),
        rowField('articleDate','Yazı tarihi','date'),el('p','Tarih bilgi amaçlıdır. Yayına hazır olmayan yazılarda Taslak seç.'),
        rowField('articleTags','Etiketler · virgülle ayır'),rowField('articleSlug','Yazı adresi · isteğe bağlı'),
        el('p','Örnek adres: yazi-kent-rehberi.html. Boş bırakırsan başlık kullanılır.'));
      card.append(post);
    }
    if(supportsRecordPage(b.kind)){
      const extra=el('details','','options');
      const body=rowField('recordBody','Ayrıntı metni','area');
      const slug=rowField('recordSlug','Kayıt adresi · isteğe bağlı');
      body.children[0].maxLength=60000;
      slug.children[0].maxLength=120;
      extra.append(el('summary','Kayıt ayrıntıları'),
        el('p','Ayrıntı metni eklediğinde ZIP paketinde ayrı sayfa, tek HTML dosyasında açılır metin oluşur. Adresi boş bırakırsan başlık kullanılır.'),body,slug);
      card.append(extra);
    }
    collectionInputs(card,b,r,i,edit);
    if(!r.image&&['shop','portfolio','team'].includes(b.kind))
      card.append(select('Kart çizimi',itemOptions(r).illustration,cardArt,v=>edit(item=>item.rows[i].illustration=v)));
    if(b.kind==='shop'){
      const info=el('details','','options');
      info.append(el('summary','Ürün ayrıntıları'),el('p','Doldurduğun alanlar ürün kartında açılır.'),
        rowField('specs','Teknik özellikler','area'),rowField('care','Kullanım ve bakım','area'),
        rowField('dispatch','Hazırlık ve teslimat','area'));
      const variants=rowField('variantGroup','Varyant grubu');
      variants.firstElementChild.maxLength=60;
      card.append(info,relatedPicker(i,edit),modelPicker(r.model3d,data=>edit(item=>item.rows[i].model3d=data)),spinPicker(itemOptions(r).frames,frames=>edit(item=>item.rows[i].frames=frames)),rowField('category','Ürün kategorisi'),
      rowField('subcategory','Alt kategori'),variants,rowField('shade','Renk'),rowField('size','Beden veya boyut'),
      button('Renk ve bedenleri çoğalt',()=>productVariantDialog(i,edit),'wide'),
      button('Varyant kopyası ekle',()=>edit(item=>{
        const source=item.rows[i];
        if(!variantGroup(source))source.variantGroup=(source.sku?.trim()||source.layerId);
        const copy=copyLayerRow(source,'shop');
        item.rows.splice(i+1,0,copy);
      }),'wide'),el('p','Aynı bölüm ve gruptaki ürünler tek kartta seçilir. Kopya taslaktır. Renk, boyut, stok ve ayrı SKU girip yayımla. Ayırmak için grubu sil.'),
      rowField('badge','Rozet · ör. Çok satan'),rowField('sku','Kalıcı ürün kodu (SKU)'),rowField('stock','İlk stok · boş ise sınırsız'),
      el('p','Fiyatı 125,50 ₺ şeklinde yaz. İlk stok sadece ilk kurulumda kullanılır.'));
    }
    if(r.image)card.append(mobilePhotoControl(i),rowField('alt','Görsel açıklaması'),
      select('Fotoğraf odağı',imageFocus(r.focus),focusOptions,v=>edit(item=>item.rows[i].focus=v)));
    card.append(field('Dış bağlantı veya ödeme sayfası (HTTPS)',r.link||'',v=>edit(item=>item.rows[i].link=v,'link'+i),'url'),
      field('Bağlantı metni',r.action||'',v=>edit(item=>item.rows[i].action=v,'action'+i)),
      select('Görünürlük',r.hidden?'hidden':'visible',{visible:'Yayında',hidden:'Taslak'},v=>edit(item=>item.rows[i].hidden=v==='hidden')));
    if(b.placement==='free'&&!grouped.has(r.layerId))
      card.append(positionBoard(r,i,patch=>edit(item=>Object.assign(item.rows[i],patch)),freeRows));
    card.append(group(up,down,button('Kaldır',()=>edit(item=>removeLayerRows(item,new Set([r.layerId]))),'danger')));
    panel.append(card);
  });
  panel.append(button('+ Öğe ekle',()=>edit(item=>item.rows.push(row())),'wide primary'),
    button('Bölümü çoğalt',()=>change((n,s)=>s.blocks.splice(selected+1,0,copyLayer(b))),'wide'),
    button('Bölümü kaldır',()=>{
      const count=linkedViews(p,[b]).length;
      if(count&&!confirm(count+' bağlı bölüm bağımsız kopyaya dönüşecek. Kaynak kaldırılsın mı?'))return;
      change((n,s)=>{
        for(const link of linkedViews(n,[s.blocks[selected]]))detachSection(n,link);
        s.blocks.splice(selected,1);selected=-1;
      });
    },'danger wide'));
}
function thumbnail(i){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 56');
  svg.setAttribute('aria-hidden','true');
  const rect=(x,y,w,h,fill,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}"/>`;
  const a=swatches[i][0],dark=i===0||i===4||i===5;
  const fg=dark?'#fff':'#202330';
  const [x,y,w,h,r]=[[50,9,42,42,21],[6,8,38,40,18],[52,6,42,44,5],[6,35,88,15,0],
    [0,0,100,30,0],[6,5,88,27,0],[28,4,44,26,13],[0,0,48,56,0],[51,5,44,46,22],[0,0,60,56,0]][i];
  const tx=[7,49,7,7,7,7,30,55,7,64][i],ty=[14,14,14,6,32,34,34,14,14,15][i];
  svg.innerHTML=rect(0,0,100,56,dark?'#151726':'#efece6')+rect(x,y,w,h,a,r)+
    rect(tx,ty,i===3?83:36,5,fg)+rect(tx,ty+9,29,3,fg)+rect(tx,ty+15,19,4,fg);
  return svg;
}
let optionsOpen=false;
function relatedPicker(i,edit){
  const details=el('details','','options'),group=el('fieldset','','design-locks');
  details.append(el('summary','İlgili ürünler'),group);
  details.ontoggle=()=>{
    if(!details.open||!details.isConnected)return;
    const {rows}=sheet().blocks[selected];
    const targets=relatedTargets(rows),chosen=new Set(relatedCodes(rows[i]));
    const count=el('p');
    count.setAttribute('role','status');
    group.replaceChildren(el('legend','Birlikte keşfet'),el('p','Aynı bölümden benzersiz ürün kodu olan kartları seç. Kod değişirse bağlantıyı yenile.'),count);
    const update=()=>{
      count.textContent=chosen.size+' / '+relatedLimit+' ürün seçildi';
      for(const input of group.querySelectorAll('input'))input.disabled=!input.checked&&chosen.size>=relatedLimit;
    };
    for(const code of new Set([...chosen,...targets.keys()])){
      const index=targets.get(code);
      if(index===i&&!chosen.has(code))continue;
      const label=el('label'),input=el('input');
      input.type='checkbox';
      input.checked=chosen.has(code);
      const available=index!==undefined&&index!==i;
      label.append(input,el('span',(available?productName(rows[index]):'Yayımlanamaz')+' · '+code));
      input.onchange=()=>{
        if(input.checked)chosen.add(code);
        else chosen.delete(code);
        edit(item=>item.rows[i].related=[...chosen],'related-'+i+'-'+code);
        if(!available)label.remove();
        update();
      };
      group.append(label);
    }
    update();
  };
  return details;
}

function designLockPanel(p){
  const group=el('fieldset','','design-locks');
  group.append(el('legend','Tasarım üretirken koru'));
  for(const [key,name] of Object.entries(designFields)){
    const label=el('label'),input=el('input');
    input.type='checkbox';
    input.checked=designLocks(p).includes(key);
    input.onchange=()=>change(n=>{
      const keys=new Set(designLocks(n));
      if(input.checked)keys.add(key);
      else keys.delete(key);
      n.designLocks=[...keys];
    },'design-lock-'+key);
    label.append(input,el('span',name+' tercihi'));
    group.append(label);
  }
  group.append(el('p','Kapak kilidi düzeni ve sayfa kompozisyonunu korur. Hazır stiller de bu seçimlere uyar. Otomatik yazı tipi ve standart menü düzene göre görünüm değiştirebilir.'));
  return group;
}
function menuSettings(p,opts){
  const mode=opts.megaMenu?'mega':opts.menuLimit?'mobile':opts.flags.menu?'always':'inline';
  const box=el('div','','menu-settings');
  const behavior=select('Menü davranışı',mode,{inline:'Bağlantıları göster',mobile:'Dar ekranda açılır',always:'Her zaman açılır',mega:'Geniş menü'},value=>{
    change(n=>{
      n.effects={...n.effects};
      delete n.menuLimit;
      delete n.megaMenu;
      if(value==='mobile'){
        n.menuLimit=768;
        delete n.effects.menu;
      }else if(value==='mega'){
        n.megaMenu=true;
        delete n.effects.menu;
      }else n.effects.menu=value==='always';
    });
    panel.querySelector('.menu-settings select')?.focus({preventScroll:true});
  });
  box.append(behavior);
  if(mode==='mega')box.append(el('p','Çok sayfalı sitede sayfaları ve bölümlerini, tek sayfada ise bölüm ve kart başlıklarını gruplar.'));
  if(mode==='mobile'){
    const form=el('form');
    const limit=field('Menü üst sınırı (px)',opts.menuLimit,()=>{},'number');
    const input=limit.firstElementChild;
    Object.assign(input,{min:320,max:1440,step:1,required:true});
    const apply=el('button','Menü sınırını uygula','wide');
    apply.type='submit';
    form.onsubmit=event=>{
      event.preventDefault();
      const width=input.valueAsNumber;
      if(width!==opts.menuLimit)change(n=>n.menuLimit=width);
      panel.querySelector('.menu-settings input')?.focus({preventScroll:true});
    };
    form.append(limit,apply,el('p','Tüm sayfalarda '+opts.menuLimit+' px ve altında Menü düğmesi görünür. 320–1440 px arasında bir değer seçebilirsin.'));
    box.append(form);
  }
  return box;
}
function headerPalette(source,opts,local=false){
  const group=el('div','','header-palette');
  const status=el('p');
  status.setAttribute('role','status');
  const strip=el('div','','strip');
  const choose=button('Kapaktan üst çubuk rengi seç',async()=>{
    choose.disabled=true;
    status.textContent='Renkler hazırlanıyor…';
    try{
      const image=new Image();
      image.src=source;
      await image.decode();
      if(!group.isConnected)return;
      const canvas=document.createElement('canvas');
      canvas.width=80;canvas.height=16;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0,image.naturalWidth,Math.max(1,image.naturalHeight/5),0,0,80,16);
      const colors=brandPalette(ctx.getImageData(0,0,80,16).data,true);
      if(!colors.length)throw Error();
      status.textContent=local?'Bu renk yalnız seçili sayfaya uygulanır.':'Fotoğrafın üst kısmından alınan renkler tüm sayfalarda uygulanır.';
      for(const color of colors){
        const swatch=button('Aa',()=>{
          change((n,q)=>{if(local)q.headerColor=color;else{n.headerTone='custom';n.headerColor=color;}});
          panel.querySelector('.header-palette button')?.focus({preventScroll:true});
        },'',color+' rengini üst çubuğa uygula');
        swatch.style.background=color;
        swatch.style.color=ink(color);
        swatch.setAttribute('aria-pressed',String(opts.headerTone==='custom'&&opts.headerColor===color));
        strip.append(swatch);
      }
      choose.hidden=true;
      strip.firstChild.focus();
    }catch{
      status.textContent='Renk alınamadı. Özel renk seçebilir veya başka bir kapak deneyebilirsin.';
      choose.disabled=false;
    }
  },'wide');
  group.append(choose,status,strip);
  return group;
}
function designPanel(p){
  const limits=el('details','','card-limits site-limits');
  cardLimitFields(limits,null);
  const grid=el('div','','grid');
  layouts.forEach((v,i)=>{
    const b=button(v,()=>change(n=>{n.layout=v;n.composition='standard';}),v===p.layout&&(!p.composition||p.composition==='standard')?'active':'');b.prepend(thumbnail(i));grid.append(b);
  });
  const strip=el('div','','strip');
  const colors=new Set([p.color,...(industryCatalog[p.sector]||[]).map(entry=>entry.color),...swatches[layouts.indexOf(p.layout)]]);
  colors.forEach(color=>{
    const b=button('',()=>change(n=>n.color=color),color===p.color?'active':'',color);
    b.style.background=color;strip.append(b);
  });
  const opts=experience(p);
  const details=el('details','','options');
  details.open=optionsOpen;
  details.ontoggle=()=>{if(details.isConnected)optionsOpen=details.open;};
  details.append(el('summary','Efektler ve mağaza araçları'),el('p','Otomatik seçenekler yoğunluğu izler. Açık ve kapalı tercihlerin korunur.'));
  for(const [key,name] of Object.entries(extras)){
    if(key==='menu'||key==='theme')continue;
    details.append(select(name,String(opts.effects[key]??'auto'),{auto:'Otomatik · '+(levelDefaults[opts.density].includes(key)?'Açık':'Kapalı'),true:'Açık',false:'Kapalı'},v=>change(n=>{
      n.effects={...n.effects};
      if(v==='auto')delete n.effects[key];else n.effects[key]=v==='true';
    })));
  }
  if(opts.flags.motion){
    details.append(select('Kart girişi',opts.entrance,entrances,v=>change(n=>n.entrance=v)));
    for(const [key,label,values] of [
      ['motionTime','Süre (ms)',[200,350,550,800,1200,2000]],
      ['motionDelay','Gecikme (ms)',[0,100,200,400,600,1000]],
      ['motionAmount','Yoğunluk',[5,10,18,30,40,50]]
    ])details.append(select(label,opts[key],listOptions([...values,opts[key]]),v=>change(n=>n[key]=Number(v))));
  }
  details.append(button('Otomatik ayarlara dön',()=>change(n=>{const menu=n.effects?.menu;n.effects=menu===undefined?{}:{menu};}),'wide'),
    property('Kapak videosu · HTTPS MP4','film','site','url'),
    el('p','Video yayınlanan sitede ziyaretçi oynatınca dış kaynaktan yüklenir.'));
  panel.append(el('h2','Tasarım'),
    ...(opts.composition==='standard'?[select('Görsel sistem',p.visualVersion===1?'sector':'classic',
      {sector:'Sektöre uyumlu',classic:'Önceki görünüm'},v=>change(n=>{
        if(v==='sector')n.visualVersion=1;else delete n.visualVersion;
      }))]:[]),
    select('Sayfa kompozisyonu',opts.composition,compositions,v=>change(n=>n.composition=v)),
    select('Tasarım yoğunluğu',opts.density,densities,v=>change(n=>n.density=v)),
    select('Görsel dil',opts.aesthetic,aesthetics,v=>change(n=>n.aesthetic=v)),
    select('Üst çubuk zemini',opts.headerTone,headerTones,v=>change(n=>n.headerTone=v)),
    ...(opts.headerTone==='custom'?[field('Üst çubuk rengi',opts.headerColor,v=>change(n=>n.headerColor=v),'color')]:[]),
    ...(sheet().image?[headerPalette(sheet().image,opts)]:[]),
    select('Gündüz / gece düğmesi',String(opts.effects.theme??'auto'),{auto:'Otomatik · '+(levelDefaults[opts.density].includes('theme')?'Açık':'Kapalı'),true:'Göster',false:'Gizle'},v=>change(n=>{
      n.effects={...n.effects};
      if(v==='auto')delete n.effects.theme;else n.effects.theme=v==='true';
    })),
    ...(opts.flags.theme?[select('İlk ziyaret görünümü',opts.visitorMode,visitorModes,v=>change(n=>n.visitorMode=v)),
      field('Gündüz zemini',opts.dayColor,v=>change(n=>n.dayColor=v),'color'),
      field('Gece zemini',opts.nightColor,v=>change(n=>n.nightColor=v),'color'),
      button('Gündüz ve gece renklerini sıfırla',()=>change(n=>{delete n.dayColor;delete n.nightColor;}),'wide'),
      el('p','Ziyaretçinin seçimi bu tarayıcıda saklanır. Geçişi site önizlemesinde deneyebilirsin.')]:[]),
    details,property('Duyuru veya kampanya','notice'),property('Bitiş · Türkiye saati (isteğe bağlı)','deadline','site','datetime-local'),
    el('hr'),limits,designLockPanel(p),button('Kodla 3 tasarım üret',()=>directionGallery(current(),false),'wide'),button('Tasarım favorileri',()=>directionGallery(current(),false,true),'wide'),button('5 alternatifi karşılaştır',compareDesigns,'wide'),button('Yeni kombinasyon ↻',()=>change(n=>Object.assign(n,design(n))),'primary wide'),
    el('p','Sayfalar ve metinler korunur. Kilitlenmemiş tasarım tercihleri değişebilir.'),
    select('Hazır stil uygula','',{'':Object.keys(collections).length+' stil arasından seç',...Object.fromEntries(Object.entries(collections).map(([k,v])=>[k,v[0]]))},v=>{if(v)change(n=>applyCollection(n,v));}),
    select('Menü biçimi',shellName(p),shells,v=>change(n=>n.shell=v)),menuSettings(p,opts),
    select('Alt bilgi biçimi',p.footer||'auto',footers,v=>change(n=>n.footer=v)),
    grid,matchingDesign(p),paletteControl(p),el('h3','Önerilen renkler'),strip,
    field('Vurgu rengi',p.color,v=>change(n=>n.color=v),'color'),
    select('Başlık yazı tipi',p.font,typefaces,v=>change(n=>n.font=v)),
    select('Varsayılan çizim',p.art,arts,v=>change(n=>n.art=v)),
    el('p','Yüklediğin kapak fotoğrafı çizimin yerini alır. Kapağı Site sekmesinden değiştirebilirsin.'));
}
function clientPanel(){
  panel.append(el('h2','Müşteri dosyası'),el('p','Bu bilgiler yalnızca proje kaydında ve JSON yedeğinde bulunur.'),
    property('Proje adı','projectName'),property('Müşteri','client'),
    select('Proje durumu',current().phase,listOptions(phases),v=>change(n=>n.phase=v)),
    property('Teklif ve para birimi','quote'),
    property('Bakım paketi','maintenance'),property('Abonelik planı','plan'),
    property('Teslim tarihi','handover','site','date'),
    property('Revizyonlar ve özel notlar','notes','site','area'),
    button('Sürüm kopyası kaydet',()=>{
      const copy=structuredClone(current());
      copy.projectName=projectTitle(copy)+' · '+new Date().toLocaleString('tr-TR');
      state.projects.push(copy);recordActivity('copied',state.projects.length-1);if(teamEnabled)unsaved.add(state.projects.length-1);save(false);projectsDialog();
    },'wide'),button('Tüm projeler',projectsDialog,'wide'),revisionControls(current()));
  if(!teamEnabled)panel.append(button('Sürüm geçmişi',versionDialog,'wide'));
}
function auditPanel(p){
  const issues=audit(p),list=el('ul');
  issues.forEach(w=>list.append(el('li',w)));
  panel.append(el('h2','Yayın kontrolü'),el('h3',issues.length?issues.length+' öneri':'Metinler hazır'),list,
    el('p','Site, '+p.pages.length+' sayfa ve '+p.pages.reduce((n,q)=>n+q.blocks.length,0)+' bölüm içeriyor.'),
    el('h3','Ekran genişlikleri'),button('Sayfaları tara',runWidths,'primary wide'),
    el('p','320–1920 piksel arasında dokuz genişlikte yatay taşma, kapak çözünürlüğü, görseller ve sayfa içi bağlantılar kontrol edilir. Görsel izinlerini ve metinleri ayrıca gözden geçir.'));
}
async function runWidths(e){
  const p=current(),btn=e.currentTarget;
  const result=el('ul'),tips=el('ul');
  result.setAttribute('aria-live','polite');
  tips.setAttribute('aria-live','polite');
  btn.after(result,tips);btn.disabled=true;
  const test=el('iframe');test.setAttribute('sandbox','allow-same-origin');
  test.style.cssText='position:fixed;top:0;left:-5000px;height:900px;visibility:hidden';
  document.body.append(test);
  try{
    for(let i=0;i<p.pages.length;i++){
      if(!btn.isConnected)return;
      btn.textContent=`Taranıyor · ${i+1} / ${p.pages.length}`;
      const loaded=new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error()),10000);
        test.onload=()=>{clearTimeout(timer);resolve();};
      });
      test.srcdoc=render(p,i,false,'off').replaceAll('loading="lazy"','loading="eager"');
      await loaded;
      const doc=test.contentDocument;
      if([...doc.images].some(img=>!img.closest('picture')&&!img.naturalWidth))
        result.append(el('li',p.pages[i].name+' · Görsel yüklenmedi.'));
      const cover=doc.querySelector('#intro .visual picture img'),sources={};
      // A picture element only fetches the source selected for its current viewport.
      for(const [key,label] of [['image','Ana kapak'],['mobileImage','Mobil kapak']]){
        const src=p.pages[i][key];
        if(!src)continue;
        const probe=new Image();
        probe.src=src;
        try{
          await probe.decode();
          sources[key]={label,w:probe.naturalWidth,h:probe.naturalHeight,scale:1};
        }
        catch{result.append(el('li',p.pages[i].name+' · '+label+' yüklenmedi.'));}
      }
      for(const a of doc.querySelectorAll('a[href^="#"]')){
        if(!doc.getElementById(a.getAttribute('href').slice(1)))
          result.append(el('li',p.pages[i].name+' · Bağlantı hedefi yok · '+a.textContent));
      }
      for(const width of [320,360,390,412,768,1024,1366,1440,1920]){
        test.style.width=width+'px';
        const viewport=doc.documentElement.clientWidth;
        const source=sources[viewport<=680&&p.pages[i].mobileImage?'mobileImage':'image'];
        if(cover&&source&&source.w&&source.h){
          const box=cover.getBoundingClientRect();
          const scale=Math.max(box.width/source.w,box.height/source.h);
          if(scale>source.scale)Object.assign(source,{scale,width});
        }
        if(doc.documentElement.scrollWidth>viewport+1)
          result.append(el('li',p.pages[i].name+' · '+width+' px genişlikte taşma.'));
      }
      for(const {label,w,h,scale,width} of Object.values(sources)){
        if(scale<1.25)continue;
        const size=Math.ceil(w*scale)+' × '+Math.ceil(h*scale);
        tips.append(el('li',p.pages[i].name+' · '+label+' ('+w+' × '+h+' px) '+width+
          ' px genişlikte bulanık görünebilir. Aynı oranda en az '+size+' px bir görsel seç.'));
      }
    }
    if(tips.children.length)tips.before(el('h3','Kapak çözünürlüğü'));
    else tips.remove();
    if(!result.children.length)result.append(el('li','Yatay taşma veya yüklenemeyen görsel bulunmadı.'));
  }catch{result.append(el('li','Tarama tamamlanamadı. Yerel sunucu üzerinden tekrar dene.'));}
  finally{test.remove();btn.remove();}
}
function controls(){
  clearCardDraft();
  frame.dataset.layers=String(tab==='layers');
  const scroll=document.querySelector('aside').scrollTop;
  for(const b of $('tabs').children){
    const active=b.dataset.tab===(tab==='layers'?'blocks':tab);
    b.classList.toggle('active',active);
    b.setAttribute('aria-pressed',String(active));
  }
  if(tab!=='layers')clearLayerState();
  panel.replaceChildren();
  ({site:sitePanel,pages:pagePanel,blocks:blockPanel,layers:layerPanel,design:designPanel,client:clientPanel,audit:auditPanel})[tab](current(),sheet());
  document.querySelector('aside').scrollTop=scroll;
}
function download(file,data,type='text/html;charset=utf-8'){
  const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  const a=el('a');a.download=file;a.href=url;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportDialog(){
  const p=current(),issues=audit(p),pages=[...articleFiles(p,fileNames(p),true).values()];
  const posts=pages.filter(item=>!item.record).length,records=pages.length-posts;
  showDialog('Dışa aktar',el('p',issues.length?issues.length+' öneri var. Kontrol sekmesini gözden geçir.':'Temel içerik kontrolleri geçti.'),
    button('Tüm site · ZIP indir',()=>{
      try{download('forma-site.zip',zip(siteEntries(p)));}
      catch{alert('Paket oluşturulamadı. Görselleri ve proje boyutunu kontrol et.');}
    },'primary wide'),
    el('p',p.pages.length+' bağlı sayfa'+(posts?', '+posts+' yazı sayfası':'')+(records?', '+records+' kayıt sayfası':'')+' ve kullanılan görseller.'+(baseURL(p)?' Site haritası ve robots.txt dahil.':' Site haritası için Site sekmesinde adres gir.')),
    button('Kaynak paketi · ZIP indir',()=>{
      try{download('forma-kaynak.zip',zip(sourceEntries(p)));}
      catch{alert('Kaynak paketi hazırlanamadı. Görselleri ve proje boyutunu kontrol et.');}
    },'wide'),
    el('p','HTML ve CSS ayrı dosyalarda. Gerekirse JS eklenir. 404.html için hosting ayarı gerekir.'),
    serverDownload(p),
    button('Bu sayfa · HTML indir',()=>download(fileNames(p)[page],render(p,page,true)),'wide'),
    el('p','Tek dosyada açılır. Diğer sayfalara bağlantı içermez.'),
    button('Düzenlenebilir JSON yedeği',()=>download('forma.local.json',JSON.stringify(p,null,2),'application/json'),'wide'),
    el('p','JSON müşteri notlarını da içerir. Yalnızca ZIP veya HTML çıktısını yayımla.'));
}
function bindPreviewDivider(){
  const divider=$('preview-divider'),main=divider.parentNode;
  const set=value=>{
    const level=Math.min(65,Math.max(24,Math.round(value)));
    main.style.setProperty('--preview-share',level+'%');
    divider.setAttribute('aria-valuenow',String(level));
    divider.setAttribute('aria-valuetext','Yüzde '+level);
  };
  const level=()=>Number(divider.getAttribute('aria-valuenow'));
  const save=()=>{try{localStorage.setItem('forma.previewShare',String(level()));}catch{}};
  try{set(Number(localStorage.getItem('forma.previewShare'))||41);}catch{set(41);}
  let drag;
  divider.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    drag={y:e.clientY,start:level()};
    divider.setPointerCapture(e.pointerId);
  };
  divider.onpointermove=e=>{
    if(drag&&divider.hasPointerCapture(e.pointerId))set(drag.start+100*(e.clientY-drag.y)/main.clientHeight);
  };
  divider.onlostpointercapture=()=>{drag=null;save();};
  divider.ondblclick=()=>{set(41);save();};
  divider.onkeydown=e=>{
    const value={ArrowUp:level()-5,ArrowDown:level()+5,Home:24,End:65,Enter:41}[e.key];
    if(typeof value!=='number')return;
    e.preventDefault();set(value);save();
  };
}
async function start(){
  bindPreviewDivider();
  document.querySelector('header').inert=true;
  let saved,raw;
  if(!teamEnabled)try{
    try{storage=await connect();}catch{storage=null;}
    if(storage)saved=await read();
    if(saved===undefined){
      raw=localRecord();
      if(!storage)localSnapshot=raw;
      if(raw!=null)saved=JSON.parse(raw);
    }
    if(saved!==undefined)state={...verifyWorkspace(saved),preferences:saved.preferences||{}};
  }catch{
    const recovered=recoverWorkspace(saved);
    if(recovered)state={...recovered,preferences:{}};
    damagedRecord=raw??saved;
    temporary=true;dirty=true;
    saveWarning=(recovered?recovered.projects.length+' / '+saved.projects.length+' proje kurtarıldı. ':'Kayıt açılamadı. ')+
      'Geçici oturum. Özgün kayıt korunuyor. Projeler menüsünden yedek al.';
    alert(saveWarning);
  }
  document.querySelector('header').inert=false;
  Object.entries(tabs).forEach(([id,[label,path]])=>{
    const b=button(label,()=>switchTab(id));b.dataset.tab=id;
    b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`);
    $('tabs').append(b);
  });
  $('toSettings').onclick=()=>{
    document.querySelector('aside').scrollTop=0;
    panel.focus({preventScroll:true});
  };
  $('toPreview').onclick=()=>$('jump').focus();
  $('undo').onclick=()=>travel(before,after);
  $('redo').onclick=()=>travel(after,before);
  $('files').onclick=projectsDialog;$('export').onclick=exportDialog;
  $('jump').onchange=e=>openPage(Number(e.target.value));
  document.querySelectorAll('[data-width]').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('[data-width]').forEach(t=>{
      t.classList.toggle('active',t===b);
      t.setAttribute('aria-pressed',String(t===b));
    });
    frame.dataset.device=b.dataset.width==='100%'?'':b.dataset.width;
    frame.style.width=frame.dataset.device||10000/state.preferences.zoom+'%';
  });
  let returnFocus;
  $('expand').onclick=()=>{
    const full=document.querySelector('section').classList.toggle('full');
    if(full)returnFocus=document.activeElement;
    for(const target of [document.querySelector('header'),$('tabs'),document.querySelector('aside')])target.inert=full;
    $('expand').textContent=full?'Editöre dön ↙':'Tam ekran ⤢';
    const target=full||!returnFocus?.isConnected||returnFocus===document.body?$('expand'):returnFocus;
    target.focus({preventScroll:true});
  };
  const prefs=state.preferences;
  state.preferences={directions:favoriteStyles(prefs.directions),list:prefs.list===true,dark:prefs.dark===true,compact:prefs.compact===true,fullKey:prefs.fullKey!==false,zoom:[50,75,100,125,150].includes(prefs.zoom)?prefs.zoom:100};
  if(document.body)workspaceControls();
  recordStatus(dirty?'Geçici oturum':'Yerel çalışma',dirty?'Geçici':'Yerel',dirty);
  if(teamEnabled){
    $('files').textContent='Ekip';
    $('files').setAttribute('aria-label','Ekip');
    $('files').onclick=teamDialog;
    teamStatus();
  }
  if(sheet().canvas&&!sheet().blocks.length)tab='blocks';
  refresh();
  const hash=window.location?.hash;
  if(!hash)return;
  const starters={negative:photoProject,still:photoProject,kitchen:photoProject,torna:photoProject,
    travelogue:()=>industryProject('Portföy & kişisel',2),
    printbook:()=>industryProject('Portföy & kişisel',0),fieldwork:()=>industryProject('Portföy & kişisel',1),
    courtyard:stayProject,motion:clinicProject,vision:clinicProject,tasting:diningProject};
  const key=hash.startsWith('#sablon=')?hash.slice(8):'';
  if(!Object.hasOwn(starters,key)&&!['#yeni','#tarif','#ekip'].includes(hash))return;
  try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
  if(hash==='#yeni')wizard();
  else if(hash==='#tarif')briefDialog(false);
  else if(hash==='#ekip'){if(teamEnabled)teamDialog();}
  else{
    const sample=starters[key](key);
    previewStarter(sample.brand,sample,wizard);
  }
}
start();

function previewStarter(label,sample,restore){
  const frame=el('iframe','','starter-preview');
  frame.title=label+' sayfa önizlemesi';
  frame.setAttribute('sandbox','');
  frame.srcdoc=render(sample,0,true,'off').replace('<body ','<body inert ');
  const phone=button('Telefon görünümü',()=>{
    const small=frame.classList.toggle('narrow');
    phone.textContent=small?'Geniş görünüm':'Telefon görünümü';
  });
  const back=button('Şablonlara dön',restore);
  showDialog(label,group(back,phone,
    button('Bilgilerimle oluştur',()=>quickInfo({sample,back:()=>previewStarter(label,sample,restore)})),
    button('Bu şablonla oluştur',()=>add(sample),'primary')),frame);
  back.focus();
}

function imagePalette(image){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,64,64);
  return brandPalette(ctx.getImageData(0,0,64,64).data);
}

function wizardCover(info,actions){
  const box=el('div','','wizard-cover'),file=el('input'),label=el('label','Kapak fotoğrafı (isteğe bağlı)');
  const status=el('p'),details=el('div'),preview=el('img','','preview-photo');
  const palette=el('label','','starter-toggle'),useColors=el('input'),strip=el('div','','strip');
  file.type='file';file.accept=photoTypes.join(',');label.append(file);
  status.setAttribute('role','status');
  preview.alt='Kapak önizlemesi';
  useColors.type='checkbox';useColors.checked=true;
  palette.append(useColors,el('span','Tasarımlarda fotoğrafın renklerini kullan'));
  details.hidden=true;
  const alt=field('Fotoğraf açıklaması','',v=>info.alt=v);
  function reset(){
    details.hidden=true;file.value='';status.textContent='';
    preview.removeAttribute('src');strip.replaceChildren();
    alt.querySelector('input').value='';
    info.cover=info.alt='';info.palette=[];
  }
  const remove=button('Fotoğrafı kaldır',()=>{reset();file.focus();},'wide');
  details.append(preview,alt,palette,strip,remove);
  file.onchange=async()=>{
    const input=file.files[0];
    if(!input)return;
    file.disabled=true;
    actions.forEach(action=>action.disabled=true);
    reset();status.textContent='Fotoğraf hazırlanıyor…';
    try{
      const data=await compressPhoto(input,1800);
      preview.src=data;await preview.decode();
      const colors=imagePalette(preview);
      info.cover=data;
      useColors.onchange=()=>{
        info.palette=useColors.checked?colors:[];
        strip.hidden=!useColors.checked||!colors.length;
      };
      useColors.onchange();
      palette.hidden=!colors.length;
      for(const color of colors){
        const chip=el('span');chip.style.background=color;chip.title=color;strip.append(chip);
      }
      details.hidden=false;status.textContent='';
    }catch{
      reset();status.textContent='Fotoğraf açılamadı. En fazla 12 MB boyutunda JPEG, PNG, WebP veya desteklenen bir AVIF seç.';
    }finally{
      file.disabled=false;
      actions.forEach(action=>action.disabled=false);
    }
  };
  box.append(label,status,details);
  return box;
}

function wizard(){
  const info={sector:0,multi:true,layout:'',density:'modern',aesthetic:'auto'};
  const plan=el('p'),links=el('div');
  const update=()=>{
    const [first,second]=plans[info.sector];
    const choices=homeLinkOptions(info.sector);
    if(!info.multi||!Object.hasOwn(choices,info.homeLink))info.homeLink='';
    links.replaceChildren();
    if(info.multi&&Object.keys(choices).length>1){
      links.append(select('Ana sayfa içeriği',info.homeLink,choices,v=>info.homeLink=v));
    }
    plan.textContent=(info.multi?'Sayfalar · ':'Bölümler · ')+['Ana sayfa',first,second].join(' / ');
  };
  update();
  const previewMode=el('input'),toggle=el('label','', 'starter-toggle');
  previewMode.type='checkbox';
  toggle.append(previewMode,el('span','Önce tam sayfa önizle'));
  function starter(label,create){
    const card=button(label,()=>{
      const sample=create();
      if(!previewMode.checked)return add(sample);
      const nodes=[...modal.children],position=gallery.scrollTop;
      previewStarter(label,sample,()=>{
        modal.replaceChildren(...nodes);
        gallery.scrollTop=position;
        card.focus();
      });
    });
    return card;
  }
  // Veri adresleri tarayıcının yerleşik gecikmeli yükleme denetimini atlayabilir.
  // Önizleme için yalnızca görünen satırları ve sıradaki satırı hazırla.
  const gallery=el('div','','starter-library'),count=el('p');
  const waiting=new Map();
  function prepareCard(image){
    const create=waiting.get(image);
    if(!create)return;
    waiting.delete(image);
    observer?.unobserve(image);
    const sample=create(),page=sample.pages[0];
    image.src=packageMobileCover(page)||page.image||'data:image/svg+xml;charset=utf-8,'+
      encodeURIComponent(artwork(sample.art,sample.color).replace('<svg ','<svg width="900" height="700" xmlns="http://www.w3.org/2000/svg" '));
  }
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
    for(const item of entries)if(item.isIntersecting)prepareCard(item.target);
  },{root:gallery,rootMargin:'210px 0px'});
  if(observer)$('dialog').addEventListener('close',()=>{
    observer.disconnect();
    waiting.clear();
  },{once:true});
  function starterCards(options,create){
    const cards=el('div','','photo-start photo-samples');
    for(const [key,label] of Object.entries(options)){
      const make=()=>create(key),card=starter(label,make);
      const image=el('img');
      image.alt='';image.decoding='async';
      card.prepend(image);cards.append(card);
      waiting.set(image,make);
      if(observer){
        card.addEventListener('focus',()=>prepareCard(image),{once:true});
        observer.observe(image);
      }else prepareCard(image);
    }
    return cards;
  }
  const samples=starterCards({torna:'Torna · Mağaza',suma:'Suma · Restoran',atlas:'Gök Atlası · Astronomi'},photoProject);
  const photography=starterCards({negative:'Gece günlüğü',still:'Ürün kataloğu',kitchen:'Yemek hikâyesi'},photoProject);
  count.setAttribute('role','status');
  const groups=[
    ['Öne çıkanlar',samples],['Fotoğrafçılık',photography],['Konaklama',starterCards(stayStarters,stayProject)],
    ['Sağlık ve klinik',starterCards(clinicStarters,clinicProject)],['Restoran ve kafe',starterCards(diningStarters,diningProject)],
    ...Object.entries(industryCatalog).map(([sector,entries])=>[
      sector,starterCards(entries.map(item=>item.brand+' · '+item.tag),key=>industryProject(sector,Number(key)))
    ])
  ].map(([label,cards])=>{
    const heading=el('h3',label);
    gallery.append(heading,cards);
    return {heading,cards};
  });
  let category='',term='';
  const toolbar=el('div','','starter-filter');
  const categories=groups.map(({heading})=>heading.textContent);
  toolbar.append(field('Şablon ara','',v=>{term=v.trim().toLocaleLowerCase('tr-TR');filter();},'search'),
    select('Şablon grubu','',{'':'Tüm gruplar',...listOptions(categories)},v=>{category=v;filter();}));
  function filter(){
    let total=0;
    for(const {heading,cards} of groups){
      let matches=0;
      for(const card of cards.children){
        card.hidden=!!category&&category!==heading.textContent||!(heading.textContent+' '+card.textContent).toLocaleLowerCase('tr-TR').includes(term);
        if(!card.hidden)matches++;
      }
      heading.hidden=cards.hidden=!matches;
      total+=matches;
    }
    gallery.scrollTop=0;
    // Arama sonucu ve klavye erişimi gözlemci sırasını beklemez.
    const results=observer?gallery.querySelectorAll('.photo-start:not([hidden]) button:not([hidden]) img'):[];
    for(let i=0;i<Math.min(3,results.length);i++)prepareCard(results[i]);
    count.textContent=total?total+' başlangıç':'Eşleşme yok. Başka bir sektör veya marka ara.';
  }
  filter();
  const custom=el('h3','Kendi siteni oluştur');
  custom.tabIndex=-1;
  const compare=button('Önce 3 tasarım gör',()=>directionGallery(generate(info),true,false,info.palette),'wide');
  const create=button('Siteyi oluştur →',()=>add(generate(info)),'primary wide');
  const fast=button('Önerilen siteyi hazırla',()=>add(generate(info)),'primary wide');
  const basics=el('div','','starter-basics');
  basics.append(select('Sektör',0,Object.fromEntries(briefs.map(([v],i)=>[i,v])),x=>{info.sector=Number(x);update();}),
    field('Marka adı','',v=>info.brand=v),plan,links,fast,el('p','Örnek içerikle başla, metinleri ve fotoğrafları sonra değiştir.'));
  showDialog('Site oluştur',basics,button('Boş sayfayla başla',()=>quickInfo({initial:info}),'wide'),button('Hayalimi anlatarak oluştur',()=>briefDialog(false),'wide brief-open'),toolbar,
    group(toggle,button('Kendi siteni oluştur ↓',()=>{custom.focus();custom.scrollIntoView({block:'start'});})),
    count,gallery,custom,
    select('Örnek görseller','auto',{auto:'Sektöre uygun fotoğraf ve çizimler',art:'Yalnız çizimler'},v=>info.samples=v),
    wizardCover(info,[compare,create,fast]),
    field('İşletmeni veya projeni anlat','',v=>info.description=v,'area'),
    field('Ana başlık (isteğe bağlı)','',v=>info.title=v),
    field('Şehir veya üst bilgi','',v=>info.tag=v),
    field('İletişim adresi','',v=>info.contact=v,'email'),
    ...quickFields(info,true),
    select('Sayfa yapısı','multi',{multi:'Bağlantılı üç sayfa',short:'Üç sayfa · kısa ana sayfa',one:'Tek sayfa'},v=>{
      info.multi=v!=='one';info.extended=v!=='short';update();
    }),
    select('Tasarım yoğunluğu',info.density,densities,v=>info.density=v),
    select('Görsel dil',info.aesthetic,aesthetics,v=>info.aesthetic=v),
    select('Görsel düzen','',{'':'Sektöre göre öner',...listOptions(layouts)},v=>info.layout=v),
    el('p','Boş alanlar ve örnek liste öğeleri hazır içerikle doldurulur. Yayımlamadan önce bunları değiştir.'),
    compare,create);
}

// A twelve-column board keeps drag edits portable to narrow screens.
function positionBoard(r,index,update,siblings){
  const {span,offset}=box(r);
  const wrap=el('div','','position');
  const track=el('div','','track'),item=el('div','','position-bar');
  const handle=el('span','↔','resize'),caption=el('p');
  item.append(el('span','⠿'),handle);track.append(item);
  const paint=(x,w)=>{
    item.style.left=x/12*100+'%';item.style.width=w/12*100+'%';
    caption.textContent=`Başlangıç ${x+1} · Genişlik ${w}/12`;
  };
  paint(offset,span);
  item.onpointerdown=e=>{
    if(e.button!==0)return;
    const unit=track.getBoundingClientRect().width/12;
    const resizing=e.target===handle,origin=e.clientX;
    const edges=new Set();
    for(const sibling of siblings){
      if(sibling===r||sibling.hidden)continue;
      const pos=box(sibling);
      edges.add(pos.offset);edges.add(pos.offset+pos.span);
    }
    const marker=el('i','','snap-line');
    marker.hidden=true;track.append(marker);
    let x=offset,w=span;
    item.setPointerCapture(e.pointerId);
    item.onpointermove=event=>{
      const result=snapGridBox(r,(event.clientX-origin)/unit,resizing,event.altKey?[]:edges);
      x=result.offset;w=result.span;
      paint(x,w);
      marker.hidden=result.guide===null;
      if(!marker.hidden){
        marker.style.left=result.guide/12*100+'%';
        caption.textContent+=' · Hizalı';
      }
    };
    function finish(save){
      item.onpointermove=item.onpointerup=item.onpointercancel=item.onlostpointercapture=null;
      marker.remove();
      if(save&&(x!==offset||w!==span))update({span:w,offset:x});
      else paint(offset,span);
    }
    item.onpointerup=()=>finish(true);
    item.onpointercancel=item.onlostpointercapture=()=>finish(false);
  };
  wrap.append(caption,track,group(...[
    ['←',offset-1,span,'Sola'],['→',offset+1,span,'Sağa'],['−',offset,span-1,'Daralt'],['+',offset,span+1,'Genişlet']
  ].map(([text,x,w,name])=>{
    const b=button(text,()=>update({offset:x,span:w}),'',name+' '+(index+1));
    b.disabled=x<0||w<1||w+x>12;return b;
  })));
  return wrap;
}
function productVariantDialog(index,edit){
  const content=el('div'),notice=el('p'),preview=el('ol');
  notice.setAttribute('role','status');
  const colors=field('Renkler','',update),sizes=field('Beden veya boyutlar','',update);
  const units=field('Seçenek başına ilk stok','0',update);
  const input=box=>box.querySelector('input');
  input(colors).placeholder='Siyah, Krem, Kiremit';
  input(sizes).placeholder='S, M, L';
  input(units).inputMode='numeric';
  const add=button('Taslakları ekle',()=>{
    const plan=update();
    if(!plan)return;
    edit(item=>{
      const source=item.rows[index];
      source.variantGroup=plan.group;
      item.rows.splice(index+1,0,...plan.options.map(option=>Object.assign(copyLayerRow(source,'shop'),option)));
    });
    $('dialog').close();
  },'wide primary');
  function update(){
    preview.replaceChildren();
    add.disabled=true;
    try{
      const plan=planProductVariants(current(),sheet().blocks[selected],index,input(colors).value,input(sizes).value,input(units).value.trim());
      for(const option of plan.options)preview.append(el('li',[option.shade,option.size,option.sku].filter(Boolean).join(' · ')));
      notice.textContent=plan.options.length+' yeni taslak hazırlanacak. Mevcut ürünler ve stokları korunur.';
      add.disabled=false;
      return plan;
    }catch(error){notice.textContent=error.message;}
  }
  content.append(el('p','Değerleri virgülle ayır. Boş bıraktığın alanda mevcut değer kullanılır. Her taslak ürünün fiyatını ve görsellerini alır. Satışa açmak için görünürlüğünü değiştir.'),colors,sizes,units,notice,add,preview);
  preview.style.overflowWrap='anywhere';
  showDialog('Renk ve beden kombinasyonları',content);
  update();
}
function variantDialog(block,edit){
  const project=current(),{kind}=block;
  const saved=sectionVariants(project.sectionVariants);
  const options=saved.filter(v=>v.kind===kind);
  const preview=el('div'),status=el('p'),name=el('input'),label=el('label','Varyant adı');
  status.setAttribute('role','status');
  name.maxLength=60;name.placeholder='Örn. Dergi düzeni';label.append(name);
  const create=button('Mevcut görünümü kaydet',()=>{
    const next=sectionVariants([...saved,{kind,name:name.value,look:sectionLook(block)}]);
    if(next.length===saved.length){
      status.textContent=saved.length>=50?'Projede en fazla 50 varyant saklanabilir.':'Bu bölüm türü için farklı bir ad gir.';
      name.focus();return;
    }
    finish(next);
  });
  const finish=next=>{
    $('dialog').close();
    change(p=>{
      if(next.length)p.sectionVariants=next;
      else delete p.sectionVariants;
    });
  };
  let active;
  const use=button('Varyantı uygula',()=>{
    if(!active||block.locked)return;
    $('dialog').close();
    edit(item=>applySectionVariant(item,active));
  },'primary');
  const replace=button('Mevcut görünümle güncelle',()=>{
    if(active&&confirm(active.name+' varyantının görünümü değiştirilsin mi?'))
      finish(saved.map(v=>v===active?{...v,look:sectionLook(block)}:v));
  });
  const remove=button('Varyantı sil',()=>{
    if(active&&confirm(active.name+' silinsin mi? Önceden uygulanan bölümler korunur.'))
      finish(saved.filter(v=>v!==active));
  },'danger');
  const picker=select('Varyant önizlemesi',0,['Mevcut görünüm',...options.map(v=>v.name)],display);
  function display(value){
    active=options[Number(value)-1];
    const item={...resolveSection(project,block)};
    delete item.recordSource;
    if(active)applySectionVariant(Object.assign(item,{locked:false}),active);
    preview.replaceChildren(sectionFrame(active?.name||block.title,item));
    use.disabled=!active||block.locked;
    replace.disabled=remove.disabled=!active;
    status.textContent=block.locked?'Uygulamak için önce bölümün yerleşim kilidini aç.':options.length?
      'Önizleme içeriği değiştirmez. Uygulama tüm ekran boyutlarını kapsar.':'Bu bölüm türünde henüz varyant yok. İlk görünümüne bir ad ver.';
  }
  display(0);
  showDialog('Bölüm varyantları · '+kinds[kind],group(label,create),picker,status,
    group(use,replace,remove),preview);
}
function compareSection(b,edit){
  const alternatives=sectionAlternatives(b);
  if(!alternatives.length)return;
  const options=el('div','','section-options'),preview=el('div');
  const apply=button('Seçili düzeni uygula',()=>{
    $('dialog').close();
    edit(item=>Object.assign(item,choice));
  },'primary wide');
  let choice;
  function display(patch,active){
    choice=patch;
    for(const tab of options.children)tab.setAttribute('aria-pressed',String(tab===active));
    apply.disabled=!patch;
    preview.replaceChildren(sectionFrame(b.title,{...b,...patch}));
  }
  for(const patch of [null,...alternatives]){
    const title=patch?placements[patch.placement]+' · '+treatments[patch.tone]:'Mevcut düzen';
    const tab=button(title,()=>display(patch,tab));
    options.append(tab);
  }
  display(alternatives[0],options.children[1]);
  showDialog('Bölüm düzenini karşılaştır',options,preview,apply);
}
function sectionInspector(edit,type='section'){
  const property=type+'Style';
  const target=componentControls(sheet().blocks[selected].kind)[type];
  function revealControl(){
    if(!target||!box.isConnected||!box.open)return;
    const doc=frame.contentDocument;
    const section=doc?.querySelectorAll('main>section')[selected];
    const node=section?.querySelector(target[1]);
    if(!node)return;
    const rect=node.getBoundingClientRect(),view=doc.defaultView;
    if(rect.top<50||rect.bottom>view.innerHeight-15)
      view.scrollBy({top:rect.top-(view.innerHeight-rect.height)/2,behavior:'instant'});
  }
  const copy=type==='copy'||type==='tag';
  const title={section:'Bölüm',action:'Kapak düğmesi',link:'İletişim bağlantıları',tag:'Kapak üst yazısı',visual:'Kapak görseli',
    copy:sheet().blocks[selected].kind==='intro'?'Kapak açıklaması':'Adres metni'}[type]||target[0];
  const [clean,choicesByKey,numbers,colors=sectionColors]=type==='visual'
    ?[cleanVisualStyle,visualChoices,visualNumbers,visualColors]
    :copy?[cleanCopyStyle,copyChoices,copyNumbers]
    :type==='section'?[cleanSectionStyle,sectionChoices,sectionNumbers]
    :[cleanActionStyle,actionChoices,actionNumbers,actionColors];
  const box=el('details','','options card-inspector element-inspector '+type+'-inspector');
  const fields=el('div','','card-fields'),status=el('p');
  status.setAttribute('role','status');
  let device='base';
  const styles=()=>clean(sheet().blocks[selected][property]);
  const reset=button(title+' aralığını sıfırla',()=>{
    write({});
    populate();
  },'wide');
  const picker=select(title+' biçim aralığı',device,cardDevices,value=>{
    device=value;
    const width={base:'100%',tablet:'768px',phone:'390px'}[device];
    document.querySelector('[data-width="'+width+'"]')?.click();
    if(device!=='base'&&current().siteBreaks){
      const {phone,tablet}=cardBreaks(current().siteBreaks);
      const size=device==='phone'?Math.min(phone,390):Math.min(tablet,Math.max(phone+1,768));
      frame.dataset.device=(size+frame.offsetWidth-frame.clientWidth)+'px';
      frame.style.width=frame.dataset.device;
    }
    populate();
    if(target)requestAnimationFrame(revealControl);
  });
  function write(scope,key){
    const next=clean({...styles(),[device]:scope});
    edit(block=>{
      if(Object.keys(next).length)block[property]=next;
      else delete block[property];
    },property+'-'+selected+'-'+device+'-'+(key||'reset'));
    if(target)frame.addEventListener('load',revealControl,{once:true});
    reset.disabled=!next[device];
    checkColors({...next.base,...next[device]});
  }
  function checkColors(effective){
    const ratio=cardContrast(effective);
    status.textContent=effective.fill==='linear'&&(!effective.gradientEnd||!effective.background)
      ?'Degrade için iki zemin rengi seç.':colors===actionColors?actionWarnings(effective).join(' '):ratio!=null&&ratio<4.5?'Yazı ve zemin kontrastı düşük · '+ratio.toFixed(2):'';
  }
  function populate(){
    fields.replaceChildren();status.textContent='';
    const all=styles(),scope=all[device]||{},base=device==='base'?{}:all.base||{};
    reset.disabled=!all[device];
    checkColors({...base,...scope});
    function set(key,value){
      if(value==='')delete scope[key];
      else scope[key]=value;
      write(scope,key);
    }
    for(const [key,title] of Object.entries(colors)){
      const row=field(title+' rengi',scope[key]||'',v=>{
        if(!v||validColor(v))set(key,v);
      });
      const input=row.firstElementChild,swatch=el('input');
      input.placeholder=base[key]||'#rrggbb';input.maxLength=7;input.pattern='#[0-9a-fA-F]{6}';
      swatch.type='color';swatch.value=scope[key]||base[key]||(key==='background'?'#ffffff':'#143b40');
      swatch.setAttribute('aria-label',title+' rengi seç');
      swatch.oninput=()=>{input.value=swatch.value;set(key,swatch.value);};
      input.onchange=()=>{
        if(!input.validity.valid)input.value=scope[key]||'';
        if(input.value)swatch.value=input.value;
      };
      const pair=el('div','','color-pair');pair.append(row,swatch);fields.append(pair);
    }
    const names={hover:'Üzerine gelince',focusRing:'Klavye odağı',fill:'Zemin türü',font:type==='action'?'Düğme yazı tipi':type==='section'?'Başlık yazı tipi':'Yazı tipi',align:'Metin hizası',placement:copy?'Metin konumu':'Bölüm konumu',borderStyle:'Kenar çizgisi',shadow:'Gölge'};
    for(const [key,choices] of Object.entries(choicesByKey)){
      const fallback=base[key]?'Ortak · '+choices[base[key]]:'Varsayılan';
      fields.append(select(names[key],scope[key]||'',{'':fallback,...choices},v=>set(key,v)));
    }
    for(const [key,title] of Object.entries(numbers)){
      const [min,max]=cardBounds[key]||[0,64];
      const label=key==='gap'&&['intro','contact'].includes(sheet().blocks[selected].kind)?'Öğeler arası boşluk':title;
      const row=field(label,scope[key]??'',v=>{
        if(input.validity.valid)set(key,v===''?'':Number(v));
      },'number');
      const input=row.firstElementChild;
      input.min=min;input.max=max;input.placeholder=base[key]??min+'–'+max;
      input.onchange=()=>{if(!input.validity.valid)input.value=scope[key]??'';};
      fields.append(row);
    }
  }
  box.append(el('summary',title+' biçimi'),picker,el('p','Boş alanlar ortak görünümü izler. Ölçüler aksi belirtilmedikçe piksel cinsindendir.'),fields,status,reset);
  box.ontoggle=()=>{if(box.open&&box.isConnected){populate();revealControl();}};
  return box;
}

function sectionSettings(b,edit){
  const s=styling(b);
  const set=(k,v)=>edit(item=>item[k]=v);
  panel.append(button(s.reusable?'Kütüphaneden çıkar':'Kütüphaneye ekle',()=>set('reusable',!s.reusable),'wide'),
    el('p','Kütüphanedeki bölüm kaynağını izler. Sayfaya eklenen kopya bağımsızdır.'),
    button(s.locked?'Yerleşim kilidini aç':'Yerleşimi kilitle',()=>set('locked',!s.locked),'wide'),
    s.locked||s.placement==='free'?el('p',s.locked?'Alternatifler için yerleşim kilidini aç.':'Serbest ızgarayı korumak için otomatik öneriler kapalı.'):
      button('Bölüm düzenlerini karşılaştır',()=>compareSection(b,edit),'wide'),
    select('Yerleşim',s.placement,placements,v=>set('placement',v)),
    select('Kart stili',s.tone,treatments,v=>set('tone',v)),
    select('Hizalama',s.center?'center':'left',{left:'Sola',center:'Ortaya'},v=>set('center',v==='center')),
    select('Dikey boşluk',s.spacing,{0:'Minimum',3:'Dar',6:'Normal',9:'Geniş',14:'Çok geniş'},v=>set('spacing',Number(v))));
  const device=el('details','','options');
  device.append(el('summary','Cihaza göre boşluk ve köşeler'));
  for(const [k,name] of [['tabletPad','Tablet'],['phonePad','Telefon']]){
    device.append(select(name+' · Dikey boşluk',s[k],{'-1':'Ortak ayar',0:'Minimum',3:'Dar',6:'Normal',9:'Geniş',14:'Çok geniş'},v=>set(k,Number(v))));
  }
  device.append(select('Kart köşeleri',s.radius,{'-1':'Tasarımı izle',0:'Keskin',8:'8 px',16:'16 px',32:'32 px'},v=>set('radius',Number(v))));
  panel.append(device,sectionInspector(edit));
  if(s.placement==='free')panel.append(el('p','Kartı taşımak için çubuğu, genişliği değiştirmek için sağ kenarı sürükle. Yakın kenarlar hizalanır. Alt tuşu yakalamayı kapatır. Çakışan kartlar sonraki satıra geçer. Telefonda tek sütun kullanılır.'));
}
function compareDesigns(){
  const group=el('div','','compare');
  const controls=el('div','','compare-controls');
  const toggle=button('Mobil görünüm',()=>{
    const phone=group.dataset.phone!=='yes';
    group.dataset.phone=phone?'yes':'no';
    toggle.textContent=phone?'Masaüstü görünümü':'Mobil görünüm';
  });
  controls.append(toggle,button('Sunumu indir',()=>download('tasarim-secimi.html',showcaseFile(current(),page))),button('Vazgeç',()=>$('dialog').close()));
  variants(current()).forEach((v,i)=>{
    const label=(i+1)+' · '+v.layout;
    const option=el('div');
    const preview=el('iframe');preview.title=label;preview.setAttribute('sandbox','');
    preview.srcdoc=render(v,page,false,'off');
    const clip=el('div','','clip');clip.append(preview);
    preview.tabIndex=-1;
    option.append(clip,el('small',shells[v.shell]+' · '+typefaces[v.font]),button(label+' seç',()=>{
      $('dialog').close();change(n=>Object.assign(n,v));
    },'wide'));
    option.append(favoriteControl(v,label));
    group.append(option);
  });
  showDialog('Beş tasarımı karşılaştır',el('p','Seçim tüm sayfalara uygulanır. Kilitli tercihler korunur. Geri alabilirsin. Sunum yalnızca seçili sayfanın beş görünümünü içerir.'),controls,group);
}
const previewWriters=new WeakMap();
function editPreviewText(node,signal){
  const write=previewWriters.get(node);
  if(!write)return;
  const frameBox=frame.getBoundingClientRect(),box=node.getBoundingClientRect();
  const field=el('textarea','','preview-text');
  field.value=node.textContent;
  field.setAttribute('aria-label','Önizleme metni');
  const width=Math.min(innerWidth-24,Math.max(220,box.width));
  const height=Math.min(innerHeight-24,Math.max(80,box.height+24));
  Object.assign(field.style,{
    width:width+'px',height:height+'px',
    left:Math.max(12,Math.min(innerWidth-width-12,frameBox.left+box.left))+'px',
    top:Math.max(12,Math.min(innerHeight-height-12,frameBox.top+box.top))+'px'
  });
  function cancel(){
    signal.removeEventListener('abort',cancel);
    field.onblur=null;
    field.remove();
  }
  field.onblur=()=>{
    cancel();
    if(node.ownerDocument===frame.contentDocument&&field.value!==node.textContent)
      change((p,q)=>write(q,field.value));
  };
  field.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();cancel();}
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();field.blur();}
  };
  signal.addEventListener('abort',cancel,{once:true});
  document.body.append(field);
  field.focus();
  field.select();
}
function attachPreviewEditor(doc){
  sectionDropTargets(doc);
  const css=doc.createElement('style');
  css.textContent='[data-drop-before]{box-shadow:inset 0 4px #087468!important}[data-drop-after]{box-shadow:inset 0 -4px #087468!important} [data-row][data-selected]{outline:2px solid #087468;outline-offset:3px;box-shadow:0 0 0 4px white} [data-row]:hover{outline:1px dashed #7761ff;outline-offset:3px} [data-edit]:hover{cursor:text;text-decoration:underline dotted #8874ff} [contenteditable]{outline:2px solid #7761ff}';
  css.textContent+='@media(min-width:681px){[data-guides] .module.free>.rows{position:relative}[data-guides] .module.free>.rows::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:10;background:repeating-linear-gradient(to right,#6545ff22 0 6.958333%,#6545ff77 6.958333% calc(6.958333% + 1px),transparent calc(6.958333% + 1px) 8.458333%)}}';
  css.textContent+=`
    main[data-empty]{display:grid;place-items:center;min-height:100svh;padding:5%;background:radial-gradient(#d9e4df 1px,transparent 1px) 0 0/18px 18px,#fafcfb;color:#163f39;font:16px/1.5 system-ui}
    main[data-empty]>:is(button,a){text-decoration:none;color:inherit;cursor:pointer;display:grid;text-align:center;gap:10px;padding:clamp(20px,5vw,56px);background:white;border:2px dashed #89afa6;border-radius:14px}
    main[data-empty]>:is(button,a):is(:hover,:focus-visible){border-color:#087468;background:#f3fffb}
    main[data-empty]>:is(button,a):before{content:'+';margin:auto;border-radius:50%;background:#e0f4ee;width:50px;font:32px/50px system-ui}
    main[data-empty] strong{font:600 clamp(20px,3vw,30px)/1.2 system-ui;letter-spacing:-.04em}
    main[data-empty] span{color:#45645e;font-size:14px}
    main[data-empty][data-drop-before]>:is(button,a){background:#d9fff1;border-color:#087468}
    [data-grid-grip]{display:none}
    .rows>[data-selected]:has([data-grid-grip=order]){position:relative}
    [data-row][data-order-target]{outline:3px solid #0869d8;outline-offset:3px;box-shadow:inset 0 0 0 100vmax #1479f820}
    .rows [data-grid-grip=order]{display:grid;position:absolute;top:2px;left:2px;z-index:20;
      width:34px;height:34px;border:1px solid white;border-radius:6px;place-items:center;background:#065e52;cursor:grab;touch-action:none;user-select:none}
    [data-grid-grip=order]:before{content:"";width:12px;height:18px;background:radial-gradient(circle,white 1.5px,transparent 2px) 0 0/6px 6px}
    [data-grid-grip=order]:active{cursor:grabbing}
    @media(min-width:681px){
      .free>.rows>[data-selected]{position:relative}
      [data-grid-grip]{display:grid;place-items:center;position:absolute;top:2px;z-index:20;
        width:26px;height:26px;background:#065e52;color:white;border:1px solid white;
        border-radius:5px;font:600 17px/1 system-ui;cursor:ew-resize;user-select:none;touch-action:none}
      [data-grid-grip=move]{left:2px;cursor:grab}
      [data-grid-grip=resize]{right:2px}
      [data-grid-grip=rotate]{left:50%;transform:translateX(-50%);cursor:crosshair;border-radius:50%}
    }`;
  doc.head.append(css);
  const bind=(node,fn)=>{
    if(!node)return;
    previewWriters.set(node,fn);
    node.dataset.edit='';node.title='Metni düzenlemek için çift tıkla';
    node.ondblclick=e=>{
      e.stopPropagation();
      const value=node.textContent;
      node.contentEditable='plaintext-only';node.focus();
      node.onkeydown=ev=>{
        if(ev.isComposing)return;
        if(ev.key==='Escape'){node.textContent=value;node.blur();}
        if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();node.blur();}
      };
      node.onblur=()=>{
        node.removeAttribute('contenteditable');
        if(value!==node.textContent)change((p,q)=>fn(q,node.textContent));
      };
    };
  };
  for(const [selector,key] of [['h1','title'],['.copy small','tag'],['.copy p','description']])
    bind(doc.querySelector(selector),(q,v)=>q[key]=v);
  doc.querySelectorAll('main section').forEach((section,i)=>{
    if(section.id!=='contact'&&!section.classList.contains('module'))return;
    bind(section.querySelector('h2'),(q,v)=>q.blocks[i].title=v);
    if(sheet().blocks[i]?.recordSource)return;
    section.querySelectorAll('[data-row]').forEach(card=>{
      const j=Number(card.dataset.row);
      for(const [selector,key] of [['h3','title'],['p,blockquote','body'],['small,b,strong','tag']]){
        const item=sheet().blocks[i]?.rows[j];
        if(key==='title'&&section.classList.contains('shop')&&(item?.shade||item?.size))continue;
        bind(card.querySelector(selector),(q,v)=>q.blocks[i].rows[j][key]=v);
      }
    });
  });
}

function serviceControls(p){
  const s=studioOptions(p);
  const enabled=(key,label)=>select(label,s[key]?'yes':'no',{no:'Kapalı',yes:'Açık'},v=>change(n=>n[key]=v==='yes'));
  const numeric=(key,label,first,last)=>select(label,s[key],
    Object.fromEntries(Array.from({length:last-first+1},(_,i)=>[i+first,['capacity','rooms','roomSize'].includes(key)?String(first+i):String(first+i).padStart(2,'0')+'.00'])),
    v=>change(n=>n[key]=Number(v)));
  panel.append(el('hr'),el('h3','Sunucu hizmetleri'),
    el('p','Bu formlar yalnızca sunuculu ZIP paketinde çalışır. Önizleme ve statik çıktılar veri toplamaz.'),
    enabled('inbox','İletişim formu'),enabled('orders','Ürün siparişi ve sepet'),enabled('book','Randevu takvimi'));
  if(s.orders)panel.append(enabled('customers','Müşteri hesapları ve sipariş geçmişi'),
    el('p','Hesaplı mağaza için sunucuda paket kurulumu ve ayrı bir anahtar gerekir. Misafir siparişi açık kalır.'),
    enabled('paytr','PayTR ile ödeme'),
    el('p','Mağaza anahtarlarını yalnızca sunucu ortamına gir. Her ürün için benzersiz kod ve TL fiyatı gerekir.'));
  if(p.sector==='Konaklama'){
    panel.append(enabled('lodging','Oda rezervasyonu'));
    if(s.lodging){
      panel.append(el('h3','Standart oda'),numeric('rooms','Aynı tip oda sayısı',1,100),numeric('roomSize','Oda başına en fazla konuk',1,20),
      el('p','Her talep bir oda ayırır. Bekleyen talepler iptal edilene kadar kapasiteden düşer. Statik sitede oda takibi yapılmaz.'));
      const types=s.roomTypes||[];
      types.forEach((type,i)=>{
        const update=(key,value)=>change(n=>{n.roomTypes=roomTypes(n);n.roomTypes[i][key]=value;});
        const name=field('Oda tipi adı',type.name,value=>{
          const title=value.trim().normalize('NFC');
          const other=['Standart oda',...roomTypes(current()).filter(t=>t.id!==type.id).map(t=>t.name)];
          const valid=title&&!other.some(v=>v.toLocaleLowerCase('tr')===title.toLocaleLowerCase('tr'));
          input.setCustomValidity(valid?'':'Her oda tipi için farklı ve boş olmayan bir ad kullan.');
          if(valid)change(n=>{n.roomTypes=roomTypes(n);n.roomTypes[i].name=title;},'room-name-'+type.id);
          else input.reportValidity();
        });
        const input=name.querySelector('input');
        input.maxLength=60;
        input.onblur=()=>{
          input.value=roomTypes(current())[i]?.name||type.name;
          input.setCustomValidity('');
        };
        const amount=(label,key,max)=>select(label,type[key],Object.fromEntries(Array.from({length:max},(_,j)=>[j+1,j+1])),v=>update(key,Number(v)));
        panel.append(el('hr'),name,amount('Oda sayısı','rooms',100),amount('Konuk sınırı','roomSize',20),
          button('Oda tipini kaldır',()=>{
            if(confirm(input.value+' yeni paketlerden kaldırılsın mı? Mevcut sunucu kayıtları silinmez.'))
              change(n=>n.roomTypes=roomTypes(n).filter(t=>t.id!==type.id));
          }));
      });
      if(types.length<9)panel.append(button('+ Oda tipi ekle',()=>change(n=>{
        const id='r'+Array.from(crypto.getRandomValues(new Uint32Array(3)),x=>x.toString(16).padStart(8,'0')).join('');
        n.roomTypes=roomTypes({roomTypes:[...roomTypes(n),{id}]});
      }),'wide'));
    }
  }
  if(s.book){
    if(p.sector==='Restoran & kafe')panel.append(enabled('tables','Masa rezervasyonu'),
      el('p','Masa rezervasyonunda her talep seçilen kişi sayısı kadar kapasite kullanır. Masa numarası atanmaz.'));
    panel.append(numeric('start','Açılış · Türkiye saati',0,23),
      numeric('end','Kapanış',1,24),
      select(s.tables?'Masa kullanım süresi':'Randevu süresi',s.duration,Object.fromEntries(durations.map(d=>[d,d+' dakika'])),v=>change(n=>n.duration=Number(v))),
      numeric('capacity','Aynı anda en fazla kişi',1,100));
    if(s.tables)panel.append(select('Rezervasyon başına en fazla kişi',s.partyLimit||0,
      Object.fromEntries([[0,'Salon kapasitesi ('+s.capacity+')'],...Array.from({length:s.capacity},(_,i)=>[i+1,(i+1)+' kişi'])]),
      v=>change(n=>n.partyLimit=Number(v))));
    panel.append(el('h3','Çalışma günleri'));
    const days=el('div','','workdays');
    for(const i of [1,2,3,4,5,6,0]){
      const day=button(weekdays[i],()=>change(n=>{
        n.closed=s.closed.includes(i)?s.closed.filter(d=>d!==i):[...s.closed,i];
      }));
      day.setAttribute('aria-pressed',String(!s.closed.includes(i)));
      days.append(day);
    }
    panel.append(days,property('Kapalı tarihler · Her satıra bir tarih (2027-01-01)','exceptions','site','area'));
  }
  panel.append(el('p',(p.customers?'Oturum açan müşterinin sepeti cihazlar arasında saklanır. Misafir sepeti ayrı kalır.':'Misafir sepeti aynı sekmede sayfalar arasında korunur.')+' Harici ödeme bağlantısı kullanıyorsan stok takibi ve PayTR sepetinden bağımsızdır.'));
}
function serverDownload(p){
  const box=el('div');
  const enabled=p.lodging||p.inbox||p.book||p.orders||hasPublishedFields(p)||articleFiles(p).size>0;
  const btn=button('Sunuculu site · ZIP indir',()=>{
    try{download('forma-server.zip',zip(serverEntries(p)));}
    catch(err){alert(err.message);}
  },'wide');
  btn.disabled=!enabled;
  box.append(btn,el('p',enabled?'Node.js 24, SQLite ve kurulum rehberiyle. Kişisel kayıtlar sunucuda tutulur.':'Tam metinli bir yazı yayımla ya da Site sekmesinde bir sunucu hizmeti aç.'));
  return box;
}

function matchingDesign(p){
  const peers=state.projects.filter((_,i)=>i!==state.active);
  if(!peers.length)return el('p','Başka bir proje eklediğinde tasarım benzerliğini burada görebilirsin.');
  const best=peers.map(other=>({label:projectTitle(other),score:designScore(p,other)})).sort((a,b)=>b.score-a.score)[0];
  return el('p',`En yakın tasarım · ${best.label} (%${best.score}). Düzen, renk, tipografi, kapak ve bölüm ayarları karşılaştırıldı.`);
}
function paletteControl(p){
  const holder=el('div');
  const source=p.logo||sheet().image;
  if(!source)return holder;
  const img=new Image();
  img.onload=()=>{
    const colors=imagePalette(img);
    if(!colors.length)return;
    const strip=el('div','','strip');
    for(const color of colors){
      const b=button('',()=>change(n=>n.color=color),color===p.color?'active':'',color);
      b.style.background=color;strip.append(b);
    }
    holder.append(el('h3',p.logo?'Logodaki renkler':'Kapaktaki renkler'),strip);
  };
  img.src=source;
  return holder;
}
function workspaceControls(){
  bindPan();
  const prefs=state.preferences;
  const apply=()=>{
    document.body.dataset.theme=prefs.dark?'dark':'light';
    document.body.classList.toggle('compact',prefs.compact);
    if(prefs.fullKey)$('expand').setAttribute('aria-keyshortcuts','F');
    else $('expand').removeAttribute('aria-keyshortcuts');
    frame.style.zoom=prefs.zoom+'%';
    frame.style.height=(10000/prefs.zoom)+'%';
    frame.style.width=frame.dataset.device||10000/prefs.zoom+'%';
  };
  const update=(key,v)=>{prefs[key]=v;apply();save(false);};
  $('workspace').onclick=()=>showDialog('Çalışma alanı',
    select('Editör teması',Number(prefs.dark),{0:'Açık',1:'Koyu'},v=>update('dark',v==='1')),
    select('Yan panel',Number(prefs.compact),{0:'Normal',1:'Dar'},v=>update('compact',v==='1')),
    select('Önizleme ölçeği',prefs.zoom,{50:'%50',75:'%75',100:'%100',125:'%125',150:'%150'},v=>update('zoom',Number(v))),
    select('F ile tam ekran',Number(prefs.fullKey),{0:'Kapalı',1:'Açık'},v=>update('fullKey',v==='1')),
    el('p','Ctrl / ⌘ + Z ile geri al, Shift ekleyerek yinele. Tam ekrandan Esc ile çık.'),
    button('Bitti',()=>$('dialog').close(),'wide primary'));
  const keys=e=>{
    if(e.defaultPrevented||e.isComposing)return;
    if(tab==='layers'&&!$('dialog').open&&!e.altKey&&!e.shiftKey&&(e.ctrlKey||e.metaKey)&&
      !e.target.isContentEditable&&(!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)||e.target.type==='checkbox')&&
      layerShortcut?.(e.key.toLowerCase())){
      e.preventDefault();return;
    }
    if($('dialog').open||e.target.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||e.altKey)return;
    const k=e.key.toLowerCase();
    if(e.ctrlKey||e.metaKey){
      if(!['z','y'].includes(k))return;
      e.preventDefault();$(k==='y'||e.shiftKey?'redo':'undo').click();
    }else if(!e.repeat&&((k==='f'&&prefs.fullKey)||(k==='escape'&&document.querySelector('section.full')))){
      e.preventDefault();
      $('expand').click();
    }
  };
  document.addEventListener('keydown',keys);
  frame.addEventListener('load',()=>frame.contentDocument?.addEventListener('keydown',keys));
  apply();
}

function favoriteControl(v,label){
  const style=variantSettings.get(v),key=JSON.stringify(style);
  const list=state.preferences.directions;
  const find=()=>list.findIndex(s=>JSON.stringify(s)===key);
  const control=button('',()=>{
    const i=find();
    if(i<0){
      if(list.length>=12){status.textContent='12 favori kayıtlı. Önce birini kaldır.';return;}
      list.unshift(style);
    }else list.splice(i,1);
    save(false);sync();
    status.textContent=i<0?'Favorilere eklendi.':'Favorilerden kaldırıldı.';
  },'wide');
  const status=el('small');
  status.setAttribute('role','status');
  function sync(){
    const active=find()>=0;
    control.textContent=active?'Favorilerden kaldır':'Favorilere ekle';
    control.setAttribute('aria-label',label+' · '+control.textContent);
    control.setAttribute('aria-pressed',String(active));
  }
  sync();
  const holder=el('div','','direction-save');
  holder.append(control,status);
  return holder;
}
function directionGallery(p,create,saved=false,palette=[]){
  const grid=el('div','','library'),seed=field('Tasarım kodu','1',refreshDirections);
  const toggle=button('Tasarım favorileri',()=>{saved=!saved;offset=0;refreshDirections();toggle.focus();});
  const pager=el('div','','group');
  const favorites=state.preferences.directions;
  let offset=0;
  function refreshDirections(){
    seed.hidden=saved;seed.className='direction-code';
    grid.replaceChildren();pager.replaceChildren();
    toggle.textContent=saved?'Yeni tasarımlara dön':'Tasarım favorileri';
    const items=saved?favorites.slice(offset,offset+3):seededDirections(p,seed.firstElementChild.value,palette);
    if(saved&&!items.length)grid.append(el('p','Henüz favori yok. Yeni tasarımlarda Favorilere ekle düğmesini kullan.'));
    items.forEach((source,i)=>{
      const v=saved?applyFavoriteStyle(p,source):source;
      const label=(offset+i+1)+' · '+v.layout+' · '+shells[v.shell];
      const option=button(label,()=>{
        if(create)add(v);
        else{$('dialog').close();change(n=>Object.assign(n,v));}
      },'project');
      const clip=el('span','','miniature'),preview=el('iframe');
      preview.title=label;preview.setAttribute('sandbox','');preview.tabIndex=-1;
      preview.srcdoc=render(v,create?0:page,false,'off');
      const card=el('div','','project-card');
      clip.append(preview);option.prepend(clip);
      card.append(option,saved?button('Favorilerden kaldır',()=>{
        favorites.splice(offset+i,1);save(false);
        if(offset>=favorites.length)offset=Math.max(0,offset-3);
        refreshDirections();toggle.focus();
      },'wide','Favorilerden kaldır · '+label):favoriteControl(v,label));
      grid.append(card);
    });
    if(saved&&favorites.length>3){
      const previous=button('Önceki üç',()=>{offset-=3;refreshDirections();toggle.focus();});
      const next=button('Sonraki üç',()=>{offset+=3;refreshDirections();toggle.focus();});
      previous.disabled=offset===0;next.disabled=offset+3>=favorites.length;
      pager.append(previous,el('span',(offset+1)+'–'+Math.min(offset+3,favorites.length)+' / '+favorites.length),next);
    }
  }
  refreshDirections();
  showDialog('Tasarım yönleri',el('p','Kartı seçerek görünümü uygula. İçerik ve kilitli tercihler korunur. Aynı başlangıç ve kod aynı seçenekleri üretir.'),
    el('p',teamEnabled||temporary?'Favoriler bu oturumda kullanılabilir.':'Favoriler bu cihazda tutulur. Proje yedeğine ve siteye eklenmez.'),
    toggle,seed,grid,pager);
}
// A saved section stays linked to its source. Inserting it makes a deep copy.
let inserting=null;
function insertSection(item,index){
  inserting=null;
  delete frame.dataset.inserting;
  if(['intro','contact'].includes(item.kind)&&sheet().blocks.some(b=>b.kind===item.kind))return;
  if(index<0)index=sheet().blocks.length;
  change((n,q)=>{
    const copy=copyLayer(item);
    copy.reusable=false;
    selected=q.canvas?-1:index;
    q.blocks.splice(index,0,copy);
    tab='blocks';
  });
  if(sheet().canvas){
    const added=sheet().blocks[index];
    frame.addEventListener('load',()=>{
      if(sheet().blocks[index]!==added)return;
      const doc=frame.contentDocument;
      const target=doc?.querySelectorAll('main section')[index];
      if(target)frame.contentWindow.scrollBy(0,target.getBoundingClientRect().top);
    },{once:true});
  }
}
function sectionFrame(label,item){
  const frame=el('iframe','','section-preview');
  frame.title=label+' önizlemesi';
  frame.setAttribute('sandbox','');
  const special=['intro','contact'].includes(item.kind);
  const q=special?{...sheet(),blocks:[item]}:
    {...sheet(),image:'',mobileImage:'',blocks:[block('intro'),item,block('contact')]};
  const hidden=special?'':',main>#intro,main>#contact';
  let html=render({...current(),pages:[q]},0,true,'off').replace('</head>',
    '<style>body>:not(main)'+hidden+'{display:none!important}main{pointer-events:none}</style></head>')
    .replace('<main id="content"','<main inert id="content"');
  if(['tabs','modal','drawer','newsletter'].includes(item.kind)){
    const sample=document.implementation.createHTMLDocument('');
    sample.documentElement.innerHTML=html;
    if(item.kind==='tabs')mountTabs(sample);
    else if(item.kind==='newsletter')mountNewsletters(sample,true);
    else{
      mountPanels(sample,true);
      if(sample.querySelector('.read-more')){
        sample.querySelector('main').removeAttribute('inert');
        for(const link of sample.querySelectorAll('a'))link.removeAttribute('href');
        const style=sample.createElement('style');
        style.textContent='main .read-more{pointer-events:auto}body>dialog.reading-panel[open]{display:block!important}';
        sample.head.append(style);
      }
    }
    html='<!doctype html>'+sample.documentElement.outerHTML;
  }
  frame.srcdoc=html;
  return frame;
}
function previewSection(label,item,insert){
  const frame=sectionFrame(label,item);
  const note=item.kind==='shop'?[el('p','Kopyalanan ürünler gizli eklenir. Ürün kodlarını ve stoklarını ayarladıktan sonra görünür yapın.')]:[];
  showDialog(label,frame,...note,button('Bu bölümü ekle',()=>{
    $('dialog').close();
    insert();
  },'wide primary'));
}
function sectionLibrary(q){
  const library=el('details','','options'),list=el('div','','section-list'),status=el('p');
  const groups={all:'Tüm kategoriler',saved:'Kayıtlı bölümler',templates:'Sektör örnekleri',content:'İçerik',business:'Ürün ve hizmet',trust:'Tanıtım ve güven'};
  const entries=[];
  let term='',group='all';
  status.setAttribute('role','status');
  function filter(){
    let matches=0;
    for(const {line,category,text} of entries){
      line.hidden=!(group==='all'||group===category)||!text.includes(term);
      if(!line.hidden)matches++;
    }
    status.textContent=matches?matches+' bölüm':'Sonuç yok. Kategori veya arama metnini değiştir.';
  }
  library.append(el('summary','Bileşen kütüphanesi'),el('p','Eklemek için adına tıkla veya sayfaya sürükle.'),
    field('Bileşen ara','',v=>{term=v.trim().toLocaleLowerCase('tr-TR');filter();},'search'),
    select('Bileşen kategorisi',group,groups,v=>{group=v;filter();}),status,list);
  const entry=(label,item,category,keywords='')=>{
    const insert=()=>insertSection(item,item.kind==='intro'?0:q.blocks.findIndex(b=>b.kind==='contact'));
    const line=el('div','','section-choice'),b=button(label,insert);
    const preview=button('Önizle',()=>previewSection(label,item,insert));
    preview.setAttribute('aria-label',label+' önizle');
    b.draggable=true;
    b.ondragstart=e=>{
      if(frame.hasAttribute('data-parent-input'))frame.dataset.inserting='';
      inserting=item;e.dataTransfer.setData('text/plain',label);
      e.dataTransfer.effectAllowed='copy';
    };
    b.ondragend=()=>{
      inserting=null;
      delete frame.dataset.inserting;
      frame.contentDocument?.querySelectorAll('[data-drop-after],[data-drop-before]').forEach(clearDrop);
    };
    line.append(b,preview);list.append(line);
    entries.push({line,category,text:(label+' '+kinds[item.kind]+' '+keywords).toLocaleLowerCase('tr-TR')});
  };
  for(const p of state.projects)for(const page of p.pages)for(const b of page.blocks){
    if(b.reusable&&!['intro','contact'].includes(b.kind))entry(projectTitle(p)+' · '+b.title,b,'saved');
  }
  for(const [kind,name] of Object.entries(kinds)){
    if(['intro','contact'].includes(kind)&&(!q.canvas||q.blocks.some(b=>b.kind===kind)))continue;
    const category=['shop','menu','features','prices','courses'].includes(kind)?'business':
      ['quotes','stats','team','faq'].includes(kind)?'trust':'content';
    entry(name,block(kind),category);
  }
  // Büyük örnek listesini yalnızca kütüphane açıldığında oluştur.
  library.ontoggle=()=>{
    if(!library.open)return;
    library.ontoggle=null;
    for(const [sector,designs] of Object.entries(industryCatalog)){
      for(const [i,design] of designs.entries()){
        const page=industryProject(sector,i).pages[0];
        for(const item of page.blocks){
          if(['intro','contact'].includes(item.kind))continue;
          entry(design.brand+' · '+item.title,item,'templates',sector+' '+design.tag);
        }
      }
    }
    filter();
  };
  filter();
  return library;
}
function dropAfter(section,target,y){
  if(section.hasAttribute('data-empty')||target.closest('h1,h2'))return false;
  const rect=section.getBoundingClientRect();
  return y>rect.top+rect.height/2;
}
function clearDrop(node){
  node?.removeAttribute('data-drop-before');
  node?.removeAttribute('data-drop-after');
}
function markDrop(node,after){
  node.setAttribute(after?'data-drop-after':'data-drop-before','');
}
function focusLibrary(){
  switchTab('blocks');
  panel.querySelector('input[type=search]')?.focus();
}
function sectionDropTargets(doc){
  const targets=[...doc.querySelectorAll('main section')];
  if(!targets.length&&sheet().canvas){
    const main=doc.querySelector('main');
    main.dataset.empty='';
    const hint=doc.createElement('button');
    hint.type='button';
    hint.onclick=focusLibrary;
    hint.innerHTML='<strong>İlk bölümünü ekle</strong><span>Listeden bir bileşen seç veya buraya sürükle.</span>';
    main.append(hint);
    targets.push(main);
  }
  let moving=null;
  for(const [i,target] of targets.entries()){
    const heading=target.querySelector('h1,h2');
    if(heading){
      heading.draggable=true;
      heading.ondragstart=e=>{
        if(heading.isContentEditable){e.preventDefault();return;}
        moving=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',heading.textContent);
      };
      heading.ondragend=()=>{moving=null;};
    }
    const clear=()=>clearDrop(target);
    const edge=e=>inserting?dropAfter(target,e.target,e.clientY):moving<i;
    target.ondragover=e=>{
      if(!inserting&&moving===null)return;
      e.preventDefault();e.dataTransfer.dropEffect=inserting?'copy':'move';
      clear();
      markDrop(target,edge(e));
    };
    target.ondragleave=clear;
    target.ondrop=e=>{
      clear();
      const item=inserting,from=moving,after=edge(e);
      moving=inserting=null;
      if(!item&&from===null)return;
      e.preventDefault();
      if(item)insertSection(item,i+Number(after));
      else if(from!==i)change((n,q)=>{move(q.blocks,from,i);tab='blocks';selected=i;});
    };
  }
}
function versionDialog(){
  const m=state.meta[state.active]??=projectMeta();
  const list=el('div'),label=el('input');
  label.placeholder='Örn. İlk müşteri sunumu';label.ariaLabel='Sürüm adı';label.maxLength=80;
  const create=button('Sürümü kaydet',()=>{
    const title=label.value.trim()||'Sürüm';
    recordActivity('snapshot');
    m.history.unshift({title,time:Date.now(),project:structuredClone(current())});
    save(false);versionDialog();
  },'primary wide');
  for(const entry of m.history){
    const stamp=new Date(entry.time).toLocaleString('tr-TR');
    const restore=button('Geri yükle',()=>{
      if(!confirm(entry.title+' sürümüne dönülsün mü? Mevcut hâl otomatik olarak geçmişe eklenecek.'))return;
      const project=verifyProject(entry.project);
      recordActivity('reverted');
      m.history.unshift({title:'Geri yükleme öncesi',time:Date.now(),project:structuredClone(current())});
      before.push(snapshot());if(before.length>40)before.shift();
      after.length=0;lastKey='';page=0;selected=-1;
      state.projects[state.active]=project;
      $('dialog').close();refresh(true,true);save();
    });
    const copy=button('Kopya aç',()=>add(verifyProject(entry.project),'copied'));
    const remove=button('Sil',()=>{
      if(!confirm(entry.title+' sürümü geçmişten silinsin mi?'))return;
      recordActivity('deletedVersion');
      m.history.splice(m.history.indexOf(entry),1);save(false);versionDialog();
    },'danger');
    list.append(el('h3',entry.title),el('p',stamp+' · '+entry.project.pages.length+' sayfa'),group(restore,copy,remove));
  }
  showDialog('Sürüm geçmişi',el('p','Bu cihazda tutulur. Görseller de saklanır. Geçmişi taşımak için tüm projeleri yedekle.'),label,create,list);
}
