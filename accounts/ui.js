'use strict';

// Loaded only by the optional team server. No account data enters the project.
async function accountRequest(path,body,invite=''){
  const headers={};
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
      box.append(button(space.space+' · '+(space.role==='editor'?'Editör':'Okuyucu'),()=>{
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
