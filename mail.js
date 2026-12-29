// Shared by the optional Studio account server and opt-in shop exports.
async function setupMail(origin,path='/',loadMailer=()=>import('nodemailer'),deliveryMode){
  const {randomUUID}=await import('node:crypto');
  const {lstat,writeFile}=await import('node:fs/promises');
  const {isAbsolute,join}=await import('node:path');
  const brand=path==='/'?'FormaStudio':'Mağaza';
  const mode=deliveryMode||process.env.FORMA_MAIL_MODE||'off';
  const verify=!deliveryMode&&process.env.FORMA_VERIFY_EMAIL==='1';
  if(mode==='off'){
    if(verify)throw Error('Doğrulama için önce e-posta yöntemini yapılandır.');
    return null;
  }
  let deliver;
  if(mode==='local'){
    const dir=process.env.FORMA_MAIL_DIR;
    const info=dir&&isAbsolute(dir)&&await lstat(dir);
    if(!info||!info.isDirectory()||info.mode&0o077||info.uid!==process.getuid?.()||
       !['127.0.0.1','localhost'].includes(new URL(origin).hostname)||
       !['127.0.0.1','localhost'].includes(process.env.BIND_HOST||'127.0.0.1'))
      throw Error('Yerel e-posta denemesi için yerel adres ve yalnız sana açık bir FORMA_MAIL_DIR dizini gerekli.');
    deliver=message=>writeFile(join(dir,randomUUID()+'.json'),JSON.stringify(message),{mode:0o600,flag:'wx'});
  }else if(mode==='smtp'){
    const {default:nodemailer}=await loadMailer();
    const {SMTP_HOST:host,SMTP_USER:user,SMTP_PASS:pass,SMTP_FROM:from}=process.env;
    const port=Number(process.env.SMTP_PORT||465);
    if(!host||!user||!pass||!from||!Number.isInteger(port)||port<1||port>65535||!origin.startsWith('https:'))
      throw Error('SMTP için HTTPS kökeni, sunucu, port, kullanıcı, parola ve gönderen adresi gerekli.');
    const transport=nodemailer.createTransport({
      host,port,secure:port===465,requireTLS:true,auth:{user,pass},
      disableFileAccess:true,disableUrlAccess:true,connectionTimeout:10000
    });
    deliver=message=>transport.sendMail({from,...message});
  }else throw Error((deliveryMode?'FORMA_NEWSLETTER_MODE':'FORMA_MAIL_MODE')+' için off, local veya smtp kullan.');
  if(deliveryMode)return deliver;
  function send(kind,subject,minutes){
    return async ({user,token})=>{
      const link=origin+path+'#'+kind+'='+encodeURIComponent(token);
      const text=[brand+' · '+subject,'',link,'',
        'Bağlantı '+minutes+' dakika geçerlidir.',
        'İsteği sen başlatmadıysan bu iletiyi yok say.'].join('\n');
      try{await deliver({to:user.email,subject:brand+' · '+subject,text});}
      catch{console.error('Hesap e-postası teslim edilemedi. Posta yapılandırmasını kontrol et.');}
    };
  }
  return {
    verify,
    password:{sendResetPassword:send('reset','Parolanı yenile',15),resetPasswordTokenExpiresIn:900,
      revokeSessionsOnPasswordReset:true,requireEmailVerification:verify},
    verification:verify?{sendVerificationEmail:send('verify','E-posta adresini doğrula',60),
      sendOnSignUp:true,expiresIn:3600,autoSignInAfterVerification:false}:undefined
  };
}
if(typeof module!=='undefined')module.exports=setupMail;
