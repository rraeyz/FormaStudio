// Tarif metni hiçbir zaman proje kaydına veya yayın dosyasına kopyalanmaz.
const sectorTerms=[
  /etkinlik|festival|organizasyon|konser/,/restoran|lokanta|kafe|kahve|bistro|mutfak|pastane/,
  /saas|yazilim|uygulama|giri[sş]im/,/portfolyo|portfoy|kisisel/,/dergi|blog|gazete/,/kurumsal|sirket/,
  /egitim|okul|kurs|ders/,/magaza|e[ -]?ticaret|buti[kg]|satis|alisveris/,/konaklama|otel|pansiyon|bungalov/,
  /emlak|gayrimenkul|konut/,/kuafor|berber|guzellik/,/fitness|spor|yoga|pilates/,/bilim|astronomi|kulup/,
  /mimari|mimar|ic mekan/,/sanat|sergi|ressam/,/fotograf|cekimi|dugun|studyo cekim/,
  /klinik|saglik|doktor|dis hekim|fizyo/,/avukat|hukuk/,/otomotiv|araba|oto servis/,
  /insaat|muteahhit/,/turizm|seyahat|gezi/,/dernek|vakif|topluluk/,/oyun|game/,/ajans|reklam/
];
const briefText=text=>text.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
// Etiketli metnin içindeki renk, sektör ve bölüm adları komut değildir.
const briefLabels={title:'Ana başlık',description:'Açıklama',cta:'Düğme',seoTitle:'SEO başlığı',seoDescription:'SEO açıklaması'};
// Etiketli ticari veriler yerelde kalır. Eksik satırda listenin tamamını
// bekletiriz, böylece kayıp bir ürün ya da yanlış bir tutar sessizce yayımlanmaz.
const briefLists={
  shop:'Ürünler',menu:'Menü',prices:'Fiyatlar',features:'Hizmetler',team:'Ekip',rooms:'Odalar'
};
const briefContacts={contact:'E-posta',phone:'Telefon',address:'Adres',hours:'Çalışma saatleri',whatsapp:'WhatsApp'};
function briefAmount(raw){
  let value=raw.trim().replace(/^(?:₺|TL)\s*/i,'').replace(/\s*(?:₺|TL|TRY|lira)$/i,'');
  if(/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(value))value=value.replaceAll('.','');
  const cents=priceInKurus(value);
  if(!cents)throw Error('Fiyatı 1250 TL veya 1250,50 TL biçiminde yaz. Binlik ayırıcı kullanma.');
  return Math.floor(cents/100)+(cents%100?','+String(cents%100).padStart(2,'0'):'')+' ₺';
}
function briefItem(text,kind){
  const [first,...extras]=text.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,'').split('|').map(s=>s.trim());
  const item={};
  let name=first;
  if(kind==='team'){
    const [person,...role]=first.split(/\s+[-–—]\s+|:\s*/);
    name=person;
    if(role.length)item.tag=role.join(' · ');
  }else{
    const price=first.match(/(?:\s+|\s*[:=–—-]\s*)((?:₺\s*)?\d[\d.,]*\s*(?:₺|TL|TRY|lira)?)$/i);
    if(/\d\s*[-–—]\s*\d+[\d.,]*\s*(?:₺|TL|TRY|lira)$/i.test(first)||/\s-\d/.test(first))
      throw Error('Aralık veya negatif fiyat yerine tek bir TL tutarı yaz.');
    if(price&&(/[:=₺]|\s[-–—]\s|[.,]\d|(?:TL|TRY|lira)$/i.test(price[0]))){
      name=first.slice(0,price.index).trim();
      item.tag=briefAmount(price[1]);
    }else if(/[₺$€]|\d\s*(?:tl|try|lira|usd|eur)\b|[:=]\s*\d/i.test(first)){
      throw Error('Fiyatı kontrol et. Yalnız tek bir TL tutarı kullan.');
    }
  }
  if(kind!=='team'&&(/\d\s*(?:TL|lira|TRY)\b/i.test(name)||/\d[.,]\d+\s*[-–—]?$/.test(name)&&item.tag))
    throw Error('Her ürün için tek bir fiyat yaz.');
  if(!name||name.length>100||!/[\p{L}\p{N}]/u.test(name)||/[₺$€]/.test(name))throw Error('Her satıra bir ad yaz.');
  item.title=name;
  for(const part of extras){
    const pair=part.match(/^([^:=]+)[:=]\s*(.*)$/);
    const key=pair&&briefText(pair[1].trim());
    const value=pair?pair[2].trim():part;
    const field=({sku:'sku',kod:'sku',stok:'stock',kategori:'category',aciklama:'body',gorev:'tag',fiyat:'tag'})[key]||
      (!pair&&kind!=='team'&&!item.tag&&/^(?:₺\s*)?\d[\d.,]*\s*(?:TL|₺|TRY|lira)?$/i.test(part)?'tag':!pair?'body':'');
    if(key==='gorev'&&kind!=='team'||key==='fiyat'&&kind==='team')throw Error('Görev yalnız ekipte, fiyat yalnız ürün veya hizmette kullanılabilir.');
    if(!value||!['sku','stock','category','body','tag'].includes(field)||Object.hasOwn(item,field))throw Error('Boş, bilinmeyen veya tekrarlanan ürün ayrıntısı.');
    if(['stock','category','sku'].includes(field)&&kind!=='shop')throw Error('Stok, kod ve kategori için Ürün etiketini kullan.');
    if(field==='stock'&&!/^\d{1,7}$/.test(value))throw Error('Stok 0 ile 9999999 arasında tam sayı olmalı.');
    if(field==='sku'&&!skuPattern.test(value))throw Error('Ürün kodunda Latin harfleri, rakam, tire veya alt çizgi kullan.');
    item[field]=field==='tag'&&kind!=='team'?briefAmount(value):value;
  }
  return item;
}
function briefDetails(text){
  const lists={},details={},rest=[];
  let pending='',error='';
  // Sonda fiyat listesi olan cümleyi ayır, başlık ve açıklama metnine dokunma.
  const lines=text.split('\n').map(line=>line.includes(':')?line:
    line.replace(/([.!?]) +(?=[^.!?;:]{1,60}\d\s*(?:TL|₺|lira|TRY)(?:[,.;! ]|$))/gi,'$1\n')
  ).join('\n').replace(/([.!?])\s+(?=(?:ürünler(?:im)?|menü|fiyatlar|hizmetler|ekip|odalar|adres|telefon|e-posta|çalışma saatleri)\s*:)/giu,'$1\n');
  for(const [i,raw] of lines.split(/[;\n]/).entries()){
    const line=raw.trim();
    if(!line){pending='';continue;}
    const pair=line.match(/^([^:=]{1,30})\s*[:=]\s*(.*)$/);
    const key=pair?briefText(pair[1].trim()):'';
    const contact=({telefon:'phone',tel:'phone',adres:'address',eposta:'contact','e-posta':'contact',email:'contact',
      'calisma saatleri':'hours','acilis saatleri':'hours',whatsapp:'whatsapp','whatsapp numarasi':'whatsapp'})[key];
    const list=({urun:'shop',urunler:'shop',urunlerim:'shop',menu:'menu',menum:'menu',fiyat:'prices',fiyatlar:'prices',
      paket:'prices',paketler:'prices',hizmet:'features',hizmetler:'features',ekip:'team',ekibimiz:'team',oda:'rooms',odalar:'rooms'})[key];
    try{
      if(typeof contact==='string'){
        pending='';
        const v=pair[2].trim();
        if(!v||details[contact])throw Error('İletişim alanını bir kez ve dolu yaz.');
        if(contact==='contact'&&!validEmail(v))throw Error('E-posta adresini kontrol et.');
        if(contact==='phone'&&(!/^\+?[\d ()-]{6,25}$/.test(v)||v.replace(/\D/g,'').length<6))throw Error('Telefon numarasını kontrol et.');
        if(contact==='whatsapp'&&!whatsAppNumber(v))throw Error('WhatsApp numarasını ülke koduyla yaz.');
        details[contact]=v;
        continue;
      }
      const priced=/(?:\d\s*(?:TL|₺|TRY|lira)|₺\s*\d[\d.,]*)[.!]?$/i.test(line);
      const descriptive=/\b(?:butce\w*|kargo\w*|indirim\w*|toplam|istiyorum|olsun|tutar\w*|en fazla|en az|masraf\w*|maliyet\w*|teslimat\w*)\b|[.!?]\s/.test(briefText(line));
      const namedPrice=pair&&pending&&/^\d[\d.,]*\s*(?:TL|₺|TRY|lira)$/i.test(pair[2])&&
        !/^(marka|ad soyad|sehir|konum|baslik|aciklama|dugme|buton|seo.*)$/.test(key);
      const obvious=priced&&(!pair||namedPrice)&&!descriptive;
      const continuation=pending&&(/^(?:[-•*]|\d+[.)])\s+/.test(line)||obvious);
      const kind=typeof list==='string'?list:continuation?pending:obvious?'auto':'';
      if(!kind){pending='';rest.push(raw);continue;}
      pending=kind;
      const value=(typeof list==='string'?pair[2]:line).trim().replace(/[.!]$/,'');
      const items=lists[kind]??=[];
      if(!value)continue;
      const parts=value.includes('|')?[value]:value.split(/,\s+|,(?=\p{L})|(?<=₺|TL|lira|TRY)\s+ve\s+/iu);
      for(const part of parts){
        const item=briefItem(part,kind);
        if(items.some(r=>briefText(r.title)===briefText(item.title)||r.sku&&r.sku===item.sku))throw Error('Aynı ad veya kod iki kez yazıldı.');
        items.push(item);
      }
    }catch(e){error||=i+1+'. satır · '+e.message;}
  }
  if(Object.values(lists).some(rows=>!rows.length))error||='Liste başlığının altına ürünleri yaz.';
  return {details,lists,error,clean:rest.join('\n')};
}
// Yalnız açıkça adlandırılmış ifadeleri alanlara ayır. Marka ve iletişim
// bilgileri bu aşamadan sonra sektör seçimine ve model talimatına girmez.
function briefSentences(text){
  const labels={
    'markam':'Marka','markamin adi':'Marka','isletmemin adi':'Marka','adim':'Ad soyad',
    'sehrim':'Şehir','adresim':'Adres','telefonum':'Telefon','telefon numaram':'Telefon',
    'e-postam':'E-posta','epostam':'E-posta','e-posta adresim':'E-posta','mail adresim':'E-posta',
    'whatsapp numaram':'WhatsApp','calisma saatlerim':'Çalışma saatleri','calisma saatlerimiz':'Çalışma saatleri',
    'urunlerim':'Ürünler','menumde':'Menü','menumuzde':'Menü','ekibim':'Ekip','hizmetlerim':'Hizmetler'
  };
  return text.split(/[;\n]/).map(line=>{
    if(/^(?:(?:seo|arama) )?(?:başl|açıklama|düğme|buton)/iu.test(line.trim()))return line;
    const parts=line.split(/(?<=[.!?])\s+|,\s+(?=(?:markam|adım|şehrim|adresim|telefonum|e-postam|whatsapp numaram|ürünlerim|menümde|ekibim)\s)/iu);
    if(parts.length>1&&/^[^:]{1,30}:(?!\d)/.test(line)&&!/^(marka|şehir|konum|ad soyad)\s*:/iu.test(line.trim()))return line;
    const parsed=parts.map(part=>{
      const clean=part.trim().replace(/[.!?]$/,'');
      if(!clean)return;
      const name=briefText(clean);
      for(const [key,label] of Object.entries(labels)){
        if(!name.startsWith(key))continue;
        const match=clean.slice(key.length).match(/^(?:\s*[:=]\s*|\s+)(.+)$/u);
        if(!match)continue;
        if(key==='adim'&&/^adim\b/.test(briefText(match[1])))continue;
        const value=match[1].replace(/^["“](.+)["”]$/u,'$1');
        if(['Marka','Ad soyad','Şehir'].includes(label)&&(/\b(icin|olsun|istiyorum|olarak|yap|ekle|degistir|kullan)\b/.test(briefText(value))||value.length>64))continue;
        if(['Ürünler','Menü'].includes(label)&&!/(?:\d\s*(?:TL|₺|TRY|lira)|₺\s*\d)/i.test(value))continue;
        if(['Ekip','Hizmetler'].includes(label)&&!/[,:–—-]/.test(value)&&!clean.includes(':'))continue;
        return label+': '+value;
      }
      if(parts.length>1&&/^(marka|şehir|ad soyad|konum|telefon|e-posta|whatsapp|menü|ürünler|adres|çalışma saatleri)\s*:/iu.test(clean))return clean;
    });
    return parsed.some(Boolean)?parts.map((part,i)=>parsed[i]||part).join('\n'):line;
  }).join('\n');
}
function briefInput(text){
  const {details,lists,error,clean:body}=briefDetails(briefSentences(text));
  const fields={};
  const identity={};
  const clean=body.replace(/(^|[;\n])[ \t]*(marka(?: adı)?|ad soyad|şehir|konum)[ \t]*[:=][ \t]*([^;\n]+)/giu,(_,before,key,value)=>{
    const field=/sehir|konum/.test(briefText(key))?'place':'brand';
    identity[field]=value.trim();
    return before;
  });
  const commands=clean.replace(/(^|[^\p{L}\p{N}_])((?:(?:seo|arama)[ \t]+)?(?:başl[ıi](?:k|ğ[ıi])|aç[ıi]klama(?:s[ıi])?)|düğme(?: metn[iİ])?|buton(?: metn[iİ])?)[ \t]*[:=]([^\n;]*)/giu,(_,before,label,copy)=>{
    const key=briefText(label);
    const search=/^(seo|arama)\s/.test(key);
    const field=/basli/.test(key)?(search?'seoTitle':'title'):/aciklama/.test(key)?(search?'seoDescription':'description'):'cta';
    if(copy.trim())fields[field]=copy.trim();
    return before+';';
  });
  return {fields,identity,details,lists,error,commands:briefText(commands),instructions:commands.trim()};
}
// Bir sektör adıyla görsel, blog veya portfolyo isteği birlikte gelebilir.
// Önce işletmenin yaptığı işe, sonra sayfa türü ve içerik ipuçlarına bak.
function detectSector(text){
  const {commands,lists}=briefInput(text);
  const t=briefChoices(commands).positive.replace(/\b[\w-]+(?:\s+\w+)?\s+degil\b/g,' ').replace(/\b(?:kapak|urun|oda|proje|ekip|yemek) fotograflari\w*/g,' ');
  const specific=[
    [15,/fotografci|fotograf studyosu|dugun cekim|nisan cekim/],
    [3,/yazilimci|gelistiriciyim|web gelistirici|frontend|backend|full[ -]?stack/],
    [2,/yazilim (?:sirket|ekib)|saas/],
    [0,/dugun salon|dugun organizasyon/],
    [16,/klini[kg]|dis hekim|disci|hastane|doktor|fizyo|psikolog|diyetisyen/],
    [8,/\botel|pansiyon|bungalov|konuk evi|konaklama/],
    [17,/avukat|hukuk/],[13,/mimar|ic mekan/],[19,/insaat|muteahhit/],
    [9,/emlak|gayrimenkul/],[23,/ajans/],[22,/oyun studyo/],
    [1,/restoran|lokanta|kafe|kahveci|kahve dukkan|coffee shop|pastane|pizzaci/],
    [7,/e[ -]?ticaret|\bmagaza|\bsepet|\bsat(?:mak|acag|iyorum|is)|online satis/],
    [2,/saas|yazilim|uygulama/],[11,/spor salon|pilates|yoga/],
    [18,/otomotiv|oto servis/],[21,/dernek|vakif/],[12,/astronomi|gozlem evi/],
  ];
  return specific.find(([,pattern])=>pattern.test(t))?.[0]??
    [16,8,9,17,13,22,23,10,11,18,19,1,20,6,7,2,12,14,21,0,4,3,15,5].find(i=>sectorTerms[i].test(t))??
    (lists.menu?1:lists.rooms?8:lists.shop||lists.auto?7:undefined);
}

// Liste halinde reddedilen seçenekleri birlikte ayır. Alıntılanan alanlar
// ve sağlayıcıya giden asıl talimat her zaman kullanıcının yazdığı gibi kalır.
function briefChoices(text){
  const omitted=[];
  const item='(?:logo|favicon|monogram|whats ?app|fiyat|paketler|tarife|galeri|portfolyo|bulten|sss|faq|sik sorulan|ekip|hizmetler|hakkimizda|hakkimda|musteri yorum|zaman cizelgesi|sepet|randevu)\\w*(?:\\s+(?:bolum|paket|soru|tablo|liste|numara|baglanti|buton)\\w*)?';
  const list=new RegExp('\\b'+item+'(?:\\s*(?:,|\\bve(?:ya)?\\b|\\bile\\b)\\s*'+item+')*\\s+(?:istemiyorum|istemem|olmasin|ekleme|olmadan|haric)\\b','g');
  const positive=text.replace(list,match=>{omitted.push(match);return ' ';});
  return {positive,negative:omitted.join(' ')};
}
function assistantBase(sector,index){
  if(sector===15)return photoProject(['negative','still','kitchen'][index]);
  if(sector===1)return diningProject(Object.keys(diningStarters)[index]);
  if(sector===8)return stayProject(Object.keys(stayStarters)[index]);
  if(sector===16)return clinicProject(Object.keys(clinicStarters)[index]);
  return industryProject(briefs[sector][0],index);
}
const briefBlocks={prices:/fiyat|paketler|tarife/,faq:/sik sorulan|sss\b|faq/,portfolio:/galeri|portfolyo/,team:/ekibim|\bekip\b|hekimlerimiz|doktorlarimiz/,newsletter:/bulten/,timeline:/zaman cizelgesi/,features:/hizmetler/,quotes:/musteri yorum/,story:/hakkimizda|hakkimda/};
function briefPlan(text){
  const {commands,fields,instructions,details,lists,error}=briefInput(text);
  if(error)throw Error(error);
  const {positive:t,negative}=briefChoices(commands);
  const without=Object.keys(briefBlocks).filter(k=>briefBlocks[k].test(negative)&&!briefBlocks[k].test(t));
  const protectLogo=/logo|favicon|monogram/.test(negative)||/\b(?:logo|favicon|monogram)\w*(?: ve (?:logo|favicon|monogram)\w*)?\s+(?:(?:aynen|hic|oldugu gibi) )?(?:koru|degistirme(?!k)|istemiyorum|ayni kalsin)/.test(t);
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
  return {details,lists,without,theme:/(?:gece modu|gunduz.{0,8}gece|acik.{0,8}koyu|tema dugmesi)/.test(t)&&!/(?:gece modu|tema dugmesi) (?:olmasin|istemiyorum|ekleme)/.test(t),
    developer:/yazilimci|gelistirici|frontend|backend|full[ -]?stack/.test(t),
    shopType:/\btaki\b|mucevher|kolye|kupe|yuzuk/.test(t)?'jewelry':/giyim|tisort|elbise|tekstil/.test(t)?'apparel':undefined,
    clinicType:/fizyo/.test(t)?'motion':/goz (?:sagligi|klin|doktor)/.test(t)?'vision':undefined,
    coffee:/kahve|coffee shop|kafe/.test(t),cups:/kupa/.test(t),boutique:/butik otel/.test(t),
    dental:/dis klin|dis hekim|disci/.test(t),noBooking:/randevu/.test(negative),noCart:/sepet/.test(negative),
    protectLogo,protectCover,smaller:/mobil|telefon/.test(t)&&/baslik|baslig/.test(t)&&/kucul/.test(t),wedding:/dugun|nisan cekimi|nikah/.test(t),sections,color,layout,fields,instructions,style:style?.[0],seo:/\bseo\b|arama motoru/.test(t),
    whatsapp:(!!details.whatsapp||/whats ?app/.test(t))&&!/whats ?app/.test(negative)&&!/whats ?app\w*(?:\s+(?:numara|baglanti|buton)\w*)?\s+(?:istemiyorum|ekleme(?!k)|koru|olmasin|degistirme(?!k))/.test(t),shorten:/kisalt/.test(t),logo:/logo|favicon|monogram/.test(t)&&!protectLogo,
    font:/klasik yazi|serif font/.test(t)?'serif':/modern yazi/.test(t)?'sans':undefined};
}
// Tasarım seçimi işletmeyi, ürünleri ve uzmanlık alanını değiştirmesin.
function briefSeed(sector,index,plan){
  const style=assistantBase(sector,index);
  if(plan.wedding&&sector===15)return style;
  const p=generate({sector,density:'modern',multi:false});
  const q=p.pages[0],main=q.blocks[1],contact=q.blocks.at(-1);
  for(const key of ['layout','shell','font','color','footer']){
    if(style[key]!==undefined)p[key]=style[key];
  }
  if(q.image||q.coverFormat==='portrait'){
    const firstWide=[9,13,14,19,23].includes(sector);
    q.coverFormat=(firstWide?['spread','portrait','inherit']:['inherit','portrait','spread'])[index];
  }
  q.tag=p.sector;

  if(plan.sections.includes('story')){
    const story=q.blocks.find(b=>b.kind==='story');
    if(story)story.title='Hakkımızda';
  }
  if(sector===3&&plan.developer){
    p.art='routes';
    Object.assign(q,{tag:'Yazılım geliştirme',title:'Fikirden çalışan ürüne.',
      description:'Web uygulamaları geliştiriyorum. Seçtiğim projelerde arayüzü, veriyi ve teknik kararları birlikte anlatıyorum.',
      cta:'Projelerime bak',image:'',alt:'',coverFormat:'inherit'});
    main.title='Projelerim';
    main.rows=[row(['Web','Görev panosu','İşleri duruma göre sıralayan ekip ekranı.']),
      row(['Veri','Raporlama paneli','Farklı kaynakları tek görünümde karşılaştıran bir araç.'])];
    main.rows.forEach(r=>r.illustration='none');
    q.blocks=[q.blocks[0],main,contact];
    contact.title='Birlikte çalışalım';
  }
  if(sector===8){
    p.effects={...p.effects,stay:true};
    q.tag='Konaklama';
    if(plan.boutique)q.tag='Butik otel';
  }
  if(sector===7){
    p.orders=!plan.noCart;
    p.effects={...p.effects,search:true,categories:true,favorites:true};
    main.rows.forEach((r,i)=>Object.assign(r,{image:photoSets.torna[i+1],alt:r.title,sku:'SRM-'+(i+1)}));
    if(plan.cups&&!plan.shopType){
      main.title='El yapımı kupalar';
      main.rows=main.rows.slice(0,1);
      q.title='Her fincanın izi başka.';
      q.description='Kulp biçiminden sırın tonuna kadar her kupada çarkın ve fırının bıraktığı izler var.';
      q.cta='Kupayı incele';
    }
  }
  if(sector===7&&plan.shopType){
    const jewelry=plan.shopType==='jewelry';
    const items=jewelry?['Halka küpe','İnce zincir','Düz yüzük']:['Pamuklu tişört','Keten gömlek','Bol kesim pantolon'];
    Object.assign(q,{tag:jewelry?'Takı koleksiyonu':'Giyim koleksiyonu',title:jewelry?'Işığı yakala.':'Günün ritminde.',
      description:jewelry?'Tek başına veya birlikte takabileceğiniz yalın parçalar.':'Rahat kalıplar ve kat kat giyilebilen günlük parçalar.',cta:'Koleksiyonu gör',
      image:photoSets.editorial[jewelry?'jewels':'apparel'],alt:jewelry?'Halka küpeler':'Askıda keten gömlek'});
    const notes=jewelry?['Kıvrımlı yüzey, fırçalanmış doku.','Tek başına ya da kolye ucuyla kullanın.','Sade profil, yuvarlatılmış kenarlar.']:
      ['Bisiklet yaka ve düz kesim.','Doğal dokulu, uzun kollu gömlek.','Rahat kalıp ve geniş paça.'];
    main.rows=items.map((name,i)=>({...row(['',name,notes[i]]),sku:'URUN-'+(i+1),illustration:'none'}));
    main.title='Koleksiyon';
    q.blocks=[q.blocks[0],main,contact];
  }
  if(sector===16&&index===2)Object.assign(p,{color:'#b8dcd2',shell:'center'});
  if(sector===16&&plan.clinicType){
    const clinic=clinicProject(plan.clinicType);
    Object.assign(q,clinic.pages[0]);
    q.tag=plan.clinicType==='vision'?'Göz sağlığı':'Fizyoterapi';
    q.coverFormat=['inherit','portrait','spread'][index];
  }
  if(sector===16){
    if(!plan.noBooking){
      const {start,end,closed,capacity,duration}=clinicProject(plan.clinicType||'dental');
      Object.assign(p,{book:true,start,end,closed,capacity,duration});
    }
    if(plan.dental&&!plan.clinicType){
      q.tag='Ağız ve diş sağlığı';
      main.title='Diş hekimliği';
      contact.title=plan.noBooking?'İletişim':'Randevu ve iletişim';
    }
  }
  if(sector===1&&plan.coffee){
    Object.assign(q,{tag:'Kahve dükkânı',title:'Bir fincanlık mola.',description:'Bugün ne demleyelim? Kısa bir espresso, sütlü bir kahve ya da ağır ağır demlenen bir filtre.',cta:'Kahveleri gör',image:photoSets.editorial.latte,alt:'Kahve',mobileImage:''});
    if(index===2)Object.assign(p,{color:'#ecd5ba',shell:'center'});
    main.title='Kahve menüsü';
    main.rows=[['Espresso','Yoğun gövde, kısa bir bitiş.'],['Filtre kahve','Günün çekirdeğini ve demleme yöntemini baristaya sor.'],['Latte','Çift espresso ve ince süt köpüğü.']].map(([title,body])=>row(['',title,body]));
    q.blocks=[q.blocks[0],main,contact];
    contact.title='Bize ulaş';
  }
  if(sector===7&&(plan.lists.shop||plan.lists.auto)){
    const names=(plan.lists.shop||plan.lists.auto).map(r=>r.title).join(' ');
    if(!plan.shopType&&!/seramik|kupa|tabak|kase/.test(briefText(names))){
      Object.assign(q,{tag:'Koleksiyon',title:'Seçkimize göz atın.',description:names.trim().length? 'Ürünleri inceleyin ve siparişiniz için bize ulaşın.':'',cta:'Ürünleri gör',
        image:photoSets.editorial.boxes,alt:'Turuncu ve pembe ambalajlar'});
    }
    q.blocks=[q.blocks[0],main,contact];
  }
  if(sector===1&&(plan.lists.menu||plan.lists.auto)&&!plan.coffee){
    Object.assign(q,{title:'Soframıza hoş geldiniz.',description:'Menüye göz atın, masanızı ayırtmak için bizimle iletişime geçin.',cta:'Menüyü gör'});
    q.blocks=[q.blocks[0],main,contact];
  }
  if(plan.lists.rooms)q.cta='Odaları gör';
  if(plan.without.includes('prices')&&['menu','shop'].includes(main.kind))main.rows.forEach(r=>{r.tag='';});
  q.blocks=q.blocks.filter(b=>!plan.without.includes(b.kind));
  if(plan.without.includes(main.kind))q.cta=q.blocks[1].kind==='contact'?'İletişime geç':q.blocks[1].title;
  return p;
}

function briefSection(kind,p,q){
  const b=block(kind);
  const main=q.blocks.find(section=>!['intro','contact'].includes(section.kind));
  const contact='İletişim bölümünden bize ulaşın.';
  if(kind==='prices'){
    const rooms=p.sector==='Konaklama';
    b.title=rooms?'Oda fiyatları':'Fiyat ve teklif';
    const rows=main?.rows.slice(0,3)||[];
    b.rows=rows.length?rows.map(r=>row(['Teklif al',r.title,rooms?'Giriş ve çıkış tarihlerinizi, konuk sayısını ve oda tercihinizi iletin.':'Güncel fiyat ve kapsam için '+r.title+' seçeneğini belirterek bize yazın.'])):[row(['','Fiyat bilgisi',contact])];
  }
  if(kind==='team'){
    const dental=p.sector==='Sağlık & klinik',architecture=p.sector==='Mimarlık';
    b.title=dental?'Hekimlerimiz':'Ekibimiz';
    b.rows=dental?[row(['','Hekim seçimi','Randevu talebinizde görüşmek istediğiniz hekimi ve uygun günleri belirtin.'])]:
      architecture?[row(['','Tasarım ekibi','İlk eskizden malzeme kararlarına kadar projeyi birlikte geliştiriyoruz.']),row(['','Uygulama ekibi','Çizimleri şantiyede takip ediyor, detayları yerinde çözüyoruz.'])]:
      [row(['','Ekiple tanışın','Sorunuzu ve iletişim bilgilerinizi paylaşın, ilgili ekip üyesi size ulaşsın.'])];
  }
  if(kind==='story'){
    b.title='Hakkımızda';
    b.rows=[row(['',p.brand,q.description])];
  }
  if(kind==='newsletter')b.rows=[row(['',p.brand+' bülteni','Yeni duyuruları e-postayla almak için kaydolun.'])];
  if(kind==='faq')b.rows=[row(['','Nasıl bilgi alabilirim?',contact])];
  if(kind==='timeline')b.rows=[row(['01','İlk görüşme','İhtiyaçlarınızı ve takviminizi paylaşın.']),row(['02','Planlama','Kapsam ve sonraki adımları birlikte belirleyelim.'])];
  if(kind==='quotes'){b.title='Geri bildirim';b.rows=[row(['','Deneyiminizi paylaşın',contact])];}
  if(kind==='features'||kind==='portfolio'){
    b.title=kind==='portfolio'?'Galeri':'Hizmetlerimiz';
    const items=main?.rows.filter(r=>kind!=='portfolio'||r.image).slice(0,3)||[];
    b.rows=items.length?items.map(r=>({...row(['',r.title,r.body]),image:r.image||'',alt:r.alt||''})):
      [{...row(['',p.brand,q.description]),image:q.image||'',alt:q.alt||''}];
  }
  return b;
}
function briefGroups(p,plan){
  const groups=new Map();
  for(const [type,items] of Object.entries(plan.lists)){
    const auto=p.sector==='Restoran & kafe'?'menu':p.sector==='E-ticaret vitrini'?'shop':'prices';
    const kind=type==='auto'?auto:type==='rooms'?'portfolio':type;
    if(groups.has(kind))throw Error('Aynı liste için tek bir başlık kullan.');
    if(plan.without.includes(kind)||plan.without.includes('prices')&&kind!=='team'&&items.some(r=>r.tag))
      throw Error('Listede hem eklenmesi hem gizlenmesi istenen bilgiler var. Tarifi kontrol et.');
    groups.set(kind,{items,title:briefLists[type]||briefLists[kind]});
  }
  if(plan.details.hours)groups.set('story',{items:[{title:'Ziyaret saatleri',body:plan.details.hours}],title:briefContacts.hours});
  return groups;
}
function briefMatches(q,kind,title){
  return q.blocks.filter(b=>b.kind===kind&&(kind!=='story'||b.title===title));
}
function applyBriefDetails(p,q,plan,editing,changes){
  const review=[];
  for(const key of ['contact','phone','address']){
    if(plan.details[key]&&plan.details[key]!==p[key]){
      p[key]=plan.details[key];
      changes.push(briefContacts[key]);
      review.push(briefContacts[key]+' · '+p[key]);
    }
  }
  const groups=briefGroups(p,plan);
  for(const [kind,{items,title}] of groups){
    const matches=briefMatches(q,kind,title);
    const id=plan.targets?.[kind];
    let section=id?matches.find(b=>b.layerId===id):matches[0];
    if(id&&!section||matches.length>1&&!id)throw Error(title+' için hedef bölümü seç.');
    if(section&&(section.locked||section.recordSource||section.reusable))
      throw Error(title+' korumalı veya bağlı. Önce kaynak bölümü kontrol et.');
    if(!section){
      section={kind,title,rows:[]};
      const at=q.blocks.findIndex(b=>b.kind==='contact');
      q.blocks.splice(at===-1?q.blocks.length:at,0,section);
    }
    if(!editing){section.rows=[];section.title=title;}
    const used=new Set();
    for(const item of items){
      const sameName=section.rows.filter(r=>briefText(r.title.trim())===briefText(item.title));
      const found=item.sku?section.rows.filter(r=>r.sku===item.sku):sameName;
      if(found.length>1||item.sku&&sameName.some(r=>r!==found[0]))
        throw Error(item.title+' için ürün kodunu ve adı kontrol et.');
      let target=found[0];
      if(target&&(used.has(target)||target.hidden))throw Error(item.title+' gizli veya iki kez belirtilmiş.');
      const added=!target;
      if(added){
        target=row();
        if(kind==='shop')target.illustration='none';
        section.rows.push(target);
      }
      used.add(target);
      Object.assign(target,item);
      if(kind==='shop'){
        const taken=code=>p.pages.some(page=>page.blocks.some(b=>b.kind==='shop'&&b.rows.some(r=>r!==target&&r.sku===code)));
        if(!target.sku&&(added||item.stock!==undefined||p.paytr)){
          let id=1;
          while(taken('URUN-'+id)||items.some(r=>r.sku==='URUN-'+id))id++;
          target.sku='URUN-'+id;
        }
        if(target.sku&&taken(target.sku))throw Error('Ürün kodu başka bir kartta kullanılıyor.');
        catalogItem(target,'',p.paytr);
      }
      review.push([target.title,target.tag,target.category,target.sku,
        target.stock&&'Stok '+target.stock,target.body].filter(Boolean).join(' · '));
    }
    changes.push((matches.length>1?section.title:title)+' ('+items.length+')');
  }
  return review;
}
function composeBrief(source,index,plan,{name,place,phone,editing=false}){
  const p=structuredClone(source),q=p.pages[index];
  const changes=[];
  if(plan.theme&&!p.effects?.theme){
    p.effects={...p.effects,theme:true};
    changes.push('Gündüz ve gece düğmesi');
  }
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
  const review=applyBriefDetails(p,q,plan,editing,changes);
  if(plan.whatsapp){
    phone=phone||plan.details.whatsapp;
    if(!whatsAppNumber(phone))throw Error('WhatsApp için ülke koduyla telefon numaranı yaz.');
    if(phone.trim()!==p.whatsapp){
      p.whatsapp=phone.trim();
      changes.push('WhatsApp bağlantısı');
      review.push('WhatsApp · '+p.whatsapp);
    }
  }
  for(const k of plan.sections){
    if(k==='prices'&&Object.entries(plan.lists).some(([kind,rows])=>kind!=='team'&&rows.some(r=>r.tag)))continue;
    if(!Object.hasOwn(briefBlocks,k)||q.blocks.some(b=>b.kind===k&&(k!=='story'||b.title!==briefContacts.hours)))continue;
    const item=briefSection(k,p,q),at=q.blocks.findIndex(b=>b.kind==='contact');
    if(k==='prices'&&plan.wedding)item.rows=[row(['Teklif al','Nikâh','Tören ve aile portreleri.']),row(['Teklif al','Tam gün','Hazırlıktan akşam kutlamasına kadar çekim.'])];
    const prices=q.blocks.findIndex(b=>b.kind==='prices');
    const faq=q.blocks.findIndex(b=>b.kind==='faq');
    let position=at<0?q.blocks.length:at;
    if(k==='faq'&&prices>=0)position=prices+1;
    if(!editing&&k==='prices'&&faq>=0)position=faq;
    q.blocks.splice(position,0,item);
    changes.push(kinds[k]);
  }
  const autoSEO=!editing||plan.seo;
  applyCopy('seoTitle',plan.fields.seoTitle||(autoSEO&&(p.brand+' · '+(place||p.sector)).slice(0,65)));
  applyCopy('seoDescription',plan.fields.seoDescription||(autoSEO&&q.description.slice(0,160)));
  // Aynı SEO metni yeniden istendiğinde düzenlenebilir önizleme açık kalır.
  if(plan.seo&&!changes.some(label=>label.startsWith('SEO')))changes.push('SEO önizlemesi');
  return {project:verifyProject(p),changes,review};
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
    if(drafts[i].review.length){
      const details=el('details','','search-preview'),list=el('ul');
      for(const value of drafts[i].review)list.append(el('li',value));
      details.append(el('summary','Tariften alınan bilgiler ('+drafts[i].review.length+')'),list);
      result.append(details);
    }
    for(const [j,b] of [...options.children].entries())b.setAttribute('aria-pressed',String(i===j));
    summary.textContent=project.sector+' · '+project.layout+' · '+changes.join(' · ');
    const review=audit(project);
    info.textContent=review.length?review.slice(0,3).join(' '):'Yayın öncesi örnek içerikleri kontrol et.';
    confirm.hidden=false;
    if(innerWidth<=760)desk.scrollIntoView({block:'start'});
  }
  const targets=el('div');
  function updateTargets(){
    const previous=new Map([...targets.querySelectorAll('select')].map(c=>[c.dataset.kind,c.value]));
    targets.replaceChildren();
    if(!editing)return;
    let groups;
    try{groups=briefGroups(original,briefPlan(request.value));}
    catch{return;} // Tamamlanmamış tarifler Önizle sırasında açıklanır.
    for(const [kind,{title}] of groups){
      const matches=briefMatches(original.pages[pageIndex],kind,title);
      if(matches.length<2)continue;
      const choices={'':'Bölüm seç'};
      for(const [i,b] of matches.entries())choices[b.layerId]=(i+1)+'. '+b.title+' · '+(b.recordSource?'Bağlı bölüm':b.rows[0]?.title||'Boş');
      const field=select(title+' için hedef bölüm',previous.get(kind)||'',choices,()=>{});
      const control=field.querySelector('select');
      control.dataset.kind=kind;
      for(const b of matches)if(b.locked||b.recordSource||b.reusable){
        const option=[...control.options].find(o=>o.value===b.layerId);
        option.disabled=true;
        option.textContent+=' · korumalı veya bağlı';
      }
      targets.append(field);
    }
  }
  function suggest(){
    const guess=detectSector(request.value);
    sector.querySelector('option[value=""]').textContent=guess===undefined?'Tariften bul':'Öneri · '+briefs[guess][0];
    const {identity,details}=briefInput(request.value);
    input(phone).placeholder=details.whatsapp||'';
    input(name).placeholder=identity.brand||'';
    input(place).placeholder=identity.place||'';
  }
  function clear(event){
    if(!event||event.target===request)updateTargets();
    if(!editing)suggest();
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
      el('p',editing?'Başlık, açıklama, düğme, SEO başlığı veya SEO açıklaması yazıp iki nokta koy. Her metni ayrı satıra yaz. Değişiklikleri tek adımda geri alabilirsin.':'İşini, tarzını ve gereken bölümleri yaz. Marka ve şehir bilgilerini ayrı satırlarda “Marka:” ve “Şehir:” ile de verebilirsin. Sektör önerisini listeden değiştirebilirsin.'),
      el('p',provider.hint()));
    const samples=editing?['Fiyat paketleri ve sık sorulan sorular ekle','Vurgu rengini #18644f yap, SEO hazırla','Başlık: Işığın izinde']:['Düğün fotoğrafçılığı, sinematik portfolyo ve logo','Butik otel, sade tasarım ve fiyat paketleri','Restoran, yeşil vurgu ve bülten','Markam Kıyı Kahve. Sade bir kafe sitesi istiyorum. Menümde Espresso 90 TL ve Latte 125,50 TL. Çalışma saatlerim her gün 09.00–19.00.'];
    samples.push('Ürün: Deniz kupa 325,50 TL | kod: DK1 | stok: 12 | kategori: Seramik');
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
    const text=request.value.trim(),parsed=briefInput(text);
    const brand=input(name).value.trim();
    const label=editing&&brand===original.brand&&parsed.identity.brand?parsed.identity.brand:brand||(!editing&&parsed.identity.brand)||'';
    const location=parsed.instructions.match(/(?:^|\s)([A-ZÇĞİÖŞÜ][a-zçğıöşü]+)['’](?:da|de|ta|te)\b/u);
    const city=input(place).value.trim()||parsed.identity.place||(!editing&&location?.[1])||'';
    const selected=sector.querySelector('select').value;
    const n=selected===''?detectSector(text):Number(selected);
    if(parsed.error)return warn(request,parsed.error);
    if(!text)return warn(request,'İstediğin değişikliği veya siteyi anlat.');
    if(!label)return warn(input(name),'Markanın adı ne?');
    if(label.length>64||city.length>64)return warn(request,'Marka ve şehir için ayrı ayrı en fazla 64 karakter kullan.');
    if(!editing&&n===undefined)return warn(sector.querySelector('select'),'Hangi sektör için tasarlayalım?');
    run.disabled=true;
    try{
      const plan=briefPlan(text),next=[];
      plan.targets={};
      for(const control of targets.querySelectorAll('select')){
        if(!control.value)return warn(control,'Hangi bölümü güncellemek istediğini seç.');
        plan.targets[control.dataset.kind]=control.value;
      }
      const entered=input(phone).value.trim();
      const number=editing&&entered===original.whatsapp&&plan.details.whatsapp?plan.details.whatsapp:entered||plan.details.whatsapp||'';
      if(plan.whatsapp&&!whatsAppNumber(number))
        return warn(input(phone),'WhatsApp için ülke koduyla telefon numaranı yaz.');
      status.textContent='Önizleme hazırlanıyor…';
      let cover;
      if(photo.files[0]&&editing&&plan.protectCover)throw Error('Kapak korumalı. Fotoğrafı kaldır veya koruma isteğini değiştir.');
      if(photo.files[0]){
        try{cover=await compressPhoto(photo.files[0],1800);}
        catch{throw Error('Kapak okunamadı. En fazla 12 MB boyutunda bir görsel seç.');}
      }
      const source=editing?original:briefSeed(n,0,plan);
      const settings={name:label,place:city,phone:number,editing};
      const first=composeBrief(source,editing?pageIndex:0,plan,settings);
      let response,notice='';
      try{
        response=await provider.run(plan.instructions,source.pages[editing?pageIndex:0],{fields:plan.fields,protectLogo:plan.protectLogo,protectCover:editing&&plan.protectCover});
      }catch(error){
        if(editing||!(error instanceof UnusableCopy))throw error;
        notice='Model yayın metni vermedi. Yerel tasarımlar gösteriliyor. ';
      }
      if(token!==version||!root.isConnected)return;
      const speech=provider.outputLanguage(response,plan.fields);
      if(response?.color)plan.color=response.color;
      if(response?.cover)cover=response.cover;
      for(let i=0;i<(editing?1:3);i++){
        const draft=!i&&!response?.color?first:composeBrief(i?briefSeed(n,i,plan):source,editing?pageIndex:0,plan,settings);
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
      status.textContent=editing?'Yalnızca listelenen değişiklikler uygulanır.':
        notice+briefs[n][0]+(city?' · '+city:'')+' · Örnek içerikleri yayınlamadan önce doğrula.'+
        (source.orders?' Sepet için sunuculu paketi kullan.':source.book?' Randevu için sunuculu paketi kullan.':'');
      show(0);
    }catch(error){if(token===version){status.textContent=error.message;confirm.hidden=true;}}
    finally{run.disabled=false;}
  }
  const run=button('Önizle',prepare,'wide primary');
  form.append(mode,caption,targets,name,sector,place,phone,photoBox,provider.panel,run,status);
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
