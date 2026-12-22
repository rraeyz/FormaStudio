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
let state={preferences:{},meta:[],active:0,projects:[fresh(0)]},page=0,tab='site',selected=-1;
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
function read(){
  return new Promise((resolve,reject)=>{
    const req=storage.transaction('workspace').objectStore('workspace').get('v2');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
  });
}
function save(changed=true){
  if(teamEnabled){if(changed)unsaved.add(state.active);teamStatus();return;}
  if(changed)(state.meta[state.active]??=projectMeta()).edited=Date.now();
  if(temporary)return;
  const id=++version;
  const done=()=>{
    if(id===version){
      dirty=false;saving=false;
      $('status').textContent='✓ Bu cihazda kayıtlı';
    }
  };
  const fail=()=>{
    if(id!==version)return;
    saving=false;
    $('status').textContent='Kaydedilemedi';
    if(!dirty)alert('Yerel kayıt başarısız. Çıkmadan önce Projeler menüsünden JSON yedeği al.');
    dirty=true;
  };
  try{
    if(!storage){
      localStorage.setItem('formastudio.v2',JSON.stringify(state));done();return;
    }
    saving=true;
    $('status').textContent='Kaydediliyor…';
    const tx=storage.transaction('workspace','readwrite');
    tx.oncomplete=done;tx.onabort=fail;
    tx.objectStore('workspace').put(state,'v2');
  }catch{fail();}
}
window.onbeforeunload=e=>{if(dirty||saving){e.preventDefault();e.returnValue=true;}};
function snapshot(){return {p:current(),page,selected,tab};}
function change(fn,key='',reset=false){
  if(!key||key!==lastKey||Date.now()-lastAt>850)before.push(snapshot());
  if(before.length>40)before.shift();
  lastKey=key;lastAt=Date.now();after.length=0;
  const next=structuredClone(current());
  fn(next,next.pages[page]);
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
  $('dialog').close();state.active=i;page=0;selected=-1;
  before.length=after.length=0;lastKey='';tab='site';
  refresh(true,true);save(added);
}
function add(p){openProject(state.projects.push(p)-1,true);}
function openPage(i){
  page=i;selected=-1;lastKey='';tab='pages';refresh(true,true);
}
function switchTab(name,index=-1){
  tab=name;selected=index;lastKey='';
  controls();document.querySelector('aside').scrollTop=0;
}
function refresh(sync=true,reset=false){
  const p=current();
  if(sync)controls();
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
      if(doc.querySelector('body[class*="fx-"],.player,.announcement time,template[data-spin]'))mountExperience(doc);
      frame.contentWindow.scrollTo(0,scroll);
      doc.addEventListener('click',e=>{
        if(e.target.closest('button,input,select,summary'))return;
        const link=e.target.closest('a');
        if(link){
          e.preventDefault();
          const href=link.getAttribute('href');
          if(href.startsWith('#'))doc.getElementById(href.slice(1))?.scrollIntoView();
          else{
            const target=fileNames(p).indexOf(href);
            if(target>=0)openPage(target);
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
async function compressPhoto(f,limit){
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>12000000)throw Error();
  const bitmap=await createImageBitmap(f);
  const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp',.86);
}
function spinPicker(frames,save){
  const box=el('details'),file=el('input');
  file.type='file';file.multiple=true;file.accept='image/jpeg,image/png,image/webp';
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
    }catch{alert('Yükleme tamamlanamadı. Her biri en fazla 12 MB olan 2–36 JPEG, PNG veya WebP seç ve yüklenmesini bekle.');}
    finally{file.value='';file.disabled=false;}
  };
  if(frames.length)box.append(button('Kareleri kaldır',()=>save([]),'wide'));
  return box;
}
function picture(label,value,fn){
  const box=el('div');
  const file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';
  file.onchange=async()=>{
    const f=file.files[0];if(!f)return;
    const old=current(),oldPage=page,oldBlock=selected;
    try{
      const url=await compressPhoto(f,1800);
      if(current()!==old||oldPage!==page||oldBlock!==selected)throw Error();
      fn(url);
    }catch{alert('Yükleme tamamlanamadı. En fazla 12 MB JPEG, PNG veya WebP seç ve yüklenmesini bekle.');}
    file.value='';
  };
  const l=el('label',label);l.append(file);box.append(l);
  if(value){
    const img=el('img','','preview-photo');img.src=value;img.alt=label;
    box.append(img,button('Görseli kaldır',()=>fn(''),'wide'));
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
  modal.replaceChildren(el('h2',title),...nodes);
  if(!$('dialog').open)$('dialog').showModal();
}
function chooseBlock(title,fn){
  const grid=el('div','','grid');
  for(const [k,v] of Object.entries(kinds)){
    if(k!=='intro'&&k!=='contact')grid.append(button(v,()=>{$('dialog').close();fn(k);}));
  }
  showDialog(title,grid);
}
function heroFields(){
  return [property('Üst bilgi','tag','page'),property('Ana başlık','title','page'),
    property('Kapak açıklaması','description','page','area'),property('Düğme metni','cta','page'),
    picture('Sayfa kapağı',sheet().image,v=>change((p,q)=>{
      q.image=v;q.alt='';q.focus='center center';
      if(!v){q.mobileImage='';q.mobileFocus='';}
    })),
    ...(sheet().image?[
      property('Görsel açıklaması','alt','page'),
      select('Masaüstü odağı',imageFocus(sheet().focus),focusOptions,v=>change((p,q)=>q.focus=v)),
      picture('Mobil kapak (isteğe bağlı)',sheet().mobileImage,v=>change((p,q)=>q.mobileImage=v)),
      select('Mobil odak',pageOptions(sheet()).mobileFocus,focusOptions,v=>change((p,q)=>q.mobileFocus=v)),
      el('p','680 piksel ve altında mobil kapak kullanılır. Ayrı fotoğraf seçmezsen ana görsel kullanılır. İki görsel de aynı açıklamayı paylaşır.')
    ]:[])];
}
function contactFields(){
  return [property('E-posta','contact','site','email'),property('Telefon','phone','site','tel'),
    property('Adres ve çalışma saatleri','address','site','area')];
}
function sitePanel(p){
  panel.append(el('h2','Site bilgileri'),button('+ Yeni site oluştur',wizard,'primary wide'),
    select('Site türü',p.sector,listOptions(briefs.map(b=>b[0])),v=>add(fresh(briefs.findIndex(b=>b[0]===v)))),
    el('p','Tür değişince yeni bir proje açılır. Mevcut çalışman Projeler’de kalır.'),
    property('Marka adı','brand'),el('hr'),el('h3',sheet().name+' · Kapak'),...heroFields(),
    el('hr'),el('h3','Ortak bilgiler'),property('Randevu bağlantısı (HTTPS)','bookingLink','site','url'),property('Gizlilik bağlantısı (HTTPS)','privacy','site','url'),...contactFields(),
    property('Site adresi (https://…)','url','site','url'),picture('Marka logosu',p.logo,v=>change(n=>n.logo=v)));
  serviceControls(p);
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
    change(n=>{page=n.pages.push(next)-1;selected=-1;},'',true);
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
  const options={contact:'Sadece kapak ve iletişim'};
  for(const [k,label] of Object.entries(kinds))if(k!=='intro'&&k!=='contact')options[k]=label;
  update();
  showDialog('Yeni sayfa',title,address,file,
    select('Başlangıç içeriği',kind,options,v=>kind=v),
    el('p','Daha sonra Bölümler sekmesinden istediğin içeriği ekleyebilirsin.'),create);
  input.focus?.();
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
    ...heroFields(),
    el('h3','Arama ve paylaşım'),
    el('p','Boş alanlarda marka ve kapak metinleri kullanılır. Arama sonucu örneği aşağıda.'),
    property('SEO başlığı','seoTitle','page'),property('SEO açıklaması','seoDescription','page','area'),
    Object.assign(el('div','','search-preview'),{id:'search-preview'}),
    button('Sayfayı çoğalt',()=>change(n=>{
      const copy=structuredClone(n.pages[page]);copy.name+=' (2)';copy.slug='';page=n.pages.push(copy)-1;
    }),'wide'));
  updateSearchPreview(p);
  if(p.pages.length>1)panel.append(button('Sayfayı kaldır',()=>{
    if(confirm(q.name+' sayfası kaldırılsın mı?'))change(n=>{n.pages.splice(page,1);page=Math.max(0,page-1);});
  },'wide danger'));
}

function blockPanel(p,q){
  const b=q.blocks[selected];
  if(!b){
    panel.append(el('h2','Bölümler'),el('p','Sırayı sürükleyerek değiştir. Önizlemede başlığa veya metne çift tıklayarak düzenleyebilirsin.'));
    q.blocks.forEach((item,i)=>panel.append(sortLine(i,q.blocks.length,item.title||kinds[item.kind],
      ()=>switchTab('blocks',i),(a,b)=>change((n,s)=>move(s.blocks,a,b)),false)));
    panel.append(button('+ Bölüm ekle',()=>chooseBlock('Bölüm seç',kind=>{
      change((n,s)=>{
        const target=s.blocks.findIndex(b=>b.kind==='contact');
        selected=target>0?target:s.blocks.length;s.blocks.splice(selected,0,block(kind));
      });
    }),'wide primary'));
    panel.append(sectionLibrary(q));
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
  if(b.kind==='intro'){panel.append(...heroFields());return;}
  if(b.kind==='contact'){panel.append(...contactFields());return;}
  const edit=(fn,key)=>change((n,s)=>fn(s.blocks[selected]),key);
  sectionSettings(b,edit);
  const labels={
    schedule:['Saat','Etkinlik'],menu:['Fiyat','Yemek'],shop:['Fiyat','Ürün'],
    faq:['Kategori','Soru','Yanıt'],courses:['Hafta','Ders'],prices:['Fiyat','Paket'],
    quotes:['Unvan','İsim','Yorum'],team:['Görev','İsim'],stats:['Birim','Değer'],
    portfolio:['Yıl','Proje'],articles:['Kategori','Başlık','Yazı']
  }[b.kind]||[];
  panel.append(field('Bölüm başlığı',b.title,v=>edit(item=>item.title=v,'section'+selected)));
  b.rows.forEach((r,i)=>{
    const card=el('div','','tile');
    const rowField=(k,label,kind)=>field(label,r[k]??'',v=>edit(item=>item.rows[i][k]=v,'row'+selected+'-'+i+k),kind);
    const up=button('↑',()=>edit(item=>move(item.rows,i,i-1)),'','Satırı yukarı al');
    const down=button('↓',()=>edit(item=>move(item.rows,i,i+1)),'','Satırı aşağı al');
    up.disabled=i===0;down.disabled=i===b.rows.length-1;
    card.append(el('h3','Öğe '+(i+1)),rowField('tag',labels[0]||'Etiket'),
      rowField('title',labels[1]||'Başlık'),rowField('body',labels[2]||'Açıklama','area'),
      picture('Fotoğraf',r.image,v=>edit(item=>{item.rows[i].image=v;item.rows[i].alt='';item.rows[i].focus='center center';})));
    if(!r.image&&['shop','portfolio','team'].includes(b.kind))
      card.append(select('Kart çizimi',itemOptions(r).illustration,cardArt,v=>edit(item=>item.rows[i].illustration=v)));
    if(b.kind==='shop')card.append(spinPicker(itemOptions(r).frames,frames=>edit(item=>item.rows[i].frames=frames)),rowField('category','Ürün kategorisi'),
      rowField('subcategory','Alt kategori'),rowField('shade','Renk'),rowField('size','Beden veya boyut'),
      button('Varyant kopyası ekle',()=>edit(item=>{
        const copy=structuredClone(item.rows[i]);
        Object.assign(copy,{sku:'',stock:'',hidden:true});
        item.rows.splice(i+1,0,copy);
      }),'wide'),el('p','Kopya taslak olarak açılır. Renk, boyut, stok ve ayrı SKU girip görünürlüğü Yayında yap.'),
      rowField('badge','Rozet · ör. Çok satan'),rowField('sku','Kalıcı ürün kodu (SKU)'),rowField('stock','İlk stok · boş ise sınırsız'),
      el('p','Fiyatı 125,50 ₺ şeklinde yaz. İlk stok sadece ilk kurulumda kullanılır.'));
    if(r.image)card.append(rowField('alt','Görsel açıklaması'),
      select('Fotoğraf odağı',imageFocus(r.focus),focusOptions,v=>edit(item=>item.rows[i].focus=v)));
    card.append(field('Dış bağlantı veya ödeme sayfası (HTTPS)',r.link||'',v=>edit(item=>item.rows[i].link=v,'link'+i),'url'),
      field('Bağlantı metni',r.action||'',v=>edit(item=>item.rows[i].action=v,'action'+i)),
      select('Görünürlük',r.hidden?'hidden':'visible',{visible:'Yayında',hidden:'Taslak'},v=>edit(item=>item.rows[i].hidden=v==='hidden')));
    if(b.placement==='free')card.append(positionBoard(r,i,patch=>edit(item=>Object.assign(item.rows[i],patch))));
    card.append(group(up,down,button('Kaldır',()=>edit(item=>item.rows.splice(i,1)),'danger')));
    panel.append(card);
  });
  panel.append(button('+ Öğe ekle',()=>edit(item=>item.rows.push(row())),'wide primary'),
    button('Bölümü çoğalt',()=>change((n,s)=>s.blocks.splice(selected+1,0,structuredClone(b))),'wide'),
    button('Bölümü kaldır',()=>change((n,s)=>{s.blocks.splice(selected,1);selected=-1;}),'danger wide'));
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
function designPanel(p){
  const grid=el('div','','grid');
  layouts.forEach((v,i)=>{
    const b=button(v,()=>change(n=>{n.layout=v;n.composition='standard';}),v===p.layout&&(!p.composition||p.composition==='standard')?'active':'');b.prepend(thumbnail(i));grid.append(b);
  });
  const strip=el('div','','strip');
  swatches[layouts.indexOf(p.layout)].forEach(color=>{
    const b=button('',()=>change(n=>n.color=color),color===p.color?'active':'',color);
    b.style.background=color;strip.append(b);
  });
  const opts=experience(p);
  const details=el('details','','options');
  details.open=optionsOpen;
  details.ontoggle=()=>{if(details.isConnected)optionsOpen=details.open;};
  details.append(el('summary','Efektler ve mağaza araçları'),el('p','Otomatik seçenekler yoğunluğu izler. Açık ve kapalı tercihlerin korunur.'));
  for(const [key,name] of Object.entries(extras)){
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
  details.append(button('Otomatik ayarlara dön',()=>change(n=>n.effects={}),'wide'),
    property('Kapak videosu · HTTPS MP4','film','site','url'),
    el('p','Video yayınlanan sitede ziyaretçi oynatınca dış kaynaktan yüklenir.'));
  panel.append(el('h2','Tasarım'),
    select('Sayfa kompozisyonu',opts.composition,compositions,v=>change(n=>n.composition=v)),
    select('Tasarım yoğunluğu',opts.density,densities,v=>change(n=>n.density=v)),
    select('Görsel dil',opts.aesthetic,aesthetics,v=>change(n=>n.aesthetic=v)),
    details,property('Duyuru veya kampanya','notice'),property('Bitiş · Türkiye saati (isteğe bağlı)','deadline','site','datetime-local'),
    el('hr'),button('Kodla 3 tasarım üret',()=>directionGallery(current(),false),'wide'),button('5 alternatifi karşılaştır',compareDesigns,'wide'),button('Yeni kombinasyon ↻',()=>change(n=>Object.assign(n,design(n))),'primary wide'),
    el('p','Sayfalar ve metinler korunur. Düzen, renk ve çizim birlikte değişir.'),
    select('Hazır stil uygula','',{'':Object.keys(collections).length+' stil arasından seç',...Object.fromEntries(Object.entries(collections).map(([k,v])=>[k,v[0]]))},v=>{if(v)change(n=>applyCollection(n,v));}),
    select('Menü biçimi',shellName(p),shells,v=>change(n=>n.shell=v)),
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
      state.projects.push(copy);if(teamEnabled)unsaved.add(state.projects.length-1);save(false);projectsDialog();
    },'wide'),button('Tüm projeler',projectsDialog,'wide'),revisionControls(current()));
  if(!teamEnabled)panel.append(button('Sürüm geçmişi',versionDialog,'wide'));
}
function auditPanel(p){
  const issues=audit(p),list=el('ul');
  issues.forEach(w=>list.append(el('li',w)));
  panel.append(el('h2','Yayın kontrolü'),el('h3',issues.length?issues.length+' öneri':'Metinler hazır'),list,
    el('p','Site, '+p.pages.length+' sayfa ve '+p.pages.reduce((n,q)=>n+q.blocks.length,0)+' bölüm içeriyor.'),
    el('h3','Ekran genişlikleri'),button('Sayfaları tara',runWidths,'primary wide'),
    el('p','320–1920 piksel arasında dokuz genişlikte yatay taşma, görseller ve sayfa içi bağlantılar kontrol edilir. Görsel izinlerini ve metinleri ayrıca gözden geçir.'));
}
async function runWidths(e){
  const p=current(),btn=e.currentTarget;
  const result=el('ul');btn.after(result);btn.disabled=true;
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
      // A picture element only fetches the source selected for its current viewport.
      for(const [key,label] of [['image','Ana kapak'],['mobileImage','Mobil kapak']]){
        const src=p.pages[i][key];
        if(!src)continue;
        const probe=new Image();
        probe.src=src;
        try{await probe.decode();}
        catch{result.append(el('li',p.pages[i].name+' · '+label+' yüklenmedi.'));}
      }
      for(const a of doc.querySelectorAll('a[href^="#"]')){
        if(!doc.getElementById(a.getAttribute('href').slice(1)))
          result.append(el('li',p.pages[i].name+' · Bağlantı hedefi yok · '+a.textContent));
      }
      for(const width of [320,360,390,412,768,1024,1366,1440,1920]){
        test.style.width=width+'px';
        if(doc.documentElement.scrollWidth>doc.documentElement.clientWidth+1)
          result.append(el('li',p.pages[i].name+' · '+width+' px genişlikte taşma.'));
      }
    }
    if(!result.children.length)result.append(el('li','Yatay taşma veya yüklenemeyen görsel bulunmadı.'));
  }catch{result.append(el('li','Tarama tamamlanamadı. Yerel sunucu üzerinden tekrar dene.'));}
  finally{test.remove();btn.remove();}
}
function controls(){
  const scroll=document.querySelector('aside').scrollTop;
  for(const b of $('tabs').children)b.classList.toggle('active',b.dataset.tab===tab);
  panel.replaceChildren();
  ({site:sitePanel,pages:pagePanel,blocks:blockPanel,design:designPanel,client:clientPanel,audit:auditPanel})[tab](current(),sheet());
  document.querySelector('aside').scrollTop=scroll;
}
function download(file,data,type='text/html;charset=utf-8'){
  const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  const a=el('a');a.download=file;a.href=url;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function projectMeta(value){
  const history=[];
  if(Array.isArray(value?.history))for(const item of value.history){
    if(typeof item?.title!=='string'||!Number.isSafeInteger(item.time))continue;
    try{history.push({title:item.title.slice(0,80),time:item.time,project:verifyProject(item.project)});}
    catch{ /* An unreadable snapshot must not block opening the live project. */ }
  }
  return {history,folder:typeof value?.folder==='string'?value.folder.slice(0,60):'',
    starred:value?.starred===true,edited:Number.isSafeInteger(value?.edited)&&value.edited>0&&value.edited<8640000000000000?value.edited:0};
}
function projectsDialog(){
  const list=el('div','','library'),search=el('input');
  search.placeholder='Marka, proje veya müşteri ara';search.ariaLabel=search.placeholder;
  let sort='recent',onlyStars=false,folder='',phase='',limit=9;
  const filters=el('div','','filters');
  const star=button('☆ Favoriler',()=>{
    onlyStars=!onlyStars;star.textContent=onlyStars?'★ Favoriler':'☆ Favoriler';
    star.setAttribute('aria-pressed',String(onlyStars));reset();
  });
  const reset=()=>{limit=9;display();};
  const folders=()=>[...new Set(state.projects.map((_,i)=>state.meta[i]?.folder).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
  function updateFilters(){
    const names=folders();
    if(!names.includes(folder))folder='';
    filters.replaceChildren(search,
      select('Sıralama',sort,{recent:'Son düzenlenen',name:'Proje adı'},v=>{sort=v;reset();}),
      select('Klasör',folder,{'':'Tümü',...listOptions(names)},v=>{folder=v;reset();}),
      select('Durum',phase,{'':'Tümü',...listOptions(phases)},v=>{phase=v;reset();}),star);
  }
  function display(){
    const query=search.value.trim().toLocaleLowerCase('tr');
    const entries=state.projects.map((p,i)=>({p,i,m:state.meta[i]??=projectMeta()}))
      .filter(({p,m})=>(!onlyStars||m.starred)&&(!folder||folder===m.folder)&&(!phase||phase===p.phase)
        &&[projectTitle(p),p.client,p.brand,m.folder,p.sector].join(' ').toLocaleLowerCase('tr').includes(query))
      .sort((a,b)=>sort==='name'?projectTitle(a.p).localeCompare(projectTitle(b.p),'tr'):b.m.edited-a.m.edited||b.i-a.i);
    list.replaceChildren();
    if(!entries.length)list.append(el('p','Bu filtrelerle eşleşen proje yok.'));
    for(const {p,i,m} of entries.slice(0,limit)){
      const card=el('article','','project-card');
      const open=button('',()=>openProject(i),'project wide'+(i===state.active?' active':''));
      const clip=el('span','','miniature'),preview=el('iframe');
      preview.setAttribute('sandbox','');preview.tabIndex=-1;preview.title=projectTitle(p);
      preview.srcdoc=render(p,0,false,'off');clip.append(preview);
      open.append(clip,el('b',(unsaved.has(i)?'● ':'')+projectTitle(p)),
        el('span',[p.client,p.phase,p.pages.length+' sayfa'].filter(Boolean).join(' · '),'small'),
        el('span',m.edited?new Date(m.edited).toLocaleString('tr-TR',{dateStyle:'medium',timeStyle:'short'}):p.sector,'small'));
      const favorite=button(m.starred?'★':'☆',()=>{
        m.starred=!m.starred;save(false);display();
      },'',m.starred?'Favorilerden çıkar':'Favorilere ekle');
      const move=button(m.folder||'Klasöre taşı',()=>{
        const name=prompt('Klasör adı · Klasörden çıkarmak için boş bırak',m.folder);
        if(name===null)return;
        m.folder=name.trim().slice(0,60);save(false);updateFilters();reset();
      });
      card.append(open,group(favorite,move));list.append(card);
    }
    if(entries.length>limit)list.append(button('Daha fazla göster',()=>{limit+=9;display();}));
  }
  search.oninput=reset;updateFilters();display();
  const file=el('input');file.type='file';file.accept='.json';
  file.onchange=async()=>{
    if(!file.files[0])return;
    try{
      const value=JSON.parse(await file.files[0].text());
      if(value?.type!=='forma-workspace-1')return add(verifyProject(value));
      const projects=value.projects.map(verifyProject);
      if(!Number.isInteger(value.active)||!projects[value.active])throw Error();
      if(!confirm(projects.length+' proje bağımsız kopyalar olarak eklenecek. Devam edilsin mi?'))return;
      const offset=state.projects.length;
      state.projects=state.projects.concat(projects);
      projects.forEach((_,i)=>state.meta[offset+i]=projectMeta(value.meta?.[i]));
      if(teamEnabled)projects.forEach((_,i)=>unsaved.add(offset+i));
      openProject(offset+value.active,true);
    }
    catch{alert('Dosya okunamadı. Geçerli bir FormaStudio JSON yedeği seç.');}
  };
  const l=el('label','Proje veya çalışma alanı yedeğini aç');l.append(file);
  showDialog('Projeler',group(button('+ Yeni proje',wizard,'primary'),button('Çoğalt',()=>add({...structuredClone(current()),projectName:projectTitle(current())+' · Kopya'}))),
    filters,el('p',teamEnabled?'Bu sekmedeki çalışmalar. Ekip ekranında ayrıca kaydet.':'Yalnızca bu tarayıcıya kayıtlı. Önemli projelerin JSON yedeğini al.'),list,
    button('Aktif projenin JSON yedeğini indir',()=>download('forma.local.json',JSON.stringify(current(),null,2),'application/json'),'wide'),
    button('Tüm projeleri yedekle',()=>download('forma-workspace.local.json',
      JSON.stringify({type:'forma-workspace-1',active:state.active,projects:state.projects,meta:state.meta}),'application/json'),'wide'),
    el('p','Yedekler özel notları ve görselleri içerir. Tüm projeler seçeneği bu sekmedeki projeleri kapsar.'),l);
}
function exportDialog(){
  const p=current(),issues=audit(p);
  showDialog('Dışa aktar',el('p',issues.length?issues.length+' öneri var. Kontrol sekmesini gözden geçir.':'Temel içerik kontrolleri geçti.'),
    button('Tüm site · ZIP indir',()=>{
      try{download('forma-site.zip',zip(siteEntries(p)));}
      catch{alert('Paket oluşturulamadı. Görselleri ve proje boyutunu kontrol et.');}
    },'primary wide'),
    el('p',p.pages.length+' bağlı sayfa ve kullanılan görseller.'+(baseURL(p)?' Site haritası ve robots.txt dahil.':' Site haritası için Site sekmesinde adres gir.')),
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
async function start(){
  document.querySelector('header').inert=true;
  if(!teamEnabled)try{
    try{storage=await connect();}catch{storage=null;}
    const saved=(storage&&await read())||JSON.parse(localStorage.getItem('formastudio.v2')||localStorage.getItem('formastudio.v1')||'null');
    if(saved){
      const projects=saved.projects.map(verifyProject);
      if(!Number.isInteger(saved.active)||!projects[saved.active])throw Error();
      state={active:saved.active,projects,preferences:saved.preferences||{},meta:projects.map((_,i)=>projectMeta(saved.meta?.[i]))};
    }
  }catch{alert('Kayıt açılamadı. Yeni çalışma geçici olacak, JSON yedeği al.');storage=null;temporary=true;dirty=true;}
  document.querySelector('header').inert=false;
  Object.entries(tabs).forEach(([id,[label,path]])=>{
    const b=button(label,()=>switchTab(id));b.dataset.tab=id;
    b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`);
    $('tabs').append(b);
  });
  $('undo').onclick=()=>travel(before,after);
  $('redo').onclick=()=>travel(after,before);
  $('files').onclick=projectsDialog;$('export').onclick=exportDialog;
  $('jump').onchange=e=>openPage(Number(e.target.value));
  document.querySelectorAll('[data-width]').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('[data-width]').forEach(t=>t.classList.toggle('active',t===b));
    frame.dataset.device=b.dataset.width==='100%'?'':b.dataset.width;
    frame.style.width=frame.dataset.device||10000/state.preferences.zoom+'%';
  });
  $('expand').onclick=()=>{
    const full=document.querySelector('section').classList.toggle('full');
    $('expand').textContent=full?'Editöre dön ↙':'Tam ekran ⤢';
  };
  const prefs=state.preferences;
  state.preferences={dark:prefs.dark===true,compact:prefs.compact===true,zoom:[50,75,100,125,150].includes(prefs.zoom)?prefs.zoom:100};
  if(document.body)workspaceControls();
  $('status').textContent=dirty?'Geçici oturum':'Yerel çalışma';
  if(teamEnabled){
    $('files').textContent='Ekip';
    $('files').onclick=teamDialog;
    teamStatus();
  }
  refresh();
}
start();

function wizard(){
  const info={sector:0,multi:true,layout:'',density:'modern',aesthetic:'auto'};
  const plan=el('p');
  const update=()=>{
    const [first,second]=plans[info.sector];
    plan.textContent=(info.multi?'Sayfalar · ':'Bölümler · ')+['Ana sayfa',first,second].join(' / ');
  };
  update();
  const samples=el('div','','photo-start');
  for(const [key,label] of [['torna','Torna · Mağaza'],['suma','Suma · Restoran'],['atlas','Gök Atlası · Astronomi']]){
    const card=button(label,()=>add(photoProject(key)));
    const image=el('img');image.alt='';image.src=photoSets[key][0];
    card.prepend(image);samples.append(card);
  }
  showDialog('Site oluştur',el('p','Fotoğraflı örnek seçerek yeni bir proje aç. Görseller yapay zekâyla üretildi ve değiştirilebilir.'),samples,
    el('h3','Kendi siteni oluştur'),
    select('Sektör',0,Object.fromEntries(briefs.map(([v],i)=>[i,v])),x=>{info.sector=Number(x);update();}),
    field('Marka adı','',v=>info.brand=v),
    field('İşletmeni veya projeni anlat','',v=>info.description=v,'area'),
    field('Ana başlık (isteğe bağlı)','',v=>info.title=v),
    field('Şehir veya üst bilgi','',v=>info.tag=v),
    field('İletişim adresi','',v=>info.contact=v,'email'),
    select('Sayfa yapısı','multi',{multi:'Bağlantılı üç sayfa',one:'Tek sayfa'},v=>{info.multi=v==='multi';update();}),
    select('Tasarım yoğunluğu',info.density,densities,v=>info.density=v),
    select('Görsel dil',info.aesthetic,aesthetics,v=>info.aesthetic=v),
    select('Görsel düzen','',{'':'Sektöre göre öner',...listOptions(layouts)},v=>info.layout=v),
    plan,el('p','Boş alanlar ve örnek liste öğeleri hazır içerikle doldurulur. Yayımlamadan önce bunları değiştir.'),
    button('Önce 3 tasarım gör',()=>directionGallery(generate(info),true),'wide'),
    button('Siteyi oluştur →',()=>add(generate(info)),'primary wide'));
}

// A twelve-column board keeps drag edits portable to narrow screens.
function positionBoard(r,index,update){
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
    let x=offset,w=span;
    item.setPointerCapture(e.pointerId);
    item.onpointermove=event=>{
      const d=Math.round((event.clientX-origin)/unit);
      if(resizing)w=bound(span+d,1,12-offset,span);
      else x=bound(offset+d,0,12-span,offset);
      paint(x,w);
    };
    item.onpointerup=()=>{item.onpointermove=null;update({span:w,offset:x});};
    item.onpointercancel=()=>{item.onpointermove=null;paint(offset,span);};
  };
  wrap.append(caption,track,group(...[
    ['←',offset-1,span,'Sola'],['→',offset+1,span,'Sağa'],['−',offset,span-1,'Daralt'],['+',offset,span+1,'Genişlet']
  ].map(([text,x,w,name])=>{
    const b=button(text,()=>update({offset:x,span:w}),'',name+' '+(index+1));
    b.disabled=x<0||w<1||w+x>12;return b;
  })));
  return wrap;
}
function sectionSettings(b,edit){
  const s=styling(b);
  const set=(k,v)=>edit(item=>item[k]=v);
  panel.append(button(s.reusable?'Kütüphaneden çıkar':'Kütüphaneye ekle',()=>set('reusable',!s.reusable),'wide'),
    el('p','Kütüphanedeki bölüm kaynağını izler. Sayfaya eklenen kopya bağımsızdır.'),
    button(s.locked?'Yerleşim kilidini aç':'Yerleşimi kilitle',()=>set('locked',!s.locked),'wide'),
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
  panel.append(device);
  if(s.placement==='free')panel.append(el('p','Kartı taşımak için çubuğu, genişliği değiştirmek için sağ kenarı sürükle. Çakışan kartlar sonraki satıra geçer. Telefonda tek sütun kullanılır.'));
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
  variants(current()).forEach(v=>{
    const option=el('div');
    const preview=el('iframe');preview.title=v.layout;preview.setAttribute('sandbox','');
    preview.srcdoc=render(v,page,false,'off');
    const clip=el('div','','clip');clip.append(preview);
    preview.tabIndex=-1;
    option.append(clip,el('small',shells[v.shell]+' · '+typefaces[v.font]),button(v.layout+' seç',()=>{
      $('dialog').close();change(n=>Object.assign(n,v));
    },'wide'));
    group.append(option);
  });
  showDialog('Beş tasarımı karşılaştır',el('p','Seçim tüm sayfaların menüsünü, yazı tipini ve düzenini değiştirir. Geri alabilirsin. Sunum yalnızca seçili sayfanın beş görünümünü içerir.'),controls,group);
}
function attachPreviewEditor(doc){
  sectionDropTargets(doc);
  const css=doc.createElement('style');
  css.textContent='[data-row]:hover{outline:1px dashed #7761ff;outline-offset:3px} [data-edit]:hover{cursor:text;text-decoration:underline dotted #8874ff} [contenteditable]{outline:2px solid #7761ff}';
  doc.head.append(css);
  const bind=(node,fn)=>{
    if(!node)return;
    node.dataset.edit='';node.title='Metni düzenlemek için çift tıkla';
    node.ondblclick=e=>{
      e.stopPropagation();
      const value=node.textContent;
      node.contentEditable='plaintext-only';node.focus();
      node.onkeydown=ev=>{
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
    if(!section.classList.contains('module'))return;
    bind(section.querySelector('h2'),(q,v)=>q.blocks[i].title=v);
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
    Object.fromEntries(Array.from({length:last-first+1},(_,i)=>[i+first,key==='capacity'?String(first+i):String(first+i).padStart(2,'0')+'.00'])),
    v=>change(n=>n[key]=Number(v)));
  panel.append(el('hr'),el('h3','Sunucu hizmetleri'),
    el('p','Bu formlar yalnızca sunuculu ZIP paketinde çalışır. Önizleme ve statik çıktılar veri toplamaz.'),
    enabled('inbox','İletişim formu'),enabled('orders','Ürün siparişi ve sepet'),enabled('book','Randevu takvimi'));
  if(s.orders)panel.append(enabled('paytr','PayTR ile ödeme'),
    el('p','Mağaza anahtarlarını yalnızca sunucu ortamına gir. Her ürün için benzersiz kod ve TL fiyatı gerekir.'));
  if(s.book){
    panel.append(numeric('start','Açılış · Türkiye saati',0,23),
      numeric('end','Kapanış',1,24),
      select('Randevu süresi',s.duration,Object.fromEntries(durations.map(d=>[d,d+' dakika'])),v=>change(n=>n.duration=Number(v))),
      numeric('capacity','Aynı anda en fazla kişi',1,100),el('h3','Çalışma günleri'));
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
  panel.append(el('p','Sepet aynı sekmede sayfalar arasında korunur. Harici ödeme bağlantısı kullanıyorsan stok takibi ve PayTR sepetinden bağımsızdır.'));
}
function serverDownload(p){
  const box=el('div');
  const enabled=p.inbox||p.book||p.orders;
  const btn=button('Sunuculu site · ZIP indir',()=>{
    try{download('forma-server.zip',zip(serverEntries(p)));}
    catch(err){alert(err.message);}
  },'wide');
  btn.disabled=!enabled;
  box.append(btn,el('p',enabled?'Node.js 24, SQLite ve kurulum rehberiyle. Kişisel kayıtlar sunucuda tutulur.':'Site sekmesinde randevu, sepet veya iletişim formunu etkinleştir.'));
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
    const c=document.createElement('canvas');c.width=c.height=64;
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0,64,64);
    const colors=brandPalette(ctx.getImageData(0,0,64,64).data);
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
  const prefs=state.preferences;
  const apply=()=>{
    document.body.dataset.theme=prefs.dark?'dark':'light';
    document.body.classList.toggle('compact',prefs.compact);
    frame.style.zoom=prefs.zoom+'%';
    frame.style.height=(10000/prefs.zoom)+'%';
    frame.style.width=frame.dataset.device||10000/prefs.zoom+'%';
  };
  const update=(key,v)=>{prefs[key]=v;apply();save(false);};
  $('workspace').onclick=()=>showDialog('Çalışma alanı',
    select('Editör teması',Number(prefs.dark),{0:'Açık',1:'Koyu'},v=>update('dark',v==='1')),
    select('Yan panel',Number(prefs.compact),{0:'Normal',1:'Dar'},v=>update('compact',v==='1')),
    select('Önizleme ölçeği',prefs.zoom,{50:'%50',75:'%75',100:'%100',125:'%125',150:'%150'},v=>update('zoom',Number(v))),
    el('p','Ctrl / ⌘ + Z ile geri al, Shift ekleyerek yinele. F tuşuyla tam ekrana geç. Esc ile çık.'),
    button('Bitti',()=>$('dialog').close(),'wide primary'));
  const keys=e=>{
    if($('dialog').open||e.target.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||e.altKey)return;
    const k=e.key.toLowerCase();
    if(e.ctrlKey||e.metaKey){
      if(!['z','y'].includes(k))return;
      e.preventDefault();$(k==='y'||e.shiftKey?'redo':'undo').click();
    }else if(k==='f'||(k==='escape'&&document.querySelector('section.full')))$('expand').click();
  };
  document.addEventListener('keydown',keys);
  frame.addEventListener('load',()=>frame.contentDocument?.addEventListener('keydown',keys));
  apply();
}

function directionGallery(p,create){
  const grid=el('div','','library'),seed=field('Tasarım kodu','1',refreshDirections);
  function refreshDirections(value){
    grid.replaceChildren();
    for(const v of seededDirections(p,value)){
      const option=button(v.layout+' · '+shells[v.shell],()=>{
        if(create)add(v);
        else{$('dialog').close();change(n=>Object.assign(n,v));}
      },'project');
      const clip=el('span','','miniature'),preview=el('iframe');
      preview.title=v.layout;preview.setAttribute('sandbox','');preview.tabIndex=-1;
      preview.srcdoc=render(v,create?0:page,false,'off');
      clip.append(preview);option.prepend(clip);grid.append(option);
    }
  }
  refreshDirections('1');
  showDialog('Üç tasarım yönü',el('p','Aynı başlangıç ve kod aynı seçenekleri üretir. Kartı seçerek uygula. Bölüm kilidi yerleşimi korur. Genel renk ve yazı tipi değişebilir.'),seed,grid);
}

// A saved section stays linked to its source. Inserting it makes a deep copy.
let inserting=null;
function insertSection(item,index){
  change((n,q)=>{
    const copy=structuredClone(item);
    copy.reusable=false;
    selected=index;
    q.blocks.splice(index,0,copy);
    tab='blocks';
  });
}
function sectionLibrary(q){
  const library=el('details','','options');
  library.append(el('summary','Bileşen kütüphanesi'),el('p','Tıklayarak ekle veya önizlemede bir bölümün üstüne sürükle.'));
  const entry=(label,item)=>{
    const b=button(label,()=>insertSection(item,q.blocks.findIndex(b=>b.kind==='contact')),'wide');
    b.draggable=true;
    b.ondragstart=e=>{
      inserting=item;e.dataTransfer.setData('text/plain',label);
      e.dataTransfer.effectAllowed='copy';
    };
    b.ondragend=()=>{inserting=null;};
    library.append(b);
  };
  for(const p of state.projects)for(const page of p.pages)for(const b of page.blocks){
    if(b.reusable&&!['intro','contact'].includes(b.kind))entry(projectTitle(p)+' · '+b.title,b);
  }
  for(const [kind,name] of Object.entries(kinds))if(!['intro','contact'].includes(kind))entry(name,block(kind));
  return library;
}
function sectionDropTargets(doc){
  const targets=doc.querySelectorAll('main section');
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
    const clear=()=>target.style.removeProperty('box-shadow');
    target.ondragover=e=>{
      if(!inserting&&moving===null)return;
      e.preventDefault();e.dataTransfer.dropEffect=inserting?'copy':'move';
      target.style.boxShadow='inset 0 '+(moving!==null&&moving<i?'-4':'4')+'px #8064ff';
    };
    target.ondragleave=clear;
    target.ondrop=e=>{
      clear();
      const item=inserting,from=moving;
      moving=inserting=null;
      if(!item&&from===null)return;
      e.preventDefault();
      if(item)insertSection(item,i);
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
    m.history.unshift({title,time:Date.now(),project:structuredClone(current())});
    save(false);versionDialog();
  },'primary wide');
  for(const entry of m.history){
    const stamp=new Date(entry.time).toLocaleString('tr-TR');
    const restore=button('Geri yükle',()=>{
      if(!confirm(entry.title+' sürümüne dönülsün mü? Mevcut hâl otomatik olarak geçmişe eklenecek.'))return;
      const project=verifyProject(entry.project);
      m.history.unshift({title:'Geri yükleme öncesi',time:Date.now(),project:structuredClone(current())});
      before.push(snapshot());if(before.length>40)before.shift();
      after.length=0;lastKey='';page=0;selected=-1;
      state.projects[state.active]=project;
      $('dialog').close();refresh(true,true);save();
    });
    const copy=button('Kopya aç',()=>add(verifyProject(entry.project)));
    const remove=button('Sil',()=>{
      if(!confirm(entry.title+' sürümü geçmişten silinsin mi?'))return;
      m.history.splice(m.history.indexOf(entry),1);save(false);versionDialog();
    },'danger');
    list.append(el('h3',entry.title),el('p',stamp+' · '+entry.project.pages.length+' sayfa'),group(restore,copy,remove));
  }
  showDialog('Sürüm geçmişi',el('p','Bu cihazda tutulur. Görseller de saklanır. Geçmişi taşımak için tüm projeleri yedekle.'),label,create,list);
}
