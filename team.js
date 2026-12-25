// A credential only lives in this tab. No local projects are sent automatically.
const teamEnabled=document.documentElement?.dataset?.team==='yes';
const teamRoleNames={admin:'Yönetici',client:'Müşteri',editor:'Editör',viewer:'Okuyucu'};
let teamKey='',teamSpace='';
const teamRefs=new Map(),unsaved=new Set();
function teamStatus(){
  dirty=unsaved.size>0;
  $('status').textContent=dirty?'Bekleyen proje · '+unsaved.size:'Ekip alanı';
}
async function teamApi(path='',body){
  const headers=teamSpace?{'X-Forma-Space':teamSpace}:{Authorization:'Bearer '+teamKey};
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
  const login=el('input');login.type='password';login.autocomplete='off';
  login.placeholder='Kişisel ekip anahtarı';login.ariaLabel=login.placeholder;
  const message=el('p'),list=el('div');
  const run=fn=>async()=>{
    message.textContent='İşleniyor…';
    try{await fn();message.textContent='';}
    catch(err){
      message.textContent=err.message;
      if(teamSpace&&!list.children.length)list.append(button('Hesaptan çık',run(accountLogout),'wide'));
    }
  };
  function load(id,path='',copy=false){
    return run(async()=>{
      const data=await teamApi('/'+id+path);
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
  async function refreshList(){
    const data=await teamApi();
    const ref=teamRefs.get(state.active);
    list.replaceChildren(el('h3',data.space+' / '+data.name+' · '+teamRoleNames[data.role]));
    if(data.role==='admin'&&teamSpace)list.append(button('Üyeleri yönet',membersDialog,'wide'));
    if(['editor','admin'].includes(data.role)){
      list.append(el('p','Paylaşılan projeye özel müşteri notları da dahildir. Yalnızca bu alandaki kişilerle paylaşmak istediğin projeyi kaydet.'),
        button(ref?'Yeni sürüm kaydet · v'+(ref.rev+1):'Aktif projeyi ekibe kaydet',run(()=>publish(false)),'primary wide'));
      if(ref)list.append(button('Ayrı proje olarak kaydet',run(()=>publish(true)),'wide'));
    }
    if(data.role==='client')list.append(el('p','Yalnızca paylaşılan sürümü görüyorsun. Değişikliklerin ekip projesine kaydedilmez.'));
    list.append(el('h3','Ortak projeler'));
    for(const p of data.projects){
      const box=el('div','','tile');box.append(el('h3',p.title),el('p','v'+p.rev+(p.author?' · '+p.author:'')+' · '+new Date(p.updated).toLocaleString('tr-TR')),
        data.role==='client'?button('Kopyayı aç',load(p.id,'',true),'wide'):group(button('Aç',load(p.id)),button('Geçmiş',run(()=>history(p.id)))));
      if(data.role==='client')clientReview(box,p,refreshList);
      list.append(box);
    }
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
  showDialog('Ekip alanı',el('p','Bu oturumda kayıt elle yapılır. Sayfayı yenilemeden önce bekleyen projeleri kaydet.'),button('Sekmedeki projeler ve JSON aktarımı',projectsDialog,'wide'),message,list);
  if(teamKey||teamSpace)run(refreshList)();
  else{
    if(document.documentElement.dataset.accounts==='yes')
      list.append(button('Ekip hesabı',accountsDialog,'primary wide'),el('p','Veya mevcut ekip anahtarınla bağlan.'));
    list.append(login,button('Bağlan',run(async()=>{
      teamKey=login.value.trim();
      try{await refreshList();}catch(err){teamKey='';throw err;}
    }),'wide primary'));
  }
}
