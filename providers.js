// İstekler yalnız açık asistan penceresinden başlatılır. Uzak HTML veya kod yürütülmez.
const assistantServices={
  local:['Yerel kurallar','',''],
  ollama:['Ollama','http://localhost:11434/v1/chat/completions','llama3.2'],
  router:['OpenRouter','https://openrouter.ai/api/v1/chat/completions',''],
  openai:['OpenAI','https://api.openai.com/v1/chat/completions',''],
  gemini:['Gemini','https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',''],
  compatible:['OpenAI uyumlu sunucu','','']
};
function assistantUrl(provider,input,image){
  if(image&&provider!=='router')throw Error('Görsel için OpenRouter seç.');
  if(image)return 'https://openrouter.ai/api/v1/images';
  if(provider!=='compatible')return assistantServices[provider][1];
  let u;
  try{u=new URL(input);}catch{throw Error('Tam sohbet uç noktasını yaz.');}
  if(u.username||u.password||u.search||u.hash||u.protocol!=='https:'&&
    !(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))throw Error('HTTPS veya yerel sunucu adresi gerekli.');
  return u.href;
}
class UnusableCopy extends Error {}
function assistantResult(raw,instructions=''){
  let data;
  try{
    if(typeof raw!=='string'||raw.length>16384)throw Error();
    // Küçük modeller bazen nesneden önce tek satırlık bir JSON etiketi yazar.
    const payload=raw.trim().replace(/^[\p{L}\p{M} -]{0,60}json\s*:\s*/iu,'');
    data=JSON.parse(payload.replace(/^```(?:json)?\s*|\s*```$/g,''));}
  catch{throw Error('Model geçerli bir JSON yanıtı vermedi.');}
  const result={};
  for(const [key,max] of Object.entries({title:120,description:480,cta:64,seoTitle:65,seoDescription:160})){
    const s=data?.[key];
    if(typeof s!=='string'||!s.trim()||/[<>\u0000-\u001f]/.test(s)||/(https?:|javascript:|data:)/i.test(s))continue;
    const clean=s.trim();
    if(
      /(?:^|[.!?]\s+)(?:üzgünüm|özür dilerim|bir yapay zek[âa] olarak|as an ai|i(?:['’]m| am) sorry)(?:[,.!…:]|\s|$)/iu.test(clean)||
      /(?:^|\s)(?:kısa |bir )?(?:arama |seo |kapak )(?:başlığı|metni|açıklaması)(?: ve açıklama)?(?: öner| yaz| hazırla)?[.!]?$/iu.test(clean)||
      (instructions.trim().length>=30&&clean===instructions.trim())
    )throw new UnusableCopy('Model yayın metni yerine sohbet yanıtı verdi. Yerel modu deneyebilirsin.');
    const part=clean.slice(0,max).replace(/[\uD800-\uDBFF]$/,'');
    result[key]=clean.length>part.length&&/\S$/u.test(part)&&/^\S/u.test(clean.slice(part.length))?
      part.replace(/\s+\S+$/u,'').trimEnd():part.trimEnd();
  }
  if(typeof data?.color==='string'&&validColor(data.color))result.color=data.color;
  if(Number.isInteger(data?.symbol)&&data.symbol>=0&&data.symbol<12)result.symbol=data.symbol;
  if(!Object.keys(result).length)throw Error('Yanıtta uygulanabilecek güvenli alan bulunamadı.');
  return result;
}
const briefUsageKey='forma.assistant.usage.v1';
function briefBudget(limit){
  const day=new Date().toISOString().slice(0,10);
  let entry;
  try{entry=JSON.parse(localStorage.getItem(briefUsageKey)||'null');}
  catch{throw Error('Günlük bütçe okunamadı. İstek gönderilmedi.');}
  const used=entry?.day===day?entry.used:0;
  if(!Number.isSafeInteger(used)||used<0)throw Error('Günlük bütçe geçersiz. İstek gönderilmedi.');
  if(!Number.isSafeInteger(limit)||limit<1)throw Error('Günlük token sınırı pozitif tam sayı olmalı.');
  return {day,used,remaining:Math.max(0,limit-used)};
}
async function reserveBrief(amount,limit,signal){
  const reserve=()=>{
    signal.throwIfAborted();
    const {day,used,remaining}=briefBudget(limit);
    if(amount>remaining)throw Error('Günlük token sınırı aşılıyor. İstek gönderilmedi.');
    try{localStorage.setItem(briefUsageKey,JSON.stringify({day,used:used+amount}));}
    catch{throw Error('Bütçe kaydedilemedi. İstek gönderilmedi.');}
  };
  if(navigator.locks?.request)await navigator.locks.request('forma-assistant-budget',reserve);
  else reserve();
}
function assistantPanel(){
  const panel=el('details','','assistant-settings');
  panel.append(el('summary','Model ve kullanım sınırları'));
  const localHint='Yerel mod · İnternet veya API anahtarı gerekmez. Tarif kayıt dosyasına eklenmez.';
  const shared=teamEnabled&&teamAssistantSettings;
  if(teamEnabled&&!shared){
    panel.append(el('p','Yerel kurallar etkin. Ortak asistan için Ekip alanını açıp yenile veya yöneticine başvur.'));
    return {panel,hint:()=>localHint,run:async()=>null,outputLanguage:()=>null,cancel(){}};
  }
  if(shared){
    panel.open=true;
    panel.firstChild.textContent='Ekip asistanı ve yerel kurallar';
  }
  const cache=new Map();
  let pending;
  const cancel=()=>{pending?.abort();pending=null;};
  const provider=select('Sağlayıcı','local',shared?{local:'Yerel kurallar',shared:'Ekip · '+assistantServices[shared.provider][0]}:Object.fromEntries(Object.entries(assistantServices).map(([id,[name]])=>[id,name])),()=>reset());
  const box=el('div'),mode=select('Model işlemi','write',{write:'Kapak metni ve SEO',translate:'Kapak metnini çevir',seo:'SEO metinleri',symbol:'Ekonomik logo önerisi',logo:'Logo görseli üret',cover:'Kapak görseli üret'},()=>adapt());
  const model=field('Model kimliği','',()=>{}),address=field('Sohbet uç noktası','',()=>{},'url');
  const secret=field('API anahtarı','',()=>{},'password'),lang=field('Hedef dil','İngilizce',()=>{});
  const amount=field('Yanıt token sınırı',240,()=>{},'number'),daily=field('Günlük token sınırı',5000,()=>{},'number');
  const price=field('Tahmini görsel bedeli (USD)','',()=>{},'number');
  const control=node=>node.querySelector('input,select'),value=node=>control(node).value.trim();
  const suggestions=el('datalist');suggestions.id='cover-languages';
  for(const [code,name] of Object.entries(coverLanguages))suggestions.append(new Option(code,name));
  control(lang).setAttribute('list',suggestions.id);
  control(secret).autocomplete='off';control(secret).spellcheck=false;
  control(price).step='0.001';control(price).min='0';
  const notice=el('p'),usage=el('p');usage.setAttribute('role','status');
  const lookup=button('OpenRouter fiyatını kontrol et',async()=>{
    const name=value(model);
    if(!/^[a-z0-9_-]+\/[a-z0-9][a-z0-9_.:-]*$/i.test(name)){
      usage.textContent='Model kimliğini sağlayıcı/model biçiminde yaz.';return;
    }
    lookup.disabled=true;
    try{
      const res=await fetch('https://openrouter.ai/api/v1/images/models/'+name+'/endpoints',
        {credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(data.id!==name||!data.endpoints?.length)throw Error();
      const prices=data.endpoints.map(({pricing})=>{
        const unit=pricing.find(line=>line.billable==='output_image'&&line.unit==='image');
        if(!Number.isFinite(unit?.cost_usd)||unit.cost_usd<0||pricing.some(x=>x!==unit&&x.cost_usd!==0))throw Error();
        return unit.cost_usd;
      });
      if(value(model)!==name||value(provider)!=='router')return;
      control(price).value=Math.max(...prices);
      usage.textContent='Yayımlanan görsel birim fiyatı '+Math.min(...prices)+'–'+Math.max(...prices)+' USD. Yüksek tutar seçildi.';
    }catch{usage.textContent='Sabit birim fiyat alınamadı. Modelin ücretini kontrol edip tahmini tutarı yaz.';}
    finally{lookup.disabled=false;}
  },'wide');
  control(model).addEventListener('input',()=>{control(price).value='';usage.textContent='';});
  const budget=el('p','','brief-budget');
  const limitKey='forma.assistant.limits.v1';
  const validLimits=(max,limit)=>Number.isInteger(max)&&max>=64&&max<=1024&&Number.isSafeInteger(limit)&&limit>0;
  const limitMessage='Yanıt için 64–1024 token, gün için pozitif tam sayı gir.';
  try{
    const pref=JSON.parse(localStorage.getItem(limitKey)||'null');
    if(pref&&validLimits(pref.max,pref.limit)){
      control(amount).value=pref.max;
      control(daily).value=pref.limit;
    }
  }catch{/* Depolama kapalıyken yerel kurallar çalışmaya devam eder. */}
  const remember=button('Token sınırlarını bu tarayıcıda sakla',()=>{
    const max=Number(value(amount)),limit=Number(value(daily));
    if(!validLimits(max,limit)){usage.textContent=limitMessage;return;}
    try{
      localStorage.setItem(limitKey,JSON.stringify({max,limit}));
      usage.textContent='Sınırlar kaydedildi. Bugün ayrılan pay değişmedi.';
    }catch{usage.textContent='Sınırlar bu tarayıcıda saklanamadı.';}
  },'wide');
  function showBudget(){
    if(value(provider)==='local'||budget.hidden)return;
    if(shared){
      budget.textContent='Ekipte kalan · '+Math.max(0,shared.limit-shared.tokens)+' token (tahmini)'+
        (shared.images?' · '+Math.max(0,shared.images-shared.usedImages)+' görsel':'');
      return;
    }
    try{
      const {used,remaining}=briefBudget(Number(value(daily)));
      budget.textContent='Bugün ayrılan '+used+' · Kalan '+remaining+' token (tahmini)';
    }catch(error){budget.textContent=error.message;}
  }
  function hint(){
    const id=value(provider);
    if(id==='local')return localHint;
    if(shared)return 'Ekip hesabı · Kendi anahtarın gerekmez. Yalnız onayladığın metin sağlayıcıya iletilir.';
    const service=assistantServices[id][0];
    return service+' · '+(id==='ollama'?'Tarif onayından sonra bu cihazdaki Ollama sunucusuna gider.':
      'Onay verirsen tarifin seçtiğin sunucuya gönderilir. Gönderilecek metni ve adresi kontrol et.');
  }
  control(daily).addEventListener('input',showBudget);
  panel.addEventListener('toggle',showBudget);
  if(shared)box.append(mode,lang,suggestions,budget,notice,usage);
  else box.append(mode,model,address,secret,lang,suggestions,amount,daily,budget,remember,lookup,price,notice,usage);
  panel.append(provider,box);
  function adapt(){
    const image=['logo','cover'].includes(value(mode));
    lang.hidden=value(mode)!=='translate';
    if(shared){
      showBudget();
      notice.textContent='Ekip modeli · '+(image?shared.imageModel:shared.model)+' · Kullanım ekip hesabından karşılanır.';
      return;
    }
    remember.hidden=budget.hidden=amount.hidden=daily.hidden=image;showBudget();price.hidden=lookup.hidden=!image;
    notice.textContent=image?'Ücretli olabilir. Sağlayıcının model sayfasındaki tek görsel tahminini gir. Token sınırı görsel ücretini kapsamaz.':
      'Anahtar yalnız bu pencerede tutulur. Tarife kişisel veri yazma. Bütçe bu tarayıcıda UTC gününe göre tahmini olarak izlenir.';
  }
  function reset(){
    cancel();cache.clear();
    const id=value(provider);
    box.hidden=id==='local';address.hidden=id!=='compatible';secret.hidden=id==='ollama';
    control(model).value=shared?shared.model:assistantServices[id][2];control(secret).value='';
    control(mode).value='write';control(price).value='';
    for(const option of control(mode).options)if(['logo','cover'].includes(option.value))option.disabled=shared?!shared.images:id!=='router';
    adapt();usage.textContent='';
  }
  reset();
  for(const node of [address,secret])control(node).addEventListener('input',()=>{
    if(node===address)control(secret).value='';
    cache.clear();
  });
  async function run(text,page,{fields={},protectLogo,protectCover}){
    const id=value(provider);
    if(id==='local')return null;
    const task=value(mode),image=['logo','cover'].includes(task);
    if(protectLogo&&['logo','symbol'].includes(task))
      throw Error('Logo korumalı. İstek gönderilmedi. Başka bir model işlemi seç.');
    if(protectCover&&['cover','write','translate'].includes(task))
      throw Error('Kapak korumalı. İstek gönderilmedi. Başka bir model işlemi seç.');
    const targets={write:['title','description','cta','seoTitle','seoDescription'],seo:['seoTitle','seoDescription'],translate:['title','description','cta'],symbol:['symbol','color']};
    const allowed=targets[task]?.filter(key=>!fields[key]);
    if(allowed?.length===0){
      usage.textContent='Tüm metinler hazır. Modele istek gönderilmedi.';
      return null;
    }
    const endpoint=shared?new URL('/team/assistant',location.origin).href:assistantUrl(id,value(address),image);
    const chosen=shared&&image?shared.imageModel:value(model),key=shared?'':value(secret);
    if(!/^[a-z0-9._:/@-]{1,150}$/i.test(chosen))throw Error('Geçerli model kimliğini gir.');
    if(!shared&&!key&&!['ollama','compatible'].includes(id))throw Error('API anahtarını gir.');
    if(task==='translate'&&!value(lang))throw Error('Hedef dili yaz.');
    const copy=(task==='translate'?allowed:['title','description','cta']).map(k=>page[k]).join('\n');
    const prompt={
      write:'Türkçe özgün kısa kapak. JSON: '+allowed?.join(',')+'. İddia veya sayı uydurma.',
      seo:'Türkçe SEO. Sadece JSON: '+allowed?.map(k=>k==='seoTitle'?'seoTitle (65)':'seoDescription (160)').join(',')+'.',
      translate:'JSON: '+allowed?.join(',')+'. Hedef dil '+value(lang)+'. Çevir.',
      symbol:'JSON: color (#rrggbb),symbol (0-11). '+markNames.slice(0,12).join(','),
      logo:'Özgün kare logo simgesi. Yazı yok. Düz zemin.',
      cover:'Yatay web sitesi kapak görseli. Yazı yok.'
    }[task]+'\n'+text+(['translate','seo'].includes(task)?'\n'+copy:'');
    const max=shared?240:Number(value(amount)),limit=shared?shared.limit:Number(value(daily));
    if(!image&&!validLimits(max,limit))throw Error(limitMessage);
    const size=utf8.encode(prompt).length;
    if(size>6000)throw Error('Metin çok uzun. Tarifi veya çevrilecek kapak metnini kısalt.');
    const estimate=size+64+max;
    const body=shared?{action:'run',task,prompt,revision:shared.revision}:image?{model:chosen,prompt,n:1,response_format:'b64_json'}:
      {model:chosen,messages:[{role:'user',content:prompt}],...(id==='openai'?{max_completion_tokens:max}:{max_tokens:max})};
    const fingerprint=endpoint+JSON.stringify(body);
    function rememberResult(result){
      if(cache.size>=5)cache.delete(cache.keys().next().value);
      cache.set(fingerprint,result);
    }
    if(cache.has(fingerprint)){
      const saved=cache.get(fingerprint);
      if(saved instanceof UnusableCopy){
        usage.textContent='Önceki yanıt uygun değildi. Tekrar istek gönderilmedi.';
        throw saved;
      }
      usage.textContent='Bu penceredeki hazır yanıt kullanıldı.';
      return saved;
    }
    if(!shared&&image&&(!value(price)||!Number.isFinite(Number(value(price)))||Number(value(price))<0))
      throw Error('Modelin görsel başına tahmini ücretini gir.');
    const remaining=image?0:shared?shared.limit-shared.tokens:briefBudget(limit).remaining;
    if(!shared&&!image&&estimate>remaining){
      showBudget();
      throw Error('Günlük token sınırı aşılıyor. İstek gönderilmedi.');
    }
    const cost=shared?'Ekip hesabı · '+assistantServices[shared.provider][0]+' · '+(image?'1 görsel':estimate+' token (tahmini)'):image?'Tahmini tutar '+value(price)+' USD. Gerçek bedel farklı olabilir.':'Günlük bütçeden ayrılacak tahmini üst pay '+estimate+' token. İstek sonrası kalan '+(remaining-estimate)+' token.';
    if(!confirm([endpoint,chosen,cost,'Gönderilecek metin',prompt,'Bu isteği gönder?'].join('\n\n')))throw Error('İstek iptal edildi.');
    cancel();
    const token=new AbortController();pending=token;
    const localServer=['localhost','127.0.0.1','[::1]'].includes(new URL(endpoint).hostname);
    const timer=setTimeout(()=>token.abort(),image?150000:localServer?120000:45000);
    try{
      if(!shared&&!image){await reserveBrief(estimate,limit,token.signal);showBudget();}
      const headers={'Content-Type':'application/json'};
      if(key)headers.Authorization='Bearer '+key;
      if(shared)Object.assign(headers,teamSpace?{'X-Forma-Space':teamSpace}:{Authorization:'Bearer '+teamKey});
      const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(body),signal:token.signal,
        credentials:shared?'same-origin':'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});
      if(shared&&!response.ok)throw Error((await response.json()).error||'Ekip asistanı kullanılamıyor.');
      if(!response.ok)throw Error('Sağlayıcı isteği reddetti ('+response.status+').');
      const data=await response.json();
      if(shared&&data.assistant?.revision===shared.revision){
        Object.assign(shared,data.assistant);
        showBudget();
      }
      let out;
      if(image){
        const encoded=data.data?.[0]?.b64_json;
        if(typeof encoded!=='string'||encoded.length>16000000||!/^([a-z0-9+/]+={0,2})$/i.test(encoded))throw Error('Geçerli görsel alınamadı.');
        const blob=new Blob([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],{type:'image/png'});
        const bitmap=await createImageBitmap(blob);
        try{out={[task]:scaledPhoto(bitmap,task==='cover'?1800:512)};}finally{bitmap.close();}
      }else{
        const result=assistantResult(data.choices?.[0]?.message?.content,text);
        out=Object.fromEntries(Object.entries(result).filter(([k])=>allowed.includes(k)));
        if(!Object.keys(out).length)throw Error('Model seçilen işleme uygun yanıt vermedi.');
      }
      if(token.signal.aborted)throw Error('İstek iptal edildi.');
      rememberResult(out);
      usage.textContent=Number.isInteger(data.usage?.total_tokens)?'Sağlayıcı ölçümü · '+data.usage.total_tokens+' token':'Yanıt alındı.';
      return out;
    }catch(error){
      if(token.signal.aborted)throw Error('İstek durduruldu veya zaman aşımına uğradı.');
      if(error instanceof UnusableCopy){
        usage.textContent='Yanıt kullanılamadı. Yeni bir öneri için tarifi veya modeli değiştir.';
        rememberResult(error);
      }
      if(error instanceof TypeError||error instanceof SyntaxError)throw Error('Bağlantı veya yanıt biçimi kontrol edilemedi. Sunucu ve CORS ayarlarını incele.');
      throw error;
    }finally{clearTimeout(timer);if(pending===token)pending=null;}
  }
  function outputLanguage(response,fields){
    if(value(provider)==='local')return;
    if(value(mode)==='write')return {language:'tr',keys:coverKeys.filter(k=>response?.[k])};
    if(value(mode)!=='translate')return;
    const target=briefText(value(lang)).replace(/^([a-z]{2})[-_][a-z]{2}$/,'$1');
    const language=Object.keys(coverLanguages).find(code=>code===target||briefText(coverLanguages[code])===target);
    if(language)return {language,keys:coverKeys.filter(k=>response?.[k]||fields[k])};
  }
  return {panel,run,cancel,hint,outputLanguage};
}
