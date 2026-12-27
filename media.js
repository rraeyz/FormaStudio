'use strict';

// Library entries are separate from project copies. Deleting an entry never breaks a published site.
function mediaDialog(selectImage){
  const grid=el('div','','library media-grid'),status=el('p'),search=el('input');
  const drop=el('label','Görselleri buraya bırak veya dosya seç','media-drop'),file=el('input');
  file.type='file';file.multiple=true;file.accept=photoTypes.join(',');drop.append(file);
  status.setAttribute('role','status');
  search.type='search';search.ariaLabel='Görsel ara';search.placeholder='Ad, klasör veya açıklama ara';
  let limit=12;
  function edit(item){
    const name=field('Görsel adı',item.name,()=>{}),folder=field('Medya klasörü',item.folder,()=>{});
    const alt=field('Görsel açıklaması',item.alt,()=>{},'area');
    name.firstElementChild.maxLength=120;folder.firstElementChild.maxLength=60;alt.firstElementChild.maxLength=300;
    const back=()=>mediaDialog(selectImage);
    const submit=button('Kaydet',()=>{
      item.name=name.firstElementChild.value.trim()||'Görsel';
      item.folder=folder.firstElementChild.value.trim();
      item.alt=alt.firstElementChild.value.trim();
      save(false);back();
    },'primary');
    showDialog('Görsel bilgileri',name,folder,alt,el('p','Yeni seçimlerde kullanılır. Projelerdeki mevcut kopyalar değişmez.'),group(button('Vazgeç',back),submit));
    name.firstElementChild.select();
  }
  function display(){
    const query=search.value.trim().toLocaleLowerCase('tr');
    const items=state.media.filter(item=>[item.name,item.folder,item.alt].join(' ').toLocaleLowerCase('tr').includes(query));
    grid.replaceChildren();
    if(!items.length)grid.append(el('p',query?'Eşleşen görsel yok.':'İlk görselini ekle. Yüklediğin dosyalar bu çalışma alanında saklanır.'));
    for(const item of items.slice(0,limit)){
      const card=el('article','','project-card'),img=el('img');
      img.loading='lazy';img.src=item.src;img.alt=item.alt;
      const use=button('Kullan',()=>{$('dialog').close();selectImage(item.src,item.alt);},'primary');
      const remove=button('Kaldır',()=>{
        if(!confirm('“'+item.name+'” kütüphaneden kaldırılsın mı? Projelerdeki kopyalar korunacak.'))return;
        state.media.splice(state.media.indexOf(item),1);save(false);display();search.focus();
      });
      card.append(img,el('h3',item.name),el('p',[item.folder,item.alt].filter(Boolean).join(' · ')),
        group(button('Düzenle',()=>edit(item)),remove));
      card.append(button('Kırp',()=>cropDialog(item.src,src=>{
        const duplicate=state.media.some(entry=>entry.src===src);
        if(!duplicate){
          const [crop]=mediaCollection([{...item,src,name:'Kırpılmış · '+item.name}]);
          state.media.unshift(crop);
          save(false);
        }
        showLibrary();
        status.textContent=duplicate?'Bu kırpma zaten kütüphanede.':'Kırpılmış kopya eklendi.';
      },showLibrary,true),'wide',item.name+' görselini kırp'));
      if(typeof avifControl==="function"&&!item.src.startsWith("data:image/avif;"))
        card.append(avifControl(item,status,()=>{search.value="";display();search.focus();}));
      if(selectImage)card.append(use);
      grid.append(card);
    }
    if(items.length>limit)grid.append(button('Daha fazla göster',()=>{limit+=12;display();}));
  }
  async function upload(files){
    if(file.disabled||!files.length)return;
    file.disabled=true;
    let added=0,duplicates=0,failed=0;
    const known=new Set(state.media.map(item=>item.src));
    for(const photo of files){
      status.textContent='İşleniyor · '+photo.name;
      try{
        const src=await compressPhoto(photo,1800);
        if(!$('dialog').open||!grid.isConnected)break;
        if(known.has(src)){duplicates++;continue;}
        const [item]=mediaCollection([{src,name:photo.name}]);
        state.media.unshift(item);known.add(src);added++;
        save(false);
      }catch{failed++;}
    }
    file.disabled=false;file.value='';search.value='';limit=12;display();
    status.textContent=added+' yeni görsel · '+duplicates+' tekrar · '+failed+' okunamayan dosya';
  }
  file.onchange=()=>upload([...file.files]);
  drop.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';};
  drop.ondrop=e=>{e.preventDefault();upload([...e.dataTransfer.files]);};
  search.oninput=()=>{limit=12;display();};
  const back=selectImage?button('Vazgeç',()=>$('dialog').close()):button('Projelere dön',projectsDialog);
  function showLibrary(){
    showDialog('Medya kütüphanesi',back,el('p','JPEG, PNG, WebP veya tarayıcının desteklediği AVIF · Dosya başına en fazla 12 MB. Uzun kenar 1800 piksele küçültülür.'),
    drop,status,search,grid);
    display();search.focus();
  }
  showLibrary();
}

// Draw from the original on every change so zooming never compounds resampling.
function cropDialog(src,apply,back,copy=false){
  const image=new Image(),canvas=el('canvas'),status=el('p'),controls=el('div','','crop-controls');
  const context=canvas.getContext('2d');
  canvas.setAttribute('aria-label','Kırpılacak alan');
  status.setAttribute('role','status');
  status.textContent='Görsel yükleniyor…';
  const ratios={original:'Özgün oran',square:'Kare (1:1)',wide:'Geniş (16:9)',portrait:'Dikey (4:5)',story:'Telefon (9:16)',classic:'Yatay (4:3)'};
  let ratio='square',drag=null;
  function slider(label,value,min=0,max=100){
    const box=field(label,value,draw,'range'),input=box.firstElementChild;
    input.min=min;input.max=max;input.value=value;
    controls.append(box);
    return input;
  }
  const format=select('Kırpma oranı',ratio,ratios,v=>{ratio=v;draw();});
  controls.append(format);
  const zoom=slider('Yakınlaştırma (%)',100,100,400),x=slider('Yatay konum',50),y=slider('Dikey konum',50);
  const saveCrop=button(copy?'Kopya olarak kaydet':'Kırpmayı uygula',()=>{
    try{
      const result=canvas.toDataURL('image/webp',.9);
      if(!validImage(result))throw Error();
      apply(result);
    }catch{status.textContent='Kırpma kaydedilemedi. Başka bir oran deneyin.';}
  },'primary');
  saveCrop.disabled=true;
  function draw(){
    const w=image.naturalWidth,h=image.naturalHeight;
    if(!w||!h)return;
    const aspect={original:w/h,square:1,wide:16/9,portrait:4/5,story:9/16,classic:4/3}[ratio];
    const width=Math.max(1,Math.round(Math.min(w,h*aspect)*100/zoom.value));
    const height=Math.max(1,Math.round(Math.min(h,w/aspect)*100/zoom.value));
    const scale=Math.min(1,1800/Math.max(width,height));
    canvas.width=Math.max(1,Math.round(width*scale));
    canvas.height=Math.max(1,Math.round(height*scale));
    canvas.style.width='min(100%, '+(36*canvas.width/canvas.height)+'vh)';
    x.disabled=width===w;y.disabled=height===h;
    context.drawImage(image,Math.round((w-width)*x.value/100),Math.round((h-height)*y.value/100),
      width,height,0,0,canvas.width,canvas.height);
    status.textContent=canvas.width+' × '+canvas.height+' piksel';
    saveCrop.disabled=false;
    return {width,height};
  }
  canvas.onpointerdown=e=>{
    if(saveCrop.disabled||e.button!==0||drag)return;
    const {width,height}=draw();
    drag={id:e.pointerId,left:e.clientX,top:e.clientY,x:+x.value,y:+y.value,width,height};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!x.disabled)x.value=drag.x-(e.clientX-drag.left)*100*drag.width/canvas.clientWidth/(image.naturalWidth-drag.width);
    if(!y.disabled)y.value=drag.y-(e.clientY-drag.top)*100*drag.height/canvas.clientHeight/(image.naturalHeight-drag.height);
    draw();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  image.onload=draw;
  image.onerror=()=>{status.textContent='Görsel açılamadı.';};
  showDialog('Görseli kırp',el('p','Kadrajı görseli sürükleyerek veya kaydırıcılarla ayarlayın.'),canvas,status,controls,
    group(button('Vazgeç',back),saveCrop));
  image.src=src;
}
