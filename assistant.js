// Tarif metni hiçbir zaman proje kaydına veya yayın dosyasına kopyalanmaz.
const sectorTerms=[
  /etkinlik|festival|organizasyon|konser/,/restoran|lokanta|kafe|kahve|bistro|mutfak|pastane/,
  /saas|yazilim|uygulama|giri[sş]im/,/portfolyo|portfoy|kisisel/,/dergi|blog|gazete/,/kurumsal|sirket/,
  /egitim|okul|kurs|ders/,/magaza|e[ -]?ticaret|butik|satis|alisveris/,/konaklama|otel|pansiyon|bungalov/,
  /emlak|gayrimenkul|konut/,/kuafor|berber|guzellik/,/fitness|spor|yoga|pilates/,/bilim|astronomi|kulup/,
  /mimari|mimar|ic mekan/,/sanat|sergi|ressam/,/fotograf|cekimi|dugun|studyo cekim/,
  /klinik|saglik|doktor|dis hekim|fizyo/,/avukat|hukuk/,/otomotiv|araba|oto servis/,
  /insaat|muteahhit/,/turizm|seyahat|gezi/,/dernek|vakif|topluluk/,/oyun|game/,/ajans|reklam/
];
const briefText=text=>text.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
// Etiketli metnin içindeki renk, sektör ve bölüm adları komut değildir.
const briefLabels={title:'Ana başlık',description:'Açıklama',cta:'Düğme',seoTitle:'SEO başlığı',seoDescription:'SEO açıklaması'};
function briefInput(text){
  const fields={};
  const commands=text.replace(/(^|[^\p{L}\p{N}_])((?:(?:seo|arama)[ \t]+)?(?:başl[ıi](?:k|ğ[ıi])|aç[ıi]klama(?:s[ıi])?)|düğme(?: metn[iİ])?|buton(?: metn[iİ])?)[ \t]*[:=]([^\n;]*)/giu,(_,before,label,copy)=>{
    const key=briefText(label);
    const search=/^(seo|arama)\s/.test(key);
    const field=/basli/.test(key)?(search?'seoTitle':'title'):/aciklama/.test(key)?(search?'seoDescription':'description'):'cta';
    if(copy.trim())fields[field]=copy.trim();
    return before+';';
  });
  return {fields,commands:briefText(commands),instructions:commands.trim()};
}
function detectSector(text){
  const {commands:t}=briefInput(text);
  return [16,15,8,9,17,13,22,23,10,11,18,19,1,20,6,7,2,4,12,14,21,0,3,5].find(i=>sectorTerms[i].test(t));
}
function assistantBase(sector,index){
  if(sector===15)return photoProject(['negative','still','kitchen'][index]);
  if(sector===1)return diningProject(Object.keys(diningStarters)[index]);
  if(sector===8)return stayProject(Object.keys(stayStarters)[index]);
  if(sector===16)return clinicProject(Object.keys(clinicStarters)[index]);
  return industryProject(briefs[sector][0],index);
}
const briefBlocks={prices:/fiyat|paketler|tarife/,faq:/sik sorulan|sss\b|faq/,portfolio:/galeri|portfolyo/,team:/ekibim|ekip bolumu/,newsletter:/bulten/,timeline:/zaman cizelgesi/,features:/hizmetler/,quotes:/musteri yorum/,story:/hakkimizda|hakkimda/};
function briefPlan(text){
  const {commands:t,fields,instructions}=briefInput(text);
  const protectLogo=/\b(?:logo|favicon|monogram)\w*(?: ve (?:logo|favicon|monogram)\w*)?\s+(?:(?:aynen|hic|oldugu gibi) )?(?:koru|degistirme(?!k)|istemiyorum|ayni kalsin)/.test(t);
  const protectCover=/\b(?:kapagi|kapak|kapagim|kapagimi)(?: (?:metnini|fotografini|gorselini|bolumunu))?\s+(?:aynen )?(?:koru|degistirme(?!k)|ayni kalsin)/.test(t);
  const style=[['cinema',/sinematik|sinema/],['luxury',/luks|premium/],['minimal',/sade|minimal/],['press',/editoryal/],['nature',/dogal/],['brutal',/brutalist/],['business',/kurumsal/]].find(([,re])=>re.test(t));
  const color=t.match(/#[a-f0-9]{6}\b/)?.[0]||[['#f5f4ef',/siyah beyaz/],['#153f33',/yesil/],['#a23527',/kirmizi/],['#244895',/mavi/],['#de7d39',/turuncu/]].find(([,re])=>re.test(t))?.[0];
  const layout=/sinematik|siyah beyaz|koyu (arka plan|tema)/.test(t)?'Sinema':/dergi duzeni/.test(t)?'Dergi':undefined;
  const sections=Object.keys(briefBlocks).filter(k=>{
    const match=briefBlocks[k].exec(t);
    if(!match)return false;
    const tail=t.slice(match.index+match[0].length);
    return !/^\w*(?:\s+(?:bolum|paket|soru|tablo|liste)\w*)?\s+(?:ekleme(?!k)|istemiyorum|olmasin|degistirme(?!k)|koru)\b/.test(tail);
  });
  return {protectLogo,protectCover,smaller:/mobil|telefon/.test(t)&&/baslik|baslig/.test(t)&&/kucul/.test(t),wedding:/dugun|nisan cekimi|nikah/.test(t),sections,color,layout,fields,instructions,style:style?.[0],seo:/\bseo\b|arama motoru/.test(t),
    whatsapp:/whats ?app/.test(t)&&!/whats ?app\w*(?:\s+(?:numara|baglanti|buton)\w*)?\s+(?:istemiyorum|ekleme(?!k)|koru|olmasin|degistirme(?!k))/.test(t),shorten:/kisalt/.test(t),logo:/logo|favicon|monogram/.test(t)&&!protectLogo,
    font:/klasik yazi|serif font/.test(t)?'serif':/modern yazi/.test(t)?'sans':undefined};
}
function composeBrief(source,index,plan,{name,place,phone,editing=false}){
  const p=structuredClone(source),q=p.pages[index];
  const changes=[];
  if(!editing&&plan.wedding&&p.sector==='Fotoğrafçılık'){
    const k=['negative','still','kitchen'].indexOf(p.composition);
    const copy=[
      ['Bir günün ışığı.','Hazırlık telaşından son dansa, günün akışını bozmadan fotoğraflıyorum.'],
      ['İki kişilik bir hikâye','Bir kıyı yürüyüşü, ilk bakış ve nikâhtan hemen önce alınan derin bir nefes.'],
      ['Bize kalan kareler','Düğün gününüzü küçük ayrıntılardan başlayarak bir fotoğraf defterinde topluyorum.']
    ][Math.max(0,k)];
    Object.assign(q,{title:copy[0],description:copy[1],tag:'Düğün fotoğrafçılığı',cta:'Çekimleri incele',image:'',mobileImage:'',alt:''});
    p.art=['vows','rings','petals'][k]||'vows';
    p.layout=['Sinema','Katalog','Stüdyo'][k]||'Sinema';
    const gallery={kind:'portfolio',title:'Düğün hikâyeleri',placement:k===1?'pair':'trio',rows:[
      row(['01','Hazırlık','Bir masaya bırakılan yüzükler ve pencere önünde son hazırlıklar.']),
      row(['02','Nikâh','İmzalar atılırken salondaki yüzler ve ilk kutlama.']),
      row(['03','Akşam','Gün batımında kısa bir yürüyüş ve ardından ilk dans.'])
    ]};
    gallery.rows.forEach((item,i)=>item.illustration=['rings','petals','vows'][i]);
    const studio={kind:'story',title:'Çekim öncesi',rows:[row(['Tanışma','Birlikte planlayalım','Tarihi, mekânı ve sizin için önemli anları konuşarak çekim akışını belirleyelim.'])]};
    q.blocks=[q.blocks[0],...(k===1?[studio,gallery]:[gallery,studio]),q.blocks.at(-1)];
    changes.push('Düğün hikâyeleri');
  }
  if(name&&name!==p.brand){p.brand=name;changes.push('Marka adı');}
  const keepCover=editing&&plan.protectCover;
  if(!keepCover&&place&&q.tag!==place){q.tag=place;changes.push('Üst bilgi');}
  const patch={};
  for(const [key,value] of Object.entries({font:plan.font,color:plan.color,layout:keepCover||(!editing&&plan.wedding&&p.sector==='Fotoğrafçılık')?undefined:plan.layout,aesthetic:plan.style}))
    if(value&&p[key]!==value)patch[key]=value;
  if(patch.layout)patch.composition='standard';
  const unlocked=generatedStyle(p,patch);
  Object.assign(p,unlocked);
  if(Object.keys(unlocked).length)changes.push('Görünüm');
  function applyCopy(key,value){
    if(value&&value!==q[key]){
      q[key]=value;
      changes.push(briefLabels[key]);
    }
  }
  if(!keepCover)for(const key of ['title','description','cta'])applyCopy(key,plan.fields[key]);
  if(!keepCover&&plan.smaller){
    const intro=q.blocks.find(b=>b.kind==='intro');
    if(intro&&!intro.locked){
      intro.copyStyle??={};
      const phone=intro.copyStyle.phone??={};
      phone.title=Math.max(12,(phone.title||intro.copyStyle.base?.title||40)-6);
      changes.push('Mobil başlık boyutu');
    }
  }
  if(!keepCover&&plan.shorten&&!plan.fields.description){
    const short=q.description.split(/(?<=[.!?])\s/)[0].split(' ').slice(0,14).join(' ');
    if(short!==q.description){q.description=short;changes.push('Kısa açıklama');}
  }
  if(plan.whatsapp){
    if(!whatsAppNumber(phone))throw Error('WhatsApp için ülke koduyla telefon numaranı yaz.');
    if(phone.trim()!==p.whatsapp){
      p.whatsapp=phone.trim();
      changes.push('WhatsApp bağlantısı');
    }
  }
  for(const k of plan.sections){
    if(!Object.hasOwn(briefBlocks,k)||q.blocks.some(b=>b.kind===k))continue;
    const item=block(k),at=q.blocks.findIndex(b=>b.kind==='contact');
    if(k==='prices'&&plan.wedding)item.rows=[row(['Teklif al','Nikâh','Tören ve aile portreleri.']),row(['Teklif al','Tam gün','Hazırlıktan akşam kutlamasına kadar çekim.'])];
    if(k==='faq')item.rows=[row(['','Nasıl bilgi alabilirim?','İletişim bölümünden bize ulaşabilirsin.'])];
    const prices=q.blocks.findIndex(b=>b.kind==='prices');
    q.blocks.splice(k==='faq'&&prices>=0?prices+1:(at<0?q.blocks.length:at),0,item);
    changes.push(kinds[k]);
  }
  const autoSEO=!editing||plan.seo;
  applyCopy('seoTitle',plan.fields.seoTitle||(autoSEO&&(p.brand+' · '+(place||p.sector)).slice(0,65)));
  applyCopy('seoDescription',plan.fields.seoDescription||(autoSEO&&q.description.slice(0,160)));
  // Aynı SEO metni yeniden istendiğinde düzenlenebilir önizleme açık kalır.
  if(plan.seo&&!changes.some(label=>label.startsWith('SEO')))changes.push('SEO önizlemesi');
  return {project:verifyProject(p),changes};
}
async function briefMark(p,symbol){
  const light=luminance(p.color)>.17;
  const d=markOptions({symbol,ink:light?'#172f30':p.color,paper:light?p.color:'#ffffff'});
  const svg=markSvg(p.brand,d,true);
  p.logo=(await markCanvas(svg,256)).toDataURL();
  p.favicon=(await markCanvas(svg,64)).toDataURL();
  p.mark=d;
}
function briefDialog(editing){
  const original=current(),pageIndex=page,provider=assistantPanel();
  const root=el('div','','brief-room'),form=el('div','','brief-form'),desk=el('div','','brief-desk');
  const info=el('p'),result=el('div'),options=el('div','','group'),summary=el('p');
  const mode=select('İşlem',editing?'edit':'new',{new:'Yeni proje',edit:'Açık sayfayı düzenle'},v=>{
    editing=v==='edit';setMode();
  });
  const request=el('textarea'),caption=el('label','Ne yapmak istiyorsun?');
  request.addEventListener('focus',()=>{
    if(request.matches(':focus-visible'))request.scrollIntoView({block:'nearest'});
  });
  request.maxLength=1200;request.rows=5;caption.append(request);
  const sector=select('Çalışma alanı veya sektör','',{'':'Tariften bul',...Object.fromEntries(briefs.map(([v],i)=>[i,v]))},()=>{});
  const name=field('Ad soyad veya marka','',()=>{}),place=field('Şehir veya üst bilgi','',()=>{}),phone=field('WhatsApp numarası','',()=>{},'tel');
  for(const box of [name,place,phone])box.querySelector('input').maxLength=64;
  const input=box=>box.querySelector('input');
  const photo=el('input'),photoBox=el('label','Kapak fotoğrafın (isteğe bağlı)');
  photo.type='file';photo.accept=photoTypes.join(',');photoBox.append(photo);
  const status=el('p');status.setAttribute('role','status');status.id='brief-status';
  const fieldError=el('p');fieldError.id='brief-error';
  let invalid;
  function warn(control,message){
    invalid=control;
    // Hata alanla birlikte okunur. Canlı bölge yalnız işlem durumu içindir.
    fieldError.textContent=message;
    (control.closest('label')||control).after(fieldError);
    control.setAttribute('aria-invalid','true');
    control.setAttribute('aria-describedby',fieldError.id);
    control.focus();
  }
  let drafts=[],chosen=0,version=0;
  const confirm=button('',()=>{
    const draft=drafts[chosen];
    if(!draft||current()!==original||page!==pageIndex)return;
    if(!editing)return add(draft.project);
    $('dialog').close();
    change(p=>Object.assign(p,draft.project));
  },'primary wide');
  function show(i){
    chosen=i;
    const {project,changes}=drafts[i];
    const view=el('iframe');view.title='Tarif önizlemesi';view.setAttribute('sandbox','');
    view.srcdoc=render(project,editing?pageIndex:0,true,'off');
    const skip=button('Site önizlemesini geç',()=>{
      (result.querySelector('.search-preview summary')||confirm).focus();
    },'brief-skip');
    result.replaceChildren(skip,view);
    if(changes.some(name=>name.startsWith('SEO'))){
      const q=project.pages[editing?pageIndex:0];
      const card=el('section','','search-preview');
      const heading=el('div'),snippet=el('p'),edit=el('details');
      function updateSearch(){
        const meta=metadata(project,q);
        heading.textContent=meta.title;
        snippet.textContent=meta.description;
      }
      edit.append(el('summary','Arama metnini düzenle'));
      for(const [key,label,kind] of [['seoTitle','Arama başlığı','text'],['seoDescription','Arama açıklaması','area']]){
        edit.append(field(label,q[key]||'',value=>{q[key]=value;updateSearch();},kind));
      }
      updateSearch();
      card.append(el('small','Arama önizlemesi'),heading,snippet,edit);
      result.append(card);
    }
    for(const [j,b] of [...options.children].entries())b.setAttribute('aria-pressed',String(i===j));
    summary.textContent=project.sector+' · '+project.layout+' · '+changes.join(' · ');
    const review=audit(project);
    info.textContent=review.length?review.slice(0,3).join(' '):'Yayın öncesi örnek içerikleri kontrol et.';
    confirm.hidden=false;
    if(innerWidth<=760)desk.scrollIntoView({block:'start'});
  }
  function clear(){
    if(invalid){
      invalid.removeAttribute('aria-invalid');
      invalid.removeAttribute('aria-describedby');
      invalid=null;
      fieldError.remove();
    }
    provider.cancel();version++;drafts=[];result.replaceChildren();options.replaceChildren();confirm.hidden=true;
    info.textContent='';summary.textContent='';status.textContent='';
    const help=el('div','','brief-help');
    help.append(el('h3',editing?'Hangi bölüm değişsin?':'Bir fikirle başla.'),
      el('p',editing?'Başlık, açıklama, düğme, SEO başlığı veya SEO açıklaması yazıp iki nokta koy. Her metni ayrı satıra yaz. Değişiklikleri tek adımda geri alabilirsin.':'Ne yaptığını, nasıl bir görünüm istediğini ve gereken bölümleri yaz. Oluşan üç tasarımı karşılaştır.'),
      el('p',provider.hint()));
    const samples=editing?['Fiyat paketleri ve sık sorulan sorular ekle','Vurgu rengini #18644f yap, SEO hazırla','Başlık: Işığın izinde']:['Düğün fotoğrafçılığı, sinematik portfolyo ve logo','Butik otel, sade tasarım ve fiyat paketleri','Restoran, yeşil vurgu ve bülten'];
    for(const text of samples)help.append(button(text,()=>{request.value=text;clear();request.focus();},'wide'));
    result.append(help);
  }
  function setMode(){
    sector.hidden=editing;input(name).value=editing?original.brand:'';
    request.value='';input(place).value='';input(phone).value=editing?original.whatsapp||'':'';
    request.placeholder=editing?'Başlık: Bir yaz akşamı\nDüğme: Masanı seç\nFiyatların altına sık sorulan sorular ekle':'Örneğin İzmir’de bir mimarlık ofisi için sade bir portfolyo…';
    confirm.textContent=editing?'Değişiklikleri uygula':'Bu tasarımla proje oluştur';clear();
  }
  async function prepare(){
    clear();
    const token=version;
    const text=request.value.trim(),label=input(name).value.trim(),city=input(place).value.trim();
    const selected=sector.querySelector('select').value;
    const n=selected===''?detectSector(text):Number(selected);
    if(!text)return warn(request,'İstediğin değişikliği veya siteyi anlat.');
    if(!label)return warn(input(name),'Markanın adı ne?');
    if(!editing&&n===undefined)return warn(sector.querySelector('select'),'Hangi sektör için tasarlayalım?');
    run.disabled=true;
    try{
      const plan=briefPlan(text),next=[];
      if(plan.whatsapp&&!whatsAppNumber(input(phone).value))
        return warn(input(phone),'WhatsApp için ülke koduyla telefon numaranı yaz.');
      status.textContent='Önizleme hazırlanıyor…';
      let cover;
      if(photo.files[0]&&editing&&plan.protectCover)throw Error('Kapak korumalı. Fotoğrafı kaldır veya koruma isteğini değiştir.');
      if(photo.files[0]){
        try{cover=await compressPhoto(photo.files[0],1800);}
        catch{throw Error('Kapak okunamadı. En fazla 12 MB boyutunda bir görsel seç.');}
      }
      const source=editing?original:assistantBase(n,0);
      const response=await provider.run(plan.instructions,source.pages[editing?pageIndex:0],{fields:plan.fields,protectLogo:plan.protectLogo,protectCover:editing&&plan.protectCover});
      if(token!==version||!root.isConnected)return;
      const speech=provider.outputLanguage(response,plan.fields);
      if(response?.color)plan.color=response.color;
      if(response?.cover)cover=response.cover;
      for(let i=0;i<(editing?1:3);i++){
        const draft=composeBrief(editing?original:assistantBase(n,i),editing?pageIndex:0,plan,
          {name:label,place:city,phone:input(phone).value.trim(),editing});
        if(cover){
          Object.assign(draft.project.pages[editing?pageIndex:0],{image:cover,mobileImage:'',alt:''});
          draft.changes.push('Kapak fotoğrafı');
        }
        if(response){
          const q=draft.project.pages[editing?pageIndex:0];
          for(const key of ['title','description','cta','seoTitle','seoDescription']){
            if(response[key]&&!plan.fields[key]&&response[key]!==q[key]){
              q[key]=response[key];
              if(!draft.changes.includes(briefLabels[key]))draft.changes.push(briefLabels[key]);
            }
          }
        }
        if(speech){
          const {language}=speech;
          const q=draft.project.pages[editing?pageIndex:0];
          const keys=speech.keys.filter(k=>coverLanguage(q.copyLanguages?.[k])!==language);
          for(const k of keys)setCoverLanguage(q,k,language);
          if(keys.length)draft.changes.push('Metin dili · '+coverLanguages[language]);
        }
        if(response?.logo){
          draft.project.logo=draft.project.favicon=response.logo;
          delete draft.project.mark;
          draft.changes.push('Logo görseli ve favicon');
        }else if(plan.logo||response?.symbol!==undefined){
          await briefMark(draft.project,response?.symbol??(editing?0:[0,2,9][i]));
          draft.changes.push('Logo ve favicon');
        }
        if(version!==token||!root.isConnected)return;
        next.push(draft);
      }
      if(!next[0].changes.length)throw Error('Uygulanabilir değişiklik bulunamadı. Örneklerden birini seç veya tasarım kilitlerini kontrol et.');
      drafts=next;
      if(!editing)next.forEach((draft,i)=>options.append(button('Tasarım '+(i+1),()=>show(i))));
      status.textContent=editing?'Yalnızca listelenen değişiklikler uygulanır.':'Örnek içerikleri yayınlamadan önce doğrula.';
      show(0);
    }catch(error){if(token===version){status.textContent=error.message;confirm.hidden=true;}}
    finally{run.disabled=false;}
  }
  const run=button('Önizle',prepare,'wide primary');
  form.append(mode,caption,name,sector,place,phone,photoBox,provider.panel,run,status);
  form.addEventListener('input',clear);
  desk.append(options,result,summary,info,confirm);
  root.append(form,desk);
  setMode();
  $('dialog').addEventListener('close',()=>{
    version++;provider.cancel();
    provider.panel.replaceChildren();
    root.remove();
  },{once:true});
  showDialog('Forma Asistan',root);
}
