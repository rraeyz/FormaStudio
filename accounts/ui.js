'use strict';

// Loaded only by the optional team server. No account data enters the project.
async function accountRequest(path,body,invite=''){
  const headers=path==='/team/members'?{'X-Forma-Space':teamSpace}:{};
  if(invite)headers['X-Forma-Invite']=invite;
  if(body)headers['Content-Type']='application/json';
  const res=await fetch(path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store'});
  const data=await res.json();
  if(!res.ok){
    if(data.error&&typeof data.error==='string')throw Error(data.error);
    if(res.status===429)throw Error('Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.');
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
  function login(register,enabled){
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
        await accountRequest('/api/auth/'+(register?'sign-up/email':'sign-in/email'),body,invite);
        if(register){
          try{await accountRequest('/team/accept',{},invite);}
          catch(error){await load();throw error;}
        }
        await load();
      });
    };
    box.replaceChildren(form);
    if(enabled)box.append(button(register?'Giriş ekranına dön':'Davetle kayıt ol',()=>{
      notice.textContent='';login(!register,enabled);
    },'wide'));
  }
  async function load(){
    const data=await accountRequest('/team/account');
    if(!box.isConnected)return;
    if(!data.spaces)return login(false,data.registration);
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
    box.replaceChildren(el('h3',data.name),el('p',data.email+' · '+data.sessionCount+' açık oturum'),profile,el('h3','Çalışma alanları'));
    for(const space of data.spaces){
      box.append(button(space.space+' · '+teamRoleNames[space.role],()=>{
        teamSpace=space.space;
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
  const roles={viewer:'Okuyucu',editor:'Editör'};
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
      list.replaceChildren(...data.members.map(row));
      status.textContent=action?({invite:'Davet oluşturuldu.',revoke:'Erişim kaldırıldı.',role:'Rol güncellendi.'})[action.action]:'';
    }catch(error){status.textContent=error.message;}
    finally{panel.inert=false;}
  }
  function row(item){
    const {name,expires,role,kind}=item;
    const card=el('article','','member-row'),info=el('div');
    const expired=expires<=Date.now();
    const type=expired?'Süresi doldu':({invite:'Davet bekliyor',account:'Hesap',key:'Ekip anahtarı'})[kind];
    const action={name,expires,previous:role};
    info.append(el('b',name),el('p',type+' · '+new Date(expires).toLocaleDateString('tr-TR')));
    card.append(info,el('span',teamRoleNames[role]));
    if(role!=='admin'){
      const next=role==='editor'?'viewer':'editor';
      if(!expired)card.append(button(teamRoleNames[next]+' yap',()=>{
        if(confirm(name+' için yeni rol '+teamRoleNames[next]+' olsun mu?'))update({...action,action:'role',role:next});
      }));
      card.append(button(kind==='invite'?'Daveti iptal et':'Erişimi kaldır',()=>{
        if(confirm(name+' için bu alandaki erişim kaldırılsın mı?'))update({...action,action:'revoke'});
      },'danger'));
    }
    return card;
  }
  controls.append(label,select('Davet rolü',role,roles,v=>{role=v;}),
    button('Davet oluştur',()=>update({action:'invite',name:name.value.trim(),role}),'primary'));
  panel.append(group(button('Ekip alanına dön',teamDialog),button('Listeyi yenile',()=>update())),
    intro,controls,el('p','Üye adı için İngilizce harf, sayı, alt çizgi veya kısa çizgi kullan. Okuyucular özel müşteri notlarını da görür.'),
    status,result,list);
  showDialog('Üyeleri yönet',panel);
  update();
}
