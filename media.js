'use strict';

// Library entries are separate from project copies. Deleting an entry never breaks a published site.
function mediaDialog(selectImage){
  const grid=el('div','','library media-grid'),status=el('p'),search=el('input');
  const drop=el('label','Görselleri buraya bırak veya dosya seç','media-drop'),file=el('input');
  file.type='file';file.multiple=true;file.accept='image/jpeg,image/png,image/webp';drop.append(file);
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
        if(!$('dialog').open||!grid.isConnected)return;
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
  showDialog('Medya kütüphanesi',back,el('p','JPEG, PNG veya WebP · Dosya başına en fazla 12 MB. Uzun kenar 1800 piksele küçültülür.'),
    drop,status,search,grid);
  display();search.focus();
}
