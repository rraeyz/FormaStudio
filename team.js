// A credential only lives in this tab. No local projects are sent automatically.
const teamEnabled=document.documentElement?.dataset?.team==='yes';
const teamRoleNames={designer:'Tasarımcı',admin:'Yönetici',client:'Müşteri',editor:'Editör',author:'Taslak yazarı',content:'İçerik yöneticisi',viewer:'Okuyucu'};
let teamKey='',teamSpace='',teamAssistantSettings=null;
const teamRefs=new Map(),unsaved=new Set();
function teamStatus(){
  dirty=unsaved.size>0;
  recordStatus(dirty?'Bekleyen proje · '+unsaved.size:'Ekip alanı',dirty?'Bekliyor':'Ortak',dirty);
}
async function teamApi(path='',body,key=teamKey){
  const headers=teamSpace?{'X-Forma-Space':teamSpace}:{Authorization:'Bearer '+key};
  const options={headers,cache:'no-store'};
  if(body){
    headers['Content-Type']='application/json';
    options.method='POST';options.body=JSON.stringify(body);
  }
  const res=await fetch('/team/projects'+path,options);
  const data=await res.json();
  if(!res.ok)throw Error(data.error);
  return data;
}
function teamDialog(){
  projectsDialog('shared');
}
function teamPanel(container){
  const login=el('input');login.type='password';login.autocomplete='off';
  login.placeholder='Kişisel ekip anahtarı';login.ariaLabel=login.placeholder;
  const message=el('p','','team-message'),list=el('div','','team-list');
  message.setAttribute('role','status');
  let busy=false;
  const run=fn=>async()=>{
    if(busy)return;
    busy=true;list.inert=true;message.textContent='İşleniyor…';
    try{await fn();message.textContent='';}
    catch(err){
      message.textContent=err.message;
      if(teamSpace&&!list.children.length)list.append(button('Hesaptan çık',run(accountLogout),'wide'));
    }finally{busy=false;list.inert=false;}
  };
  function load(id,path='',copy=false){
    return run(async()=>{
      const data=await teamApi('/'+id+path);
      if(!list.isConnected||!$('dialog').open)return;
      add(verifyProject(data.project));
      if(!copy){
        teamRefs.set(state.active,{id,rev:data.rev});
        unsaved.delete(state.active);
      }
      teamStatus();
    });
  }
  async function history(id){
    const rows=await teamApi('/'+id+'/history');
    list.replaceChildren(button('← Projelere dön',run(refreshList),'back'),el('p','Eski sürümler yeni bir kopya olarak açılır.'));
    for(const r of rows)list.append(button('v'+r.rev+' · '+r.author+' · '+new Date(r.updated).toLocaleString('tr-TR'),load(id,'/'+r.rev,true),'wide'));
  }
  async function publish(copy){
    const index=state.active,p=current(),ref=copy?null:teamRefs.get(index);
    const response=await teamApi(ref?'/'+ref.id:'',{rev:ref?.rev||0,project:p});
    teamRefs.set(index,response);
    if(state.projects[index]===p)unsaved.delete(index);
    teamStatus();await refreshList();
  }
  async function refreshList(key=teamKey){
    const data=await teamApi('',null,key);
    if(!list.isConnected||!$('dialog').open)return;
    teamKey=key;
    teamAssistantSettings=data.assistant||null;
    list.classList.remove('team-login');
    const ref=teamRefs.get(state.active);
    const header=el('div','','dash-top'),heading=el('div');
    heading.append(el('h3',data.space),el('p',data.name+' · '+teamRoleNames[data.role],'dash-summary'));
    header.append(heading,button('Ortak projeleri yenile',run(refreshList)));
    list.replaceChildren(header);
    if(data.role==='admin'&&teamSpace)list.append(button('Üyeleri yönet',membersDialog,'wide'),button('Ortak asistan ayarları',sharedAssistantDialog,'wide'));
    const assigned=Array.isArray(data.scope)?data.scope:[data.scope];
    if(data.scope)list.append(el('p','Erişimin '+assigned.length+' projeyle sınırlı. Yeni sürüm kaydetmek için önce atanmış bir projeyi aç.'));
    const activeRole=data.projects.find(p=>p.id===ref?.id)?.role||data.role;
    if(['editor','admin'].includes(activeRole)&&(!data.scope||assigned.includes(ref?.id))){
      const publishBox=el('div','','team-publish');
      const remote=data.projects.find(p=>p.id===ref?.id);
      const conflict=ref&&remote&&remote.rev!==ref.rev;
      publishBox.append(el('b',projectTitle(current())),el('p','Tam proje müşteri notlarını da içerir. Yalnız bu ekiple paylaşmak istediğin projeyi kaydet.'));
      if(conflict)publishBox.append(el('p','Sunucuda daha yeni bir sürüm var. Bu sekmedeki değişiklikleri korumak için önce yedek al.','dash-warning'));
      else publishBox.append(button(ref?'Yeni sürüm kaydet · v'+(ref.rev+1):'Aktif projeyi ekibe kaydet',run(()=>publish(false)),'primary'));
      if(ref&&!data.scope)publishBox.append(button('Ayrı proje olarak kaydet',run(()=>publish(true))));
      list.append(publishBox);
    }
    if(data.role==='client')list.append(el('p','Yalnızca paylaşılan sürümü görüyorsun. Değişikliklerin ekip projesine kaydedilmez.'));
    if(data.role==='author'&&!data.projects.some(p=>p.role))list.append(el('p','Kişisel metin taslaklarını kaydedebilirsin. Ekip sürümünü değiştiremezsin.'));
    if(data.role==='content'&&!data.projects.some(p=>p.role))list.append(el('p','Kapak ve bölüm metinlerini düzenleyebilirsin. Her kayıt ekipte yeni bir sürüm oluşturur.'));
    const tools=el('div','','team-filters'),search=el('input'),roleFilter=el('select'),sort=el('select');
    const cards=el('div','','team-cards'),summary=el('p','','dash-summary'),rows=[];
    summary.setAttribute('role','status');
    search.type='search';search.placeholder='Proje veya yazar ara';search.ariaLabel=search.placeholder;
    roleFilter.ariaLabel='Projedeki rolüm';
    roleFilter.add(new Option('Tüm roller',''));
    for(const role of new Set(data.projects.map(p=>p.role||data.role)))roleFilter.add(new Option(teamRoleNames[role],role));
    sort.ariaLabel='Ortak proje sırası';
    sort.add(new Option('Son güncellenen','recent'));sort.add(new Option('Proje adı','name'));
    tools.append(search,roleFilter,sort);
    list.append(el('h3','Ortak projeler'),tools,summary,cards);
    function display(){
      const query=search.value.trim().toLocaleLowerCase('tr');
      const matches=rows.filter(({project,role})=>(!roleFilter.value||role===roleFilter.value)&&
        [project.title,project.author].join(' ').toLocaleLowerCase('tr').includes(query));
      matches.sort(({project:a},{project:b})=>sort.value==='name'?a.title.localeCompare(b.title,'tr'):new Date(b.updated)-new Date(a.updated));
      cards.replaceChildren(...matches.map(row=>row.box));
      summary.textContent=matches.length+' / '+rows.length+' proje';
      if(!matches.length)cards.append(el('p',rows.length?'Bu filtrelerle eşleşen ortak proje yok.':'Bu alanda henüz erişebildiğin bir proje yok.','dash-empty'));
    }
    search.oninput=roleFilter.onchange=sort.onchange=display;
    for(const p of data.projects){
      const box=el('div','','tile');box.append(el('h3',p.title),el('p','v'+p.rev+(p.author?' · '+p.author:'')+' · '+new Date(p.updated).toLocaleString('tr-TR')));
      const role=p.role||data.role;
      box.prepend(el('span',teamRoleNames[role],'dash-current'));
      if(ref?.id===p.id)box.append(el('p','Bu sekmede açık · v'+ref.rev+(unsaved.has(state.active)?' · Değişiklik var':'')));
      if(role==='client')box.append(button('Kopyayı aç',load(p.id,'',true),'wide'));
      else if(role==='designer')box.append(button('Görünümü düzenle',run(async()=>{
        const snapshot=await teamApi('/'+p.id+'/design');
        if(list.isConnected&&$('dialog').open)teamDesign(snapshot);
      }),'wide'));
      else if(!['content','author'].includes(role))box.append(group(button('Aç',load(p.id)),button('Geçmiş',run(()=>history(p.id)))));
      if(['content','author','editor','admin'].includes(role))box.append(button('Metinleri düzenle',run(async()=>{
        const snapshot=await teamApi('/'+p.id+'/texts');
        if(list.isConnected&&$('dialog').open)teamTexts(p.title,snapshot);
      }),'wide'));
      if(data.role==='client'){
        clientReview(box,p,refreshList);
        if(p.review?.decision==='approve'){
          box.append(button('Onaylı sürümü indir · ZIP',run(async()=>{
            const snapshot=await teamApi('/'+p.id+'/delivery?rev='+p.rev);
            if(!list.isConnected||!$('dialog').open)return;
            download('forma-site-v'+p.rev+'.zip',zip(siteEntries(verifyProject(snapshot.project))));
          }),'wide'),el('p','Statik site paketi sunucu ve veritabanı içermez.'));
        }
      }
      rows.push({project:p,role,box});
    }
    display();
    if(teamSpace){
      list.append(button('Alan seçim ekranına dön',()=>{
        if(dirty&&!confirm('Kaydedilmemiş değişiklikler var. Sekme yenilensin mi?'))return;
        dirty=false;location.reload();
      },'wide'),button('Hesaptan çık',run(accountLogout),'wide'));
      return;
    }
    list.append(button('Ekipten çık',()=>{
      if(dirty&&!confirm('Kaydedilmemiş değişiklikler var. Çıkılsın mı?'))return;
      teamKey='';dirty=false;location.reload();
    },'wide'));
  }
  container.append(message,list);
  container.classList.add('team-content');
  if(teamKey||teamSpace)run(refreshList)();
  else{
    list.classList.add('team-login');
    list.append(el('h3','Ekip alanına bağlan'),el('p','Sekmedeki projeler kendiliğinden paylaşılmaz. Ortak çalışmalara erişmek için bağlan.'));
    if(document.documentElement.dataset.accounts==='yes')
      list.append(button('Ekip hesabı',accountsDialog,'primary wide'),el('p','Veya mevcut ekip anahtarınla bağlan.'));
    list.append(login,button('Bağlan',run(async()=>{
      await refreshList(login.value.trim());
    }),'wide primary'));
  }
}

// Metinler, sekmedeki tam proje kopyasından bağımsız bir sürüme bağlıdır.
function teamTexts(title,snapshot){
  const panel=el('div','','team-texts'),status=el('p'),list=el('div','','text-fields');
  const dialog=$('dialog'),events=new AbortController();
  let draft=snapshot.draft;
  const outdated=()=>draft&&draft.rev!==snapshot.rev;
  const changes=new Map(Object.entries(outdated()?{}:draft?.changes||{}));
  const dirtyDraft=()=>{
    if(outdated())return false;
    const saved=draft?.changes||{};
    return changes.size!==Object.keys(saved).length||[...changes].some(([key,v])=>saved[key]!==v);
  };
  let pageIndex=0,query='',review=false,busy=false;
  const revision=el('p'),filters=el('div','','text-filters');
  const pages=select('İçerik sayfası',0,snapshot.pages,v=>{pageIndex=Number(v);renderFields();});
  const search=field('Metinlerde ara','',v=>{query=v.trim().toLocaleLowerCase('tr');renderFields();},'search');
  filters.append(pages,search);
  const compare=button('Değişiklikleri incele',()=>{review=!review;renderFields();});
  const saveButton=button('Yeni sürümü kaydet',()=>submit('commit'),'primary');
  const draftButton=button('Taslağı kaydet',()=>submit('draft'));
  const discard=button('Taslağı kaldır',()=>{
    if(confirm('Kişisel taslak ve bu ekrandaki değişiklikler silinsin mi?'))submit('discard');
  },'danger');
  const stale=el('div','','text-review');
  if(outdated()){
    stale.append(el('b','Taslak v'+draft.rev+' sürümüne ait'),
      el('p','Bölüm sırası değişmiş olabilir. Aşağıdaki metinleri kopyaladıktan sonra eski taslağı kaldırıp güncel sürümde düzenleyebilirsin.'));
    for(const value of Object.values(draft.changes))stale.append(el('div',value||'Boş alan'));
  }
  const back=button('Ekip alanına dön',()=>{
    if(!canLeave())return;
    events.abort();teamDialog();
  });
  status.setAttribute('role','status');
  function canLeave(){
    return !busy&&(!dirtyDraft()||confirm('Kaydedilmemiş metin değişiklikleri silinsin mi?'));
  }
  function guard(event){
    if(!canLeave())event.preventDefault();
  }
  dialog.addEventListener('cancel',guard,{signal:events.signal});
  dialog.querySelector('form').addEventListener('submit',guard,{signal:events.signal});
  window.addEventListener('beforeunload',event=>{
    if(dirtyDraft()){event.preventDefault();event.returnValue='';}
  },{signal:events.signal});
  dialog.addEventListener('close',()=>events.abort(),{once:true,signal:events.signal});
  function refresh(){
    revision.textContent='Ekip sürümü · v'+snapshot.rev+' · '+changes.size+' değişiklik';
    if(snapshot.canCommit===false)revision.textContent+=' · Yalnızca kişisel taslak';
    if(draft)revision.textContent+=' · Kişisel taslak '+new Date(draft.updated).toLocaleString('tr-TR');
    stale.hidden=!outdated();
    discard.hidden=!draft;
    draftButton.disabled=!changes.size||!dirtyDraft();
    draftButton.hidden=review||!!outdated();
    compare.disabled=!changes.size;
    list.inert=!!outdated();
    compare.textContent=review?'Düzenlemeye dön':'Değişiklikleri incele';
    saveButton.hidden=!review||snapshot.canCommit===false;
    filters.hidden=review||!!outdated();
    list.hidden=!!outdated();
  }
  function renderFields(){
    refresh();list.replaceChildren();
    let previous='';
    for(const f of snapshot.fields){
      const value=changes.get(f.key)??f.value;
      if(review?!changes.has(f.key):f.page!==pageIndex||![f.label,f.group,value].join(' ').toLocaleLowerCase('tr').includes(query))continue;
      const heading=snapshot.pages[f.page]+' / '+f.group;
      if(previous!==heading)list.append(el('h3',heading));
      previous=heading;
      if(review){
        const row=el('article','','text-review');
        row.append(el('b',f.label),el('p','Önceki metin'),el('div',f.value||'Boş alan'),el('p','Yeni metin'),el('div',value||'Boş alan'));
        list.append(row);
      }else{
        const input=field(f.label,value,v=>{
          if(v===f.value)changes.delete(f.key);
          else changes.set(f.key,v);
          refresh();
        },/\.(body|description|articleBody)$/.test(f.key)||value.includes('\n')?'area':'text');
        list.append(input);
      }
    }
    if(!list.children.length)list.append(el('p','Eşleşen metin yok. Aramayı veya sayfayı değiştir.'));
    list.scrollTop=0;
  }
  async function submit(action){
    if(busy||action==='commit'&&(!review||snapshot.canCommit===false)||action!=='discard'&&!changes.size)return;
    busy=true;panel.inert=true;status.textContent='Kaydediliyor…';
    try{
      const edits=Object.fromEntries(changes);
      const result=await teamApi('/'+snapshot.id+'/texts',{rev:snapshot.rev,action,stamp:draft?.stamp??null,changes:edits});
      if(action==='draft'){
        draft={...result.draft,changes:edits};
        refresh();status.textContent='Kişisel taslak kaydedildi. Ekip sürümü değişmedi.';
        return;
      }
      draft=null;
      if(action==='discard'){
        changes.clear();review=false;renderFields();
        status.textContent='Kişisel taslak kaldırıldı.';
        return;
      }
      snapshot.rev=result.rev;
      for(const f of snapshot.fields)if(changes.has(f.key))f.value=changes.get(f.key);
      changes.clear();review=false;renderFields();
      status.textContent='v'+result.rev+' ekipte kaydedildi. Açık proje kopyaları ve yayındaki site değişmedi.';
    }catch(error){status.textContent=error.message;}
    finally{busy=false;panel.inert=false;}
  }
  panel.append(group(back,revision),stale,filters,list,status,group(discard,draftButton,compare,saveButton));
  renderFields();
  showDialog(title+' · Metinler',panel);
  search.firstElementChild.focus();
}

// Tasarımcı önizlemesi yerel çalışma alanına proje eklemez.
function teamDesign(snapshot){
  const path='/'+snapshot.id+'/design';
  const panel=el('div','','team-design'),settings=el('div','','design-fields');
  const preview=el('iframe'),status=el('p'),version=el('p');
  preview.title='Tasarım önizlemesi';
  preview.setAttribute('sandbox','');
  status.setAttribute('role','status');
  const project=verifyProject(snapshot.project),locks=designLocks(project);
  const changes={};
  let pageIndex=0;
  const save=button('Görünümü kaydet',async()=>{
    if(save.disabled)return;
    panel.inert=true;
    status.textContent='Kaydediliyor…';
    try{
      const result=await teamApi(path,{rev:snapshot.rev,changes});
      Object.assign(project,designerPatch(project,changes));
      snapshot.rev=result.rev;
      for(const key of Object.keys(changes))delete changes[key];
      draw();
      status.textContent='Görünüm kaydedildi · v'+result.rev;
    }catch(error){status.textContent=error.message;}
    finally{panel.inert=false;}
  },'primary');
  function draw(){
    const patch=designerPatch(project,changes);
    save.disabled=!patch;
    version.textContent=project.brand+' · v'+snapshot.rev;
    preview.srcdoc=render({...project,...patch},pageIndex,false,'off').replace('<body ','<body inert ');
  }
  if(project.pages.length>1)
    settings.append(select('Önizleme sayfası',0,project.pages.map(p=>p.name),v=>{pageIndex=Number(v);draw();}));
  for(const [key,title,options] of [
    ['color','Vurgu rengi'],['font','Başlık yazı tipi',typefaces],['layout','Görsel düzen',listOptions(layouts)],
    ['composition','Sayfa kompozisyonu',compositions],['shell','Menü biçimi',shells],
    ['footer','Alt bilgi biçimi',footers],['art','Varsayılan çizim',arts]
  ]){
    const locked=locks.includes(key)||(locks.includes('cover')&&['composition','layout'].includes(key));
    const row=field(title+(locked?' · Kilitli':''),project[key],value=>{
      changes[key]=value;status.textContent='';draw();
    },options?'select':'color',options);
    row.firstElementChild.disabled=locked;
    settings.append(row);
  }
  settings.append(save,status);
  panel.append(settings,preview);
  showDialog('Site görünümü',button('← Ekip alanına dön',()=>{
    if(save.disabled||confirm('Kaydedilmemiş görünüm değişiklikleri silinsin mi?'))teamDialog();
  },'back'),version,el('p','Görünüm tüm sayfalara uygulanır. İçerik ve kilitli ayarlar korunur.'),panel);
  draw();
}
