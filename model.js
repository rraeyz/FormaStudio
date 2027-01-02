const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const validColor = x => /^#[\da-f]{6}$/i.test(x);
const validImage = x => /^data:image\/(?:jpeg|png|webp|avif);base64,[A-Za-z0-9+/]+=*$/.test(x);
const validEmail = x => /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(x);
function luminance(hex) {
  // Kapak paleti bazen kısa CSS renkleri (#fff veya #000) üretir.
  const digits=hex.length===4?hex.slice(1).replace(/./g,'$&$&'):hex.slice(1);
  const [r,g,b]=digits.match(/../g).map(c=>{
    const x=parseInt(c,16)/255;
    return x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4;
  });
  return r*.2126+g*.7152+b*.0722;
}
function ink(hex){
  return luminance(hex)>.179?'#000':'#fff';
}
function cardContrast(style){
  if(!validColor(style.color)||!validColor(style.background))return null;
  const a=luminance(style.color),b=luminance(style.background);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

const kinds = {
  intro:'Kapak', schedule:'Etkinlik takvimi', menu:'Yemek menüsü', features:'Hizmet kartları',
  portfolio:'Proje galerisi', articles:'Yazılar', courses:'Ders planı', shop:'Ürün vitrini',
  story:'Metin ve fotoğraf', faq:'Sık sorulan sorular', prices:'Fiyat paketleri',
  quotes:'Müşteri yorumları', stats:'Rakamlar', team:'Ekip', contact:'İletişim',
  tabs:'Sekmeler',timeline:'Zaman çizelgesi',modal:'Ayrıntı penceresi',drawer:'Yan çekmece',newsletter:'Bülten formu'
};
const sectors=['schedule','menu','features','portfolio','articles','features','courses','shop'];
const typefaces={auto:'Düzene uygun',sans:'Modern',serif:'Klasik',mono:'Teknik'};
const phases=['Taslak','İncelemede','Onaylandı','Teslim edildi'];
const swatches=[
  ['#ffb476','#92dbff','#efc5fd'],['#b44024','#24483b','#78442f'],
  ['#5940e6','#196654','#a33b45'],['#d5ff47','#ff916b','#a7c6ff'],
  ['#96c0ff','#f3bc75','#ffc8d9'],['#153f39','#a12c20','#182c51'],
  ['#c4dbf4','#f5b99f','#d2edb5'],['#603bd6','#ad341c','#166556'],
  ['#ac391e','#225743','#923753'],['#954326','#182625','#344e86']
];
const exampleRows={
  faq:['','Nasıl ulaşabilirim?','İletişim bölümündeki adresimize yazabilirsin.'],
  story:['Hakkımızda','Hikâyemiz','Burada markanın nasıl doğduğunu anlat.'],
  prices:['Aylık','Başlangıç','Pakete dahil olan hizmetleri ekle.'],
  team:['Görev','Ad Soyad','Kısa biyografi'],
  quotes:['','Ad Soyad','İzin aldığın bir müşteri yorumunu ekle.'],
  stats:['','01','Gösterge adı']
};
function row([tag='',title='',body='']=[]) {
  return {tag,title,body,image:'',alt:''};
}
const cardArt={auto:'Otomatik',none:'Görselsiz',cup:'Kupa',plate:'Tabak',bowl:'Kâse',...arts};
function sampleRow(kind,values,index){
  const item=row(values);
  if(kind==='shop'){
    item.illustration=['cup','plate','bowl'][index]||'auto';
    item.category=['Kupalar','Tabaklar','Kâseler'][index]||'';
  }
  return item;
}
function block(kind){
  if(kind==='newsletter')return {kind,title:'Bülten',rows:[
    row(['Ayda bir','Atölyeden mektup','Yeni koleksiyonları, açık atölye günlerini ve yaklaşan dersleri e-postayla haber veriyoruz.'])
  ]};
  if(kind==='modal')return {kind,title:'Atölye buluşmaları',rows:[
    ['Cumartesi · 11.00','Tornada ilk gün','Çömlekçi çarkını birlikte tanıyıp ilk kaseni şekillendir. İki saatlik derste önlük ve tüm malzemeler atölyeden.'],
    ['Pazar · 14.00','Sır denemeleri','Hazır karo üzerinde üç farklı sırın fırında nasıl değiştiğini keşfet. Pişen örnekleri ertesi hafta atölyeden alabilirsin.']
  ].map(row)};
  if(kind==='drawer')return {kind,title:'Sipariş rehberi',rows:[
    ['01','Teslimat ve paketleme','Her parçayı ayrı sarıyor, kutudaki boşlukları geri dönüştürülmüş kâğıtla dolduruyoruz. Hazır ürünler üç iş günü içinde kargoya verilir.'],
    ['02','Bakım önerileri','Sırlı yüzeyleri yumuşak bir süngerle yıka. Fırından çıkan sıcak seramiği soğuk bir yüzeye doğrudan koyma.']
  ].map(row)};
  if(kind==='tabs')return {kind,title:'Atölye ziyareti',rows:[
    ['Salı – Cumartesi','Ziyaret','Karaköy’deki atölyemiz 11.00 ile 18.00 arasında açık. Son giriş 17.30’da.'],
    ['90 dakika','Çalışma masası','Kendi kupanı şekillendir. Kil, sır ve iki fırınlama katılım ücretine dahil.'],
    ['Üç hafta içinde','Teslim','Pişirimi biten parçanı atölyeden alabilir veya adresine göndermemizi isteyebilirsin.']
  ].map(row)};
  if(kind==='timeline')return {kind,title:'Bir parçanın yolculuğu',rows:[
    ['01 · İlk gün','Şekillendirme','Çamuru yoğurup tornada biçimlendiriyoruz. Her parçanın tabanına ustasının işareti basılıyor.'],
    ['02 · İlk hafta','Kurutma','Kulpları birleştirip fincanları raflarda yavaşça kurumaya bırakıyoruz.'],
    ['03 · İkinci hafta','Sırlama','İlk pişirimden sonra sırları elle uygulayıp parçaları yeniden fırınlıyoruz.']
  ].map(row)};
  const i=sectors.indexOf(kind);
  if(i>=0) return {kind,title:briefs[i][6],rows:briefs[i][7].split('\n').map((s,j)=>sampleRow(kind,s.split('|'),j))};
  return {kind,title:kinds[kind],rows:['intro','contact'].includes(kind)?[]:[row(exampleRows[kind])]};
}
function migrate(p) {
  const i=briefs.findIndex(b=>b[0]===p.sector);
  if(i<0||!Array.isArray(p.order)||p.order.length!==3||!['intro','list','contact'].every(k=>p.order.includes(k))) throw Error('Eski proje okunamadı');
  const {sector,brand,contact,color,layout,art,tag,title,description,cta,image,alt}=p;
  const blocks=p.order.map(k=>k==='list'?{kind:sectors[i],title:p.section,
    rows:p.items.split('\n').filter(Boolean).map((s,j)=>{
      const [a,b,...c]=s.split('|');return sampleRow(sectors[i],[a,b,c.join('|')],j);
    })}:block(k));
  return {version:2,sector,brand,contact,color,layout,art,font:'auto',logo:'',url:'',phone:'',address:'',
    client:'',notes:'',phase:phases[0],projectName:'',pages:[{name:'Ana sayfa',tag,title,description,cta,image,alt,blocks}]};
}
// İlk görsel sektörün başlangıcı, diğer ikisi yeniden üretim seçenekleridir.
// Katalogdaki renkler dışarıdan marka veya müşteri içeriği taşımadan kullanılır.
const sectorArt={
  'Etkinlik & organizasyon':['space','form','terrace'],
  'Restoran & kafe':['citrus','clay','petals'],
  'SaaS & girişim':['planner','reports','pipeline'],
  'Portföy & kişisel':['coast','routes','railway'],
  'Dergi & blog':['railway','space','terrace'],
  'Kurumsal':['tower','pipeline','reports'],
  'Eğitim':['orbit','reports','pipeline'],
  'E-ticaret vitrini':['clay','citrus','wave'],
  'Konaklama':['terrace','harbor','arch'],
  'Emlak':['harbor','tower','floorplan'],
  'Kuaför & bakım':['petals','wave','form'],
  'Spor & fitness':['stride','ridge','wave'],
  'Bilim & kulüp':['space','orbit','ridge'],
  'Mimarlık':['arch','terrace','floorplan'],
  'Sanat & sergi':['form','clay','wave'],
  'Fotoğrafçılık':['harbor','vows','coast'],
  'Sağlık & klinik':['enamel','iris','stride'],
  'Hukuk bürosu':['tower','arch','terrace'],
  'Otomotiv':['coupe','wheel','headlight'],
  'İnşaat':['floorplan','tower','terrace'],
  'Turizm & seyahat':['ridge','railway','harbor'],
  'Dernek & topluluk':['coast','terrace','wave'],
  'Oyun stüdyosu':['arcade','ridge','space'],
  'Kreatif ajans':['wave','form','coast']
};
function fresh(i){
  const p=migrate(preset(i));
  p.visualVersion=1;
  p.art=sectorArt[p.sector][0];
  return p;
}
function blankProject({brand='',title='',description='',contact='',phone='',address='',whatsapp=''}={}){
  const home=newPage('Ana sayfa','blank');
  const p={...fresh(3),pages:[home],layout:'Vitrin',art:'form',font:'sans',color:'#125b51',
    brand:brand.trim()||'Yeni site',phone:phone.trim(),address:address.trim(),contact:contact.trim(),whatsapp:whatsapp.trim()};
  home.title=title.trim()||p.brand;
  home.description=description.trim();
  return p;
}
function newPage(name,kind){
  if(kind==='blank')return {name,title:name,canvas:true,showHeader:false,showFooter:false,
    tag:'',description:'',cta:'İncele',image:'',alt:'',blocks:[]};
  return {name,title:name,tag:'',description:'',cta:kind==='contact'?'İletişime geç':'İncele',image:'',alt:'',
    blocks:kind==='contact'?[block('intro'),block('contact')]:[block('intro'),block(kind),block('contact')]};
}
const footers={auto:'Menüyle uyumlu',plain:'Sade',dark:'Koyu şerit',tech:'Teknik',center:'Ortalanmış',directory:'Bağlantı dizini',signature:'Marka imzası'};
function footerName(p){
  if(Object.hasOwn(footers,p.footer)&&p.footer!=='auto')return p.footer;
  return ['dark','tech'].includes(shellName(p))?shellName(p):'plain';
}
const designFields={color:'Vurgu rengi',font:'Başlık yazı tipi',shell:'Menü biçimi',art:'Varsayılan çizim',cover:'Kapak düzeni',footer:'Alt bilgi biçimi'};
function designLocks(p){
  return Object.keys(designFields).filter(key=>Array.isArray(p.designLocks)&&p.designLocks.includes(key));
}
function generatedStyle(p,patch){
  const next={...patch};
  const locks=designLocks(p);
  for(const key of locks)delete next[key];
  if(locks.includes('cover')){
    delete next.layout;
    delete next.composition;
  }
  if(locks.includes('footer')&&'shell' in next)next.footer=footerName(p);
  return next;
}
// Tasarımcı kaydı yalnızca açık ve tanınan görünüm alanlarını değiştirir.
function designerPatch(project,changes){
  if(!changes||typeof changes!=='object'||Array.isArray(changes))return null;
  const choices={font:typefaces,art:arts,shell:shells,footer:footers,composition:compositions};
  const locked=designLocks(project);
  const patch={};
  for(const [key,value] of Object.entries(changes)){
    if(typeof value!=='string'||locked.includes(key)||
      (locked.includes('cover')&&['layout','composition'].includes(key)))return null;
    if(!(key==='color'?validColor(value):key==='layout'?layouts.includes(value):
      Object.hasOwn(choices,key)&&Object.hasOwn(choices[key],value)))return null;
    if(value!==project[key])patch[key]=value;
  }
  return Object.keys(patch).length?generatedStyle(project,patch):null;
}
function design(p,offset=1){
  const index=(layouts.indexOf(p.layout)+offset)%layouts.length;
  const pool=sectorArt[p.sector];
  const slot=(Math.max(0,pool.indexOf(p.art))+offset)%pool.length;
  const art=pool[slot];
  const color=industryCatalog[p.sector]?.[slot].color||swatches[index][slot];
  return {...p,...generatedStyle(p,{composition:'standard',layout:layouts[index],color,art,font:'auto'})};
}
const focusOptions={
  'left top':'Sol üst','center top':'Üst','right top':'Sağ üst',
  '70% center':'Orta sağ','left center':'Sol','center center':'Orta','right center':'Sağ',
  'left bottom':'Sol alt','center bottom':'Alt','right bottom':'Sağ alt'
};
const imageFocus=value=>typeof value==='string'&&Object.hasOwn(focusOptions,value)?value:'center center';
const coverLanguages={
  tr:'Türkçe',en:'İngilizce',de:'Almanca',fr:'Fransızca',es:'İspanyolca',it:'İtalyanca',
  pt:'Portekizce',nl:'Felemenkçe',ru:'Rusça',uk:'Ukraynaca',pl:'Lehçe',el:'Yunanca',
  ar:'Arapça',fa:'Farsça',he:'İbranice',az:'Azerbaycanca',zh:'Çince',ja:'Japonca',ko:'Korece',
  hi:'Hintçe',sv:'İsveççe',ro:'Rumence',bg:'Bulgarca'
};
const coverKeys=['title','description','cta'];
function coverLanguage(value){
  return typeof value==='string'&&Object.hasOwn(coverLanguages,value)?value:'tr';
}
function setCoverLanguage(q,key,value){
  const code=coverLanguage(value);
  if(!coverKeys.includes(key))return;
  if(code!=='tr')(q.copyLanguages??={})[key]=code;
  else if(q.copyLanguages){
    delete q.copyLanguages[key];
    if(!Object.keys(q.copyLanguages).length)delete q.copyLanguages;
  }
}
const coverFormats={inherit:'Site düzeni',band:'Kısa başlık bandı',spread:'Yatay sergi',portrait:'Çerçeveli portre'};
function pageOptions(q){
  const speech={};
  for(const key of coverKeys)setCoverLanguage(speech,key,q.copyLanguages?.[key]);
  const text=key=>typeof q[key]==='string'?q[key]:'';
  const local={};
  if(typeof q.coverFormat==='string'&&Object.hasOwn(coverFormats,q.coverFormat)&&q.coverFormat!=='inherit')local.coverFormat=q.coverFormat;
  for(const key of ['headerColor','dayColor','nightColor'])
    if(typeof q[key]==='string'&&validColor(q[key]))local[key]=q[key];
  if(typeof q.visitorMode==='string'&&Object.hasOwn(visitorModes,q.visitorMode))local.visitorMode=q.visitorMode;
  return {...speech,...local,...(q.canvas===true?{canvas:true,showHeader:q.showHeader===true,showFooter:q.showFooter===true}:{}),slug:text('slug'),seoTitle:text('seoTitle'),seoDescription:text('seoDescription'),
    focus:imageFocus(q.focus),mobileFocus:imageFocus(q.mobileFocus||q.focus),mobileImage:text('mobileImage')};
}
function metadata(p,q){
  return {title:q.seoTitle?.trim()||p.brand+' — '+q.title,description:q.seoDescription?.trim()||q.description};
}
// Contiguous groups refer to row IDs. The flat row order remains the reading order.
function layoutRanges(block){
  if(!Array.isArray(block.groups)||['shop','intro','contact'].includes(block.kind))return [];
  const index=new Map(block.rows.map((row,i)=>[row.layerId,i]));
  const candidates=[];
  for(const entry of block.groups.slice(0,block.rows.length)){
    if(!Array.isArray(entry?.items)||entry.items.length<2||entry.items.length>block.rows.length)continue;
    const positions=entry.items.map(id=>index.get(id));
    if(positions.includes(undefined)||new Set(positions).size!==positions.length)continue;
    positions.sort((a,b)=>a-b);
    const start=positions[0],end=positions.at(-1);
    if(end-start+1!==positions.length)continue;
    const items=positions.map(i=>block.rows[i].layerId);
    const mode=entry.mode==='flex'?'flex':'grid';
    const layout={items,mode,columns:bound(entry.columns,1,4,2),gap:bound(entry.gap,0,60,16)};
    candidates.push({start,end,layout});
  }
  candidates.sort((a,b)=>a.start-b.start||b.end-a.end);
  const result=[],stack=[];
  for(const range of candidates){
    while(stack.length&&range.start>stack.at(-1).end)stack.pop();
    const parent=stack.at(-1);
    if(parent&&(range.end>parent.end||range.start===parent.start&&range.end===parent.end))continue;
    if(stack.length>=4)continue;
    range.depth=stack.length;
    result.push(range);stack.push(range);
  }
  return result;
}
function layoutTree(block){
  const ranges=layoutRanges(block);
  let next=0;
  function nodes(start,end){
    const children=[];
    for(let i=start;i<=end;){
      if(ranges[next]?.start===i){
        const {layout,end:last}=ranges[next++];
        children.push({layout,children:nodes(i,last)});
        i=last+1;
      }else children.push({row:block.rows[i],index:i++});
    }
    return children;
  }
  return nodes(0,block.rows.length-1);
}
function removeLayerRows(block,ids){
  const ranges=layoutRanges(block);
  block.rows=block.rows.filter(row=>!ids.has(row.layerId));
  if(!ranges.length)return;
  // If removing a sibling makes two ranges identical, retain the inner layout.
  block.groups=ranges.reverse().map(({layout})=>({
    ...layout,items:layout.items.filter(id=>!ids.has(id))
  })).filter(layout=>layout.items.length>=2);
  block.groups=layoutRanges(block).map(range=>range.layout);
  if(!block.groups.length)delete block.groups;
}
function moveGroupedRows(block,ids,direction){
  if(!block.groups?.length)return moveLayers(block.rows,ids,direction);
  function arrange(nodes){
    const chosen=new Set();
    for(const node of nodes){
      node.layerId=node.row?.layerId||node.layout;
      if(node.row?ids.has(node.layerId):node.layout.items.every(id=>ids.has(id)))chosen.add(node.layerId);
    }
    return moveLayers(nodes,chosen,direction).flatMap(n=>n.row?[n.row]:arrange(n.children));
  }
  return arrange(layoutTree(block));
}

// Project-local identifiers survive reordering. Old projects acquire them on first edit.
function assignLayers(p){
  const seen=new Set(),missing=[],groups=[];
  const styles=new Map(cardPresets(p.cardPresets).filter(item=>item.id).map(item=>[item.id,item]));
  let serial=Number.isSafeInteger(p.layerSerial)&&p.layerSerial>=0&&p.layerSerial<1e12?p.layerSerial:0;
  function visit(node){
    const id=node.layerId;
    if(typeof id==='string'&&/^l[1-9][0-9]{0,11}$/.test(id)&&!seen.has(id)){
      seen.add(id);serial=Math.max(serial,Number(id.slice(1)));
    }else missing.push(node);
  }
  for(const page of p.pages){
    visit(page);
    for(const section of page.blocks){
      visit(section);
      for(const row of section.rows){
        visit(row);
        if(row.cardPresetId){
          const preset=styles.get(row.cardPresetId);
          if(preset)applyCardPreset(row,preset,true);
          else delete row.cardPresetId;
        }
      }
      if(section.groups){
        const links=layoutRanges(section).map(({layout,start,end})=>({layout,rows:section.rows.slice(start,end+1)}));
        groups.push({section,links});
      }
    }
  }
  for(const node of missing){
    do{serial=serial>=999999999999?1:serial+1;}while(seen.has('l'+serial));
    node.layerId='l'+serial;seen.add(node.layerId);
  }
  for(const {section,links} of groups){
    if(links.length)section.groups=links.map(({layout,rows})=>({...layout,items:rows.map(r=>r.layerId)}));
    else delete section.groups;
  }
  p.layerSerial=serial;
  return p;
}
function copyLayer(item){
  const copy=structuredClone(item);
  function clear(node){
    delete node.layerId;
    node.blocks?.forEach(clear);
    // Preserve references until assignLayers issues new IDs to the clone.
    const ranges=node.groups?.length?layoutRanges(node):[];
    node.rows?.forEach(clear);
    if(ranges.length){
      node.rows.forEach((row,i)=>{row.layerId='copy-'+i;});
      node.groups=ranges.map(({layout,start,end})=>({...layout,items:node.rows.slice(start,end+1).map(r=>r.layerId)}));
    }
    if(node.kind==='shop')for(const row of node.rows)Object.assign(row,{sku:'',stock:'',hidden:true});
  }
  clear(copy);
  return copy;
}
function copyLayerRow(row,kind){
  const result=copyLayer(row);
  if(kind==='shop')Object.assign(result,{sku:'',stock:'',hidden:true});
  return result;
}
function pasteLayers(project,page,clip,targetId){
  const target=page.blocks.find(b=>b.layerId===targetId&&b.kind===clip.kind);
  if(!target||target.recordSource||!clip.rows.length||recordSignature(target)!==(clip.signature||'[]'))return [];
  let rows;
  if(clip.cut){
    const ids=new Set(clip.rows.map(r=>r.layerId));
    const source=page.blocks.filter(b=>b.kind===clip.kind);
    rows=source.flatMap(b=>b.rows.filter(r=>ids.has(r.layerId)));
    if(rows.length!==ids.size)return [];
    for(const b of source)removeLayerRows(b,ids);
  }else rows=clip.rows.map(r=>copyLayerRow(r,clip.kind));
  for(const row of rows)target.rows.push(row);
  assignLayers(project);
  const mapping=new Map(clip.rows.map((item,i)=>[item.layerId,rows[i].layerId]));
  if(clip.groups?.length){
    const extra=clip.groups.map(g=>({...g,items:g.items.map(id=>mapping.get(id))}));
    target.groups=[...(target.groups||[]),...extra];
    target.groups=layoutRanges(target).map(r=>r.layout);
  }
  return rows.map(row=>row.layerId);
}
function moveLayers(rows,ids,direction){
  const result=rows.slice();
  if(direction>0)result.reverse();
  for(let i=1;i<result.length;i++){
    if(ids.has(result[i].layerId)&&!ids.has(result[i-1].layerId))
      [result[i-1],result[i]]=[result[i],result[i-1]];
  }
  return direction>0?result.reverse():result;
}
const recordTypes={text:'Metin',number:'Sayı',date:'Tarih'};
function hasRecordSearch(block){
  return block.recordSearch===true&&!['intro','contact','shop','tabs'].includes(block.kind);
}
// A linked section owns its presentation, while the source owns all records.
function collectionSource(p,id){
  for(const page of p.pages){
    const block=page.blocks.find(b=>b.layerId===id);
    if(block&&!block.recordSource&&supportsRecordPage(block.kind))return {page,block};
  }
}
function linkedSection(source){
  if(source.recordSource||!source.layerId||!supportsRecordPage(source.kind))throw Error('Kaynak bölüm geçersiz.');
  return {...styling(source),kind:source.kind,title:source.title,reusable:false,
    recordSearch:hasRecordSearch(source),recordSource:source.layerId,rows:[]};
}
function resolveSection(p,block){
  if(!block.recordSource)return block;
  const source=collectionSource(p,block.recordSource)?.block;
  if(!source||source.kind!==block.kind||block.rows.length)throw Error('Bağlı koleksiyonun kaynağı geçersiz.');
  return {...block,rows:source.rows,groups:source.groups,recordFields:source.recordFields};
}
function detachSection(p,block){
  if(!block.recordSource)return;
  const copy=copyLayer(resolveSection(p,block));
  delete block.recordSource;
  block.rows=copy.rows;
  if(copy.groups)block.groups=copy.groups;
  if(copy.recordFields)block.recordFields=copy.recordFields;
}
function linkedViews(p,sources){
  const ids=new Set(sources.map(b=>b.layerId));
  return p.pages.flatMap(q=>q.blocks.filter(b=>b.recordSource&&ids.has(b.recordSource)&&!sources.includes(b)));
}
function hasPublishedFields(p){
  return p.pages.some(q=>q.blocks.some(b=>supportsRecordPage(b.kind)&&b.recordFields?.some(f=>f.visible)&&b.rows.some(r=>!r.hidden)));
}
function recordSchema(block){
  const fields=block.recordFields;
  if(fields===undefined)return [];
  if(!Array.isArray(fields)||fields.length>24)throw Error('Koleksiyon alanları geçersiz.');
  const used=new Set();
  return fields.map(field=>{
    if(typeof field?.id!=='string'||!/^f[1-9]\d{0,7}$/.test(field.id)||used.has(field.id)||
      typeof field.label!=='string'||!field.label.trim()||field.label.length>80||typeof field.type!=='string'||
      !Object.hasOwn(recordTypes,field.type))throw Error('Koleksiyon alanını kontrol et.');
    used.add(field.id);
    return {id:field.id,label:field.label.trim(),type:field.type,visible:field.visible===true};
  });
}
function recordSignature(block){
  return JSON.stringify(recordSchema(block));
}
function supportsRecordPage(kind){
  return !['intro','contact','shop','articles'].includes(kind);
}
function recordPageFields(row){
  const fields={};
  for(const [key,max] of [['recordBody',60000],['recordSlug',120]]){
    if(row[key]===undefined)continue;
    if(typeof row[key]!=='string'||row[key].length>max)throw Error('Kayıt ayrıntılarını kontrol et.');
    if(row[key].trim())fields[key]=row[key];
  }
  return fields;
}
function publicFacts(block,row){
  return recordSchema(block).filter(field=>field.visible&&row.recordValues?.[field.id]?.trim())
    .map(({label,type,id})=>({label,type,value:row.recordValues[id]}));
}
function recordData(schema,row){
  const values={};
  for(const {id,type} of schema){
    const value=row.recordValues?.[id];
    if(value===undefined||value==='')continue;
    if(typeof value!=='string'||value.length>2000||
      (type==='number'&&(!/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value)||!Number.isFinite(Number(value))))||
      (type==='date'&&(!/^\d{4}-\d\d-\d\d$/.test(value)||!Number.isFinite(Date.parse(value))||
        new Date(value).toISOString().slice(0,10)!==value)))throw Error('Koleksiyon değeri geçersiz.');
    values[id]=value;
  }
  return Object.keys(values).length?{recordValues:values}:{};
}
function markOptions(x={}){
  const number=(v,min,max,d)=>Number.isInteger(v)&&v>=min&&v<=max?v:d;
  return {symbol:number(x.symbol,0,12,0),ink:typeof x.ink==='string'&&validColor(x.ink)?x.ink:'#153d35',
    paper:typeof x.paper==='string'&&validColor(x.paper)?x.paper:'#f5e7c6',
    face:['sans','serif','mono'].includes(x.face)?x.face:'serif',
    gap:number(x.gap,0,48,16),scale:number(x.scale,50,100,90),
    pixels:typeof x.pixels==='string'&&/^[01]{64}$/.test(x.pixels)?x.pixels:'0'.repeat(64)};
}
function verifyProject(value){
  const requireValue=ok=>{if(!ok)throw Error('Geçersiz proje');};
  const fields=(o,keys)=>Object.fromEntries(keys.split(' ').map(k=>{
    requireValue(typeof o[k]==='string');
    if(k==='image'||k==='logo') requireValue(!o[k]||validImage(o[k]));
    return [k,o[k]];
  }));
  const p=value.version===undefined?migrate(value):value;
  requireValue(p.version===2&&briefs.some(b=>b[0]===p.sector)&&validColor(p.color)
    &&layouts.includes(p.layout)&&Object.hasOwn(arts,p.art)&&Object.hasOwn(typefaces,p.font)
    &&phases.includes(p.phase)&&Array.isArray(p.pages)&&p.pages.length);
  const clean=fields(p,'sector brand contact color layout art font logo url phone address client notes phase projectName');
  if(p.visualVersion===1)clean.visualVersion=1;
  if(p.editorial===1)clean.editorial=1;
  if(typeof p.whatsapp==='string'&&p.whatsapp.trim())clean.whatsapp=p.whatsapp.trim();
  if(p.favicon){
    requireValue(typeof p.favicon==='string'&&validImage(p.favicon));
    clean.favicon=p.favicon;
  }
  if(p.mark&&typeof p.mark==='object')clean.mark=markOptions(p.mark);
  for(const key of ['quote','maintenance','plan','handover'])clean[key]=typeof p[key]==='string'?p[key]:'';
  const result={...clean,designLocks:designLocks(p),...studioOptions(p),...visualOptions(p),version:2,pages:p.pages.map(q=>{
    requireValue(Array.isArray(q.blocks)&&['intro','contact'].every(k=>{
      const count=q.blocks.filter(b=>b.kind===k).length;
      return count===1||(q.canvas===true&&count===0);
    }));
    requireValue(!q.mobileImage||(typeof q.mobileImage==='string'&&validImage(q.mobileImage)));
    return {layerId:q.layerId,...pageOptions(q),...fields(q,'name tag title description cta image alt'),next:q.next===true,blocks:q.blocks.map(b=>{
      requireValue(Object.hasOwn(kinds,b.kind)&&Array.isArray(b.rows));
      const schema=recordSchema(b);
      if(b.recordSource!==undefined)requireValue(typeof b.recordSource==='string'&&/^l[1-9]\d{0,11}$/.test(b.recordSource)&&!b.rows.length&&!schema.length&&!b.reusable);
      return {layerId:b.layerId,...(b.recordSource?{recordSource:b.recordSource}:{}),...(hasRecordSearch(b)?{recordSearch:true}:{}),...(schema.length?{recordFields:schema}:{}),...(Array.isArray(b.groups)?{groups:b.groups}:{}),...fields(b,'kind title'),...styling(b),rows:b.rows.map(r=>({layerId:r.layerId,...(validCardPresetId(r.cardPresetId)?{cardPresetId:r.cardPresetId}:{}),...recordData(schema,r),...fields(r,'tag title body image alt'),...itemOptions(r),...(b.kind==='articles'?articleFields(r):b.kind==='shop'?productFields(r,true):supportsRecordPage(b.kind)?recordPageFields(r):{})}))};
    })};
  })};
  const variants=cardPresets(p.cardPresets);
  if(variants.length)result.cardPresets=variants;
  const looks=sectionVariants(p.sectionVariants);
  if(looks.length)result.sectionVariants=looks;
  result.layerSerial=p.layerSerial;
  const links=result.pages.flatMap(page=>page.blocks.filter(b=>b.recordSource));
  if(links.length){
    const ids=new Map();
    for(const page of result.pages)for(const node of [page,...page.blocks,...page.blocks.flatMap(b=>b.rows)])
      ids.set(node.layerId,(ids.get(node.layerId)||0)+1);
    for(const link of links){
      if(ids.get(link.recordSource)!==1)throw Error('Bağlı koleksiyonun kaynağı eksik veya yinelenmiş.');
      resolveSection(result,link);
    }
  }
  return assignLayers(result);
}
function baseURL(p){
  try{
    const u=new URL(p.url.trim());
    if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)return '';
    return u.href.replace(/\/?$/,'/');
  }catch{return '';}
}
function planProductVariants(project,block,index,colors,sizes,stock){
  const source=block.rows[index],base=source.sku?.trim()||'';
  if(!skuPattern.test(base))throw Error('Önce ürüne geçerli bir kalıcı ürün kodu (SKU) ver.');
  if(!/^\d{1,7}$/.test(stock))throw Error('Her yeni seçenek için 0–9999999 arasında ilk stok gir.');
  const key=s=>s.trim().normalize('NFC').toLocaleLowerCase('tr');
  function values(input,fallback){
    const result=new Map();
    for(const value of input.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean)){
      if(value.length>80)throw Error('Bir renk veya boyut en fazla 80 karakter olabilir.');
      if(!result.has(key(value)))result.set(key(value),value);
    }
    return result.size?[...result.values()]:[fallback?.trim()||''];
  }
  const group=variantGroup(source)||base;
  if(!variantGroup(source)&&block.rows.some(r=>variantGroup(r)===group))
    throw Error('Bu kodla başka bir grup var. Önce ürünün varyant grubunu belirle.');
  const used=new Set();
  for(const page of project.pages)for(const section of page.blocks){
    if(section.kind!=='shop')continue;
    for(const row of section.rows){
      const sku=row.sku?.trim().toLowerCase();
      if(!sku)continue;
      if(sku===base.toLowerCase()&&row!==source)throw Error('Seçili ürünün kodu başka bir kartta da kullanılıyor.');
      used.add(sku);
    }
  }
  const pair=(shade,size)=>JSON.stringify([key(shade||''),key(size||'')]);
  const present=new Set(block.rows.filter(r=>r===source||variantGroup(r)===group).map(r=>pair(r.shade,r.size)));
  const options=[],widths=values(sizes,source.size);
  let seq=1;
  for(const shade of values(colors,source.shade))for(const size of widths){
    if(present.has(pair(shade,size)))continue;
    if(options.length>=36)throw Error('Tek seferde en fazla 36 yeni seçenek oluşturabilirsin.');
    let sku;
    do{
      const suffix='-V'+seq++;
      sku=base.slice(0,48-suffix.length)+suffix;
    }while(used.has(sku.toLowerCase()));
    used.add(sku.toLowerCase());
    options.push({shade,size,sku,stock,variantGroup:group});
  }
  if(!options.length)throw Error('Eklenecek yeni renk veya boyut yok.');
  return {group,options};
}
function variantGroup(row){
  return typeof row.variantGroup==='string'?row.variantGroup.trim().slice(0,60):'';
}
const skuPattern=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/;
const relatedLimit=4;
function relatedCodes(row){
  const codes=new Set();
  if(Array.isArray(row.related))for(const code of row.related){
    if(typeof code==='string'&&skuPattern.test(code))codes.add(code);
    if(codes.size===relatedLimit)break;
  }
  return [...codes];
}
function relatedTargets(rows){
  const targets=new Map();
  rows.forEach((row,i)=>{
    const sku=typeof row.sku==='string'?row.sku.trim():'';
    if(!row.hidden&&skuPattern.test(sku))targets.set(sku,targets.has(sku)?null:i);
  });
  for(const [code,index] of targets)if(index===null)targets.delete(code);
  return targets;
}
// Dosya başlığına ve içeriğe bak. Gömülü tamponlar dışında ağ isteğine izin verme.
function modelBytes(data){
  if(typeof data!=='string'||!data||data.length>4*Math.ceil(8*1024*1024/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))
    throw Error('Model boyutunu ve biçimini kontrol et.');
  const raw=atob(data);
  if(raw.length>8*1024*1024||raw.length<12)throw Error('En fazla 8 MiB boyutunda bir model seç.');
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes.buffer;
}
function validateModel(data){
  const bytes=modelBytes(data),view=new DataView(bytes);
  const word=i=>view.getUint32(i,true);
  const glb=word(0)===0x46546c67;
  const require=ok=>{if(!ok)throw Error('Gömülü kaynaklı, sıkıştırılmamış bir GLB veya glTF 2.0 modeli seç.');};
  if(glb)require(word(4)===2&&word(8)===bytes.byteLength&&word(16)===0x4e4f534a&&word(12)<=bytes.byteLength-20);
  const json=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(glb?bytes.slice(20,20+word(12)):bytes));
  require(json.asset?.version==='2.0'&&json.scenes?.length&&json.meshes?.length&&json.buffers?.length);
  require(!json.extensionsUsed?.some(name=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu','EXT_mesh_gpu_instancing'].includes(name)));
  let size=0,points=0;
  for(const [i,b] of json.buffers.entries()){
    require(Number.isSafeInteger(b.byteLength)&&b.byteLength>0&&(size+=b.byteLength)<=8*1024*1024);
    require((glb&&!i&&b.uri===undefined)||typeof b.uri==='string'&&/^data:application\/(?:octet-stream|gltf-buffer);base64,[A-Za-z0-9+/]+=*$/.test(b.uri));
  }
  require((json.images?.length||0)<=16);
  for(const image of json.images||[]){
    require(image.uri===undefined?Number.isInteger(image.bufferView)&&['image/jpeg','image/png','image/webp'].includes(image.mimeType):
      typeof image.uri==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(image.uri));
  }
  for(const accessor of json.accessors||[])require(Number.isSafeInteger(accessor.count)&&accessor.count>0&&(points+=accessor.count)<=1500000);
  const visited=new Set();
  let totalNodes=0;
  function visit(index,depth){
    const node=json.nodes?.[index];
    require(node&&Number.isInteger(index)&&depth<64&&++totalNodes<=2048&&!visited.has(index));
    visited.add(index);
    if(node.mesh!==undefined){
      for(const primitive of json.meshes[node.mesh].primitives){
        const count=json.accessors[primitive.indices??primitive.attributes.POSITION].count;
        require((points+=count)<=2400000);
      }
    }
    for(const child of node.children||[])visit(child,depth+1);
  }
  for(const scene of json.scenes){
    visited.clear();
    for(const index of scene.nodes||[])visit(index,0);
  }
  return data;
}
function productFields(row,includeModel=false){
  const group=variantGroup(row);
  const result=group?{variantGroup:group}:{};
  if(includeModel&&row.model3d)result.model3d=validateModel(row.model3d);
  const related=relatedCodes(row);
  if(related.length)result.related=related;
  for(const key of ['specs','care','dispatch']){
    if(typeof row[key]==='string'&&row[key].trim())result[key]=row[key];
  }
  return result;
}
function articleFields(r){
  const post={};
  for(const key of ['articleBody','articleAuthor','articleSlug','articleTags']){
    if(typeof r[key]==='string'&&r[key].trim())post[key]=r[key];
  }
  const date=r.articleDate;
  if(typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))
    &&new Date(date).toISOString().slice(0,10)===date)post.articleDate=date;
  return post;
}
function articleFiles(p,files=fileNames(p),includeRecords=false){
  const articles=new Map(),used=new Set(files.map(file=>file.slice(0,-5)));
  const items=[];
  p.pages.forEach((q,index)=>q.blocks.forEach((block,i)=>{
    const record=block.kind!=='articles';
    if(record&&(!includeRecords||!supportsRecordPage(block.kind)))return;
    for(const row of block.rows){
      if(row.hidden||!(record?row.recordBody:row.articleBody)?.trim())continue;
      items.push({row,record,back:files[index]+'#part-'+i,section:block.title,facts:publicFacts(block,row)});
    }
  }));
  for(const fixed of [true,false])for(const item of items){
    const {row,record}=item;
    const slug=record?row.recordSlug:row.articleSlug;
    if(Boolean(slug?.trim())!==fixed)continue;
    const path=allocateFile((record?'kayit-':'yazi-')+(fixed?slug:row.title),used);
    articles.set(row,{...item,path});
  }
  return articles;
}
function allocateFile(label,used){
  let slug=label.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-').slice(0,60).replace(/^-|-$/g,'')||'sayfa';
  if(/^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug))slug='sayfa-'+slug;
  let name=slug;
  for(let n=2;used.has(name);n++)name=slug+'-'+n;
  used.add(name);
  return name+'.html';
}
function fileNames(p){
  const used=new Set(['index','panel','checkout']);
  const names=['index.html'];
  // Allocate explicit addresses before automatic ones, even after reordering.
  for(const fixed of [true,false])p.pages.forEach((q,i)=>{
    if(!i||Boolean(q.slug?.trim())!==fixed)return;
    names[i]=allocateFile(fixed?q.slug:q.name,used);
  });
  return names;
}
function audit(p){
  const warnings=[];
  if(p.film&&!safeLink(p.film))warnings.push('Kapak videosu için doğrudan bir HTTPS adresi gir.');
  if(p.deadline&&(!p.notice?.trim()||!Number.isFinite(Date.parse(p.deadline+'+03:00'))))warnings.push('Sayaç için duyuru ve geçerli bitiş tarihi gerekli.');
  if(!p.brand.trim())warnings.push('Marka adını ekle.');
  const needsEmail=p.contact||p.book||p.inbox||p.orders||p.lodging||p.pages.some(q=>q.blocks.some(b=>['contact','newsletter','shop'].includes(b.kind)));
  if(needsEmail&&(!validEmail(p.contact)||/@example\.com$/i.test(p.contact))) warnings.push('Örnek e-posta yerine kendi adresini gir.');
  if(p.url&&!baseURL(p))warnings.push('Site adresini https:// ile ve sorgu parametresi olmadan gir.');
  if(p.phone&&!/^\+?[\d ()-]{6,25}$/.test(p.phone))warnings.push('Telefon numarasını kontrol et.');
  if(p.book&&scheduleError(studioOptions(p)))warnings.push(scheduleError(studioOptions(p)));
  if(p.whatsapp&&!whatsAppNumber(p.whatsapp))warnings.push('WhatsApp numarası geçersiz. Ülke koduyla yaz. Bağlantı yayımlanmayacak.');
  for(const link of [p.privacy,p.bookingLink])if(link&&!safeLink(link))warnings.push('Bağlantı için geçerli bir HTTPS adresi kullan.');
  const seen=new Set(),codes=new Set();
  let products=0;
  if((p.lodging||p.book||p.orders||p.inbox||p.pages.some(q=>q.blocks.some(b=>b.kind==='newsletter')))&&!safeLink(p.privacy)&&!p.privacyText?.trim())warnings.push('Formlar için gizlilik bağlantısını gözden geçir.');
  if((p.lodging||p.book||p.orders||p.inbox)&&baseURL(p)&&new URL(baseURL(p)).pathname!=='/')
    warnings.push('Sunuculu ZIP için siteyi alan adının kökünde çalıştır.');
  p.pages.forEach((q,i)=>{
    const warn=s=>warnings.push((q.name||'Sayfa '+(i+1))+' · '+s);
    if(!q.blocks.length)warn('Sayfa boş. Bileşen kütüphanesinden bir bölüm ekle.');
    if(!q.name.trim()||!q.title.trim()||(!q.cta.trim()&&q.blocks.some(b=>b.kind==='intro')))warn('Menü adı, başlık ve düğme gerekli.');
    const meta=metadata(p,q);
    if(q.seoTitle?.trim()&&meta.title.length>65)warn('Arama başlığı uzun. Kısaltmayı düşün.');
    if(!meta.description.trim()||meta.description.length>160)warn('SEO açıklaması için 1–160 karakter kullan.');
    if(seen.has(q.name.trim().toLocaleLowerCase('tr')))warn('Menü adları aynı.');
    seen.add(q.name.trim().toLocaleLowerCase('tr'));
    if(q.mobileImage&&!q.image)warn('Mobil kapak için önce ana görseli ekle.');
    if(q.image&&!q.alt.trim())warn('Kapak görselini kısaca tarif et.');
    for(const block of q.blocks){
      const b=resolveSection(p,block);
      const primary=['intro','contact'].includes(b.kind);
      const controls=primary?{'':cleanActionStyle(b.kind==='intro'?b.actionStyle:b.linkStyle)}:componentStyles(b);
      for(const [property,styles] of Object.entries(controls)){
        const label=primary?kinds[b.kind]:componentControls(b.kind)[property.slice(0,-5)][0];
        for(const [device,scope] of Object.entries(styles)){
          const base=actionWarnings(styles.base||{});
          for(const warning of actionWarnings({...styles.base,...scope})){
            if(device==='base'||!base.includes(warning))warn(label+' · '+cardDevices[device]+' · '+warning);
          }
        }
      }
      if(primary)continue;
      if(!b.title.trim()||!b.rows.some(r=>!r.hidden)||b.rows.some(r=>!r.hidden&&!r.title.trim()))warn(kinds[b.kind]+' içeriğini tamamla.');
      if(p.orders&&b.kind==='shop')for(const [k,r] of b.rows.entries()){
        if(r.hidden)continue;
        products++;
        if(p.paytr&&safeLink(r.link))warn('PayTR ve harici ürün bağlantısı birlikte etkin · '+r.title);
        try{
          const {id}=catalogItem(r,i+'-'+q.blocks.indexOf(b)+'-'+k,p.paytr);
          if(id&&codes.has(id))warn('Tekrarlanan ürün kodu · '+id);
          if(id)codes.add(id);
        }catch(error){warn(error.message);}
      }
      for(const row of b.rows){
        if(row.hidden||!row.cardStyle)continue;
        const style=cleanCardStyle(row.cardStyle);
        for(const [device,override] of Object.entries(style)){
          if(device!=='base'&&!override.color&&!override.background)continue;
          const ratio=cardContrast({...style.base,...override});
          if(ratio!==null&&ratio<4.5)
            warn((row.title||b.title)+' · '+cardDevices[device]+' · Yazı ve zemin renklerinin kontrastı düşük ('+ratio.toFixed(2)+':1).');
        }
      }
      if(b.rows.some(r=>r.link&&!safeLink(r.link)))warn('Geçersiz dış bağlantı. HTTPS kullan.');
      if(b.rows.some(r=>r.image&&!r.alt.trim()))warn(b.title+' görsellerine açıklama ekle.');
    }
  });
  if(p.orders&&!products)warnings.push('Sipariş almak için en az bir görünür ürün gerekli.');
  return warnings;
}
function check(p){return audit(p.version?p:migrate(p));}


// The wizard builds a static site from a brief. Only explicit sample rows are supplied.
const plans=[
  ['Program','Katılım','faq','Katılım için nasıl bilgi alabilirim?','Erzurum','Etkinlik detayları'],
  ['Menü','Rezervasyon','faq','Masa ayırtmak için ne yapmalıyım?','Antakya','Soframıza hoş geldin.'],
  ['Özellikler','Paketler','prices','Hangi paket bana uygun?','Ürün','Ürünle tanış.'],
  ['Projeler','Hakkımda','story','İş birliği için nasıl ulaşabilirim?','Portföy','Seçili çalışmalar.'],
  ['Yazılar','Dergi hakkında','story','Yazı gönderebilir miyim?','Yayın','Yeni okumalar.'],
  ['Hizmetler','Hakkımızda','story','Nasıl teklif alabilirim?','Kurumsal','Hizmetlerimizi keşfet.'],
  ['Dersler','Kayıt','faq','Derslere nasıl katılabilirim?','Eğitim','Öğrenmeye başla.'],
  ['Koleksiyon','Sipariş','faq','Nasıl sipariş verebilirim?','Koleksiyon','Koleksiyonu keşfet.']
];
// Her satır sektörün ana görselini, özet bölümünü ve iletişim çağrısını eşler.
const editorialPlans={
  'Etkinlik & organizasyon':['','Gecenin akışı','Katılım için yazın'],
  'Restoran & kafe':['brunch','Mutfaktan seçtiklerimiz','Masanızı ayırtın'],
  'SaaS & girişim':['','Nasıl çalışır?','Ürünü konuşalım'],
  'Portföy & kişisel':['print','Seçili işler','Birlikte çalışalım'],
  'Dergi & blog':['planet','Bu sayıda','Editöre yazın'],
  'Kurumsal':['','Uzmanlık alanları','Projenizi anlatın'],
  'Eğitim':['','Öğrenme yolculuğu','Kayıt bilgileri'],
  'E-ticaret vitrini':['potter','Atölyeden seçkiler','Sipariş soruları'],
  'Konaklama':['courtyard','Odaları keşfedin','Tarihlerinizi paylaşın'],
  'Emlak':['lounge','Öne çıkan ilanlar','Görüşme planlayın'],
  'Kuaför & bakım':['hair','Salonda','Randevu için yazın'],
  'Spor & fitness':['sprint','Ders akışı','İlk dersiniz'],
  'Bilim & kulüp':['stargaze','Buluşma programı','Kulübe ulaşın'],
  'Mimarlık':['museum','Seçili yapılar','Stüdyoya ulaşın'],
  'Sanat & sergi':['gallery','Sergiden işler','Ziyaret bilgileri'],
  'Fotoğrafçılık':['portrait','Fotoğraf serileri','Çekim planlayalım'],
  'Sağlık & klinik':['clinic','Klinik birimleri','Danışmaya ulaşın'],
  'Hukuk bürosu':['library','Hukuki danışmanlık','Görüşme talebi'],
  'Otomotiv':['coupe','Servis kapsamı','Servise ulaşın'],
  'İnşaat':['site','Sahadan projeler','Teklif isteyin'],
  'Turizm & seyahat':['trail','Yürüyüş rotaları','Rotanızı planlayın'],
  'Dernek & topluluk':['garden','Mahalle takvimi','Bize katılın'],
  'Oyun stüdyosu':['','Oyunlarımız','Ekibe ulaşın'],
  'Kreatif ajans':['boxes','Son projeler','Projenizi konuşalım']
};
const coverSubjects={
  banquet:'Işıklarla çevrili bahçede uzun davet sofrası',
  linen:'Zeytinliğe açılan taş odada uçuşan tül',
  lodge:'Yıldızlı gecede ışıkları yanan dağ evi',
  port:'Kıyı kasabasının limanında balıkçı tekneleri',
  apartment:'Geniş pencereli salonda ahşap mobilyalar',
  villa:'Deniz manzaralı taş evin havuzu',
  office:'Gün batımında şehir manzaralı ofis',
  concrete:'Ağaç gölgesinde beton saçak ve avlu',
  passage:'Tarihî çarşının tuğla kemerli geçidi',
  meze:'Şefin son dokunuşlarıyla üç meze tabağı',
  spices:'Çarşıda baharat tezgâhı',
  brunch:'Ağaçların altında kahvaltı sofrası',
  potter:'Çömlekçi çarkında biçimlenen kil',
  ivory:'Benekli açık renk sırlı fincanlar',
  cobalt:'Kobalt mavisi seramik kâseler',
  sculpture:'Kıvrımlı pişmiş toprak heykel',
  planting:'Bahçede fide diken eller',
  seedlings:'Laboratuvarda cam kaplarda yetişen filizler',
  runners:'Gün batımında kıyıda koşan sporcular',
  climb:'Kapalı salonda tırmanış yapan sporcu',
  therapy:'Fizyoterapist eşliğinde direnç bandı egzersizi',
  stylist:'Kısa saç kesiminden detay',
  reception:'Kemerli pencereden gün ışığı alan klinik danışması',
  wheel:'Klasik otomobilin deri direksiyonu ve göstergeleri',
  frame:'Şantiyede betonarme katlar ve vinç',
  mason:'Ustanın keskiyle işlediği taş',
  highlands:'Dağların arasındaki yayla evleri',
  luna:'Dağların üzerinde dolunay',
  trails:'Yıldızlı gecede virajlarda ışık izleri',
  stargaze:'Teleskopla gökyüzünü izleyen grup',
  platform:'Yağmurlu gecede istasyonda yalnız bir figür',
  puzzle:'Renkli basamaklardan oluşan bulmaca dünyası',
  bars:'Yarı saydam renkli bloklardan sütun grafiği',
  rings:'Karanlık tünelde ışık halkaları',
  pigment:'Turuncu ve kırmızı boyanın katmanları',
  cans:'Renkli soyut desenlerle kaplanmış kutular',
  planet:'Lacivert gökyüzünde halkalı gezegen illüstrasyonu',
  counsel:'Ahşap çalışma masasında dosya ve pirinç lamba',
  typeblocks:'Geometrik desenli ahşap baskı kalıpları',
  recycle:'Geri dönüşüm bandında renkli plastik parçaları',
  pylons:'Sis içinde köprünün beton ayakları',
  landscape:'Taş patika çevresinde süs otları',
  students:'Kafede sohbet eden dil öğrencileri',
  surf:'Kayalık kıyıya vuran turkuaz dalgalar',
  wetland:'Gün batımında sulak alan üzerinde uçan flamingolar',
  room:'Bahçeye açılan taş oda',loft:'Ahşap kirişli çatı odası',patio:'Ağaçların arasındaki bahçe katı',terrace:'Şehir manzaralı teras',
  house:'Taş cepheli konut',shelves:'İki katlı kitaplık',flats:'Bahçeli apartmanlar',arcade:'Sütunlu çarşı geçidi',
  market:'Sabah pazarında tezgâhlar',waves:'Kayalık kıyıda dalgalar',ferry:'Gün batımında vapur',plan:'Çizim masasında mimari maket',
  barber:'Ahşap tezgâh ve berber koltuğu',reformer:'Gün ışığında pilates stüdyosu',eye:'Yakın planda göz irisi',polish:'Siyah otomobilde ışığın yansıması',
  paint:'Mavi fırça izleri',stone:'Dengede duran taşlar',paper:'Kırmızı kâğıt kıvrımları',samples:'Tasarım masasında renk örnekleri',
  soda:'Turuncu içecek kutuları',jar:'Kil kavanozlar',coffee:'Sarı ambalaj tasarımı',synth:'Ses stüdyosunda sentezleyici',
  courtyard:'Zeytin ağacı ve taş kemerlerin yanında kahvaltı masası',museum:'Zeytin ağacına ve havuza açılan beton saçak',lounge:'Boğaz manzaralı salon',
  library:'Ceviz raflı hukuk kütüphanesi',clinic:'Gün ışığı alan diş muayene odası',hair:'Dalgalı bakır saçta ışığın yansıması',
  coupe:'Kırmızı klasik otomobilin farı',sprint:'Pistte koşan sporcu',site:'İnşaat sahasında betonarme katlar ve vinç',
  boat:'Turkuaz koyda yelkenli',portrait:'Işık ve gölgede siyah beyaz portre',screen:'Gün batımında açık hava sineması',
  wood:'Atölyede ahşap işçiliği',gallery:'Galeride kırmızı enstalasyon',print:'Çalışma masasında renkli baskılar',
  garden:'Mahalle bostanında çalışan gönüllüler',boxes:'Turuncu ve pembe ambalaj tasarımı',trail:'Dağ evlerinin arasındaki sırtta yürüyen grup',
  suma:'Antakya mutfağından meze ve pide',torna:'Seramik vazo ve kâseler',atlas:'Samanyolu altında gözlemevi'
};
function setExampleImage(item,subject){
  if(!subject||item.image||typeof photoSets==='undefined')return;
  const image=photoSets.editorial?.[subject]||photoSets[subject]?.[0];
  if(image&&coverSubjects[subject])Object.assign(item,{image,alt:coverSubjects[subject]});
}
function illustrateRows(block,subjects){
  subjects?.forEach((name,i)=>{if(block.rows[i])setExampleImage(block.rows[i],name);});
}
function directProject(p,subject,catalog=true){
  if(catalog)p.menuLimit??=760;
  p.editorial=1;
  const q=p.pages[0];
  const contact=q.blocks.find(b=>b.kind==='contact');
  if(contact)contact.title=editorialPlans[p.sector][2];
  setExampleImage(q,subject);
  if(catalog&&q.image){
    if(['banquet','landscape','port','concrete','office','apartment','students','reception'].includes(subject))q.coverFormat='spread';
    if(['stylist','counsel','mason','sculpture','ivory','wheel','seedlings'].includes(subject))q.coverFormat='portrait';
  }
  return p;
}
// Ana sayfa seçkisi ayrı düzenlenir. Ürün, fiyat, stok ve sipariş kaydı yalnız katalogda kalır.
function homeSelection(p,source,photos){
  const kind=source.kind;
  const format=['menu','schedule','courses'].includes(kind)?kind:'features';
  const cards=source.rows.slice(0,3).map((r,i)=>{
    const item={...row([kind==='shop'?r.category:r.tag,r.title,r.body]),image:r.image,alt:r.alt};
    if(photos&&typeof photoSets!=='undefined'&&['menu','shop'].includes(kind)){
      item.image=photoSets[kind==='menu'?'suma':'torna'][i+1];
      item.alt=r.title;
    }
    return item;
  });
  return {kind:format,title:editorialPlans[p.sector][1],rows:cards,
    placement:format==='features'?(cards.length===3?'trio':'pair'):'auto'};
}
// Sihirbaz örnekleri normal, düzenlenebilir bölümlerdir. Yalnız yeni projeye eklenir.
function editorialSection(sector,photos){
  const questions=(title,...pairs)=>({kind:'faq',title,rows:pairs.map(([ask,answer])=>row(['',ask,answer]))});
  const note=(title,tag,headline,body,photo)=>{
    const item=row([tag,headline,body]);
    if(photos)setExampleImage(item,photo);
    return {kind:'story',title,rows:[item]};
  };
  const steps=(title,...pairs)=>({kind:'timeline',title,rows:pairs.map(([name,body],i)=>row(['0'+(i+1),name,body]))});
  switch(sector){
    case 'Etkinlik & organizasyon':return questions('Yola çıkmadan',
      ['Teleskop getirmem gerekir mi?','İlk gözleminiz için çıplak gözle gökyüzünü tanımak yeterli. Dürbününüz varsa yanınıza alabilirsiniz.'],
      ['Gece nasıl giyinmeli?','Dağda sıcaklık güneş battıktan sonra hızla düşer. Rüzgârlık ve sıcak bir katman alın.']);
    case 'Restoran & kafe':return note('Pazar dönüşü','Antakya','Zahterin zamanı','Taze zahteri sabah pazarından alıp yapraklarını tek tek ayıklıyoruz. Nar ekşisiyle zeytinyağını sofraya gelmeden hemen önce ekliyoruz.','market');
    case 'SaaS & girişim':return steps('İlk projeniz',['İşleri toplayın','Her göreve bir sorumlu ve teslim günü ekleyin.'],['Haftayı düzenleyin','Çakışan teslimleri takvimde yan yana görün.'],['Ekibe açın','Planı paylaşın, değişiklikleri görev üzerinden konuşun.']);
    case 'Portföy & kişisel':return note('Masanın başında','Süreç','Önce kâğıt','Bir kapağa başlarken kitabın sırtını, raftaki yerini ve sayfaların sesini düşünüyorum. Ekrana geçmeden küçük bir maket yapıyorum.','samples');
    case 'Dergi & blog':return note('Editörden','Gözlem defteri','Gecenin ilk rengi','Gün batımından sonra ufka bir süre daha bakın. Maviyle turuncunun arasındaki o ince şerit bu sayının çıkış noktasıydı.','ferry');
    case 'Kurumsal':return steps('Birlikte nasıl çalışırız?',['Yerinde inceleme','Yapının çevresini, ışığını ve günlük kullanımını birlikte inceliyoruz.'],['Tasarım','Plan seçeneklerini malzeme örnekleriyle karşılaştırıyoruz.'],['Uygulama','Çizimleri ve saha takvimini aynı dosyada topluyoruz.']);
    case 'Eğitim':return questions('Derse hazırlık',['Nereden başlamalıyım?','İlk dersten önce birkaç akşam aynı saatte gökyüzünü inceleyin. Değişen noktaları not alın.'],['Hangi araçlar gerekli?','Başlangıç için gözlem defteri, kalem ve tarih bilgisi yeterli.']);
    case 'E-ticaret vitrini':return questions('Seramik bakımı',['İlk kullanımdan önce','Yumuşak bir süngerle elde yıkayıp tamamen kurutun.'],['Sır nasıl korunur?','Ani sıcaklık değişimlerinden ve aşındırıcı temizlik ürünlerinden kaçının.']);
    case 'Konaklama':return questions('Konaklama öncesi',['Hangi odayı seçmeliyim?','Bahçeye doğrudan çıkmak için Avlu odasını, gün batımını terastan izlemek için Çatı süitini tercih edebilirsiniz.'],['Uygun tarihleri nasıl sorabilirim?','Giriş ve çıkış günlerini, konuk sayısını ve oda tercihinizi yazın. Rezervasyon için tesisten onay bekleyin.']);
    case 'Emlak':return questions('Evi gezerken',['Görüşme öncesinde ne paylaşmalıyım?','İlan adını, taşınmayı düşündüğünüz tarihi ve sizin için önemli olan özellikleri yazın.'],['Metrekareyi nasıl karşılaştırırım?','Net kullanım alanını, balkon ve ortak alanları ayrı ayrı sorun.']);
    case 'Kuaför & bakım':return note('Renk danışmanlığı','Ton seçimi','Gün ışığında karar','İstediğiniz tonu birlikte seçerken saçınızın doğal rengini ve önceki işlemleri değerlendiriyoruz. Sevdiğiniz bir fotoğrafı yanınızda getirebilirsiniz.','samples');
    case 'Spor & fitness':return questions('İlk antrenman',['Hangi grubu seçmeliyim?','Ders temposunu ve deneyiminizi eğitmenle paylaşarak başlayın.'],['Yanımda ne getirmeliyim?','Hareketi kısıtlamayan giysi, temiz salon ayakkabısı, su ve havlu yeterli.']);
    case 'Bilim & kulüp':return steps('Gözlem defteri',['Konum','Gözlem yerini, saati ve hava durumunu yaz.'],['Çizim','Ay üzerindeki aydınlık ve karanlık alanları işaretle.'],['Karşılaştırma','Bir sonraki buluşmada aynı bölgeyi bulup iki çizimi karşılaştır.']);
    case 'Mimarlık':return note('Ofis defteri','Maket','Gölgenin ölçüsü','Plan üzerinde çizgi gibi duran bir saçak, öğle ışığında bütün avluyu değiştirir. İlk maketleri pencere önünde farklı saatlerde fotoğraflıyoruz.','plan');
    case 'Sanat & sergi':return note('Atölyeden','Malzeme','Kâğıdın tuttuğu ışık','Aynı renkte iki yüzey arasındaki fark bazen tek bir kat izinden geliyor. Bu seride renkleri kâğıdı kesip bükerek ayırdım.','paper');
    case 'Fotoğrafçılık':return note('Saha defteri','Kıyı hattı','Dönüş yolunda','Gün batımına doğru kıyıdan yükseliyorum. Yelkenlinin ardında bıraktığı ince çizgi kaybolmadan son kareyi çekiyorum.','boat');
    case 'Sağlık & klinik':return questions('Ziyaret öncesi',['Randevu için nasıl ulaşırım?','Uygun olduğunuz gün ve saati danışmaya iletin. Sağlık bilgilerinizi e-postayla göndermeyin.'],['Randevu saatini değiştirebilir miyim?','Yeni bir saat belirlemek için danışmayla iletişime geçin.']);
    case 'Hukuk bürosu':return steps('İlk görüşme',['Konu','Gizli belgeleri eklemeden görüşmenin konusunu kısaca belirtin.'],['Hazırlık','Önemli tarihleri ve yanıt bekleyen sorularınızı sıralayın.'],['Görüşme','Kapsamı, takvimi ve olası çalışma yollarını değerlendirelim.']);
    case 'Otomotiv':return steps('Serviste',['Kabul','Aracı birlikte inceleyip talebinizi kaydediyoruz.'],['Onay','Parça ve işçilik kalemlerini işlemden önce paylaşıyoruz.'],['Teslim','Yapılan işlemleri ve bir sonraki kontrolü birlikte gözden geçiriyoruz.']);
    case 'İnşaat':return note('Uygulama','Detay','Çizimden şantiyeye','Sahaya geçmeden önce kesitleri, malzeme örneklerini ve uygulama sırasını aynı masada değerlendiriyoruz.','plan');
    case 'Turizm & seyahat':return questions('Yürüyüş hazırlığı',['Parkuru nasıl seçmeliyim?','Mesafe kadar irtifa farkını ve zemin türünü de karşılaştırın.'],['Çantada neler olmalı?','Su, yağmurluk, yedek katman ve çevrimdışı rota haritası hazırlayın.']);
    case 'Dernek & topluluk':return steps('Gönüllü ol',['Tanış','Hangi gün katılabileceğini yaz.'],['Birlikte üret','Tohum ayırma, dikim veya sulama ekibine katıl.']);
    case 'Oyun stüdyosu':return note('Geliştirme günlüğü','Yankı','Ekrana bakmadan','İlk prototipte mağaranın duvarlarını yalnız sesle tarif ettik. Ayak sesinin dönüş süresi, oyuncuya bir sonraki geçidin yerini söylüyor.','synth');
    case 'Kreatif ajans':return steps('Çalışma biçimimiz',['İlk görüşme','Ürünün kimlerle, nerede karşılaşacağını belirliyoruz.'],['Prototip','Tasarımları gerçek ölçekte basıp rafta deniyoruz.'],['Teslim','Üretim dosyalarıyla birlikte kullanım örneklerini hazırlıyoruz.']);
  }
}
// Sektörün ikinci sayfası seçimi, üçüncü sayfası bir sonraki adımı açıklar.
// Metinler oluşturma sırasında normal sayfa ve satır alanlarına kopyalanır.
const innerCopy={
  'Etkinlik & organizasyon':['Gün batımından son gözleme kadar gecenin akışını takip edin.','Buluşma noktası ve hazırlık','Etkinlik tarihini ve grup büyüklüğünü yazın. Hava durumuna göre kesinleşen buluşma noktasını yola çıkmadan kontrol edin.','Yanıma ne almalıyım?','Karanlıkta okumak için kırmızı ışık, sıcak bir içecek ve rüzgârlık alın.'],
  'Restoran & kafe':['Sofrayı soğuk mezelerle açın, ardından taş fırından çıkan sıcakları paylaşın.','Masa talebi','Gün, saat ve kişi sayısını birlikte iletin. Mutfaktan yanıt gelince masanız kesinleşir.','Gıda alerjimi nasıl bildiririm?','Hassasiyetinizi siparişten önce ekibe iletin. İçerikleri ve ortak hazırlık alanlarını birlikte değerlendirelim.'],
  'SaaS & girişim':['İlk iş kaydından haftalık rapora kadar ekibin aynı takvimi nasıl kullanacağını gör.','Ekibine göre seç','Bir çalışma alanıyla başla. Proje sayısı arttıkça ortak raporlama ve erişim seçeneklerini karşılaştır.'],
  'Portföy & kişisel':['Kâğıt, baskı ve mekân arasında gidip gelen çalışmalarım.','Çizim masasından','Bir işe önce küçük kâğıt maketlerle başlarım. Harf aralıklarını, kat izlerini ve rengin baskıda nasıl değiştiğini aynı masada denerim.','Proje önerileri','Yayınevi, sergi ve marka işleri için kapsamı, teslim tarihini ve baskı adedini paylaşabilirsiniz.'],
  'Dergi & blog':['Karanlık bir gökyüzünden şehir ışıklarına uzanan kısa okumalar.','Yayın çizgisi','Gözlem defterlerinde kalan ayrıntıları fotoğraf ve kısa denemelerle yayımlıyoruz. Her dosyayı tek bir soru etrafında kuruyoruz.','Katkıda bulun','Yazı fikrini kısa bir özet, örnek bir paragraf ve kullanmak istediğin görsellerin kaynaklarıyla ilet.'],
  'Kurumsal':['İlk yerleşim kararından yapının iç detaylarına kadar çalıştığımız ölçekler.','Çalışma yöntemimiz','Yapıyı farklı saatlerde ziyaret ediyoruz. Gün ışığının izlediği yol ve kullanıcıların günlük ritmi ilk çizimleri belirliyor.','Ön görüşme','Mevcut planı, konumu ve ihtiyaç listenizi gönderin. Görüşmede işin kapsamını ve teslim aşamalarını belirleyelim.'],
  'Eğitim':['Gökyüzünde bir hedef seç, parlaklığını ölç ve veriyi kendi grafiğine dönüştür.','İlk dersten önce','Katılmak istediğin dönemi ve gözlem deneyimini yaz. Başlangıç düzeyine uygun çalışma grubunu birlikte seçelim.','Teleskop gerekli mi?','İlk alıştırmalar örnek görüntülerle yapılabilir. Kendi verin varsa derse getirebilirsin.'],
  'E-ticaret vitrini':['Çamurun doğal rengini ve sırın fırında bıraktığı farklı izleri karşılaştırın.','Atölyeden teslimata','Parçanın adını, adedi ve teslimat şehrini yazın. Hazır ürünleri ve yeniden üretim süresini atölyeyle netleştirin.','Aynı sır her üründe aynı görünür mü?','Fırındaki konum ve sırın kalınlığı küçük ton farkları oluşturabilir. Takım için birlikte pişen parçaları sorabilirsiniz.'],
  'Konaklama':['Sabah avluya açılan bir kapı mı, akşam bağlara bakan bir pencere mi?','Tarih ve oda seçimi','Giriş ve çıkış günlerini, konuk sayısını ve oda tercihinizi yazın. Talebiniz işletmeden onay geldiğinde kesinleşir.','Odayı seçerken neye dikkat etmeliyim?','Merdivensiz erişim veya sessiz bir oda istiyorsanız tarih talebinizle birlikte belirtin.'],
  'Emlak':['Bahçenin kullanımından çatının ışığına kadar evlerin gündelik hayata etkisini karşılaştırın.','Yerinde inceleme','İlanın adını ve size uygun iki saat aralığını paylaşın. Ziyaret öncesi adresi ve müsaitliği teyit edin.','Görüşmeye nasıl hazırlanabilirim?','Önemli mobilyaların ölçülerini ve aidat, ulaşım, cephe gibi sorularınızı yanınıza alın.'],
  'Kuaför & bakım':['Saçın doğal dokusuna ve evde ayırabildiğiniz zamana uygun işlemi seçin.','Salona gelmeden','Düşündüğünüz işlemi ve uygun günlerinizi iletin. Renk değişimi için son uygulamanın tarihini de ekleyin.','Örnek fotoğraf getirebilir miyim?','Gün ışığında çekilmiş bir fotoğraf, istediğiniz tonu ve kesimi birlikte değerlendirmemizi kolaylaştırır.'],
  'Spor & fitness':['Kuvvet ve esneklik çalışmalarını haftalık takvimine göre sırala.','Antrenman düzenini seç','Tek dersle salonu tanı veya düzenli katılacağın günler için bir grup belirle.'],
  'Bilim & kulüp':['İlk kez teleskop kuranlarla deneyimli gözlemcilerin buluştuğu geceler.','Gözlem grubuna katıl','Etkinliğin adını ve katılımcı sayısını yaz. Gözlem öncesinde hava durumunu ve buluşma saatini kontrol et.','Işık kullanabilir miyim?','Gözlerin karanlığa alışması için beyaz ışık yerine düşük seviyeli kırmızı bir fener kullan.'],
  'Mimarlık':['Bir evin eşiğinden bir kütüphanenin okuma salonuna, farklı ölçeklerde mekânlar.','Ölçek ve malzeme','Planla birlikte kesit ve maket üretiyoruz. Gölgenin gün içindeki hareketi açıklıkların ölçüsünü, yerel malzemeler yüzeyleri belirliyor.','Yeni işler','Arsanın konumunu, mevcut çizimleri ve kullanım ihtiyacını ilk görüşmeden önce paylaşabilirsiniz.'],
  'Sanat & sergi':['Yüzeye yaklaştıkça görünür olan katlar, tekrarlar ve renk geçişleri.','Atölye notları','Bir rengi kurumasını bekleyerek yeniden sürüyorum. Alttaki katı tümüyle örtmeden bırakmak resme zamanın izini ekliyor.','Eser bilgisi','Ölçü, teknik veya sergileme koşulları için ilgilendiğiniz eserin adıyla yazabilirsiniz.'],
  'Fotoğrafçılık':['Pazarın açılışından son vapura, kıyıda geçen bir günün üç ayrı ritmi.','Kadrajın dışında','Bir yere tekrar tekrar dönerek çalışıyorum. Aynı köşede sabahın sesiyle akşamın ışığı bambaşka hikâyeler anlatıyor.','Baskı ve lisans','Kullanım alanı, baskı boyutu ve ilgilendiğiniz seriyi belirterek iletişime geçebilirsiniz.'],
  'Sağlık & klinik':['Ziyaretinizi planlarken değerlendirme ve takip süreçlerini inceleyin.','Görüşme hazırlığı','İlgili birimi ve uygun zamanlarınızı danışmaya bildirin. Sağlık belgelerinizi açık e-postayla göndermeyin.','Yanımda ne getirmeliyim?','Varsa önceki tetkiklerinizi ve kullandığınız ilaçların listesini görüşmeye getirin.'],
  'Hukuk bürosu':['İş ve ticaret ilişkilerinde danışmanlık ve uyuşmazlık süreçleri.','İlk görüşme','Önce talebin kapsamını ve varsa yaklaşan süreleri değerlendiriyoruz. Çalışma koşullarını dosyaya başlamadan önce yazılı olarak belirliyoruz.','Belge paylaşımı','İlk mesajınızda gizli belge göndermeden konu başlığını iletin. Belge aktarımı için büroyla uygun kanalı belirleyin.'],
  'Otomotiv':['Kilometreye ve mevsime göre araç kontrolünün kapsamını inceleyin.','Servis kaydı','Marka, model, kilometre ve son bakım tarihini iletin. Varsa uyarı ışıklarını belirtin.','İşlem öncesi fiyat alabilir miyim?','Parça ve işçilik kalemlerini ayrı gösteren bir teklif isteyin. Ek işlemler için onay yöntemini netleştirin.'],
  'İnşaat':['Konut ve ticari yapılarda uygulama aşamalarını sahadan takip edin.','Şantiye düzeni','İş programını tedarik takvimiyle birlikte oluşturuyoruz. Her aşamada sahadaki ilerlemeyi ölçüm ve fotoğraflarla kayıt altına alıyoruz.','Teklif talebi','Yapının konumunu, yaklaşık alanını ve mevcut proje aşamasını paylaşarak kapsam görüşmesi isteyebilirsiniz.'],
  'Turizm & seyahat':['Yayla yollarını ve dağ geçitlerini mevsime ve yürüyüş süresine göre inceleyin.','Çantada neler olmalı?','Bileği destekleyen ayakkabı, yağmurluk ve su alın. Yüksekte hava hızla değişir, kat kat giyinin.','Rota bana uygun mu?','Toplam mesafe ve irtifa farkını rehberden öğrenin. Önceki yürüyüş deneyiminize göre bir parkur seçin.'],
  'Dernek & topluluk':['Birlikte fide paylaşacağımız ve bostanda çalışacağımız günler.','İlk bostan günü','Katılmak istediğin buluşmayı yaz. İlk gün alanı tanıyıp sana uygun bir işi birlikte seçelim.','Kendi aletimi getirmeli miyim?','Varsa eldivenini getir. Ortak ekipman durumunu ve ihtiyaç listesini ekipten öğrenebilirsin.'],
  'Oyun stüdyosu':['Sesle yön bulduğun odalardan yörüngedeki istasyonlara uzanan oyunlar.','Prototip günlüğü','Önce tek bir mekanik kuruyoruz. Oyuncunun ilk dakikada verdiği kararlar bölüm tasarımını ve ses ipuçlarını şekillendiriyor.','Oyun testleri','Denemek istediğin oyunu, cihazını ve kullandığın kontrol yöntemini yazarak test grubuna başvurabilirsin.'],
  'Kreatif ajans':['Ambalaj, yayın ve hareketli kimlik için seçili projeler.','Fikirden uygulamaya','Bir kimliği önce en küçük yüzeyinde deniyoruz. Etiket, ekran ve baskı örneklerini yan yana koyarak görsel dili geliştiriyoruz.','İlk toplantı','Markanın hedefini, teslim tarihini ve ihtiyaç duyduğun mecraları yaz. İlk toplantıda öncelikleri netleştirelim.']
};
function innerSection(p,kind,question){
  const [,title,body,next,answer]=innerCopy[p.sector];
  if(kind==='prices'){
    const tiers=p.sector==='Spor & fitness'
      ?[['Tek ders','Tanışma','Ders temposunu ve ekipmanı eğitmenle birlikte tanı.'],['Haftada iki gün','Grup','Seçtiğin iki saat için düzenli bir antrenman planı kur.']]
      :[['Tek kişi','Kişisel','Bir çalışma alanında görevleri ve teslim günlerini takip et.'],['Ortak alan','Ekip','Sorumluları belirle, projeleri paylaş ve haftalık raporları karşılaştır.']];
    return {kind,title,rows:tiers.map(row)};
  }
  return {kind,title:kind==='faq'?'Sık sorulan sorular':'Çalışma notları',rows:kind==='faq'?[row(['',question,body]),row(['',next,answer])]:
    [row([p.brand,title,body]),row(['',next,answer])]};
}
function homeLinkOptions(sector){
  const primary=supportsRecordPage(sectors[sector]),prices=plans[sector][2]==='prices';
  return {'':'Bağımsız düzenle',...(primary?{primary:plans[sector][0]+' sayfasından güncelle'}:{}),
    ...(prices?{prices:'Fiyatları da ana sayfada göster ve güncelle'}:{}),
    ...(primary&&prices?{both:'Seçki ve fiyatları birlikte güncelle'}:{})};
}
function generate({density,aesthetic,extended=true,homeLink='',samples='auto',cover='',alt='',palette=[],sector=0,brand='',description='',contact='',phone='',address='',whatsapp='',layout='',multi=true,tag='',title=''}={}){
  const p=fresh(sector),home=p.pages[0];
  Object.assign(p,visualOptions({density,aesthetic}));
  const [main,second,kind,question,,heading]=plans[sector];
  p.brand=brand.trim()||p.brand;p.contact=contact.trim()||p.contact;
  Object.assign(p,{phone:phone.trim(),address:address.trim(),whatsapp:whatsapp.trim()});
  home.description=description.trim()||home.description;
  home.title=title.trim()||(brand.trim()?heading:home.title);
  home.tag=tag.trim()||(brand.trim()?p.sector:home.tag);
  if(layout){
    p.layout=layout;
    const match=industryCatalog[p.sector]?.find(entry=>entry.layout===layout);
    if(match)Object.assign(p,{color:match.color,art:match.art});
  }
  if(validImage(cover)){
    home.image=cover;home.alt=alt.trim();
    if(validColor(palette[0]))p.color=palette[0];
  }
  const series={
    'Portföy & kişisel':['paper','paint','stone'],'Kurumsal':['plan','lounge'],
    'Konaklama':['room','loft'],'Emlak':['patio','terrace'],'Mimarlık':['house','shelves'],
    'Sanat & sergi':['paint','stone'],'Fotoğrafçılık':['market','waves','ferry'],
    'İnşaat':['flats','arcade'],'Kreatif ajans':['print','coffee','gallery']
  };
  const photos=samples!=='art';
  if(photos)illustrateRows(home.blocks[1],series[p.sector]);
  if(density==='modern'){
    p.menuLimit=760;
    if(!palette.length&&!layout){
      const accent={'Spor & fitness':'#f4e8d9','Portföy & kişisel':'#2545bd','Otomotiv':'#222427','Kreatif ajans':'#ffc5ab'};
      p.color=accent[p.sector]||p.color;
    }
  }
  const extra=innerSection(p,kind,question);
  const [summary,heading2]=innerCopy[p.sector];
  if(!layout&&photos&&density==='modern'){
    if([9,13,14,23].includes(sector))home.coverFormat='spread';
    if([5,10,16,17].includes(sector)||(sector===15&&!validImage(cover)))home.coverFormat='portrait';
  }
  if(multi){
    const detail=newPage(main,sectors[sector]),info=newPage(second,kind);
    detail.blocks[1]=structuredClone(home.blocks[1]);
    if(detail.blocks[1].title===main)detail.blocks[1].title=editorialPlans[p.sector][1];
    info.blocks[1]=extra;
    for(const q of [detail,info]){
      q.coverFormat='band';
      q.tag=p.brand;
      q.blocks.at(-1).title=editorialPlans[p.sector][2];
    }
    detail.description=summary;detail.cta=detail.blocks[1].title;
    info.description=kind==='prices'?innerCopy[p.sector][2]:heading2;
    if(kind==='story'){
      extra.title=heading2;
      extra.rows[0].title=extra.rows[0].tag;
      extra.rows[0].tag='';
      info.description=innerCopy[p.sector][3];
    }
    info.cta=extra.kind==='prices'?'Seçenekleri karşılaştır':extra.kind==='faq'?'Sorulara bak':'Devamını oku';
    home.blocks[1]=homeSelection(p,detail.blocks[1],photos);
    if(photos&&['menu','shop'].includes(detail.blocks[1].kind)){
      detail.blocks[1].rows.forEach((item,i)=>{
        const card=home.blocks[1].rows[i];
        if(card?.image&&!item.image)Object.assign(item,{image:card.image,alt:card.alt});
      });
    }
    if(extended)home.blocks.splice(2,0,editorialSection(p.sector,photos));
    home.next=true;
    p.pages.push(detail,info);
    if(homeLink&&Object.hasOwn(homeLinkOptions(sector),homeLink)){
      assignLayers(p);
      if(homeLink==='primary'||homeLink==='both'){
        const selected=linkedSection(detail.blocks[1]);
        selected.title=home.blocks[1].title;
        home.blocks[1]=selected;
      }
      if(homeLink==='prices'||homeLink==='both')home.blocks.splice(2,0,linkedSection(extra));
      assignLayers(p);
    }
  }else home.blocks.splice(2,0,extra);
  return directProject(p,photos?editorialPlans[p.sector][0]:'',false);
}

sectors.push('portfolio','portfolio','features','schedule','schedule','portfolio','portfolio');
plans.push(
  ['Odalar','Konaklama','faq','Müsaitlik bilgisi nasıl alınır?','','Odaları keşfet.'],
  ['İlanlar','Görüşme','faq','Yerinde görme talebi nasıl iletilir?','','Yaşam alanları.'],
  ['Hizmetler','Randevu','faq','Nasıl randevu alabilirim?','','Stüdyomuza hoş geldin.'],
  ['Program','Üyelik','prices','','','Harekete geç.'],
  ['Etkinlikler','Katılım','faq','Nasıl katılabilirim?','','Bilimi birlikte keşfet.'],
  ['Projeler','Ofis','story','','','Mekânlar ve fikirler.'],
  ['Eserler','Sanatçı','story','','','Yeni eserler.']
);
for(const [,kind,plan] of sectorPacks){sectors.push(kind);plans.push(plan);}
const treatments={plain:'Sade',line:'Çerçeve',soft:'Yumuşak',ink:'Koyu',accent:'Vurgu',paper:'Kâğıt',shadow:'Gölgeli',badge:'Afiş'};
const placements={auto:'Özgün düzen',stack:'Tek sütun',pair:'İkili',trio:'Üçlü',mosaic:'Mozaik',free:'Serbest ızgara'};
function whatsAppNumber(value){
  if(typeof value!=='string'||!/^\+?[0-9 ()-]{8,32}$/.test(value.trim()))return '';
  let digits=value.replace(/\D/g,'');
  if(/^05\d{9}$/.test(digits))digits='9'+digits;
  else if(digits.startsWith('00'))digits=digits.slice(2);
  return /^[1-9]\d{7,14}$/.test(digits)?digits:'';
}
function safeLink(value){
  if(typeof value!=='string'||!/^https:\/\//i.test(value))return '';
  try{
    const u=new URL(value);
    return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';
  }catch{return '';}
}
const bound=(n,lo,hi,fallback)=>Number.isInteger(n)?Math.min(hi,Math.max(lo,n)):fallback;
function box(r){
  const width=bound(r.span,1,12,6);
  return {span:width,offset:bound(r.offset,0,12-width,0)};
}
// Yalnız burada tanımlı alt öğeler için CSS üret. Projeden seçici alınmaz.
const controlTargets={
  tabs:{
    control:['Diğer sekmeler',' .tab-strip>:is([role=tab][aria-selected=false],label:has(input:not(:checked)))'],
    activeTab:['Seçili sekme',' .tab-strip>:is([role=tab][aria-selected=true],label:has(input:checked))']
  },
  modal:{control:['Pencere açma düğmesi',' .read-more']},
  drawer:{control:['Çekmece açma düğmesi',' .read-more']},
  newsletter:{
    control:['Bülten düğmesi',' .bulletin button[type=submit]'],
    entry:['Bülten alanları',' .bulletin :is(input[type=email],select)']
  }
};
function componentControls(kind){
  return Object.hasOwn(controlTargets,kind)?controlTargets[kind]:{};
}
function componentStyles(block){
  const result={};
  for(const key of Object.keys(componentControls(block.kind))){
    const property=key+'Style';
    const value=cleanActionStyle(block[property]);
    if(Object.keys(value).length)result[property]=value;
  }
  return result;
}
function styling(b){
  const sectionStyle=cleanSectionStyle(b.sectionStyle);
  const visualStyle=b.kind==='intro'?cleanVisualStyle(b.visualStyle):{};
  const tagStyle=b.kind==='intro'?cleanCopyStyle(b.tagStyle):{};
  const actionStyle=b.kind==='intro'?cleanActionStyle(b.actionStyle):{};
  const linkStyle=b.kind==='contact'?cleanActionStyle(b.linkStyle):{};
  const copyStyle=['intro','contact'].includes(b.kind)?cleanCopyStyle(b.copyStyle):{};
  return {...componentStyles(b),...(Object.keys(visualStyle).length?{visualStyle}:{}),...(Object.keys(tagStyle).length?{tagStyle}:{}),
    ...(Object.keys(copyStyle).length?{copyStyle}:{}),...(Object.keys(linkStyle).length?{linkStyle}:{}),
    ...(Object.keys(actionStyle).length?{actionStyle}:{}),...(Object.keys(sectionStyle).length?{sectionStyle}:{}),reusable:b.reusable===true,tabletPad:bound(b.tabletPad,-1,14,-1),phonePad:bound(b.phonePad,-1,14,-1),radius:bound(b.radius,-1,48,-1),locked:b.locked===true,tone:Object.hasOwn(treatments,b.tone)?b.tone:'plain',
    placement:Object.hasOwn(placements,b.placement)?b.placement:'auto',
    spacing:bound(b.spacing,0,14,6),center:b.center===true};
}
// Only these properties and bounded primitive values can reach the stylesheet.
const cardBounds={rotation:[-180,180],marginTop:[0,160],marginBottom:[0,160],zIndex:[0,50],gradientAngle:[0,360],transitionMs:[0,2000],minHeight:[0,1200],maxWidth:[40,100],titleLeading:[100,200],padding:[0,64],radius:[0,64],title:[12,64],text:[12,32],weight:[100,900],leading:[100,220],border:[0,8],tracking:[-2,12],opacity:[20,100],grayscale:[0,100],brightness:[40,160]};
const cardDevices={base:'Ortak',tablet:'Tablet',phone:'Telefon'};
function cardBreaks(value){
  const {phone,tablet}=value||{};
  if(Number.isInteger(phone)&&phone>=320&&phone<=960&&
    Number.isInteger(tablet)&&tablet>phone&&tablet<=1920)return {phone,tablet};
  return {phone:680,tablet:1024};
}
function cleanCardStyle(input){
  const style={};
  for(const device of Object.keys(cardDevices)){
    const raw=input?.[device];
    if(!raw||typeof raw!=='object')continue;
    const out={};
    for(const [key,[min,max]] of Object.entries(cardBounds)){
      if(Number.isInteger(raw[key])&&raw[key]>=min&&raw[key]<=max)out[key]=raw[key];
    }
    for(const key of ['color','background','stroke','gradientEnd']){
      if(typeof raw[key]==='string'&&validColor(raw[key]))out[key]=raw[key];
    }
    if(['solid','linear'].includes(raw.fill))out.fill=raw.fill;
    if(['start','center','end'].includes(raw.placement))out.placement=raw.placement;
    if(['left','center','right'].includes(raw.align))out.align=raw.align;
    if(['sans','serif','mono'].includes(raw.font))out.font=raw.font;
    if(['solid','dashed','dotted','double'].includes(raw.borderStyle))out.borderStyle=raw.borderStyle;
    if(['solid','dashed','contrast'].includes(raw.focusRing))out.focusRing=raw.focusRing;
    if(['none','lift','outline'].includes(raw.hover))out.hover=raw.hover;
    if(['none','soft','deep','hard'].includes(raw.shadow))out.shadow=raw.shadow;
    if(Object.keys(out).length)style[device]=out;
  }
  return style;
}
const sectionNumbers={title:'Başlık boyutu',weight:'Başlık kalınlığı',tracking:'Harf aralığı',titleLeading:'Satır aralığı (%)',
  gap:'Kartlar arası boşluk',padding:'İç boşluk',radius:'Köşe yarıçapı',border:'Kenar kalınlığı',
  marginTop:'Üst dış boşluk',marginBottom:'Alt dış boşluk',minHeight:'En az yükseklik',maxWidth:'En fazla genişlik (%)',
  gradientAngle:'Degrade açısı',zIndex:'Katman sırası'};
const sectionChoices={fill:{solid:'Düz renk',linear:'Doğrusal degrade'},font:{sans:'Modern',serif:'Klasik',mono:'Teknik'},
  align:{left:'Sol',center:'Orta',right:'Sağ'},placement:{start:'Başta',center:'Ortada',end:'Sonda'},
  borderStyle:{solid:'Düz',dashed:'Kesikli',dotted:'Noktalı',double:'Çift'},
  shadow:{none:'Yok',soft:'Hafif',deep:'Belirgin',hard:'Keskin'}};
const sectionColors={color:'Yazı',background:'Zemin',gradientEnd:'Degrade bitiş',stroke:'Kenar'};
const actionNumbers={title:'Yazı boyutu',weight:'Yazı kalınlığı',tracking:'Harf aralığı',titleLeading:'Satır aralığı (%)',
  padding:'İç boşluk',radius:'Köşe yarıçapı',border:'Kenar kalınlığı',marginTop:'Üst dış boşluk',
  gradientAngle:'Degrade açısı',transitionMs:'Geçiş süresi (ms)'};
const actionChoices={fill:sectionChoices.fill,font:sectionChoices.font,borderStyle:sectionChoices.borderStyle,
  shadow:sectionChoices.shadow,hover:{none:'Yok',lift:'Yüksel',outline:'Çerçeve'},
  focusRing:{solid:'Düz',dashed:'Kesikli',contrast:'Çift renk'}};
const copyNumbers={title:'Yazı boyutu',weight:'Yazı kalınlığı',tracking:'Harf aralığı',titleLeading:'Satır aralığı (%)',
  padding:'İç boşluk',radius:'Köşe yarıçapı',border:'Kenar kalınlığı',marginTop:'Üst dış boşluk',marginBottom:'Alt dış boşluk',
  maxWidth:'En fazla genişlik (%)',gradientAngle:'Degrade açısı'};
const copyChoices={fill:sectionChoices.fill,font:sectionChoices.font,align:sectionChoices.align,placement:sectionChoices.placement,
  borderStyle:sectionChoices.borderStyle,shadow:sectionChoices.shadow};
const visualNumbers={brightness:'Parlaklık (%)',grayscale:'Gri ton (%)',opacity:'Opaklık (%)',radius:'Köşe yarıçapı',border:'Kenar kalınlığı'};
const visualChoices={borderStyle:sectionChoices.borderStyle,shadow:sectionChoices.shadow};
const visualColors={stroke:'Kenar'};
function cleanVisualStyle(input){
  return cleanElementStyle(input,visualNumbers,visualChoices,visualColors);
}
function cleanCopyStyle(input){
  return cleanElementStyle(input,copyNumbers,copyChoices);
}
const stateColors={hoverColor:'Üzerine gelince yazı',hoverBackground:'Üzerine gelince zemin',
  focusColor:'Odakta yazı',focusBackground:'Odakta zemin'};
const actionColors={...sectionColors,...stateColors};
function actionWarnings(style){
  const warnings=[];
  for(const [prefix,label] of [['','Normal'],['hover','Üzerine gelince'],['focus','Klavye odağı']]){
    const ink=style[prefix+'Color'],fill=style[prefix+'Background'];
    if(prefix&&!ink&&!fill)continue;
    if(!fill&&style.fill==='linear'&&style.gradientEnd)continue;
    const ratio=cardContrast({color:ink||style.color,background:fill||style.background});
    if(ratio!==null&&ratio<4.5)warnings.push(label+' · Yazı ve zemin kontrastı düşük ('+ratio.toFixed(2)+':1).');
  }
  return warnings;
}
function cleanActionStyle(input){
  const styles=cleanElementStyle(input,actionNumbers,actionChoices);
  for(const device of Object.keys(cardDevices)){
    for(const key of Object.keys(stateColors)){
      const color=input?.[device]?.[key];
      if(typeof color==='string'&&validColor(color))(styles[device]??={})[key]=color;
    }
  }
  return styles;
}
function cleanSectionStyle(input){
  return cleanElementStyle(input,sectionNumbers,sectionChoices);
}
function cleanElementStyle(input,numbers,choices,colors=sectionColors){
  if(!input)return {};
  const result={},styles=cleanCardStyle(input);
  for(const device of Object.keys(cardDevices)){
    const scope={};
    for(const [key,value] of Object.entries(styles[device]||{})){
      if(Object.hasOwn(numbers,key)||Object.hasOwn(choices,key)||Object.hasOwn(colors,key))scope[key]=value;
    }
    const gap=input[device]?.gap;
    if(Object.hasOwn(numbers,'gap')&&Number.isInteger(gap)&&gap>=0&&gap<=64)scope.gap=gap;
    if(Object.keys(scope).length)result[device]=scope;
  }
  return result;
}
function itemOptions(r){
  const frames=Array.isArray(r.frames)&&r.frames.length>=2&&r.frames.length<=36&&r.frames.every(f=>typeof f==='string'&&validImage(f))?r.frames:[];
  const details=Object.fromEntries(['subcategory','shade','size'].map(k=>[k,typeof r[k]==='string'?r[k].trim().slice(0,80):'']));
  const mobile=r.image&&typeof r.mobileImage==='string'&&validImage(r.mobileImage)?{mobileImage:r.mobileImage}:{};
  return {...box(r),...mobile,...(r.cardBreaks?{cardBreaks:cardBreaks(r.cardBreaks)}:{}),cardStyle:cleanCardStyle(r.cardStyle),frames,...details,category:typeof r.category==='string'?r.category:'',badge:typeof r.badge==='string'?r.badge:'',illustration:typeof r.illustration==='string'&&Object.hasOwn(cardArt,r.illustration)?r.illustration:'auto',focus:imageFocus(r.focus),sku:typeof r.sku==='string'?r.sku:'',stock:typeof r.stock==='string'?r.stock:'',link:safeLink(r.link),action:typeof r.action==='string'?r.action:'',hidden:r.hidden===true};
}
const weekdays=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
const durations=[15,30,45,60,90,120];
function holidays(s){return s.exceptions.split(/[,\s]+/).filter(Boolean);}
function scheduleError(s){
  if(s.end<=s.start)return 'Randevu bitiş saati başlangıçtan sonra olmalı.';
  if((s.end-s.start)*60<s.duration)return 'Randevu süresi çalışma aralığını aşıyor.';
  if(s.closed.length===7)return 'En az bir çalışma günü seç.';
  for(const date of holidays(s)){
    const ms=Date.parse(date+'T00:00:00Z');
    if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date)
      return 'Kapalı tarihleri YYYY-AA-GG biçiminde gir.';
  }
  return '';
}
function roomTypes(p){
  const result=[],keys=new Set(),labels=new Set(['standart oda']);
  for(const room of Array.isArray(p.roomTypes)?p.roomTypes:[]){
    if(typeof room?.id!=='string'||!/^r[a-z0-9]{8,36}$/.test(room.id)||keys.has(room.id))continue;
    keys.add(room.id);
    let name=typeof room.name==='string'?room.name.trim().normalize('NFC').slice(0,60):'';
    if(!name||labels.has(name.toLocaleLowerCase('tr'))){
      let n=result.length+2;
      do{name='Oda tipi '+n++;}while(labels.has(name.toLocaleLowerCase('tr')));
    }
    labels.add(name.toLocaleLowerCase('tr'));
    result.push({id:room.id,name,rooms:bound(room.rooms,1,100,1),roomSize:bound(room.roomSize,1,20,2)});
    if(result.length===9)break;
  }
  return result;
}
function studioOptions(p){
  const capacity=bound(p.capacity,1,100,1);
  const tables=p.book===true&&p.tables===true&&p.sector==='Restoran & kafe';
  const partyLimit=tables?bound(p.partyLimit,0,capacity,0):0;
  return {...(p.siteBreaks?{siteBreaks:cardBreaks(p.siteBreaks)}:{}),shell:shellName(p),footer:Object.hasOwn(footers,p.footer)?p.footer:'auto',book:p.book===true,tables,...(partyLimit?{partyLimit}:{}),inbox:p.inbox===true,orders:p.orders===true,customers:p.orders===true&&p.customers===true,paytr:p.orders===true&&p.paytr===true,
    ...(p.sector==='Konaklama'&&p.lodging===true?{lodging:true,rooms:bound(p.rooms,1,100,1),roomSize:bound(p.roomSize,1,20,2),...(p.roomTypes?.length?{roomTypes:roomTypes(p)}:{})}:{}),
    duration:durations.includes(p.duration)?p.duration:60,
    closed:weekdays.map((_,i)=>i).filter(i=>Array.isArray(p.closed)&&p.closed.includes(i)),
    exceptions:typeof p.exceptions==='string'?p.exceptions:'',
    start:bound(p.start,0,23,9),end:bound(p.end,1,24,18),capacity,
    ...(p.siteSearch===true?{siteSearch:true}:{}),
    ...Object.fromEntries(['privacyText','termsText','salesText'].filter(k=>typeof p[k]==='string'&&p[k].trim()).map(k=>[k,p[k]])),
    privacy:safeLink(p.privacy),bookingLink:safeLink(p.bookingLink)};
}
// Count groups as one grid item. A group with no visible descendants takes no track.
function sectionDirection(b,placement,tone,center){
  if(b.locked||b.placement==='free'||['intro','contact'].includes(b.kind))return null;
  const visible=node=>node.children?node.children.some(visible):!node.row.hidden;
  const size=layoutTree(b).filter(visible).length;
  const list=['menu','schedule','faq','courses'].includes(b.kind);
  if(size<2)placement='stack';
  else if((size===2||list)&&['mosaic','trio'].includes(placement))placement='pair';
  return {placement,tone,center:center&&!list};
}
// Görünüm varyantları içerik, özel alan, bağlantı veya katman kimliği içermez.
function sectionLook(block){
  const {locked,reusable,...look}=styling(block);
  return look;
}
function sectionVariants(input){
  const output=[],seen=new Set();
  if(!Array.isArray(input))return output;
  for(const variant of input.slice(0,50)){
    const kind=variant?.kind;
    if(typeof kind!=='string'||!Object.hasOwn(kinds,kind)||
       typeof variant.name!=='string'||!variant.look||typeof variant.look!=='object')continue;
    const name=variant.name.trim().slice(0,60),key=kind+'/'+name.toLocaleLowerCase('tr-TR');
    const look=sectionLook({...variant.look,kind});
    if(!name||seen.has(key)||look.placement==='free')continue;
    seen.add(key);
    output.push({kind,name,look});
  }
  return output;
}
function applySectionVariant(block,variant){
  if(block.locked||block.placement==='free'||block.kind!==variant.kind)return false;
  const [saved]=sectionVariants([variant]);
  if(!saved)return false;
  for(const key of Object.keys(componentControls(block.kind)))delete block[key+'Style'];
  delete block.sectionStyle;
  delete block.actionStyle;
  delete block.tagStyle;
  delete block.visualStyle;
  delete block.copyStyle;
  delete block.linkStyle;
  Object.assign(block,saved.look);
  return true;
}
function sectionAlternatives(b){
  const current=styling(b);
  const choices=[];
  for(const [layout,tone,center] of [
    ['stack','line',false],['pair','soft',false],['mosaic','ink',true],
    ['trio','paper',true],['stack','shadow',false],['pair','plain',true]
  ]){
    const patch=sectionDirection(b,layout,tone,center);
    if(!patch)return [];
    if(Object.keys(patch).some(key=>patch[key]!==current[key]))choices.push(patch);
  }
  return choices;
}
// Pair each cover with its own typography, navigation and section rhythm.
function variants(p){
  const directions=[
    ['dark','sans','ink','pair'],['print','serif','plain','stack'],
    ['float','sans','shadow','trio'],['tech','mono','badge','mosaic'],
    ['auto','serif','line','stack'],['index','sans','plain','pair'],
    ['center','serif','paper','trio'],['print','sans','soft','stack'],
    ['auto','serif','plain','stack'],['dark','sans','plain','trio']
  ];
  const used=new Set();
  return Array.from({length:5},(_,i)=>{
    const alt=structuredClone(design(p,i+1));
    const [preferred,font,tone,placement]=directions[(layouts.indexOf(p.layout)+i+1)%layouts.length];
    const shell=used.has(preferred)?Object.keys(shells).find(k=>!used.has(k)):preferred;
    used.add(shell);
    Object.assign(alt,generatedStyle(p,{shell,font,footer:['dark','directory','center','tech','plain'][i]}));
    alt.shell=shellName(alt);
    variantSettings.set(alt,favoriteStyle({...alt,placement,tone,footer:footerName(alt),composition:alt.composition||'standard'}));
    for(const q of alt.pages)for(const b of q.blocks){
      const style=sectionDirection(b,placement,tone,alt.shell==='center');
      if(style)Object.assign(b,style);
    }
    return alt;
  });
}

// Tasarım favorileri yalnızca görünümü saklar, müşteri projesini taşımaz.
const variantSettings=new WeakMap();
function favoriteStyle(source){
  if(!source||typeof source!=='object')return null;
  const {layout,color,font,art,shell,footer,composition,tone,placement}=source;
  if(![layout,color,font,art,shell,footer,composition,tone,placement].every(v=>typeof v==='string')||
    !layouts.includes(layout)||!validColor(color)||!Object.hasOwn(typefaces,font)||!Object.hasOwn(arts,art)||
    !Object.hasOwn(shells,shell)||!Object.hasOwn(footers,footer)||!Object.hasOwn(compositions,composition)||
    !Object.hasOwn(treatments,tone)||!['pair','trio','stack','mosaic'].includes(placement))return null;
  const format=typeof source.coverFormat==='string'&&Object.hasOwn(coverFormats,source.coverFormat)?{coverFormat:source.coverFormat}:{};
  return {layout,color,font,art,shell,footer,composition,tone,placement,...format};
}
function favoriteStyles(raw){
  if(!Array.isArray(raw))return [];
  const styles=new Map();
  for(const value of raw.slice(0,60)){
    const item=favoriteStyle(value);
    if(item)styles.set(JSON.stringify(item),item);
    if(styles.size===12)break;
  }
  return [...styles.values()];
}
function applyFavoriteStyle(project,source){
  const {tone,placement,coverFormat,...appearance}=favoriteStyle(source);
  const result=structuredClone(project);
  Object.assign(result,generatedStyle(project,appearance));
  if(coverFormat&&!designLocks(project).includes('cover'))result.pages[0].coverFormat=coverFormat;
  for(const q of result.pages)for(const b of q.blocks){
    const patch=sectionDirection(b,placement,tone,shellName(result)==='center');
    if(patch)Object.assign(b,patch);
  }
  return result;
}

// Compare editable structure rather than client names or text content.
function designScore(a,b){
  const signature=p=>p.pages.flatMap(q=>q.blocks.map(item=>{
    const style=styling(item);
    return [item.kind,style.placement,style.tone,style.center,style.spacing].join('/');
  }));
  const x=signature(a),y=signature(b);
  const matches=x.filter((s,i)=>y[i]===s).length;
  const points=(a.layout===b.layout?30:0)+(shellName(a)===shellName(b)?5:0)+(a.font===b.font?10:0)+
    (a.color===b.color?15:0)+((a.pages[0].image||a.art)===(b.pages[0].image||b.art)?10:0);
  return points+Math.round(30*matches/Math.max(x.length,y.length,1));
}
function brandPalette(pixels,includeNeutrals=false){
  const bins=new Map();
  for(let i=0;i<pixels.length;i+=4){
    const [r,g,b,a]=pixels.subarray(i,i+4);
    if(a<150)continue;
    const max=Math.max(r,g,b),min=Math.min(r,g,b);
    if(!includeNeutrals&&(min>232||max<22))continue;
    const key=(r>>5)*64+(g>>5)*8+(b>>5);
    const bin=bins.get(key)||{sum:[0,0,0],n:0,weight:0};
    bin.n++;bin.weight+=1+(max-min)/70;
    bin.sum[0]+=r;bin.sum[1]+=g;bin.sum[2]+=b;
    bins.set(key,bin);
  }
  const found=[];
  for(const bin of [...bins.values()].sort((a,b)=>b.weight-a.weight)){
    const rgb=bin.sum.map(v=>Math.round(v/bin.n));
    if(found.every(last=>Math.hypot(...rgb.map((x,i)=>x-last[i]))>55))found.push(rgb);
    if(found.length>=5)break;
  }
  return found.map(rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''));
}

// Presets combine independently editable controls. Each row selects a different
// arrangement for the page shell, artwork and content groups.
const collections={
  meze:['Antakya sofrası',8,'#ac391e','citrus','serif','plain','stack','auto'],
  orchard:['Zeytinlik',8,'#225743','sun','serif','line','pair','center'],
  goods:['Seramik dükkânı',9,'#954326','clay','sans','plain','trio','auto'],
  objects:['Nesneler',9,'#344e86','form','sans','line','pair','tech'],
  atlas:['Gece atlası',0,'#fac689','space','sans','ink','pair','dark'],
  dawn:['Şafak',0,'#f8b181','sun','serif','paper','stack','center'],
  sky:['Gök mekaniği',0,'#62e8de','form','mono','line','trio','tech'],
  harvest:['Hasat',1,'#af4723','citrus','serif','plain','stack','print'],
  atelier:['Çömlek atölyesi',1,'#784735','clay','serif','soft','pair','center'],
  gallery:['Galeri',1,'#194539','arch','sans','line','mosaic','index'],
  pulse:['Ürün lansmanı',2,'#5b41e6','form','sans','shadow','trio','float'],
  campus:['Kampüs',2,'#154b96','arch','serif','paper','pair','print'],
  essential:['Temel',2,'#186953','sun','sans','soft','stack','index'],
  acid:['Asit',3,'#d6ff59','form','mono','badge','mosaic','tech'],
  festival:['Festival',3,'#ff916b','citrus','sans','ink','pair','dark'],
  week:['Tasarım haftası',3,'#bcd9ff','arch','sans','line','trio','index'],
  night:['Gece seansı',4,'#c1e5fc','space','serif','ink','stack','dark'],
  hotel:['Butik otel',4,'#f4dab3','arch','serif','paper','pair','center'],
  scene:['Sahne',4,'#ec9875','sun','mono','line','mosaic','tech'],
  press:['Bağımsız yayın',5,'#bc3017','form','serif','plain','stack','print'],
  office:['Proje ofisi',5,'#0b534b','arch','sans','line','pair','index'],
  grove:['Bahçe',6,'#edd291','citrus','serif','soft','trio','center'],
  pottery:['Toprak',6,'#c89060','clay','sans','shadow','mosaic','float'],
  craft:['Zanaat',7,'#995036','clay','serif','soft','stack','print']
};
function applyCollection(p,key){
  const [,index,color,art,font,tone,placement,shell]=collections[key];
  Object.assign(p,generatedStyle(p,{composition:'standard',layout:layouts[index],color,art,font,shell,footer:'auto'}));
  for(const page of p.pages)for(const b of page.blocks){
    if(!b.locked&&!['intro','contact'].includes(b.kind)&&b.placement!=='free')
      Object.assign(b,{tone,placement,center:shellName(p)==='center'});
  }
}
const shells={auto:'Standart',dark:'Koyu şerit',center:'Ortalanmış',tech:'Teknik',print:'Gazete',index:'Sol dizin',float:'Yüzen menü'};
function shellName(p){return Object.hasOwn(shells,p.shell)?p.shell:'auto';}

// Integer kuruş throughout the payment path. Reject ambiguous thousands separators.
function priceInKurus(value){
  const m=String(value).trim().match(/^₺?\s*(\d{1,7})(?:[.,](\d{1,2}))?\s*(?:₺|TL|TRY)?$/i);
  if(!m)return null;
  const price=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));
  return price>0?price:null;
}
function productName(r){
  const {shade,size}=itemOptions(r);
  return [r.title,shade,size].filter(Boolean).join(' · ');
}
function catalogItem(r,fallback,paytr){
  const sku=(r.sku||'').trim(),initial=(r.stock||'').trim();
  if(sku&&!skuPattern.test(sku))throw Error('Ürün kodunda Latin harfi, rakam, kısa çizgi veya alt çizgi kullan.');
  if(initial!==''&&(!sku||!/^\d{1,7}$/.test(initial)))throw Error('Stok için kalıcı ürün kodu ve 0–9999999 arasında tam sayı gerekli.');
  if((r.shade||r.size||variantGroup(r))&&!sku)throw Error('Renk ve beden seçeneklerinin her birine kalıcı bir ürün kodu ver.');
  const minor=priceInKurus(r.tag);
  if(paytr&&(!minor||!sku))throw Error('PayTR için her ürüne benzersiz kod ve TL fiyatı gir. Örnek 125,50 ₺');
  return {id:sku||fallback,name:productName(r),price:r.tag,minor,stock:initial===''?null:Number(initial)};
}

// Absence of a density preserves the exact v2 layout. Overrides survive preset changes.
const densities={classic:'Mevcut düzen',minimal:'Minimal',modern:'Modern',rich:'Zengin',premium:'Premium',experimental:'Deneysel'};
const aesthetics={auto:'Yoğunluğa göre',minimal:'Minimalist',luxury:'Lüks',glass:'Cam efekti',brutal:'Brutalist',retro:'Retro',
  future:'Fütüristik',business:'Kurumsal',bento:'Bento',cinema:'Sinematik',nature:'Organik',neon:'Koyu neon',press:'Editoryal',deco:'Art Deco',nordic:'İskandinav',swiss:'Swiss Design',maximal:'Maksimalist',soft:'Soft UI',technical:'Teknolojik'};
const entrances={slide:'Yukarı kaydır',fade:'Solma',zoom:'Yakınlaş',side:'Soldan kaydır'};
const extras={
  stay:'Konaklama bilgi talebi',lightbox:'Portfolyo fotoğraflarını büyüt',rail:'Kapak galerisi',theme:'Açık / koyu mod',menu:'Açılır bölüm menüsü',motion:'Kaydırma animasyonu',
  gradient:'Hareketli renk geçişi',depth:'Paralaks',tilt:'Kart eğimi',cursor:'Özel imleç',
  search:'Ürün arama ve sıralama',categories:'Kategori filtresi',favorites:'Favoriler',compare:'Ürün karşılaştırma',quick:'Hızlı görünüm'
};
const levelDefaults={
  classic:[],minimal:[],modern:['quick','motion'],
  rich:['rail','search','categories','favorites','quick','motion','gradient'],
  premium:['rail','search','categories','favorites','quick','compare','motion','theme'],
  experimental:['rail','search','categories','favorites','quick','compare','motion','theme','gradient','depth','tilt','cursor']
};
const headerTones={auto:'Otomatik',cover:'Kapağa uyumlu',light:'Açık',dark:'Koyu',custom:'Özel renk'};
const logoSurfaces={none:'Şeffaf',light:'Açık',dark:'Koyu',custom:'Özel renk'};
const logoSizes={small:'Küçük · 32 px',normal:'Orta · 40 px',large:'Büyük · 56 px',wide:'Yatay · 180 px genişliğe kadar'};
const visitorModes={design:'Tasarımın renkleri',system:'Cihaz tercihi',day:'Gündüz',night:'Gece'};
function visualOptions(p){
  const pick=(value,options,fallback)=>typeof value==='string'&&Object.hasOwn(options,value)?value:fallback;
  const density=pick(p.density,densities,'classic'),aesthetic=pick(p.aesthetic,aesthetics,'auto');
  const effects={};
  for(const k of Object.keys(extras))if(typeof p.effects?.[k]==='boolean')effects[k]=p.effects[k];
  const text=k=>typeof p[k]==='string'?p[k]:'';
  const menuLimit=Number.isInteger(p.menuLimit)&&p.menuLimit>=320&&p.menuLimit<=1440?p.menuLimit:null;
  const color=(value,fallback)=>typeof value==='string'&&validColor(value)?value:fallback;
  return {logoOnly:p.logoOnly===true,logoSurface:pick(p.logoSurface,logoSurfaces,'none'),logoSize:pick(p.logoSize,logoSizes,'normal'),
    logoColor:color(p.logoColor,'#ffffff'),dayColor:color(p.dayColor,'#ffffff'),nightColor:color(p.nightColor,'#12161c'),
    headerTone:pick(p.headerTone,headerTones,'auto'),headerColor:color(p.headerColor,'#14181e'),
    visitorMode:pick(p.visitorMode,visitorModes,'design'),...(menuLimit?{menuLimit}:p.megaMenu===true?{megaMenu:true}:{}),entrance:pick(p.entrance,entrances,'slide'),motionTime:bound(p.motionTime,100,2000,550),
    motionDelay:bound(p.motionDelay,0,1000,0),motionAmount:bound(p.motionAmount,1,50,18),
    composition:pick(p.composition,compositions,'standard'),density,aesthetic,effects,notice:text('notice'),deadline:text('deadline'),film:safeLink(p.film)};
}
function experience(p){
  const opts=visualOptions(p),d=opts.density;
  const style=opts.aesthetic==='auto'?({minimal:'minimal',modern:'business',rich:'bento',premium:'luxury',experimental:'neon'}[d]||'auto'):opts.aesthetic;
  const flags={};
  for(const key of Object.keys(extras))flags[key]=opts.effects[key]??levelDefaults[d].includes(key);
  if(opts.menuLimit||opts.megaMenu)flags.menu=true;
  return {...opts,style,flags};
}

// Each starter is a new editable project. Assets are copied into normal image
// fields so the export never needs the studio's example library.
const compositions={standard:'Seçili düzen',printbook:'Baskı dizisi',fieldwork:'Ürün günlüğü',travelogue:'Yol yazıları',negative:'Gece · panoramik günlük',still:'Obje · stüdyo dizini',kitchen:'Sofra · yemek fotoğrafı',atelier:'Atölye · ürün vitrini',feast:'Sofra · fotoğraflı menü'};
function starterFooter(shell){
  return ({dark:'dark',index:'directory',center:'center',tech:'tech',print:'signature',float:'plain'})[shell]||'plain';
}
// Fotoğraf şablonları gömülü görselleri ve düzenlenebilir bölümleri kullanır.
function photographyStarter(key){
  const project=fresh(briefs.findIndex(b=>b[0]==='Fotoğrafçılık'));
  const page=project.pages[0],intro=page.blocks[0],contact=page.blocks.at(-1);
  const section=(kind,title,rows,placement='auto')=>({kind,title,rows,placement});
  const print=(set,i,tag,title,body,alt)=>({...row([tag,title,body]),image:photoSets[set][i],alt});
  const clay=[
    print('torna',1,'01 / Taşçömlek','Kulpun gölgesi','Kupanın içindeki sır ile dışındaki mat yüzey aynı ışıkta.','Açık renk seramik kupa'),
    print('torna',2,'02 / Porselen','Kenar çizgisi','Tabağın dalgalı kenarını izleyen ince bir gölge.','Dalgalı kenarlı seramik tabak'),
    print('torna',3,'03 / Taşçömlek','İç bükey','Kâsenin ağzından dibine doğru değişen toprak tonları.','Sırlı seramik kâse')
  ];
  const table=[
    print('suma',1,'01 / Biber','Kırmızı','Ceviz ve biberin arasına süzülen zeytinyağı.','Cevizli muhammara tabağı'),
    print('suma',2,'02 / Zahter','Yeşil','İnce dallar, taze yapraklar ve nar ekşisi.','Taze zahter salatası'),
    print('suma',3,'03 / Fırın','Kor','Tepsi fırından çıkar çıkmaz, kenarları hâlâ köpürürken.','Fırında pişmiş tepsi kebabı')
  ];
  project.composition=key;project.menuLimit=760;
  project.effects={lightbox:true};
  if(key==='negative'){
    Object.assign(project,{brand:'Uzun Poz',layout:'Sinema',shell:'dark',font:'serif',color:'#edc291'});
    Object.assign(page,{mobileFocus:'70% center',tag:'Fotoğraf günlüğü  /  Doğu Anadolu',title:'Gece vardiyası',description:'Son otobüsün ardından karanlıkta kalan yollar ve ışığı hiç sönmeyen gözlem odası.',cta:'Saha notlarını oku',image:photoSets.atlas[0],alt:'Samanyolu altında aydınlatılmış gözlemevi'});
    page.blocks=[intro,section('articles','Saha notları',[
      row(['18.40','Mavi saat','Kubbeye ulaşınca makineyi çantadan çıkardım. Günün son ışığı metal yüzeyde birkaç dakika daha kaldı.']),
      row(['23.15','Yıldız izi','Deklanşörü açık bıraktım. Vadinin içinden geçen tek bir aracın ışığı yolu yeniden çizdi.'])
    ],'pair'),section('portfolio','Gündüz işleri',[clay[1],table[0]],'pair'),contact];
  }else if(key==='still'){
    Object.assign(project,{brand:'Form Fotoğraf',layout:'Katalog',shell:'auto',font:'sans',color:'#ffd298'});
    Object.assign(page,{tag:'Ürün fotoğrafı  /  İzmir',title:'Nesne etütleri',description:'Bağımsız tasarımcılar için katalog çekimleri. Dokuyu gösteren yan ışık, yalın fon ve tutarlı ölçek.',cta:'Kataloğu incele',image:photoSets.torna[0],alt:'Zeytin dalı, toprak vazo ve seramik kâseler'});
    page.blocks=[intro,section('portfolio','Seramik serisi',clay,'trio'),section('faq','Çekim süreci',[
      row(['01','Nasıl teklif alırım?','Ürün sayısını, malzemeleri ve fotoğrafları kullanacağın mecraları yaz. Birlikte çekim listesi çıkaralım.']),
      row(['02','Dosyalar nasıl teslim edilir?','Baskı için yüksek çözünürlüklü dosyaları ve mağaza için sıkıştırılmış kopyaları ayrı klasörlerde teslim ediyorum.'])
    ]),contact];
  }else{
    Object.assign(project,{brand:'Sofra Defteri',layout:'Stüdyo',shell:'print',font:'serif',color:'#f3e9d5'});
    Object.assign(page,{tag:'Yemek fotoğrafçılığı  /  Hatay',title:'Bir sofra, üç renk',description:'Antakya mutfağını gün ışığında, servis başlamadan hemen önce fotoğraflıyorum.',cta:'Çekimlere bak',image:photoSets.suma[0],alt:'Taş fırın ekmeğiyle Hatay mezeleri'});
    page.blocks=[intro,section('portfolio','Mutfaktan',table,'mosaic'),section('story','Objektifin arkasında',[
      print('torna',0,'Hazırlık','Tabak seçimi','Çekime yemek pişmeden başlıyorum. Açık renk sırların pencere ışığını nasıl taşıdığına bakıp her tarif için ayrı bir zemin seçiyorum.','El yapımı seramikler ve zeytin dalı')
    ]),contact];
  }
  project.footer=starterFooter(project.shell);
  return directProject(project);
}
function photoProject(key){
  if(['negative','still','kitchen'].includes(key))return photographyStarter(key);
  if(key==='atlas'){
    const p=fresh(12),q=p.pages[0];
    Object.assign(p,{layout:'Sinema',density:'premium',aesthetic:'technical',color:'#9de7de',
      effects:{rail:false,theme:false,search:false,categories:false,favorites:false,compare:false,quick:false}});
    Object.assign(q,{image:photoSets.atlas[0],alt:'Samanyolu altında ışıkları yanan bir gözlemevi kubbesi',
      title:'Göğe bir bak.',tag:'Erzurum · Açık gözlem gecesi',mobileFocus:'70% center',
      description:'Gün batımından sonra buluşuyoruz. İlk hedefimiz Ay’ın ışıkla gölge arasındaki kraterleri.',cta:'Gece programı'});
    Object.assign(q.blocks[1],{title:'Gözlem akışı',placement:'stack',rows:[
      row(['19.00','Tanışma','Kampüs meydanından gözlem terasına yürüyüş.']),
      row(['20.00','İlk ışık','Teleskobu kurup Ay yüzeyindeki ayrıntıları birlikte inceleyeceğiz.']),
      row(['21.00','Gökyüzü turu','Yıldız haritasıyla yaz üçgenini bulacağız.'])]});
    q.blocks.splice(2,0,{kind:'faq',title:'Gelmeden önce',rows:[
      row(['Ekipman','Teleskop getirmeli miyim?','Hayır. Topluluğun teleskoplarını sırayla kullanacağız.']),
      row(['Hava','Gökyüzü kapalıysa ne olacak?','Kapalı salonda yıldız haritası atölyesi yapacağız.'])]});
    return p;
  }
  const store=key==='torna';
  if(!store&&key!=='suma')throw Error('Bilinmeyen örnek');
  const p=fresh(store?7:1),home=p.pages[0],items=home.blocks[1];
  const [cover,...photos]=photoSets[key];
  p.composition=store?'atelier':'feast';
  p.density='premium';p.aesthetic=store?'luxury':'nature';
  p.effects={theme:false,rail:store,search:false,categories:false,favorites:store,compare:false};
  home.image=cover;
  home.alt=store?'Zeytin dalıyla toprak vazo ve iki seramik kâse':'Antakya mezeleri ve taş fırın ekmeği';
  home.tag=store?'Seramik atölyesi':'Antakya · Mevsim mutfağı';
  home.description=store?'Elde şekillenen, küçük serilerle üretilen seramikler. Her parçada ustasının izi var.':'Taş fırından çıkan ekmek, taze zahter ve nesillerdir paylaştığımız Hatay tarifleri.';
  items.title=store?'Atölyeden seçkiler':'Mevsim menüsü';
  items.rows.forEach((r,i)=>{r.image=photos[i];r.alt=r.title;});
  const story=block('story');
  story.title=store?'Atölye':'Mutfağımız';
  story.rows=[row(store?['01  /  Süreç','Çamurdan fincana','Her fincanı tornada tek tek çekiyor, kulpunu elde takıyoruz. Fırından çıkana kadar sırın alacağı tonu biz de merakla bekliyoruz.']:
    ['Suma · Antakya','Sofranın ortasında','Bizde ilk önce sıcak ekmek gelir. Ardından zeytinyağlılar, nar ekşili mezeler ve taş fırından çıkan tepsi kebabı sofranın ortasında yerini alır.'])];
  home.blocks.splice(2,0,story);
  return p;
}

// A seed rotates compatible cover directions. Greedy selection rewards structural
// differences from all previously selected alternatives, not only the original.
function seededDirections(p,seed,palette=[]){
  let hash=0;
  for(const char of String(seed))hash=(Math.imul(hash,31)+char.codePointAt(0))>>>0;
  const pool=variants(p).concat(variants(design(p,5)).slice(0,4));
  const results=[pool.splice(hash%pool.length,1)[0]];
  while(results.length<3){
    const score=v=>Math.max(...results.map(other=>designScore(v,other)))+
      (p.visualVersion===1&&!p.pages[0].image&&results.some(other=>other.art===v.art)?101:0);
    pool.sort((a,b)=>score(a)-score(b));
    results.push(pool.shift());
  }
  if(p.editorial===1&&p.pages[0].image&&!designLocks(p).includes('cover')){
    const formats=['inherit','spread','portrait'];
    const start=Math.max(0,formats.indexOf(p.pages[0].coverFormat));
    results.forEach((v,i)=>{
      const coverFormat=formats[(start+i)%formats.length];
      v.pages[0].coverFormat=coverFormat;
      variantSettings.set(v,{...variantSettings.get(v),coverFormat});
    });
  }
  if(palette.length&&!designLocks(p).includes('color'))results.forEach((v,i)=>{
    const color=palette[i%palette.length];
    if(!validColor(color))return;
    v.color=color;
    variantSettings.set(v,{...variantSettings.get(v),color});
  });
  return results;
}

const activityTypes={
  created:'Proje oluşturuldu',copied:'Proje çoğaltıldı',imported:'Proje içe aktarıldı',
  renamed:'Proje adı değişti',archived:'Proje arşivlendi',restored:'Proje arşivden çıkarıldı',
  snapshot:'Sürüm kaydedildi',reverted:'Önceki sürüm geri yüklendi',deletedVersion:'Sürüm kaldırıldı',
  starred:'Favorilere eklendi',unstarred:'Favorilerden çıkarıldı',moved:'Klasör değişti'
};
const activityLimit=100;
function projectActivity(items){
  if(!Array.isArray(items))return [];
  const result=[];
  for(const event of items){
    if(typeof event?.type!=='string'||!Object.hasOwn(activityTypes,event.type))continue;
    if(!Number.isSafeInteger(event.time)||event.time<=0||event.time>8640000000000000)continue;
    result.push({type:event.type,time:event.time});
    if(result.length===activityLimit)break;
  }
  return result;
}

function projectMeta(value){
  const history=[];
  if(Array.isArray(value?.history))for(const item of value.history){
    if(typeof item?.title!=='string'||!Number.isSafeInteger(item.time))continue;
    try{history.push({title:item.title.slice(0,80),time:item.time,project:verifyProject(item.project)});}
    catch{ /* An unreadable snapshot must not block opening the live project. */ }
  }
  return {history,activity:projectActivity(value?.activity),archived:value?.archived===true,folder:typeof value?.folder==='string'?value.folder.slice(0,60):'',
    starred:value?.starred===true,edited:Number.isSafeInteger(value?.edited)&&value.edited>0&&value.edited<8640000000000000?value.edited:0};
}

// Normalize all projects before changing the current workspace.
function verifyWorkspace(value){
  if(!Array.isArray(value?.projects)||!Number.isInteger(value.active)||!value.projects[value.active])
    throw Error('Geçersiz çalışma alanı');
  const projects=value.projects.map(verifyProject);
  const meta=projects.map((_,i)=>projectMeta(value.meta?.[i]));
  meta[value.active].archived=false;
  const templates=value.templates===undefined?[]:value.templates.map(verifyTemplate);
  return {active:value.active,projects,meta,templates,media:mediaCollection(value.media)};
}

// Recovery is only for local startup. Explicit imports stay all-or-nothing.
function recoverWorkspace(value){
  if(!Array.isArray(value?.projects))return null;
  const projects=[],meta=[];
  let active=-1;
  value.projects.forEach((raw,i)=>{
    let project;
    try{project=verifyProject(raw);}catch{return;}
    if(i===value.active)active=projects.length;
    projects.push(project);meta.push(projectMeta(value.meta?.[i]));
  });
  if(!projects.length)return null;
  if(active<0)active=Math.max(0,meta.findIndex(m=>!m.archived));
  meta[active].archived=false;
  const templates=[];
  if(Array.isArray(value.templates))for(const item of value.templates){
    try{templates.push(verifyTemplate(item));}catch{ /* Keep the raw copy available. */ }
  }
  return {active,projects,meta,templates,media:mediaCollection(value.media,true)};
}

// Yalnızca doğrulanmış, bağımsız kopyalarda kullanılır.
function stripPrivateRecords(block){
  removeLayerRows(block,new Set(block.rows.filter(row=>row.hidden).map(row=>row.layerId)));
  if(!block.recordFields)return;
  const visible=block.recordFields.filter(field=>field.visible);
  for(const row of block.rows){
    const publicData=recordData(visible,row);
    delete row.recordValues;
    Object.assign(row,publicData);
  }
  if(visible.length)block.recordFields=visible;
  else delete block.recordFields;
}
function templateProject(source){
  const project=verifyProject(structuredClone(source));
  for(const key of ['projectName','client','notes','quote','maintenance','plan','handover',
    'url','address','phone','contact','privacy','bookingLink','exceptions','deadline'])project[key]='';
  delete project.whatsapp;
  project.phase=phases[0];
  project.tables=project.book=project.inbox=project.orders=project.customers=project.paytr=false;
  for(const key of ['lodging','rooms','roomSize','roomTypes','partyLimit'])delete project[key];
  for(const page of project.pages)for(const block of page.blocks)stripPrivateRecords(block);
  return project;
}

function verifyTemplate(item){
  const name=typeof item?.name==='string'?item.name.trim().slice(0,100):'';
  if(!name)throw Error('Geçersiz şablon');
  return {name,project:templateProject(item.project)};
}

function mediaCollection(items=[],recover=false){
  if(!Array.isArray(items)){
    if(recover)return [];
    throw Error('Geçersiz medya listesi');
  }
  const unique=new Map();
  for(const item of items){
    if(typeof item?.src!=='string'||!validImage(item.src)){
      if(recover)continue;
      throw Error('Geçersiz medya');
    }
    if(unique.has(item.src))continue;
    const text=(key,max)=>typeof item[key]==='string'?item[key].trim().slice(0,max):'';
    unique.set(item.src,{src:item.src,name:text('name',120)||'Görsel',folder:text('folder',60),alt:text('alt',300)});
  }
  return [...unique.values()];
}

// Keep integer tracks so that the panel, preview and exported grid agree.
function alignGridRows(rows,mode){
  const n=rows.length;
  if(!n)return [];
  if(mode==='equal'){
    if(12%n)return [];
    return rows.map((_,i)=>({span:12/n,offset:i*12/n}));
  }
  const boxes=rows.map(box);
  if(mode==='spread'){
    const free=12-boxes.reduce((sum,r)=>sum+r.span,0);
    if(n<2||free<0)return [];
    let used=0;
    return boxes.map(({span},i)=>{
      const offset=used+Math.round(i*free/(n-1));
      used+=span;
      return {span,offset};
    });
  }
  return boxes.map(({span})=>({span,offset:mode==='right'?12-span:mode==='center'?Math.floor((12-span)/2):0}));
}

function validCardPresetId(id){
  return typeof id==='string'&&/^c[0-9a-f]{32}$/.test(id);
}
function applyCardPreset(row,preset,linked){
  row.cardStyle=cleanCardStyle(preset.cardStyle);
  row.cardBreaks=cardBreaks(preset.cardBreaks);
  if(linked&&validCardPresetId(preset.id))row.cardPresetId=preset.id;
  else delete row.cardPresetId;
}
function cardPresets(input){
  if(!Array.isArray(input))return [];
  const output=[],seen=new Set();
  for(const item of input.slice(0,50)){
    if(typeof item?.name!=='string')continue;
    const name=item.name.trim().slice(0,60),key=name.toLocaleLowerCase('tr-TR');
    const cardStyle=cleanCardStyle(item.cardStyle);
    if(!name||seen.has(key)||!Object.keys(cardStyle).length)continue;
    const id=validCardPresetId(item.id)&&!output.some(p=>p.id===item.id)?item.id:null;
    output.push({name,cardStyle,cardBreaks:cardBreaks(item.cardBreaks),...(id?{id}:{})});
    seen.add(key);
  }
  return output;
}

function snapGridBox(row,delta,resizing,edges){
  const {span,offset}=box(row);
  const lo=resizing?1-span:-offset,hi=12-offset-span;
  let step=Math.max(lo,Math.min(hi,Math.round(delta))),distance=0.76,guide=null;
  for(const edge of edges){
    for(const side of resizing?[offset+span]:[offset,offset+span]){
      const candidate=edge-side,diff=Math.abs(candidate-delta);
      if(candidate>=lo&&candidate<=hi&&diff<distance){
        distance=diff;step=candidate;guide=edge;
      }
    }
  }
  return {offset:offset+(resizing?0:step),span:span+(resizing?step:0),guide};
}

const stayStarters={courtyard:'Avlu · Taş evler',coast:'Kıyı · Konuk evi',summit:'Kuzey · Gözlem kampı'};
function stayProject(key){
  const project=fresh(briefs.findIndex(b=>b[0]==='Konaklama'));
  const page=project.pages[0],intro=page.blocks[0],contact=page.blocks.at(-1);
  project.effects={stay:true};
  const section=(kind,title,items,placement='auto')=>({kind,title,placement,rows:items.map(row)});
  if(key==='courtyard'){
    Object.assign(project,{layout:'Dergi',shell:'center',font:'serif',art:'arch',color:'#87442a'});
    Object.assign(page,{title:'Avluda bir sabah',tag:'Urla  /  Konuk evleri',description:'İki taş ev, gölgeli bir avlu. Kahvaltıyı dut ağacının altında, köy fırınından gelen ekmeklerle hazırlıyoruz.',cta:'Evleri karşılaştır'});
    page.blocks=[intro,section('features','Evler',[
      ['2 konuk  /  32 m²','Kemer','Avluyla aynı katta. Çift kişilik yatak, basamaksız giriş ve küçük bir okuma köşesi.'],
      ['3 konuk  /  48 m²','Teras','Dış merdivenle çıkılan üst kat. Ayrı oturma alanı ve bağlara bakan teras.']
    ],'pair'),section('faq','Planlama',[
      ['Saatler','Giriş ve çıkış ne zaman?','Giriş 15.00’ten sonra, çıkış 11.00’e kadar. Bavullarını erken bırakabilirsin.'],
      ['Yol','Aracımı nereye bırakabilirim?','Köy meydanındaki otoparktan eve yürüyerek beş dakikada ulaşabilirsin.']
    ]),contact];
  }else if(key==='coast'){
    Object.assign(project,{brand:'Kıyı',layout:'Tuval',shell:'print',font:'serif',art:'sun',color:'#b65235'});
    Object.assign(page,{title:'Ada günleri',tag:'Bozcaada  /  Eski liman',description:'Sabah ilk feribotla başlar. Limana iki sokak mesafedeki konuk evimizden adayı yürüyerek keşfet.',cta:'Ada defterini aç'});
    const guide=section('story','Ada defteri',[
      ['Sabah','Uzun kahvaltı','Mutfağın kapısı sekizde açılır. Bahçeden gelen domates, kekik ve zeytinle güne başla.'],
      ['Öğleden sonra','Çarşıya doğru','Seramik atölyelerine uğra. Güneş alçalınca eski değirmene doğru patikayı takip et.']
    ]);
    for(const [i,item] of guide.rows.entries()){
      item.image=i?photoSets.torna[0]:photoSets.suma[0];
      item.alt=i?'Toprak vazo ve kâseler':'Otlar ve ekmekle hazırlanan sofra';
    }
    page.blocks=[intro,guide,section('articles','Konaklama',[
      ['Bahçe katı','İki kişilik oda','İncir ağacına bakan pencere, iki ayrı yatak ve duşlu banyo.'],
      ['Üst kat','Aile odası','Liman manzaralı balkon, bir çift kişilik yatak ve iki tek kişilik yatak.']
    ],'pair'),contact];
  }else if(key==='summit'){
    Object.assign(project,{brand:'Kuzey',layout:'Sinema',shell:'tech',font:'sans',color:'#d8edb5'});
    Object.assign(page,{mobileFocus:'center',
      title:'Göğe yakın bir gece',tag:'Erzurum  /  Gözlem kampı',description:'Akşam teleskop başında, gece dağ evinde. Kendi ekipmanını getirebilir ya da ortak teleskobu kullanabilirsin.',cta:'Programı gör'});
    page.blocks=[intro,section('schedule','Kamp akışı',[
      ['16.00','Dağ evine giriş','İki kişilik odalara yerleşme ve sıcak çay.'],
      ['18.30','Sırt yürüyüşü','Gün batımından önce işaretli patikadan terasa çıkış.'],
      ['21.00','Gözlem','Açık havada yıldız turu, bulutlu gecelerde harita atölyesi.']
    ]),section('features','Yanına al',[
      ['01','Kat kat giyin','Gece sıcaklığı düştüğü için rüzgâr kesen bir mont getir.'],
      ['02','Kırmızı ışık','Gece görüşünü korumak için kırmızı filtreli bir el feneri kullan.']
    ],'pair'),contact];
  }else throw Error('Bilinmeyen konaklama örneği');
  project.footer=starterFooter(project.shell);
  if(key==='courtyard')illustrateRows(page.blocks[1],['room','loft']);
  if(key==='coast')illustrateRows(page.blocks[2],['patio','terrace']);
  return directProject(project,({courtyard:'linen',coast:'port',summit:'lodge'})[key]);
}

const clinicStarters={dental:'Ardıç · Diş kliniği',vision:'Odak · Göz merkezi',motion:'Adım · Fizyoterapi'};
function clinicProject(key){
  if(!Object.hasOwn(clinicStarters,key))throw Error('Bilinmeyen klinik örneği');
  const project=fresh(briefs.findIndex(b=>b[0]==='Sağlık & klinik'));
  const page=project.pages[0],intro=page.blocks[0],contact=page.blocks.at(-1);
  const section=(kind,title,items,placement='auto')=>({kind,title,placement,rows:items.map(row)});
  Object.assign(project,{book:true,start:9,end:18,closed:[0],capacity:1,duration:30});
  if(key==='dental'){
    Object.assign(project,{layout:'Vitrin',shell:'auto',color:'#125654',art:'enamel',font:'sans'});
    Object.assign(page,{tag:'Ardıç  /  Ağız ve diş sağlığı',title:'İlk ziyaretten önce',description:'Çocuğunuzun ilk randevusu veya kendi kontrolünüz için kliniğe gelmeden önce bilmeniz gerekenler.',cta:'Ziyaret rehberi'});
    page.blocks=[intro,section('features','Ziyaret rehberi',[
      ['01','İlk muayene','Kayıt için görüşmeden on dakika önce danışmaya uğrayın.'],
      ['02','Çocuklarla ziyaret','İlk görüşmede çocuğunuzla birlikte muayene odasını tanıyabilirsiniz.'],
      ['03','Kontrol','Önceki görüşmenizi danışmaya bildirirseniz aynı hekim için uygun saatleri kontrol edebiliriz.']
    ],'trio'),section('faq','Sık sorulanlar',[
      ['Kayıt','Randevum ne zaman kesinleşir?','Danışma ekibi talebinizi onayladığında randevunuz kesinleşir. Yola çıkmadan önce onayınızı kontrol edin.'],
      ['Ulaşım','Bebek arabasıyla gelebilir miyim?','Ana girişte rampa, danışmanın yanında asansör bulunur.']
    ]),contact];
  }else if(key==='vision'){
    Object.assign(project,{brand:'Odak',layout:'Stüdyo',shell:'index',color:'#dce8fa',art:'iris',font:'serif',duration:45,closed:[0,6]});
    Object.assign(page,{tag:'Göz sağlığı  /  Hasta rehberi',title:'Görüşme günü',description:'Kayıttan hekim görüşmesine kadar ziyaretinizi adım adım planlayın.',cta:'Akışı inceleyin'});
    page.blocks=[intro,section('schedule','Ziyaret akışı',[
      ['01','Danışma','Giriş katında kimliğinizle kayıt yaptırın.'],
      ['02','Görüşme','Kullandığınız gözlüğü ve önceki muayene belgelerini yanınızda getirebilirsiniz.'],
      ['03','Çıkış','Kontrol tarihi gerekiyorsa danışmada uygun saatleri birlikte inceleyebiliriz.']
    ]),section('articles','Merkezde',[
      ['Giriş katı','Refakatçi alanı','Bekleme salonu ve erişilebilir tuvalet danışmanın yanındadır.'],
      ['Birinci kat','Muayene odaları','Asansörden çıktığınızda sağdaki yönlendirme levhalarını izleyin.']
    ],'pair'),contact];
  }else{
    Object.assign(project,{brand:'Adım',layout:'Afiş',shell:'tech',color:'#d5e994',art:'stride',font:'sans',duration:60,start:8,end:17});
    Object.assign(page,{tag:'Fizyoterapi  /  Bireysel seanslar',title:'Hareket alanı',description:'İlk görüşmede günlük yaşamınızı, hareket ihtiyaçlarınızı ve seans hedeflerinizi konuşalım.',cta:'Hazırlık notları'});
    page.blocks=[intro,section('faq','Hazırlık notları',[
      ['Kıyafet','Ne giymeliyim?','Rahat hareket edebileceğiniz kıyafetler getirebilirsiniz. Merkezde soyunma alanı bulunur.'],
      ['Süre','Ne kadar zaman ayırmalıyım?','Bireysel görüşmeler için bir saat ayırıyoruz.']
    ]),section('story','Seanslar',[
      ['Tanışma','İlk görüşme','Önceliklerinizi ve günlük rutininizi fizyoterapistinizle paylaşın.'],
      ['Devam','Takip görüşmesi','Önceki görüşmeden bu yana değişen ihtiyaçlarınızı birlikte değerlendirin.']
    ]),contact];
  }
  project.footer=starterFooter(project.shell);
  return directProject(project,({dental:'reception',vision:'eye',motion:'therapy'})[key]);
}

const diningStarters={ember:'Köz · Ocakbaşı',garden:'Filiz · Kahvaltı',tasting:'Sahan · Tadım menüsü'};
function diningProject(key){
  if(!Object.hasOwn(diningStarters,key))throw Error('Bilinmeyen restoran örneği');
  const p=fresh(1),q=p.pages[0],[intro,menu,contact]=q.blocks;
  const section=(kind,title,items,placement='auto')=>({kind,title,placement,rows:items.map(row)});
  Object.assign(p,{book:true,tables:true,start:18,end:24,closed:[1],capacity:24,duration:90});
  if(key==='ember'){
    Object.assign(p,{brand:'Köz',layout:'Sinema',shell:'dark',font:'sans',color:'#ffa667'});
    Object.assign(q,{title:'Ateşin başında',tag:'Adana  /  Açık ocak',description:'Patlıcanı közde, ekmeği taş fırında hazırlıyoruz. Akşam servisi için kapımız altıda açılıyor.',cta:'Ocaktan çıkanlar',image:photoSets.suma[3],alt:'Közlenmiş biberlerle tepsi kebabı'});
    menu.title='Ocaktan';
    menu.rows=[row(['240 ₺','Köz patlıcan','Tahini, limonu ve sarımsağı servis öncesi karıştırıyoruz.']),
      row(['520 ₺','Tepsi kebabı','Biber, domates, maydanoz ve sıcak tırnak pide.']),
      row(['190 ₺','Fırın helvası','Limon kabuğu ve cevizle, sıcak servis edilir.'])];
    q.blocks=[intro,menu,section('faq','Masaya gelmeden',[
      ['Servis','Ocak ne zaman kapanıyor?','Son sıcak yemek siparişini 22.30’da alıyoruz.'],
      ['Alerjenler','İçerikleri nasıl öğrenebilirim?','Alerjiniz varsa siparişten önce servis ekibine danışın. Ortak mutfakta susam ve ceviz kullanıyoruz.']
    ]),contact];
  }else if(key==='garden'){
    Object.assign(p,{brand:'Filiz',layout:'Dergi',shell:'center',color:'#20523c',start:8,end:16,capacity:16,duration:60});
    Object.assign(q,{title:'Bahçede kahvaltı',tag:'Urla  /  Salıdan pazara',description:'Avluda demlenen çay, tezgâhta sabah ekmeği. Kahvaltı tabağını mevsime göre değiştiriyoruz.',cta:'Sofraya bak',image:photoSets.suma[2],alt:'Taze zahter ve sebzelerle hazırlanan salata'});
    const platters=section('features','Kahvaltı tabakları',[
      ['340 ₺','Bahçe','Taze otlar, lor, zeytin, domates ve ekşi mayalı ekmek.'],
      ['290 ₺','Biber ve ceviz','Muhammara, tulum peyniri ve kızarmış köy ekmeği.']
    ],'pair');
    for(const [i,item] of platters.rows.entries()){
      item.image=photoSets.suma[2-i];item.alt=i?'Cevizli muhammara':'Zahter salatası';
    }
    q.blocks=[intro,platters,section('menu','İçecekler',[
      ['55 ₺','Demlik çay','İki kişilik küçük demlik.'],['100 ₺','Koruk şerbeti','Ev yapımı, nane ve buzla.']
    ]),contact];
  }else{
    Object.assign(p,{brand:'Sahan',layout:'Stüdyo',shell:'print',font:'serif',color:'#eedbc6',start:17,end:23,capacity:10,duration:120});
    Object.assign(q,{title:'Antakya’dan üç tabak',tag:'Tadım sofrası  /  980 ₺ kişi başı',description:'On kişilik tek masa etrafında, her akşam üç oturum. Menüye eşlik eden içecekler ayrıca ücretlendirilir.',cta:'Tadım sırası'});
    const course=section('story','Tadım sırası',[
      ['01','Biber ve nar','Muhammara, taze ceviz ve nar ekşisi.'],
      ['02','Dağ otları','Taze zahter, kırma zeytin ve limon.'],
      ['03','Taş fırın','Tepsi kebabı, köz biber ve ince pide.']
    ]);
    course.rows.forEach((item,i)=>{item.image=photoSets.suma[i+1];item.alt=menu.rows[i].title;});
    q.blocks=[intro,course,section('schedule','Oturumlar',[
      ['17.00','İlk sofra','Gün batımından önce.'],['19.00','Akşam sofrası','Ana servis.'],['21.00','Son sofra','Servis 23.00’te sona erer.']
    ]),contact];
  }
  p.footer=starterFooter(p.shell);
  return directProject(p,key==='tasting'?'meze':'');
}

// Katalog tanımları yalnızca içerik taşır. Her seçimde yeni, bağımsız bir proje üretilir.
const industryCatalog=(()=>{
  const section=(kind,title,rows,placement='auto')=>({kind,title,rows,placement});
  const story=(title,tag,heading,body)=>section('story',title,[[tag,heading,body]]);
  const faq=(title,question,answer)=>section('faq',title,[['',question,answer]]);
  const gallery=(title,rows,placement='pair')=>section('portfolio',title,rows,placement);
  const cards=(title,rows)=>section('features',title,rows,'pair');
  const design=(brand,tag,layout,shell,font,color,art,title,description,cta,...sections)=>
    ({brand,tag,layout,shell,font,color,art,title,description,cta,sections});
  const shop=(title,placement,...products)=>section('shop',title,products,placement);
  const listings=(kind,title,labels,items)=>({
    ...section(kind,title,items.map(([tag,heading,body,art,slug,detail,...values])=>[tag,heading,body,art,
      {recordSlug:slug,recordBody:detail,recordValues:Object.fromEntries(values.map((value,i)=>['f'+(i+1),value]))}]),'pair'),
    recordSearch:items.length>1,
    recordFields:labels.map(([label,type='text'],i)=>({id:'f'+(i+1),label,type,visible:true}))
  });
  const agenda=(title,...rows)=>section('schedule',title,rows,'stack');
  const courses=(title,...rows)=>section('courses',title,rows,'stack');
  const prices=(title,...rows)=>section('prices',title,rows,'pair');
  const post=(title,category,headline,summary,author,body,tags)=>section('articles',title,[
    [category,headline,summary,'auto',{articleAuthor:author,articleBody:body,articleTags:tags}]
  ],'stack');
  return {
    'Etkinlik & organizasyon':[
      design('Perde','Açık hava sineması','Sinema','dark','sans','#ffba79','sun','Yazlık sinemaya dönüş','Eski tren garının bahçesinde cuma akşamları kısa film gösterimleri.','Akşamı planla',
        agenda('Cuma akışı',['19.30','Kapı açılışı','Bahçede yerini seç.'],['20.30','Kısa filmler','Dört kısa film, ardından yönetmenlerle söyleşi.']),
        faq('Giriş','Bilet gerekiyor mu?','Gösterim ücretsiz. Sandalye sayısı sınırlı, minder getirebilirsin.')),
      design('Kesişim','Tasarım buluşması','Afiş','tech','mono','#eaff68','form','Bir masa, altı fikir','Ankara’da tasarım öğrencileri ve üreticiler için bir günlük açık stüdyo.','Masaları keşfet',
        cards('Çalışma masaları',[['A','Baskı','İki renkli bir etkinlik afişi tasarla.'],['B','Nesne','Kartonla ölçülü bir maket üret.']]),
        agenda('Günün akışı',['10.00','Eskiz','Ekipler tanışır, masalar kurulur.'],['16.00','Açık jüri','Denemelerini panoya as ve geri bildirim al.'])),
      design('Mersin Dalı','Davet organizasyonu','Dergi','center','serif','#325946','terrace','Avluda bir akşam','Urla’da küçük düğünler için çiçek, sofra ve davet planlaması.','Avluyu tanı',
        story('Mekân','Kuşçular','Taş avlu','Uzun masalar için kırk, kokteyl düzeninde altmış konuk ağırlıyoruz.'),
        prices('Davet planları',['32.000 ₺','Gündüz','Dört saatlik bahçe daveti.'],['54.000 ₺','Akşam','Işık kurulumu ve altı saatlik kullanım.']))
    ],
    'Dergi & blog':[
      design('Yol Ağzı','Kent defteri','Dergi','print','serif','#823a26','terrace','Arka sokak atlası','Kentin küçük dükkânlarını, geçitlerini ve sessiz meydanlarını yürüyerek kaydediyoruz.','Dosyayı aç',
        post('Bu ay','İzmir','Kemeraltı uyanırken','Çarşıda ilk kepenkler kalkmadan başlayan çay mesaisi.','Nehir Er','Anafartalar Caddesi sabahın altısında geniş bir avlu gibi. Dükkânların önündeki kovalar henüz boş, tezgâhlar kapalı. Bir tek çay ocağının camı buğulu.\n\nBakır tepside dört bardakla sokağa çıkan ustanın peşinden giriyorum hana. Üst katta bir terzi gece aldığı paçaları ütülüyor. İlk müşterinin gelmesine daha iki saat var.','Çarşı, İzmir, Esnaf'),
        story('Yayın notu','Katkı','Senin sokağın','Yaşadığın mahalleden bir yürüyüş rotası ve üç fotoğraf bekliyoruz.')),
      design('Mercek','Bilim bülteni','Panorama','tech','mono','#9ad8ff','space','Gece vardiyası','Her yeni ayda gökyüzüne bakmak için kısa bir rehber yayımlıyoruz.','Gözlem takvimi',
        agenda('Akşam defteri',['Gün batımı','Batı ufku','Gökyüzünün renk değiştirmesini izle.'],['Gece','Yıldız haritası','Kuzey yönünü bul ve yıldızları eşleştir.']),
        post('Saha rehberi','Gözlem','Gözünü karanlığa alıştır','Telefon ekranını kapatıp ilk dakikalarda nelerin değiştiğine bak.','Ekin Ak','Işıklı bir odadan çıkınca gökyüzünün en parlak noktaları hemen seçilir. Bir süre beklediğinde aralarına sönük yıldızlar katılır.\n\nGözlem defterine aynı bölgeyi on dakika arayla iki kez çiz. İkinci çizimde beliren noktaları farklı renkte işaretle.','Gökyüzü, Gözlem')),
      design('Kırıntı','Mutfak yazıları','Sofra','float','serif','#983910','citrus','Pazar dönüşü','Mevsim tezgâhından eve taşıdığımız tatlar, küçük mutfaklarda denediğimiz tarifler.','Tarifi oku',
        post('Haftanın tarifi','Kış','Portakallı rezene','Dört kişilik bir kış salatası.','İpek Ada','Bir rezene kökünü ince ince doğra. İki portakalın kabuğunu beyaz kısımlarıyla birlikte alıp dilimlere ayır.\n\nKesme tahtasında kalan suyu iki kaşık zeytinyağıyla karıştır. Rezeneyi sosla ov, portakalları en son ekle. Servis ederken yeşil yaprakları üzerine serp.','Rezene, Narenciye'),
        cards('Alışveriş listesi',[['Manav','Rezene','Yeşil yaprakları diri bir kök seç.'],['Pazar','Portakal','Bir tatlı, bir mayhoş çeşit kullan.']]))
    ],
    'Kurumsal':[
      design('Döngü','Ambalaj üretimi','Vitrin','tech','sans','#235947','pipeline','Kutunun ikinci yolculuğu','Üretim tesisleri için geri dönüşlü sevkiyat kasaları tasarlıyoruz.','Çözümleri gör',
        cards('Ürün aileleri',[['01','Katlanır kasa','Dönüş seferlerinde hacmi azaltan gövde.'],['02','Ayırıcı','Hassas parçalar için değişebilir gözler.']]),
        faq('Numune','Nasıl deneme yapabiliriz?','Parçanın ölçülerini ve sevkiyat biçimini iletin. Numune planını birlikte çıkaralım.')),
      design('Mihver','Yönetim danışmanlığı','Katalog','index','serif','#183854','tower','Devir teslim planı','Aile işletmelerinde ikinci kuşağa geçişin görev ve karar süreçlerini birlikte yazıyoruz.','Süreci incele',
        agenda('Çalışma aşamaları',['1. ay','Görüşmeler','Ortakların beklentilerini ayrı oturumlarda topluyoruz.'],['2. ay','Yetki matrisi','Satın alma ve yatırım kararlarını sorumlularla eşleştiriyoruz.']),
        story('Ekip','Bursa','Sahada çalışma','Toplantıların birini üretim hattında, diğerini yönetim ofisinde yapıyoruz.')),
      design('Yamaç','Peyzaj uygulama','Tuval','center','serif','#a9d5a1','arch','Bahçenin su hesabı','Ege kıyısında oteller ve konutlar için kuraklığa dayanıklı bahçeler kuruyoruz.','Projeleri gör',
        gallery('Bahçeler',[['Çeşme','Kum bahçesi','Rüzgâra açık sahil bandı.','sun'],['Ayvalık','Taşlık','Avluda adaçayı ve kekik.','terrace']]),
        cards('Hizmetler',[['Plan','Bitki seçimi','Toprak analizi ve gölge ölçümü.'],['Bakım','Su takibi','Mevsime göre sulama takvimi.']]))
    ],
    'Eğitim':[
      design('Çentik','Ahşap atölyesi','Stüdyo','dark','sans','#e5b58b','clay','İlk tabureni yap','Hafta sonu atölyesinde ölçü almayı, birleştirmeyi ve yüzey bitirmeyi öğren.','Derslere bak',
        courses('İki günlük program',['Cumartesi','Ölçü ve kesim','Parçaları eğitmen eşliğinde hazırlıyoruz.'],['Pazar','Birleştirme','Tabureyi kurup yüzeyi yağlıyoruz.']),
        faq('Malzeme','Alet getirmeli miyim?','Tüm el aletlerini, koruyucu ekipmanı ve ahşabı sağlıyoruz.')),
      design('Sesli','Dil okulu','Vitrin','center','sans','#234785','form','İspanyolca konuşma saati','Altı kişilik gruplarda gerçek hayattan sahneleri canlandırıyoruz.','Seviye seç',
        prices('Dört haftalık gruplar',['2.400 ₺','Başlangıç','Kafede, pazarda ve yolculukta temel ifadeler.'],['2.800 ₺','Orta','Kısa haberler üzerinden tartışma.']),
        agenda('Ders saatleri',['Salı','19.00','Başlangıç grubu.'],['Perşembe','20.00','Orta seviye.'])),
      design('Kareli','Çevrimiçi ders','Katalog','tech','mono','#205e54','pipeline','Veriyi görselleştir','Hesap tablosundan ilk etkileşimli raporuna uzanan uygulamalı dersler.','İçeriğe bak',
        cards('Uygulamalar',[['01','Temizlik','Eksik değerleri ve tutarsız tarihleri bul.'],['02','Grafik','Karşılaştırma için uygun ekseni seç.']]),
        courses('Bitirme projesi',['Veri','Mahalle nüfusu','Yıllara göre değişimi hesapla.'],['Sunum','Tek sayfalık rapor','Bulguları üç grafikle anlat.']))
    ],
    'Kuaför & bakım':[
      design('Makasa','Saç salonu','Dergi','center','serif','#773745','wave','Kesimden önce','Beyoğlu’nda saçın doğal formuna ve günlük bakım alışkanlıklarına göre kesim.','Hizmetlere bak',
        prices('Kesim menüsü',['950 ₺','Kısa kesim','Danışma, yıkama ve şekillendirme.'],['1.250 ₺','Katlı kesim','Kuru kontrol ve evde bakım önerisi.']),
        faq('İlk ziyaret','Saçımı nasıl hazırlamalıyım?','Her gün kullandığın haliyle gelmen yeterli.')),
      design('Tarama','Berber','Afiş','dark','mono','#f6ca84','form','Mahalle berberi','Moda’da iki koltuklu dükkân. Hafta içi randevu, cumartesi sıra usulü.','Saatlere bak',
        agenda('Çalışma saatleri',['Salı–Cuma','10.00–20.00','Son kesim 19.15.'],['Cumartesi','09.00–17.00','Sıra kaydı dükkânda.']),
        cards('Koltukta',[['30 dk','Saç kesimi','Makine ve makasla.'],['20 dk','Sakal','Havlu ve çizgi düzeltme.']])),
      design('Ton','Renk stüdyosu','Tuval','float','sans','#ffceb3','wave','Işığa göre renk','İlk görüşmede eski işlemleri ve istediğin tonu birlikte değerlendiriyoruz.','Süreci gör',
        story('Renk görüşmesi','Gün ışığı','Ton kartelası','Pencere önünde tutamları karşılaştırıp bakım sıklığına uygun bir ton seçiyoruz.'),
        prices('Uygulama',['1.400 ₺','Cila','Mevcut tonun tazelenmesi.'],['2.100 ₺','Dip boyası','Tek renk uygulama.']))
    ],
    'Spor & fitness':[
      design('Pist','Koşu grubu','Afiş','tech','sans','#d6ff54','stride','Sahilde ilk beş','Bostanlı’da koşuya yeni başlayanlar için yürüyüş araları olan grup antrenmanları.','Programa bak',
        agenda('Bu hafta',['Çarşamba','19.00','İskele çıkışında buluşma ve kolay tempo.'],['Pazar','08.30','Sahil boyunca beş kilometre.']),
        faq('Katılım','Grup ücretli mi?','Açık koşular ücretsiz. İlk gelişinde ekip sorumlusuyla tanış.')),
      design('Denge Evi','Pilates','Dergi','center','serif','#285c4b','wave','Dört kişilik stüdyo','Küçük grupta mat ve aletli pilates dersleri.','Dersleri incele',
        cards('Ders seçimi',[['45 dk','Mat','Nefes ve kontrollü hareket.'],['50 dk','Reformer','Eğitmenle aletli çalışma.']]),
        prices('Aylık paketler',['1.600 ₺','Mat','Haftada iki ders.'],['3.200 ₺','Reformer','Ayda sekiz ders.'])),
      design('Tutuş','Tırmanış salonu','Panorama','dark','mono','#ffaa64','ridge','Bir rota daha','Eskişehir’de kısa duvar tırmanışı ve başlangıç eğitimleri.','Giriş seç',
        prices('Salon girişi',['300 ₺','Günlük','Ayakkabı kiralama ayrıca.'],['1.900 ₺','Aylık','Tüm açık salon saatleri.']),
        courses('İlk gün',['Giriş','Salon tanıtımı','Eğitmenle güvenlik kurallarını öğren.'],['Rota','Renkleri oku','Başlangıç parkurlarını tanı.']))
    ],
    'Bilim & kulüp':[
      design('Apogee','Gözlem kulübü','Sinema','dark','sans','#a9daff','space','Ay ışığında buluşma','Erzurum’da halka açık teleskop geceleri.','Akışı gör',
        agenda('Gözlem gecesi',['20.00','Tanışma','Kubbe girişinde kayıt.'],['20.45','Ay yüzeyi','Krater çizimi ve teleskop başında gözlem.']),
        cards('Hazırlık',[['Giysi','Kat kat giyin','Gece sıcaklığı hızla düşebilir.'],['Defter','Kâğıt kalem','Gördüklerini eskizle kaydet.']])),
      design('İz Sür','Doğa araştırmaları','Katalog','index','serif','#22503e','ridge','Sulak alan defteri','Gediz Deltası çevresinde kuş sayımı ve kıyı gözlemi yapan gönüllüler.','Saha notları',
        post('Saha notları','Kuş sayımı','Kıyıda bir sabah','İlk sayımda dürbünden önce defteri hazırladık.','Saha ekibi','Güneş doğmadan sabit gözlem noktasına ulaştık. Rüzgârın yönünü ve saati kaydettik.\n\nSürü kıyı boyunca ilerlerken iki gözlemci aynı grubu ayrı ayrı saydı. Dönüş yolunda defterleri karşılaştırdık.','Gediz, Kuşlar'),
        faq('Gönüllülük','Dürbünüm yok, katılabilir miyim?','Ortak ekipman için katılım mesajında bunu belirt.')),
      design('Bitki Lab','Okul bilim kulübü','Vitrin','tech','sans','#17574d','pipeline','Tohumdan veriye','Sınıf penceresinde fasulye gelişimini birlikte izliyoruz.','Deney planı',
        courses('Gözlem adımları',['1. hafta','Ekim','Aynı tür tohumları etiketli saksılara yerleştir.'],['2. hafta','Ölçüm','Boy ve yaprak sayısını her gün kaydet.']),
        story('Paylaşım','Kulüp günü','Sınıf panosu','Gruplar aynı ölçekle çizdikleri gelişim grafiklerini yan yana asıyor.'))
    ],
    'Sanat & sergi':[
      design('Kat İz','Grup sergisi','Stüdyo','print','serif','#efb68f','form','Yüzeyin altı','Üç sanatçının baskı ve dokuma işleri aynı salonda.','Eserlere bak',
        gallery('Seçki',[['Baskı','Akış','İki renkli serigrafi.','wave'],['Dokuma','Eksen','Keten üzerine yün.','form'],['Kâğıt','Kıvrım','Katlanmış el yapımı kâğıt.','arch']],'mosaic'),
        agenda('Buluşmalar',['6 Mayıs','Açılış','Saat 18.00’de galeri avlusu.'],['13 Mayıs','Sanatçı turu','Saat 14.00’te giriş katı.'])),
      design('Çamurhane','Seramik sanatçısı','Raf','center','serif','#874128','clay','Toprağın belleği','Anadolu’dan toplanan killerle küçük heykeller.','Malzemeyi tanı',
        story('Atölye','Avanos','Kızıl toprak','Kili elemeden önce içindeki taşların rengini ve boyunu kaydediyorum.'),
        gallery('Seriler',[['2025','Oyuk','İçi boş biçimler.','clay'],['2024','Kemer','Ayakta duran parçalar.','arch']])),
      design('Ara Ses','Ses yerleştirmesi','Sinema','float','mono','#91f1da','wave','Boşlukta yankı','Eski bir depoda ziyaretçilerin hareketiyle değişen ses yerleştirmesi.','Seans seç',
        agenda('Dinleme seansları',['14.00','Sessiz tur','Konuşmasız yirmi dakika.'],['18.30','Anlatımlı tur','Sanatçıyla mekân gezisi.']),
        faq('Erişim','Altyazı var mı?','Ses kayıtlarının dökümleri girişte basılı olarak sunuluyor.'))
    ],
    'Hukuk bürosu':[
      design('Ekinci','Ticaret hukuku','Katalog','index','serif','#223d56','tower','Şirketler için danışmanlık','İstanbul’da sözleşme hazırlığı ve ticari uyuşmazlıklar üzerine çalışan hukuk bürosu.','Çalışma alanları',
        cards('Çalışma alanları',[['01','Sözleşmeler','Tedarik ve dağıtım sözleşmelerinin incelenmesi.'],['02','Şirketler','Genel kurul hazırlığı ve ortaklık işlemleri.']]),
        faq('Görüşme','İlk başvuru nasıl yapılır?','Gizli belge göndermeden görüşme talebinizi iletin.')),
      design('Kara & Er','Arabuluculuk','Dergi','print','serif','#633e29','arch','İlk toplantı','Ankara’da ticari ve iş uyuşmazlıkları için görüşme organizasyonu.','Süreci oku',
        story('Başvuru','Ön görüşme','Toplantı planı','Katılımcıların uygun olduğu saatler belirlenir, toplantı biçimi taraflara bildirilir.'),
        agenda('Büro saatleri',['Hafta içi','09.30–17.30','Randevulu görüşme.'],['Çarşamba','14.00–17.00','Çevrimiçi toplantı aralığı.'])),
      design('Sarp','Fikri mülkiyet','Vitrin','center','sans','#193e51','form','Tasarım ve marka','Yayıncılar ve tasarım ofisleri için fikri mülkiyet danışmanlığı.','Konuları gör',
        section('faq','Başvuru konuları',[['Marka','Başvuru dosyası','İşaret ve faaliyet alanının değerlendirilmesi.'],['Yayın','Lisans metinleri','Kullanım alanlarının ve sürenin incelenmesi.']]),
        cards('Görüşme seçenekleri',[['Ofis','İzmir','Alsancak’ta randevulu görüşme.'],['Uzaktan','Video görüşmesi','Bağlantı toplantı öncesinde paylaşılır.']]))
    ],
    'Otomotiv':[
      design('Devir','Özel servis','Vitrin','tech','sans','#164b65','wheel','Bakım öncesi net plan','Eskişehir’de binek araçlar için periyodik bakım ve mekanik kontrol.','Hizmetleri incele',
        cards('Servis işlemleri',[['Bakım','Yağ ve filtre','Araç üreticisinin bakım planına göre değişim.'],['Kontrol','Yürüyen aksam','Ön takım ve fren kontrolü.']]),
        agenda('Araç kabul',['08.30','Teslim','Kilometre ve talepler kayda alınır.'],['10.00','İş emri','Maliyet onayından sonra işleme başlanır.'])),
      design('Boya Altı','Araç detaylandırma','Sinema','dark','mono','#a0d6ff','headlight','Garajda bir gün','Bursa’da iç yüzey temizliği ve boya koruma uygulamaları.','Paket seç',
        prices('Uygulamalar',['2.800 ₺','İç temizlik','Koltuk, halı ve bagaj.'],['4.600 ₺','Dış bakım','Yıkama, kil temizliği ve koruyucu cila.']),
        faq('Teslim','Araç ne zaman hazır olur?','İç temizlikte kuruma süresine göre teslim saatini bildiriyoruz.')),
      design('Klasik Hat','Restorasyon garajı','Dergi','print','serif','#773524','coupe','Eski ustaların izinde','Klasik otomobillerin eksik parçalarını ölçü ve dönem fotoğraflarıyla belgeliyoruz.','Garajı tanı',
        story('Garaj defteri','Kaporta','İlk katman','Kapı içindeki boya izlerinden aracın ilk rengini araştırıyoruz.'),
        gallery('Ayrıntılar',[['1972','Jant','Özgün ölçüde çelik jant.','wheel'],['1981','Döşeme','Dönemin çizgili kumaşı.','wave']]))
    ],
    'İnşaat':[
      design('Radye','Taahhüt','Panorama','tech','mono','#f2ba73','tower','Şantiyeden teslime','Kocaeli’de üretim ve depolama tesislerinin yapımını üstleniyoruz.','İş planı',
        agenda('İş planı',['01','Keşif','Yerinde inceleme ve metraj.'],['02','Uygulama','Haftalık saha raporları ve teslim kontrolleri.']),
        gallery('Yapılar',[['Gebze','Montaj tesisi','Çelik taşıyıcı sistem.','tower'],['İzmit','Depo','Yükleme avlusu.','arch']])),
      design('Yontu','Taş yapı','Dergi','center','serif','#77422c','terrace','Taş duvar ustalığı','Ayvalık’ta taş evler için bakım, onarım ve uygulama işleri.','Uygulamalar',
        gallery('Uygulamalar',[['Cunda','Bahçe duvarı','Yerel sarımsak taşı.','terrace'],['Küçükköy','Giriş kemeri','Mevcut taşların yeniden kullanımı.','arch']]),
        faq('Keşif','Ön görüşme için ne gerekli?','Yapının bulunduğu mahalleyi ve iş kapsamını iletmeniz yeterli.')),
      design('Keson','Şantiye yönetimi','Katalog','index','sans','#124f48','pipeline','Saha koordinasyonu','Konut projelerinde iş programı, satın alma ve yüklenici takibi.','Hizmet seç',
        cards('Çalışma modeli',[['Plan','İş programı','Ekipler için haftalık hedefler.'],['Bütçe','Hakediş','Saha ölçümleriyle belge kontrolü.']]),
        story('Raporlama','Haftalık','Saha toplantısı','Geciken işler ve alınacak kararlar tek tutanakta toplanır.'))
    ],
    'Turizm & seyahat':[
      design('Patika','Yürüyüş rotaları','Sinema','float','sans','#ffd593','ridge','Kaçkar sabahları','Çamlıhemşin çıkışlı küçük grup yayla yürüyüşü.','Rotayı gör',
        agenda('Üç günlük rota',['1. gün','Vadi','Konaklama ve tanışma.'],['2. gün','Yayla','Hava koşullarına bağlı rehberli yürüyüş.'],['3. gün','Dönüş','Köy kahvaltısından sonra transfer.']),
        faq('Hazırlık','Zorluk seviyesi nedir?','Orta seviye. Yağmurluk ve yürüyüş ayakkabısı gerekiyor.')),
      design('İskele','Tekne gezisi','Tuval','center','serif','#abd8ee','sun','Koy koy Gökova','Akyaka’dan sabah ayrılan teknede küçük gruplar için günübirlik geziler.','Gezi seç',
        prices('Denize açıl',['1.800 ₺','Günlük tur','Öğle yemeği ve üç yüzme molası.'],['900 ₺','Gün batımı','İki saatlik kısa tur.']),
        agenda('Buluşma',['09.30','Günlük tur','Liman girişinde kayıt.'],['17.30','Akşam turu','İskele önünde buluşma.'])),
      design('Yerel Tat','Gastronomi turları','Sofra','print','serif','#913b22','citrus','Antakya’nın mutfağı','Çarşıdan taş fırına, küçük üreticilerle bir tadım yürüyüşü.','Duraklara bak',
        cards('Duraklar',[['Sabah','Baharatçı','Zahter ve sumak çeşitleri.'],['Öğle','Fırın','Tepsi kebabının hazırlığı.']]),
        story('Rehber','Çarşı','Birlikte planlayalım','Beslenme tercihlerinizi turdan önce iletin, tadım duraklarını birlikte seçelim.'))
    ],
    'Dernek & topluluk':[
      design('Ortak Bahçe','Kent bostanı','Vitrin','center','sans','#245940','terrace','Mahallede bir bostan','Atıl alanları ortak üretim ve öğrenme bahçelerine dönüştürüyoruz.','Görev seç',
        cards('Gönüllü ekipler',[['Toprak','Kompost','Mutfak artıklarını ayrıştırıyoruz.'],['Su','Sulama','Haftalık nöbetleri paylaşıyoruz.']]),
        agenda('Bahçe günleri',['Salı','18.00','Akşam bakımı.'],['Pazar','10.00','Yeni gönüllü buluşması.'])),
      design('Yan Yana','Okuma topluluğu','Dergi','print','serif','#663c46','arch','Ayda bir kitap','Mersin’de kısa öykü okurları aynı masa etrafında buluşuyor.','Buluşmaları gör',
        agenda('Okuma takvimi',['Nisan','Liman öyküleri','Kıyı kütüphanesinde pazar buluşması.'],['Mayıs','Kent belleği','Eski istasyonda yürüyüş ve okuma.']),
        faq('Katılım','Üyelik gerekiyor mu?','Hayır. Oturma düzeni için katılımını önceden bildir.')),
      design('Kıyı Ağı','Çevre gönüllüleri','Panorama','dark','sans','#a8ebd3','wave','Sahili birlikte izliyoruz','Kıyı atıklarını düzenli aralıklarla sayan yerel ekiplerle tanış.','Katılımı incele',
        story('Çalışma biçimi','Saha','Aynı kıyı, farklı aylar','Her ay aynı kesitte toplanan atık türlerini karşılaştırıyoruz.'),
        courses('Gönüllü eğitimi',['Başlangıç','Saha güvenliği','Ekip liderinden görev dağılımını öğren.'],['Kayıt','Sayım çizelgesi','Tür ve adet bilgilerini forma işle.']))
    ],
    'Oyun stüdyosu':[
      design('Yörük Piksel','Bağımsız oyun','Afiş','tech','mono','#f7ff74','ridge','Bulutların kervanı','Rüzgârla yer değiştiren adalarda ticaret yolları kurduğun bir strateji oyunu geliştiriyoruz.','Dünyayı keşfet',
        cards('Oyun sistemleri',[['01','Yelken','Rüzgârın yönüne göre rotanı çiz.'],['02','Takas','İskeleler arasında malzeme taşı.']]),
        faq('Geliştirme','Hangi platformlar hedefleniyor?','İlk sürümü bilgisayar için hazırlıyoruz. Çıkış tarihi henüz kesinleşmedi.')),
      design('Loş','Anlatı oyunları','Sinema','float','serif','#f2ba9c','space','Son istasyon','Terk edilmiş bir gözlemevindeki kayıtları dinleyerek kayıp bir geceyi çöz.','Geliştirme günlüğü',
        post('Günlük','Ses tasarımı','Kubbenin sesi','İlk prototipte oyuncuyu yönlendiren tek şey sesti.','Loş ekibi','Bir kapının arkasında çalışan motoru üç ayrı mesafeden kaydettik. Yaklaştıkça aynı notanın içinde metal bir tıkırtı beliriyor.\n\nSon denemede oyuncular haritayı açmadan motoru buldu. Şimdi aynı fikri merdiven boşluğunda deniyoruz.','Prototip, Ses'),
        gallery('Mekânlar',[['01','Kubbe','Gökyüzü tarama odası.','space'],['02','Geçit','Servis tüneli.','arch']])),
      design('İki Tuş','Bulmaca ekibi','Katalog','index','sans','#214c58','pipeline','Küçük ekran oyunları','İki kişilik ekibimizin kısa oturumlar için tasarladığı mantık bulmacaları.','Projeleri gör',
        gallery('Prototipler',[['Mobil','Yol ver','Çizgileri kesiştirmeden birleştir.','pipeline'],['Web','Dalga','Renkli halkaları hizala.','wave']]),
        story('Ekip','Eskişehir','Açık oyun testi','Yeni bölümleri denemek isteyenler cihaz modelini belirterek bize yazabilir.'))
    ],
    'E-ticaret vitrini':[
      design('Sır','Seramik dükkânı','Raf','center','serif','#81361e','clay','Gündelik taş çamuru','Kahveden akşam yemeğine, elde sırlanmış üç parça.','Ürünlere bak',
        shop('Sofra serisi','trio',1,2,3),
        faq('Bakım','Makinede yıkanabilir mi?','Kısa programı seçin ve parçaları aralıklı yerleştirin.')),
      design('Çanak','Küçük seri','Dergi','print','serif','#284f55','clay','Sırın iki tonu','Mavi ve kum rengi aynı fırında nasıl değişiyor? Bu seriyi iki ayrı yüzeyle denedik.','Üretimi incele',
        story('Fırın günlüğü','İznik','Kobalt ve kül','İlk pişirimden sonra tabakları kobalta daldırıp kenarlarını süngerle siliyoruz.'),
        shop('Son pişirim','pair',2,1)),
      design('Çakıl','Tek ürün','Tuval','dark','sans','#e2b38a','clay','Bir kâse, iki öğün','Sabah yoğurdu, akşam çorbası için geniş ağızlı, alacalı bir kâse.','Kâseyi incele',
        shop('Taş serisi','stack',3),
        cards('Ölçü ve teslimat',[['18 cm','Çap','Her parçada birkaç milimetre fark olabilir.'],['3 gün','Kargoya teslim','Oluklu kartonla tek tek paketliyoruz.']]))
    ],
    'Mimarlık':[
      design('Saçak','Konut mimarisi','Dergi','print','serif','#633321','terrace','Gölgenin planı','Ege evlerinde günlük yaşamın avluyla kurduğu ilişkiyi inceliyoruz.','Evleri gez',
        gallery('Avlulu evler',[['Urla','İki avlu','Yaşlı zeytinin çevresinde iki kuşak.','terrace'],['Foça','Kemer ev','Eski taş duvarın ardında bir yazlık.','arch']]),
        story('Ofis','İzmir','İlk çizgi','Araziyi farklı saatlerde yürüyüp gölge haritasını çıkarıyoruz.')),
      design('Pafta','Yapı arşivi','Katalog','index','mono','#203e48','tower','Kent katları','Ankara’da çalışma yapılarının değişen cephelerini yıllara göre izleyin.','Dizine git',
        section('articles','Yapı dizini',[['2025','Ulus Han','Pasaj katı yeniden sokağa açıldı.'],['2023','Söğütözü','Güney cephesine hareketli gölgeleme eklendi.']],'stack'),
        cards('Araştırma',[['01','Ölçüm','Cephedeki tekrar aralıkları.'],['02','Kesit','Giriş katının sokakla ilişkisi.']])),
      design('Revak','Restorasyon','Sinema','float','serif','#ffd19a','arch','Hanın ikinci hayatı','Bursa’da eski bir ipek hanını ortak çalışma alanına dönüştürdük.','Hikâyeyi oku',
        story('Koruma','Hanlar Bölgesi','Taşın izi','Kemerlerdeki onarımları tarih sırasıyla belgeledik.'),
        gallery('Uygulama',[['Kesit','İç avlu','Geri alınabilir ahşap oturma elemanları.','terrace']],'stack'))
    ],
    'Emlak':[
      design('Yaka','Satılık konut','Katalog','tech','sans','#235541','harbor','Kadıköy seçkisi','Rıhtıma yürüyüş mesafesinde iki farklı yaşam alanı.','İlanlara bak',
        listings('portfolio','Satılık daireler',[['Oda düzeni'],['Net alan (m²)','number'],['Satış fiyatı']],[
          ['Kadıköy · 01','Yeldeğirmeni','İkinci katta, iki cepheden ışık alan daire.','arch','yeldegirmeni',
            'İskeleye çıkan sokakta, asansörlü bir apartmanın ikinci katı. Salon ve çalışma odası sabah güneşi alıyor. Mutfak kapalı, antrede gömme dolap var.','2+1','82','8.400.000 ₺'],
          ['Kadıköy · 02','Moda','Yoğurtçu Parkı’na yakın, geniş teraslı çatı katı.','terrace','moda',
            'Teras, salon ve mutfaktan ayrı kapılarla bahçelere açılıyor. Arka cephede üç oda, banyoda ayrı çamaşır nişi bulunuyor.','3+1','116','11.500.000 ₺']]),
        faq('Yerinde görme','Ne zaman gezebilirim?','İlan adını ve uygun olduğunuz günü iletin. Ev sahibiyle saati netleştirelim.')),
      design('Koy','Yazlık kiralama','Panorama','dark','serif','#ffcf92','sun','Bir yaz Datça’da','Mayıs ve eylül arasında aylık kiralanan tek katlı taş ev.','Evi tanı',
        story('Taş ev','Eski Datça','Bahçeye açılan odalar','İki yatak odası ve açık mutfak ortak bir verandaya bakıyor.'),
        section('prices','Aylık kira',[['45.000 ₺','Mayıs','Su ve internet dahil.'],['68.000 ₺','Temmuz','Bahçe bakımı dahil.']],'pair')),
      design('Kat','Ofis kiralama','Vitrin','center','sans','#164261','floorplan','İzmir’de ofis bul','Bayraklı’da ekibinize uygun ofisi kişi sayısına göre seçin.','Planları karşılaştır',
        listings('features','Boş ofisler',[['Kapasite (kişi)','number'],['Net alan (m²)','number'],['Aylık kira']],[
          ['Batı kanadı','Körfez','Mobilyalı, küçük ekipler için açık ofis.','auto','korfez',
            'Girişte karşılama alanı ve kilitli dolaplar var. Ortak mutfak ve telefon kabini aynı katta.','6','65','32.000 ₺'],
          ['Doğu kanadı','Kordon','İki toplantı odası ve ayrı çalışma alanı.','auto','kordon',
            'Büyük toplantı odası sekiz kişilik. Açık çalışma bölümünde ağ prizleri, ayrı bir arşiv odası ve mutfak bulunuyor.','18','178','75.000 ₺']]),
        section('schedule','Tanıtım saatleri',[['Salı','10.00–12.00','Lobide buluşma.'],['Cuma','14.00–16.00','Önceden randevu alın.']]))
    ],
    'Kreatif ajans':[
      design('Baskı','Ambalaj tasarımı','Afiş','dark','sans','#faff76','citrus','Rafta ilk bakış','Gıda markaları için ambalaj, etiket ve raf düzeni tasarlıyoruz.','Serilere bak',
        gallery('Etiketler',[['Meyve suyu','Sıkım','Mevsime göre değişen narenciye desenleri.','citrus'],['Kahve','Kil','Taş çamurundan saklama kavanozu.','clay'],['Çay','Gün','Soğuk çay serisi.','sun']],'mosaic'),
        cards('Teslim',[['01','Prototip','Birebir ölçekte raf denemesi.'],['02','Baskı','Matbaada renk kontrolü.']])),
      design('Akort','Hareketli grafik','Sinema','float','sans','#ffae92','form','Sesin çizgisi','Sahneler ve festivaller için müzikle hareket eden görsel kimlikler kuruyoruz.','Süreci gör',
        section('schedule','Prova takvimi',[['İlk hafta','Ses haritası','Parçanın ritmini ve geçişlerini çıkarıyoruz.'],['İkinci hafta','Sahne testi','Ekran ölçülerinde prova yapıyoruz.']]),
        gallery('Sahne',[['Turne','Yörünge','Kubbe için gökyüzü projeksiyonu.','space']],'stack')),
      design('Satır','İçerik stüdyosu','Dergi','print','serif','#873423','arch','Şehrin yayın masası','Kültür kurumları için sergi metinleri yazıyor, kent rehberleri hazırlıyoruz.','Dosyaları oku',
        section('articles','Dosyalar',[['Beyoğlu','Pasajlar','Hanların içinden geçen bir yürüyüş rotası.'],['Haliç','Kıyı belleği','Tersane işçileriyle sözlü tarih çalışması.']]),
        story('Birlikte çalışma','Yayın','İlk toplantı','Okur kitlesini, yayın takvimini ve baskı adedini birlikte belirliyoruz.'))
    ],
    'SaaS & girişim':[
      design('Hat','Sipariş otomasyonu','Panorama','tech','mono','#80edc9','pipeline','Siparişten depoya','Mağaza siparişlerini depoya aktarın, eksik adresleri paketlemeden önce yakalayın.','Akışı gör',
        cards('Kontrol adımları',[['01','Adresi doğrula','Eksik ilçeleri inceleme kuyruğuna al.'],['02','Fişi hazırla','Onaylanan siparişi depoya ilet.']]),
        section('prices','Paketler',[['490 ₺ / ay','Küçük mağaza','500 sipariş'],['990 ₺ / ay','Depo','2.000 sipariş']],'pair')),
      design('Vardiya','Ekip planlama','Vitrin','center','sans','#195847','rota','Haftayı paylaş','Kafenin açılış ve kapanış ekiplerini tek takvimde planlayın.','Örneği incele',
        section('schedule','Pazartesi örneği',[['07.30','Açılış','Tezgâh ve fırın hazırlığı.'],['15.30','Devir','Kasayı sayıp stok listesini aktarın.']]),
        faq('Planlama','İzinli günler nasıl işlenir?','Ekip takviminde günü seçip izin türünü kaydedin.')),
      design('İzlek','Raporlama','Stüdyo','index','sans','#abd6fb','reports','Veriden karara','Ajansınızın müşteri raporlarını her ay aynı şablonla hazırlayın.','Planları gör',
        section('prices','Abonelikler',[['290 ₺ / ay','Bağımsız','Üç müşteri dosyası.'],['890 ₺ / ay','Ajans','Yirmi müşteri dosyası.']],'pair'),
        story('Örnek rapor','Aylık özet','Bir sayfada kampanya','Harcama, erişim ve ekibin yorumunu tek belgede birleştirin.'))
    ],
    'Portföy & kişisel':[
      design('Ece Bal','İllüstratör','Tuval','auto','sans','#f65326','coast','Güneş defteri','Kıyı kasabalarında tuttuğum eskiz defterlerinden baskılar.','Baskılara göz at',
        gallery('İki renk',[['Linol','İskele','Akşamın son vapuru.','sun'],['Serigrafi','Bahçe','Portakal ağaçları arasında.','citrus']]),
        faq('Baskılar','Nasıl sipariş verebilirim?','Eser adı ve istediğiniz ölçüyle bana yazın.')),
      design('Can Ural','Ürün tasarımcısı','Afiş','tech','mono','#a6ffd4','routes','Karmaşayı çiziyorum','Lojistik ekipleri için kullanılabilir araçlar tasarlıyorum.','Deneyime git',
        section('schedule','Deneyim',[['2024–','Depo yazılımı','El terminali arayüzleri.'],['2021–23','Rota planlama','Sürücü araştırmaları.']]),
        story('Vaka çalışması','Saha','Eldivenle kullanım','Depoda dokunma hedeflerini büyütüp işlemleri tek ele taşıdık.')),
      design('Lale Su','Bağımsız yazar','Dergi','print','serif','#48213b','railway','Yol kenarı notları','Gittiğim kentleri pazarlarından ve istasyonlarından okuyorum.','Yazıları oku',
        section('articles','Gezi yazıları',[['Kars','Doğuya açılan peron','Karın ilk sesi trenin camında duyuluyor.'],['Tire','Salı sabahı','Önce ot satıcıları geliyor meydana.']],'stack'),
        cards('Çalışmalarım',[['Yayın','Deneme','Kent ve gündelik yaşam.'],['Atölye','Gezi yazısı','Yürüyerek yazma çalışmaları.']]))
    ]
  };
})();

function industryProject(sector,index){
  const entry=Object.hasOwn(industryCatalog,sector)&&industryCatalog[sector][index];
  if(!entry||!Number.isInteger(index))throw Error('Bilinmeyen sektör şablonu');
  const {brand,tag,layout,shell,font,color,art,title,description,cta,sections}=entry;
  const p=fresh(briefs.findIndex(b=>b[0]===sector)),q=p.pages[0],[intro,products,contact]=q.blocks;
  Object.assign(p,{brand,layout,shell,font,color,art,footer:starterFooter(shell)});
  if(sector==='Portföy & kişisel'){p.composition=['printbook','fieldwork','travelogue'][index];p.menuLimit=800;}
  Object.assign(q,{title,tag,description,cta});
  q.blocks=[intro,...sections.map(({kind,title,placement,rows,recordFields,recordSearch})=>{
    if(kind==='shop'){
      p.orders=true;
      p.effects={search:rows.length>1,categories:rows.length>1,favorites:true};
      const cover=rows.length===1?rows[0]:0;
      if(cover)Object.assign(q,{image:photoSets.torna[cover],alt:products.rows[cover-1].title});
      return {kind,title,placement,rows:rows.map(id=>{
        const item=products.rows[id-1];
        return {...item,sku:'SRM-'+id,stock:'12',image:photoSets.torna[id],alt:item.title};
      })};
    }
    return {kind,title,placement,recordFields,recordSearch,rows:rows.map(values=>({...row(values),illustration:values[3]||'auto',...values[4]}))};
  }),contact];
  const galleries={
    'Sanat & sergi':[['paint','stone','paper']],
    'Mimarlık':[['patio','house']],
    'Emlak':[['patio','terrace'],['room'],['flats','arcade']],
    'Kreatif ajans':[['soda','jar','coffee']],
    'İnşaat':[null,['house','courtyard']],
    'Hukuk bürosu':[null,['library']],
    'Turizm & seyahat':[null,null,['market','suma']],
    'Dergi & blog':[['market']]
  };
  illustrateRows(q.blocks[1],galleries[sector]?.[index]);
  const covers={
    'Etkinlik & organizasyon':['screen','','banquet'],'Dergi & blog':['','trails',''],
    'Kurumsal':['recycle','plan','landscape'],'Eğitim':['wood','students','bars'],'Kuaför & bakım':['stylist','barber','samples'],
    'E-ticaret vitrini':['ivory','cobalt'],'Spor & fitness':['runners','reformer','climb'],'Bilim & kulüp':['luna','wetland','seedlings'],
    'Sanat & sergi':['pigment','sculpture','rings'],'Hukuk bürosu':['counsel','','typeblocks'],
    'Otomotiv':['','polish','wheel'],'İnşaat':['frame','mason','pylons'],'Turizm & seyahat':['highlands','boat','spices'],
    'Dernek & topluluk':['planting','shelves','surf'],'Mimarlık':['concrete','flats','arcade'],'Emlak':['apartment','villa','office'],
    'Oyun stüdyosu':['','platform','puzzle'],'Kreatif ajans':['cans','synth','passage']
  };
  return verifyProject(directProject(p,covers[sector]?.[index]));
}
