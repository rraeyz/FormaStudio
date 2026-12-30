'use strict';

// Yedeklere sekme anahtarları ve oturum tercihleri girmez.
function workspaceBackup({active,projects,meta,templates,media}){
  return {type:'forma-workspace-1',active,projects,meta,templates,media};
}
const compactMediaLimit=256*1024*1024;
function compactWorkspace(state){
  const ids=new Map(),assets=[];
  let total=0,copies=0;
  const manifest=JSON.stringify(workspaceBackup(state),(key,value)=>{
    if(typeof value!=='string'||!value||!(value.startsWith('data:image/')||key==='model3d'))return value;
    total+=value.length;
    if(total>compactMediaLimit)throw Error('Medya toplamı 256 MiB sınırını aşıyor. Tüm projeleri yedekle seçeneğini kullan.');
    if(!ids.has(value)){
      ids.set(value,assets.length);
      assets.push({data:value,crc:crc32(utf8.encode(value))});
    }else copies++;
    const id=ids.get(value);
    return {$formaAsset:id,crc:assets[id].crc};
  });
  const crc=crc32(utf8.encode(manifest));
  return {copies,text:JSON.stringify({type:'forma-workspace-2',manifest,crc,assets})};
}
function unpackWorkspace(value){
  if(value?.type!=='forma-workspace-2')return value;
  const {manifest,assets,crc}=value;
  const invalid=()=>{throw Error('Eksik veya bozuk çalışma alanı yedeği.');};
  if(typeof manifest!=='string'||!Array.isArray(assets)||crc!==crc32(utf8.encode(manifest)))invalid();
  const checked=new Set();
  let total=0;
  const restored=JSON.parse(manifest,(_,item)=>{
    if(!item||typeof item!=='object'||!Object.hasOwn(item,'$formaAsset'))return item;
    const id=item.$formaAsset;
    if(Object.keys(item).length!==2||!Number.isSafeInteger(id)||id<0||id>=assets.length)invalid();
    const asset=assets[id];
    if(item.crc!==asset?.crc||typeof asset?.data!=='string'||!asset.data||(total+=asset.data.length)>compactMediaLimit)invalid();
    if(!checked.has(id)){
      if(id!==checked.size||asset.crc!==crc32(utf8.encode(asset.data)))invalid();
      checked.add(id);
    }
    return asset.data;
  });
  if(checked.size!==assets.length||restored?.type!=='forma-workspace-1')invalid();
  return restored;
}

function downloadWorkspace(){
  try{
    download('forma-workspace.local.json',JSON.stringify(workspaceBackup(state)),'application/json');
  }catch{
    alert('Çalışma alanı yedeği hazırlanamadı. Aktif projenin JSON yedeğini indir veya kompakt yedeği dene.');
  }
}
function backupPanel(){
  const file=el('input');file.type='file';file.accept='.json';
  file.onchange=async()=>{
    const [backup]=file.files;
    if(!backup)return;
    file.value='';
    let text;
    try{text=await backup.text();}
    catch{
      alert('Dosyaya erişilemedi. Yedeği bu cihaza kaydet ve yeniden seç.');
      return;
    }
    try{
      const value=unpackWorkspace(JSON.parse(text));
      if(value?.type!=='forma-workspace-1')return add(verifyProject(value),'imported');
      const {projects,meta,templates,media}=verifyWorkspace(value);
      if(!confirm(projects.length+' proje, '+templates.length+' şablon ve '+media.length+' medya kaydı içe aktarılacak. Devam edilsin mi?'))return;
      const merged=mediaCollection(state.media.concat(media));
      const offset=state.projects.length;
      state.media=merged;
      state.projects=state.projects.concat(projects);
      state.templates=state.templates.concat(templates);
      meta.forEach((m,i)=>state.meta[offset+i]=m);
      if(teamEnabled)projects.forEach((_,i)=>unsaved.add(offset+i));
      openProject(offset+value.active);
    }
    catch{alert('Dosya okunamadı. Geçerli bir FormaStudio JSON yedeği seç.');}
  };
  const l=el('label','JSON yedeği içe aktar','dash-import');l.append(file);
  const box=el('div','','backup-panel');
  const result=el('p');
  result.setAttribute('role','status');
  const compact=button('Kompakt yedek indir',()=>{
    try{
      const {text,copies}=compactWorkspace(state);
      const file=new Blob([text],{type:'application/json'});
      download('forma-kompakt.local.json',file);
      result.textContent='Kompakt JSON · '+(file.size/1048576).toLocaleString('tr-TR',{maximumFractionDigits:2})+' MiB · '+copies+' tekrarlı kopya çıkarıldı.';
    }catch(error){result.textContent=error.message||'Yedek hazırlanamadı. Tüm projeleri yedekle seçeneğini kullan.';}
  },'wide compact-download');
  box.append(el('h3','Yedekler'),
    button('Aktif projenin JSON yedeğini indir',()=>download('forma.local.json',JSON.stringify(current(),null,2),'application/json'),'wide'),
    button('Tüm projeleri yedekle',downloadWorkspace,'wide'),
    compact,el('p','Kompakt yedek aynı görseli veya 3B modeli yalnız bir kez saklar. Eski sürümler için Tüm projeleri yedekle seçeneğini kullan.'),result,
    l,el('p','Yedekler özel notları ve görselleri içerir. Tüm projeler seçeneği arşivi, medyayı, şablonları ve sürümleri de kapsar.'));
  if(damagedRecord!=null){
    box.append(button('Özgün kaydı indir',()=>{
      try{
        const raw=typeof damagedRecord==='string'?damagedRecord:JSON.stringify(damagedRecord);
        download('forma-kurtarma.local.json',raw,'application/json');
      }catch{alert('Özgün kayıt JSON biçimine dönüştürülemedi.');}
    }));
  }
  if(!teamEnabled)storagePanel(box);
  return box;
}

// Kalıcılık tüm kaynağa aittir. Tarayıcı izni yalnız düğmeye basıldığında istenir.
function storagePanel(box){
  const heading=el('h3','Bu cihazda saklama');
  const size=el('p'),status=el('p'),warning=el('p','','dash-warning');
  warning.hidden=true;
  status.setAttribute('role','status');
  const meter=el('meter');
  meter.setAttribute('aria-label','Bu adresin tahmini depolama kullanımı');
  meter.hidden=true;
  const request=button('Kalıcı depolama iste',async()=>{
    request.disabled=true;
    status.textContent='Tarayıcının yanıtı bekleniyor…';
    try{
      const granted=await manager.persist();
      showProtection(granted);
      if(!granted)status.textContent='Tarayıcı isteği kabul etmedi. '+status.textContent;
    }catch{
      status.textContent='İzin alınamadı. Projelerini JSON dosyasına yedekle.';
    }finally{request.disabled=false;}
  },'wide');
  request.hidden=true;
  const block=el('div','','storage-panel');
  block.append(heading,size,meter,warning,status,request,el('p','Tarayıcı verilerini elle silersen projeler de silinir. Ayrı bir JSON yedeği sakla.'));
  box.append(block);
  let manager;
  try{manager=navigator.storage;}catch{}
  const unknown='Tarayıcı bu adresin depolama sınırını bildirmiyor.';
  size.textContent=unknown;
  async function estimate(){
    if(!manager?.estimate)return;
    try{
      const {usage,quota}=await manager.estimate();
      if(!Number.isFinite(usage)||usage<0||!Number.isFinite(quota)||quota<=0)return;
      const mib=n=>(n/1048576).toLocaleString('tr-TR',{maximumFractionDigits:2})+' MiB';
      size.textContent='Bu adresin tahmini kullanımı · '+mib(usage)+' / '+mib(quota);
      meter.max=quota;
      meter.low=.75*quota;
      meter.high=.9*quota;
      meter.optimum=0;
      meter.value=Math.min(usage,quota);
      meter.setAttribute('aria-valuetext',size.textContent);
      meter.hidden=false;
      if(usage>=.9*quota){
        warning.textContent='Alan azalıyor. Yedek al ve kullanılmayan medyayı gözden geçir.';
        warning.hidden=false;
        meter.classList.add('low-space');
      }
    }catch{size.textContent=unknown;}
  }
  function showProtection(granted){
    request.hidden=granted||!manager?.persist;
    status.textContent=granted?'Kalıcı depolama açık. Alan daraldığında tarayıcı bu adresin verilerini otomatik temizlemeye karşı korur.':
      'Kalıcı depolama kapalı. Alan daraldığında tarayıcı bu adresin verilerini silebilir.';
  }
  async function protection(){
    try{
      if(manager?.persisted){
        showProtection(await manager.persisted());
        return;
      }
    }catch{}
    status.textContent='Bu tarayıcıda kalıcı depolama durumu doğrulanamadı.';
  }
  estimate();
  protection();
}

function projectsDialog(initialView){
  const shared=teamEnabled&&initialView==='shared';
  const root=el('div','','dashboard'),rail=el('div','','dash-rail'),content=el('div','','dash-content');
  const list=el('div','','library'),search=el('input'),summary=el('p','','dash-summary');
  search.type='search';search.placeholder='Marka, proje veya müşteri ara';search.ariaLabel=search.placeholder;
  summary.setAttribute('role','status');
  let view=['stars','archive'].includes(initialView)?initialView:'all',sort='recent',folder='',phase='',limit=9;
  const filters=el('div','','filters'),title=el('h3');
  const entries=()=>state.projects.map((p,i)=>({p,i,m:state.meta[i]??=projectMeta()}));
  const views={
    all:[teamEnabled?'Bu sekme':'Tüm projeler',m=>!m.archived,'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
    stars:['Favoriler',m=>!m.archived&&m.starred,'M12 3l3 6 6 1-4.5 4.5 1 6L12 18l-5.5 2.5 1-6L3 10l6-1z'],
    archive:['Arşiv',m=>m.archived,'M3 4h18v4H3z M5 8v12h14V8 M10 12h4']
  };
  const reset=()=>{limit=9;display();};
  function changeView(key){
    if(shared)return projectsDialog(key);
    view=key;search.value=folder=phase='';updateFilters();reset();
  }
  if(teamEnabled){
    const link=button('Ekip alanı',teamDialog,'dash-link');
    link.setAttribute('aria-pressed',String(shared));
    link.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3q4 1 3 6"/></svg>');
    rail.append(link);
  }
  const links=Object.entries(views).map(([key,[name,,path]])=>{
    const link=button(name,()=>changeView(key),'dash-link');
    link.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>');
    const count=el('span');
    link.append(count);rail.append(link);
    return {key,link,count};
  });
  function updateFilters(){
    const names=[...new Set(entries().map(({m})=>m.folder).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
    if(!names.includes(folder))folder='';
    const toggle=button(state.preferences.list?'Kart görünümü':'Liste görünümü',()=>{
      state.preferences.list=!state.preferences.list;save(false);updateFilters();display();
      filters.lastElementChild?.focus();
    });
    filters.replaceChildren(search,
      select('Sıralama',sort,{recent:'Son düzenlenen',name:'Proje adı'},v=>{sort=v;reset();}),
      select('Klasör',folder,{'':'Tümü',...listOptions(names)},v=>{folder=v;reset();}),
      select('Durum',phase,{'':'Tümü',...listOptions(phases)},v=>{phase=v;reset();}),toggle);
  }
  function archive(i,m){
    if(!m.archived&&i===state.active){
      const next=entries().find(row=>row.i!==i&&!row.m.archived);
      if(!next)return;
      if(!confirm('Açık proje arşivlenecek. '+projectTitle(next.p)+' açılsın mı?'))return;
      m.archived=true;recordActivity('archived',i);openProject(next.i);projectsDialog();return;
    }
    m.archived=!m.archived;
    recordActivity(m.archived?'archived':'restored',i);
    save(false);reset();
    links.find(item=>item.key===view).link.focus();
  }
  function rename(i,p,m){
    const input=el('input');input.value=projectTitle(p);input.maxLength=120;
    const label=el('label','Proje adı');label.append(input);
    const submit=button('Kaydet',()=>{
      const name=input.value.trim();
      if(!name)return;
      if(p.projectName===name)return projectsDialog();
      if(i===state.active)change(n=>{n.projectName=name;});
      else{
        recordActivity('renamed',i);
        state.projects[i]={...p,projectName:name};m.edited=Date.now();
        if(teamEnabled)unsaved.add(i);
        save(false);
      }
      projectsDialog();
    },'primary');
    input.oninput=()=>{submit.disabled=!input.value.trim();};
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit.click();};
    showDialog('Projeyi yeniden adlandır',label,group(button('Vazgeç',projectsDialog),submit));
    input.select();
  }
  function cardFor({p,i,m},canArchive){
    const card=el('article','','project-card');
    const open=button('',()=>openProject(i),'project wide');
    const name=projectTitle(p);
    if(!state.preferences.list){
      const clip=el('span','','miniature'),preview=el('iframe');
      preview.setAttribute('sandbox','');preview.tabIndex=-1;preview.title=name;
      preview.loading='lazy';preview.srcdoc=render(p,0,false,'off');clip.append(preview);open.append(clip);
    }
    const info=el('span','','dash-info');
    info.append(el('b',(unsaved.has(i)?'● ':'')+name),
      el('span',[p.client||p.sector,p.phase,p.pages.length+' sayfa'].filter(Boolean).join(' · '),'small'),
      el('span',m.edited?new Date(m.edited).toLocaleString('tr-TR',{dateStyle:'medium',timeStyle:'short'}):'Henüz düzenlenmedi','small'));
    if(teamEnabled){
      const ref=teamRefs.get(i);
      info.append(el('span',(ref?'Ekip sürümü v'+ref.rev:'Sekme kopyası')+(unsaved.has(i)?' · Kaydedilmedi':''),'small'));
    }
    if(i===state.active)info.prepend(el('span','Açık proje','dash-current'));
    if(!m.archived&&!state.preferences.list)info.append(el('span','Projeyi aç →','dash-open'));
    open.append(info);
    if(m.archived){
      open.disabled=true;card.append(open,button('Arşivden çıkar',()=>archive(i,m),'wide'));
      return card;
    }
    const favorite=button('',()=>{
      m.starred=!m.starred;recordActivity(m.starred?'starred':'unstarred',i);
      save(false);display();
      (list.querySelector('[data-star="'+i+'"]')||links[1].link).focus();
    },'dash-star',m.starred?'Favorilerden çıkar':'Favorilere ekle');
    favorite.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 3.1 6.5 7 .9-5.1 5 .9 7.1-5.9-3.3-5.9 3.3.9-7.1-5.1-5 7-.9Z"/></svg>');
    favorite.dataset.star=i;
    favorite.classList.toggle('starred',m.starred);
    const move=button(m.folder||'Klasöre taşı',()=>{
      const name=prompt('Klasör adı · Klasörden çıkarmak için boş bırak',m.folder);
      if(name===null)return;
      if(m.folder===name.trim().slice(0,60))return;
      recordActivity('moved',i);
      m.folder=name.trim().slice(0,60);save(false);updateFilters();reset();
    });
    const menu=el('details','','dash-menu'),trigger=el('summary','İşlemler');
    const archiveButton=button('Arşivle',()=>archive(i,m));
    archiveButton.disabled=!canArchive;
    const actions=el('div');
    actions.append(button('Yeniden adlandır',()=>rename(i,p,m)),
      button('Çoğalt',()=>add({...structuredClone(p),projectName:name+' · Kopya'},'copied')),archiveButton);
    actions.append(button('Şablon olarak kaydet',()=>nameTemplate(p)));
    if(!canArchive)actions.append(el('p','Son açık projeyi arşivlemek için önce başka bir proje oluştur veya arşivden çıkar.'));
    if(!teamEnabled&&i===state.active)actions.append(button('Sürüm geçmişi',versionDialog));
    menu.append(trigger,actions);
    card.append(open,group(favorite,move),menu);
    return card;
  }
  function display(){
    const query=search.value.trim().toLocaleLowerCase('tr'),rows=entries();
    for(const {key,link,count} of links){
      link.setAttribute('aria-pressed',String(view===key));
      count.textContent=' '+rows.filter(({m})=>views[key][1](m)).length;
    }
    const matches=rows.filter(({p,m})=>views[view][1](m)&&(!folder||folder===m.folder)&&(!phase||phase===p.phase)
      &&[projectTitle(p),p.client,p.brand,m.folder,p.sector].join(' ').toLocaleLowerCase('tr').includes(query))
      .sort((a,b)=>sort==='name'?projectTitle(a.p).localeCompare(projectTitle(b.p),'tr'):b.m.edited-a.m.edited||b.i-a.i);
    title.textContent=views[view][0];
    summary.textContent=matches.length+' proje · '+matches.reduce((n,{p})=>n+p.pages.length,0)+' sayfa';
    list.classList.toggle('dash-list',state.preferences.list);
    list.classList.toggle('dash-single',!state.preferences.list&&matches.length===1&&!matches[0].m.archived);
    list.replaceChildren();
    if(!matches.length){
      const empty=el('div','','dash-empty');
      if(query||folder||phase)empty.append(el('p','Bu filtrelerle eşleşen proje yok.'),button('Filtreleri temizle',()=>changeView(view)));
      else empty.append(el('p',view==='stars'?'Projelerdeki yıldızı seçerek favorilerini burada topla.':'Arşivlediğin projeleri buradan geri alabilirsin.'),button('Projeleri göster',()=>changeView('all')));
      list.append(empty);
    }
    const canArchive=rows.filter(({m})=>!m.archived).length>1;
    for(const row of matches.slice(0,limit))list.append(cardFor(row,canArchive));
    if(matches.length>limit)list.append(button('Daha fazla göster',()=>{limit+=9;display();}));
  }
  if(shared){
    const rows=entries();
    for(const {key,link,count} of links){
      link.setAttribute('aria-pressed','false');
      count.textContent=' '+rows.filter(({m})=>views[key][1](m)).length;
    }
  }else{
    search.oninput=reset;updateFilters();display();
  }
  const top=el('div','','dash-top'),head=el('div');
  head.append(title,summary);top.append(head,button('+ Yeni proje',wizard,'primary'));
  const note=teamEnabled?'Bu sekmede elle kayıt yapılır. Yenilemeden önce çalışmalarını kaydet veya yedekle.':
    temporary?'Geçici oturum. Çıkmadan önce yedek al.':'Bu tarayıcıdaki çalışmalar';
  if(!teamEnabled)rail.append(button('Medya',()=>mediaDialog()),button('Etkinlik geçmişi',activityDialog));
  rail.append(button('Şablonlar',templatesDialog),button('Müşteriler',clientsDialog),
    button('Yedeklere git',()=>{
      if(shared)projectsDialog();
      $('dialog').querySelector('.backup-panel button').focus();
    }),
    button('Tercihler',()=>$('workspace').click()),el('p',note));
  const warning=el('p',saveWarning,'dash-warning');
  warning.id='save-warning';warning.hidden=!saveWarning;warning.setAttribute('role','alert');
  const retry=button('Kaydı tekrar dene',()=>save(false));
  retry.id='save-retry';retry.hidden=!saveWarning||temporary;
  const rescue=button('Tüm projeleri indir · JSON',downloadWorkspace,'primary');
  rescue.id='save-rescue';rescue.hidden=!saveWarning;
  rescue.setAttribute('aria-describedby','save-warning');
  if(shared)teamPanel(content);
  else content.append(top,warning,rescue,retry,filters,list,backupPanel());
  root.append(rail,content);
  showDialog('Proje merkezi',root);
  $('dialog').scrollTop=0;
}

function nameTemplate(project,item){
  const label=el('label','Şablon adı'),input=el('input');
  input.value=item?.name||project.sector;input.maxLength=100;label.append(input);
  const accept=button('Şablonu kaydet',()=>{
    const name=input.value.trim();
    if(!name)return;
    if(item)item.name=name;
    else state.templates.unshift(verifyTemplate({name,project}));
    save(false);templatesDialog();
  },'primary');
  input.oninput=()=>{accept.disabled=!input.value.trim();};
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)accept.click();};
  showDialog(item?'Şablonu yeniden adlandır':'Yeni şablon',label,
    el('p','Sitedeki marka, yazılar, bağlantılar ve görseller korunur. Özel müşteri alanları, gizli satırlar ve iletişim ayarları temizlenir. Yayınlamadan önce içeriği kontrol et.'),
    group(button('Vazgeç',item?templatesDialog:projectsDialog),accept));
  input.select();
}

function templatesDialog(){
  const grid=el('div','','library'),search=el('input');
  search.type='search';search.ariaLabel='Şablon ara';search.placeholder='Şablon adı veya sektör ara';
  const display=()=>{
    grid.replaceChildren();
    for(const item of state.templates){
      const {name,project}=item;
      if(!(name+' '+project.sector).toLocaleLowerCase('tr').includes(search.value.trim().toLocaleLowerCase('tr')))continue;
      const card=el('article','','project-card'),preview=el('iframe'),clip=el('span','','miniature');
      preview.setAttribute('sandbox','');preview.tabIndex=-1;preview.title=name;preview.loading='lazy';
      preview.srcdoc=render(project,0,false,'off');clip.append(preview);
      const create=button('',()=>add({...templateProject(project),projectName:name+' · Yeni proje'}),'project wide');
      create.append(clip,el('b',name),el('span',project.sector+' · '+project.pages.length+' sayfa','small'),el('span','Şablondan oluştur'));
      const remove=button('Sil',()=>{
        if(!confirm('“'+name+'” şablonu silinsin mi? Oluşturduğun projeler korunacak.'))return;
        state.templates.splice(state.templates.indexOf(item),1);save(false);display();search.focus();
      });
      card.append(create,group(button('Yeniden adlandır',()=>nameTemplate(project,item)),remove));grid.append(card);
    }
    if(!grid.children.length)grid.append(el('p',state.templates.length?'Eşleşen şablon yok.':'İlk şablonunu bir projenin İşlemler menüsünden oluşturabilirsin.'));
  };
  search.oninput=display;display();
  showDialog('Şablonlar',group(button('Projelere dön',projectsDialog),button('Açık projeden şablon oluştur',()=>nameTemplate(current()))),
    el('p',teamEnabled?'Bu şablonlar sekmeye özeldir. Çıkmadan önce tüm projeleri yedekle.':'Şablondan oluşturduğun proje bağımsız bir kopyadır.'),search,grid);
  search.focus();
}

function clientsDialog(){
  const groups=new Map(),search=el('input'),list=el('div','','library');
  search.type='search';search.ariaLabel='Müşteri ara';search.placeholder='Müşteri adı ara';
  state.projects.forEach((project,i)=>{
    const name=project.client.trim();
    if(!name||state.meta[i]?.archived)return;
    const key=name.toLocaleLowerCase('tr');
    if(!groups.has(key))groups.set(key,{name,items:[]});
    groups.get(key).items.push({project,i});
  });
  const display=()=>{
    list.replaceChildren();
    for(const [key,{name,items}] of [...groups].sort(([a],[b])=>a.localeCompare(b,'tr'))){
      if(!key.includes(search.value.trim().toLocaleLowerCase('tr')))continue;
      const box=el('article','','client-group');
      box.append(el('h3',name),el('p',items.length+' proje'));
      for(const {project,i} of items){
        const edit=button(projectTitle(project),()=>{openProject(i);switchTab('client');},'project wide');
        edit.append(el('span',[project.phase,project.handover?'Teslim · '+project.handover:''].filter(Boolean).join(' · '),'small'));
        box.append(edit);
      }
      list.append(box);
    }
    if(!list.children.length)list.append(el('p',groups.size?'Eşleşen müşteri yok.':'Müşteri sekmesinden bir proje için müşteri adı kaydet.'));
  };
  search.oninput=display;display();
  showDialog('Müşteriler',group(button('Projelere dön',projectsDialog),button('Açık projenin müşterisini düzenle',()=>{
    $('dialog').close();switchTab('client');
  })),el('p','Arşiv dışındaki projeler müşteri adına göre gruplanır. Bilgileri düzenlemek için proje seç.'),search,list);
  search.focus();
}

function activityDialog(){
  const list=el('ol','','activity-feed'),count=el('p'),filters=el('div','','activity-filters');
  const rows=state.projects.flatMap((project,index)=>
    (state.meta[index]?.activity||[]).map(({time,type})=>({time,type,index,project}))
  ).sort((a,b)=>b.time-a.time);
  const projects={'':'Tüm projeler'};
  state.projects.forEach((p,i)=>{projects['p'+i]=projectTitle(p)+' · '+(i+1);});
  count.setAttribute('role','status');
  let project='',action='',limit=25;
  function display(){
    const matches=rows.filter(row=>(!project||project==='p'+row.index)&&(!action||row.type===action));
    list.replaceChildren();
    count.textContent=matches.length?matches.length+' işlem':'Bu seçimde gösterilecek işlem yok.';
    for(const {type,index,time,project:p} of matches.slice(0,limit)){
      const row=el('li'),date=new Date(time),stamp=el('time',date.toLocaleString('tr-TR'));
      stamp.dateTime=date.toISOString();
      row.append(el('b',activityTypes[type]),el('span',projectTitle(p)+' · '+(index+1)),stamp);
      list.append(row);
    }
    if(matches.length>limit){
      const more=el('li');
      more.append(button('Daha fazla göster',()=>{
        const firstNew=limit;limit+=25;display();
        list.children[firstNew].tabIndex=-1;list.children[firstNew].focus();
      }));
      list.append(more);
    }
  }
  filters.append(select('Proje',project,projects,v=>{project=v;limit=25;display();}),
    select('İşlem',action,{'':'Tüm işlemler',...activityTypes},v=>{action=v;limit=25;display();}));
  display();
  showDialog('Etkinlik geçmişi',button('Projelere dön',projectsDialog),
    el('p','Her projenin son '+activityLimit+' işlemi güncel proje adıyla gösterilir. Tam yedeklerden gelen işlemler dahildir.'),
    filters,count,list);
  $('dialog').scrollTop=0;
}
