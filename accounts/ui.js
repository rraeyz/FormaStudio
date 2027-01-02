'use strict';

// Loaded only by the optional team server. No account data enters the project.
async function accountRequest(path,body,invite=''){
  const headers=['/team/members','/team/review','/team/assistant'].includes(path)?{'X-Forma-Space':teamSpace}:{};
  if(invite)headers['X-Forma-Invite']=invite;
  if(body)headers['Content-Type']='application/json';
  const res=await fetch(path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store'});
  const data=await res.json();
  if(!res.ok){
    if(data.code==='ACCOUNT_DISABLED')throw Error('Hesap devre dışı. Sunucu yöneticisine başvur.');
    if(data.code==='EMAIL_NOT_VERIFIED')throw Error('Önce e-posta adresini doğrula.');
    if(path.startsWith('/api/auth/verify-email')||path==='/api/auth/reset-password')
      throw Error('Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste.');
    if(data.error&&typeof data.error==='string')throw Error(data.error);
    if(res.status===429)throw Error('Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.');
    if(path.includes('/two-factor/verify-'))throw Error('Kod geçersiz veya süre doldu. Kodu kontrol et ya da yeniden giriş yap.');
    throw Error(path.endsWith('sign-in/email')?'E-posta veya parola geçersiz.':'İşlem tamamlanamadı. Girdiğin bilgileri kontrol et.');
  }
  return data;
}
function accountsDialog(){
  const box=el('div'),notice=el('p'),back=button('Ekip alanına dön',teamDialog);
  notice.setAttribute('role','status');
  showDialog('Ekip hesabı',back,notice,box);
  async function run(fn){
    if(box.inert)return;
    box.inert=true;notice.textContent='İşleniyor…';
    try{
      const message=await fn();
      notice.textContent=message||'';
    }catch(error){notice.textContent=error.message||'İşlem tamamlanamadı.';}
    finally{box.inert=false;}
  }
  function input(label,type,autocomplete){
    const wrap=el('label',label),control=el('input');
    control.type=type;control.autocomplete=autocomplete;control.required=true;
    wrap.append(control);return wrap;
  }
  function login(register,settings){
    const {registration:enabled,verify,recovery}=settings;
    const name=input('Ad soyad','text','name'),email=input('E-posta','email','email');
    const password=input('Parola','password',register?'new-password':'current-password');
    const code=input('Davet kodu','password','off');
    const form=el('form','','account-form');
    if(register){
      password.firstElementChild.minLength=12;
      form.append(name,code,el('p','Davet kodunu ekip yöneticinden al. En az 12 karakterlik parola seç.'));
    }
    const submit=el('button',register?'Hesap oluştur':'Giriş yap','primary wide');
    form.append(email,password,submit);
    form.onsubmit=e=>{
      e.preventDefault();
      run(async()=>{
        const body={email:email.firstElementChild.value.trim(),password:password.firstElementChild.value};
        if(register)body.name=name.firstElementChild.value.trim();
        const invite=code.firstElementChild.value.trim();
        const result=await accountRequest('/api/auth/'+(register?'sign-up/email':'sign-in/email'),body,invite);
        if(result.twoFactorRedirect)return challenge();
        if(register&&verify){
          login(false,settings);
          return 'E-posta kutunu kontrol et. Adresini doğruladıktan sonra giriş yap ve davet kodunu kabul et.';
        }
        if(register){
          try{await accountRequest('/team/accept',{},invite);}
          catch(error){await load();throw error;}
        }
        await load();
      });
    };
    box.replaceChildren(form);
    if(enabled)box.append(button(register?'Giriş ekranına dön':'Davetle kayıt ol',()=>{
      notice.textContent='';login(!register,settings);
    },'wide'));
    function requestLink(path){
      const field=email.firstElementChild;
      if(!field.reportValidity())return;
      run(async()=>{
        await accountRequest('/api/auth/'+path,{email:field.value.trim()});
        return 'Bu adres için uygun bir hesap varsa bağlantı e-posta kutuna ulaşacak.';
      });
    }
    if(!register&&recovery)box.append(button('Parolamı unuttum',()=>requestLink('request-password-reset'),'wide'));
    if(!register&&verify)box.append(button('Doğrulama bağlantısını yenile',()=>requestLink('send-verification-email'),'wide'));
  }
  function challenge(setup=null,backup=false){
    const code=input(backup?'Kurtarma kodu':'6 haneli kod','text','one-time-code');
    const field=code.firstElementChild;
    field.spellcheck=false;field.autocapitalize='none';
    if(!backup){field.inputMode='numeric';field.pattern='[0-9]{6}';field.maxLength=6;}
    const form=el('form','','account-form');
    form.append(code,el('button','Kodu doğrula','primary wide'));
    form.onsubmit=e=>{
      e.preventDefault();
      run(async()=>{
        const method=backup?'verify-backup-code':'verify-totp';
        await accountRequest('/api/auth/two-factor/'+method,{code:field.value.trim()});
        await load();
        if(setup)return 'İki aşamalı giriş etkinleştirildi.';
        if(backup)return 'Giriş yaptın. Bu kurtarma kodu artık kullanılamaz.';
      });
    };
    box.replaceChildren(el('h3','İki aşamalı giriş'));
    if(setup){
      const key=input('Kurulum anahtarı','text','off');
      key.firstElementChild.readOnly=true;
      key.firstElementChild.value=new URL(setup.totpURI).searchParams.get('secret');
      key.firstElementChild.onclick=()=>key.firstElementChild.select();
      const codes=el('pre',setup.backupCodes.join('\n'));
      codes.style.columns='2';codes.style.userSelect='all';
      const saved=input(' Kurtarma kodlarını güvenli bir yere kaydettim','checkbox','off');
      saved.prepend(saved.firstElementChild);
      saved.firstElementChild.style.width='auto';
      form.prepend(saved);
      box.append(el('p','Doğrulama uygulamanda zamana dayalı bir hesap ekle. Anahtarı elle gir ve kimseyle paylaşma.'),
        key,el('h3','Kurtarma kodları'),el('p','Bu liste bir kez gösterilir. Telefonuna erişemezsen her kodu bir kez kullanabilirsin.'),codes);
    }else{
      box.append(el('p',backup?'Kullanmadığın bir kurtarma kodunu gir.':'Doğrulama uygulamandaki güncel kodu gir.'));
    }
    box.append(form);
    if(!setup)box.append(button(backup?'Uygulama kodu kullan':'Kurtarma kodu kullan',()=>{
      notice.textContent='';challenge(null,!backup);
    },'wide'));
    box.append(button('Vazgeç',()=>run(load),'wide'));
    requestAnimationFrame(()=>box.querySelector('input')?.focus());
  }
  function factorSettings(enabled){
    const password=input('Hesap parolası','password','current-password');
    const form=el('form','','account-form');
    form.append(password,el('button',enabled?'İki aşamalı girişi kapat':'Kurulumu başlat','primary wide'));
    form.onsubmit=e=>{
      e.preventDefault();
      run(async()=>{
        const result=await accountRequest('/api/auth/two-factor/'+(enabled?'disable':'enable'),
          {password:password.firstElementChild.value});
        if(!enabled)return challenge(result);
        await load();return 'İki aşamalı giriş kapatıldı.';
      });
    };
    box.replaceChildren(el('h3','İki aşamalı giriş'),
      el('p',enabled?'Kapatırsan giriş için yalnızca parolan yeterli olur. Kurtarma kodların geçersiz olur.':
        'Giriş sırasında parolandan sonra doğrulama uygulamanın ürettiği kodu girersin. Kurulum için parolanı doğrula.'),
      form,button('Vazgeç',()=>run(load),'wide'));
    password.firstElementChild.focus();
  }
  async function load(){
    const data=await accountRequest('/team/account');
    if(!box.isConnected)return;
    if(!data.spaces)return login(false,data);
    const profile=el('details','','options');
    const name=input('Görünen ad','text','name');
    name.firstElementChild.value=data.name;name.firstElementChild.maxLength=100;
    const current=input('Mevcut parola','password','current-password');
    const next=input('Yeni parola','password','new-password');
    profile.append(el('summary','Profil ve parola'),name,button('Adı güncelle',()=>run(async()=>{
      const value=name.firstElementChild.value.trim();
      if(!value)throw Error('Adını gir.');
      await accountRequest('/api/auth/update-user',{name:value});await load();
      return 'Görünen ad güncellendi.';
    }),'wide'),current,next,el('p','En az 12 karakter seç. Parola değişince diğer oturumlar kapanır.'),
    button('Parolayı değiştir',()=>run(async()=>{
      if(next.firstElementChild.value.length<12)throw Error('Yeni parola en az 12 karakter olmalı.');
      await accountRequest('/api/auth/change-password',{
        currentPassword:current.firstElementChild.value,newPassword:next.firstElementChild.value,revokeOtherSessions:true
      });
      await load();return 'Parola güncellendi.';
    }),'wide'));
    box.replaceChildren(el('h3',data.name),el('p',data.email+' · '+data.sessionCount+' açık oturum'),profile,
      button('İki aşamalı giriş · '+(data.twoFactor?'Açık':'Kapalı'),()=>factorSettings(data.twoFactor),'wide'),
      el('h3','Çalışma alanları'));
    for(const space of data.spaces){
      box.append(button(space.space+' · '+teamRoleNames[space.role],()=>{
        teamAssistantSettings=null;teamSpace=space.space;
        teamDialog();
      },'primary wide'));
    }
    if(!data.spaces.length)box.append(el('p','Bir çalışma alanına katılmak için davet kodunu gir.'));
    const invite=input('Yeni davet kodu','password','off');
    box.append(invite,button('Daveti kabul et',()=>run(async()=>{
      const code=invite.firstElementChild.value.trim();
      if(!code)throw Error('Davet kodunu gir.');
      await accountRequest('/team/accept',{},code);await load();
    }),'wide'),button('Diğer oturumları kapat',()=>run(async()=>{
      await accountRequest('/api/auth/revoke-other-sessions',{});
      return 'Diğer oturumlar kapatıldı.';
    }),'wide'),button('Hesaptan çık',()=>run(accountLogout),'wide'));
  }
  run(load);
}
async function accountLogout(){
  if(dirty&&!confirm('Kaydedilmemiş projeler var. Yine de çıkılsın mı?'))return;
  await accountRequest('/api/auth/sign-out',{});
  dirty=false;location.reload();
}

function membersDialog(){
  const panel=el('div','','members-panel'),list=el('div'),status=el('p'),result=el('div');
  const intro=el('p'),controls=el('div','','member-controls');
  const name=el('input'),label=el('label','Üye adı');
  name.maxLength=48;name.placeholder='Örn. tasarimci';label.append(name);
  const roles={designer:'Tasarımcı',viewer:'Okuyucu',editor:'Editör',author:'Taslak yazarı',content:'İçerik yöneticisi',client:'Müşteri'};
  const share=el('div'),project=el('select'),projectLabel=el('label','Paylaşılacak sürüm');
  projectLabel.append(project);
  share.hidden=true;
  share.append(projectLabel,el('p','Müşteri seçtiğin sürümün yerel kopyasını alabilir. Özel notlar, teklif, stok ve taslak kartlar paylaşılmaz.'));
  function projectPicker(title){
    const field=el('div','','scope-picker'),label=el('label',title),input=el('select');
    const group=el('fieldset','','design-locks');
    input.setAttribute('aria-label',title);
    label.append(input);field.append(label,group);
    const selected=()=>[...group.querySelectorAll('input:checked')].map(c=>c.value).sort();
    function value(){
      if(input.selectedIndex<0)return undefined;
      if(input.value!=='multiple')return input.value||null;
      const ids=selected();
      return ids.length>1&&ids.length<=32?ids:undefined;
    }
    function fill(projects,current){
      const text=p=>p.title+' · '+p.id.slice(0,8);
      input.replaceChildren(new Option('Tüm projeler',''),new Option('Birden fazla proje','multiple'),
        ...projects.map(p=>new Option(text(p),p.id)));
      input.value=Array.isArray(current)?'multiple':current===undefined?'multiple':current||'';
      group.replaceChildren(el('legend','2–32 proje seç'));
      for(const p of projects){
        const option=el('label'),box=el('input');
        box.type='checkbox';box.value=p.id;
        box.checked=Array.isArray(current)?current.includes(p.id):p.id===current;
        option.append(box,el('span',text(p)));group.append(option);
      }
      group.hidden=input.value!=='multiple';
    }
    input.onchange=()=>{group.hidden=input.value!=='multiple';};
    return {field,fill,value,input};
  }
  const scope=projectPicker('Proje erişimi');
  let role='viewer';
  status.setAttribute('role','status');
  async function update(action){
    if(panel.inert)return;
    panel.inert=true;status.textContent='İşleniyor…';
    try{
      if(action){
        const data=await accountRequest('/team/members',action);
        result.replaceChildren();
        if(data.code){
          name.value='';
          const code=el('input'),caption=el('label','Tek kullanımlık davet kodu');
          code.readOnly=true;code.value=data.code;caption.append(code);
          result.append(caption,el('p','48 saat geçerli. Bu kodu yalnızca davet ettiğin kişiyle güvenli bir kanaldan paylaş. Ekranı kapatınca tekrar gösterilmez.'),
            button('Kodu seç',()=>code.select()),button('Kodu gizle',()=>result.replaceChildren()));
        }
      }
      const data=await accountRequest('/team/members');
      if(!panel.isConnected)return;
      intro.textContent=teamSpace+' · '+data.members.length+' kayıt. '+(data.registration?
        'Yeni hesaplar için davet gerekir.':'Yeni hesap kaydı kapalı. Davetler yalnızca mevcut hesaplarda kullanılabilir.');
      scope.fill(data.projects,scope.input.options.length?scope.value():null);
      project.replaceChildren(new Option('Proje seç',''),...data.projects.map(p=>new Option(p.title+' · v'+p.rev,p.id+'@'+p.rev)));
      list.replaceChildren(...data.members.map(item=>row(item,data.projects,data.reviews)));
      status.textContent=action?({projectRole:'Proje rolü güncellendi.',scope:'Proje erişimi güncellendi.',invite:'Davet oluşturuldu.',revoke:'Erişim kaldırıldı.',role:'Rol güncellendi.',pause:'Erişim duraklatıldı.',resume:'Erişim yeniden açıldı.',share:'Paylaşılan sürüm güncellendi.'})[action.action]:'';
    }catch(error){status.textContent=error.message;}
    finally{panel.inert=false;}
  }
  function row(item,projects,reviews){
    const {name,expires,role,kind,paused}=item;
    const card=el('article','','member-row'),info=el('div');
    const expired=expires<=Date.now();
    const type=expired?'Süresi doldu':paused?'Duraklatıldı':({invite:'Davet bekliyor',account:'Hesap',key:'Ekip anahtarı'})[kind];
    const action={name,expires,previous:role,paused,previousRoles:item.projectRoles};
    info.append(el('b',name),el('p',type+' · '+new Date(expires).toLocaleDateString('tr-TR')));
    card.append(info,el('span',teamRoleNames[role]));
    if(role==='client'){
      const latest=projects.find(p=>p.id===item.projectId);
      info.append(el('p',(latest?.title||'Proje')+' · v'+item.revision));
      const history=reviews.filter(r=>r.name===name);
      if(!history.some(r=>r.rev===item.revision))info.append(el('p','Değerlendirme bekleniyor'));
      for(const review of history)info.append(reviewResult(review,review.rev));
      if(!expired&&latest?.rev>item.revision)card.append(button('v'+latest.rev+' paylaş',()=>{
        if(confirm(name+' ile '+latest.title+' projesinin v'+latest.rev+' sürümü paylaşılsın mı?'))
          update({...action,action:'share',projectId:latest.id,revision:latest.rev,previousRevision:item.revision});
      }));
    }
    if(!expired&&role!=='admin'&&role!=='client'){
      const choice=projectPicker('Proje erişimi · '+name);
      choice.fill(projects,item.scope);
      const apply=button('Erişimi güncelle',()=>{
        const selected=choice.value();
        if(selected===undefined)return;
        const description=Array.isArray(selected)?selected.length+' proje':choice.input.selectedOptions[0].textContent;
        if(confirm(name+' için erişim kapsamı değişsin mi? '+description))
          update({...action,action:'scope',scope:selected,previousScope:item.scope});
      });
      apply.disabled=true;
      choice.field.onchange=()=>{
        const next=choice.value();
        apply.disabled=next===undefined||JSON.stringify(next)===JSON.stringify(item.scope);
      };
      card.append(choice.field,apply);
      if(item.scope){
        const assigned=Array.isArray(item.scope)?item.scope:[item.scope];
        const overrides=el('details','','project-roles');
        overrides.append(el('summary','Proje rolleri · '+Object.keys(item.projectRoles).length+' özel rol'),
          el('p','Okuyucu ve editör özel notları görebilir. Üyelik rolünü değiştirirsen tüm özel roller sıfırlanır.'));
        for(const project of projects.filter(p=>assigned.includes(p.id))){
          const title=project.title+' · '+project.id.slice(0,8);
          const line=el('div'),label=el('label',title),input=el('select');
          const current=item.projectRoles[project.id]||role;
          for(const key of ['viewer','designer','author','content','editor'])
            input.append(new Option(roles[key]+(key===role?' · Varsayılan':''),key));
          input.value=current;
          label.append(input);
          const save=button('Rolü kaydet',()=>{
            if(confirm(name+' için '+title+' projesindeki rol '+roles[input.value]+' olsun mu?'))
              update({...action,action:'projectRole',role:input.value,projectId:project.id,previousScope:item.scope});
          });
          save.disabled=true;
          input.onchange=()=>{save.disabled=input.value===current;};
          line.append(label,save);
          overrides.append(line);
        }
        card.append(overrides);
      }
    }
    if(role!=='admin'){
      if(!expired&&role!=='client')for(const next of ['viewer','designer','editor','content','author']){
        if(next===role)continue;
        card.append(button(teamRoleNames[next]+' yap',()=>{
          if(confirm(name+' için yeni rol '+teamRoleNames[next]+' olsun mu?'+(Object.keys(item.projectRoles).length?' Özel proje rolleri sıfırlanacak.':'')))update({...action,action:'role',role:next});
        }));
      }
      if(!expired&&kind!=='invite')card.append(button(paused?'Yeniden aç':'Duraklat',()=>{
        const prompt=paused?'üye mevcut rolüyle tekrar erişebilsin mi?':'bu çalışma alanındaki erişim duraklatılsın mı?';
        if(confirm(name+' için '+prompt))update({...action,action:paused?'resume':'pause'});
      }));
      card.append(button(kind==='invite'?'Daveti iptal et':'Erişimi kaldır',()=>{
        if(confirm(name+' için bu alandaki erişim kaldırılsın mı?'))update({...action,action:'revoke'});
      },'danger'));
    }
    return card;
  }
  controls.append(label,select('Davet rolü',role,roles,v=>{role=v;share.hidden=v!=='client';scope.field.hidden=v==='client';}),scope.field,share,
    button('Davet oluştur',()=>{
      const [projectId,revision]=project.value.split('@');
      if(role==='client'&&!projectId){status.textContent='Önce paylaşılacak projeyi seç.';project.focus();return;}
      if(role!=='client'&&scope.value()===undefined){status.textContent='Proje erişimi için 2–32 proje seç veya tek proje seçimine dön.';return;}
      update({action:'invite',name:name.value.trim(),role,...(role==='client'?{projectId,revision:Number(revision)}:{scope:scope.value()})});
    },'primary'));
  panel.append(group(button('Ekip alanına dön',teamDialog),button('Listeyi yenile',()=>update())),
    intro,controls,el('p','Üye adı için İngilizce harf, sayı, alt çizgi veya kısa çizgi kullan. Okuyucular özel müşteri notlarını da görür. Proje seçersen üye yalnızca seçilen projelere ve rolünün izin verdiği verilere erişir. Tüm projeler seçimi gelecekte eklenen projeleri de kapsar.'),
    status,result,list);
  showDialog('Üyeleri yönet',panel);
  update();
}


// Account links use a fragment, so the initial HTTP request never contains the token.
function openAccountLink(){
  if(location.hash==='#hesap'){
    history.replaceState(null,'',location.pathname);
    return accountsDialog();
  }
  const params=new URLSearchParams(location.hash.slice(1));
  const verify=params.get('verify'),reset=params.get('reset');
  if(!verify&&!reset)return;
  history.replaceState(null,'',location.pathname);
  const notice=el('p'),body=el('div'),submit=button(verify?'Adresi doğrula':'Yeni parolayı kaydet',apply,'primary wide');
  const password=el('input');password.type='password';password.autocomplete='new-password';
  password.required=true;password.minLength=12;
  notice.setAttribute('role','status');
  if(!verify){
    const label=el('label','Yeni parola · en az 12 karakter');label.append(password);body.append(label);
  }
  body.append(submit);
  async function apply(){
    if(!verify&&!password.reportValidity())return;
    submit.disabled=true;
    try{
      if(verify)await accountRequest('/api/auth/verify-email?token='+encodeURIComponent(verify));
      else await accountRequest('/api/auth/reset-password',{token:reset,newPassword:password.value});
      body.replaceChildren(button('Giriş ekranına git',accountsDialog,'primary wide'));
      notice.textContent=verify?'E-posta adresin doğrulandı.':'Parolan yenilendi. Tekrar giriş yap.';
    }catch(error){notice.textContent=error.message;submit.disabled=false;}
  }
  showDialog(verify?'E-posta doğrulaması':'Parola yenileme',notice,body);
}
openAccountLink();
window.addEventListener('hashchange',openAccountLink);

function reviewResult(review,rev){
  const result=el('div','','client-review');
  result.append(el('b','v'+rev+' · '+(review.decision==='approve'?'Onaylandı':'Düzeltme istendi')),
    el('p',new Date(review.reviewed).toLocaleString('tr-TR')));
  if(review.note)result.append(el('p',review.note));
  return result;
}
function clientReview(box,project,refresh){
  if(project.review){box.append(reviewResult(project.review,project.rev));return;}
  const label=el('label','Değerlendirme notu'),note=el('textarea'),status=el('p');
  note.maxLength=600;note.rows=3;label.append(note);
  status.setAttribute('role','status');
  const controls=group(button('Düzeltme iste',()=>submit('changes')),button('Sürümü onayla',()=>submit('approve'),'primary'));
  box.append(label,el('p','Kararını ekip yöneticisi görür. Her sürüm için bir kez yanıt verebilirsin.'),
    controls,status,button('Proje listesini yenile',()=>refresh().catch(error=>{status.textContent=error.message;}),'wide'));
  async function submit(decision){
    if(decision==='changes'&&!note.value.trim()){
      status.textContent='İstediğin düzeltmeyi yaz.';note.focus();return;
    }
    if(!confirm('v'+project.rev+' için '+(decision==='approve'?'onay':'düzeltme isteği')+' gönderilsin mi?'))return;
    controls.inert=true;
    status.textContent='Gönderiliyor…';
    try{
      await accountRequest('/team/review',{projectId:project.id,rev:project.rev,decision,note:note.value});
      status.textContent='Değerlendirme kaydedildi.';
      await refresh();
    }catch(error){status.textContent=error.message;controls.inert=false;}
  }
}

function sharedAssistantDialog(){
  const current=teamAssistantSettings,box=el('div','','shared-assistant'),status=el('p');
  status.setAttribute('role','status');
  const input=field=>field.querySelector('input,select');
  const val=field=>input(field).value.trim();
  const provider=select('Ortak sağlayıcı',current?.provider||'router',
    {router:'OpenRouter',openai:'OpenAI',gemini:'Gemini'},()=>{input(token).value='';adapt();});
  const model=field('Metin modeli',current?.model||'',()=>{});
  const token=field('Ortak API anahtarı','',()=>{},'password');
  input(token).autocomplete='off';
  input(token).spellcheck=false;
  $('dialog').addEventListener('close',()=>{input(token).value='';},{once:true});
  const limit=field('Günlük ekip token sınırı',current?.limit??10000,()=>{},'number');
  const images=field('Günlük ekip görsel sınırı',current?.images??0,adapt,'number');
  const pricing=select('Tahmini harcama sınırı',current?.pricing?'on':'off',{off:'Kapalı',on:'Günlük USD bütçesi'},adapt);
  const prices=el('div');
  const rate=(label,key)=>field(label,current?.pricing?.[key]||'',()=>{});
  const daily=rate('Günlük bütçe (USD)','daily'),perImage=rate('Bir görsel (USD)','perImage');
  const promptPrice=rate('Bir milyon giriş tokenı (USD)','input'),completionPrice=rate('Bir milyon çıkış tokenı (USD)','output');
  prices.append(daily,promptPrice,completionPrice,perImage,el('p','Model sağlayıcısının güncel fiyatlarını gir. Sınır kayıttan sonraki tahmini harcamalar için geçerli. Başarısız isteklerin payı saklı kalır.'));
  const imageModel=field('Görsel modeli',current?.imageModel||'',()=>{});
  function adapt(){
    const router=val(provider)==='router';
    images.hidden=!router;
    imageModel.hidden=!router||Number(val(images))<=0;
    prices.hidden=val(pricing)!=='on';
    perImage.hidden=imageModel.hidden;
    input(token).placeholder=current?.provider===val(provider)?'Kayıtlı · değiştirmek için yenisini gir':'Anahtar gerekli';
    input(model).placeholder=router?'sağlayıcı/model':'Model kimliği';
  }
  adapt();
  async function update(remove){
    if(remove&&!confirm('Ortak asistanı kapatıp kayıtlı anahtarı silmek istiyor musun?'))return;
    const data=remove?{action:'remove'}:{action:'save',provider:val(provider),model:val(model),token:val(token),
      pricing:prices.hidden?null:{daily:val(daily),input:val(promptPrice),output:val(completionPrice),perImage:val(perImage)},
      limit:Number(val(limit)),images:images.hidden?0:Number(val(images)),imageModel:imageModel.hidden?'':val(imageModel)};
    box.inert=true;
    input(token).value='';
    try{
      const result=await accountRequest('/team/assistant',data);
      if(!box.isConnected)return;
      teamAssistantSettings=result.assistant;
      if(!$('dialog').open)return;
      showDialog('Ortak asistan',el('p',remove?'Ortak erişim kapatıldı.':'Ayarlar kaydedildi. Üyeler Ekip alanını yenileyerek ortak modeli seçebilir. İlk istekten önce bağlantı sınanmaz.'),
        button('Ekip alanına dön',teamDialog,'wide primary'));
    }catch(e){status.textContent=e.message;}
    finally{box.inert=false;}
  }
  box.append(el('p',teamSpace+' · Ekip üyeleri kendi anahtarlarını girmeden kullanır. Ücret sağlayıcıdaki hesabına yansır.'),
    provider,model,token,limit,images,imageModel,pricing,prices,
    el('p','Sınırlar tüm ekibin toplamıdır ve UTC gece yarısında yenilenir. Yanıt başına en fazla 240 token ayrılır. Görsel üretimini kapatmak için 0 gir.'),
    el('p','Token tahmini para sınırı değildir. Sağlayıcıda da harcama limiti koy.'),
    status,button('Ortak ayarları kaydet',()=>update(false),'wide primary'));
  if(current?.pricing)box.append(el('p','Bugün ayrılan tahmini bütçe · '+((current.reservedMicros||0)/1000000).toFixed(6)+' USD'));
  if(current)box.append(el('p','Bugün ayrılan · '+current.tokens+' token ve '+current.usedImages+' görsel'),
    button('Ortak anahtarı sil',()=>update(true),'wide danger'));
  box.append(button('Ekip alanına dön',teamDialog,'wide'));
  showDialog('Ortak asistan ayarları',box);
}
