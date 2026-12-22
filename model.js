const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const validColor = x => /^#[\da-f]{6}$/i.test(x);
const validImage = x => /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(x);
const validEmail = x => /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(x);
function ink(hex) {
  const [r,g,b]=hex.slice(1).match(/../g).map(c=>{
    const x=parseInt(c,16)/255;
    return x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4;
  });
  return r*.2126+g*.7152+b*.0722>.179?'#000':'#fff';
}

const kinds = {
  intro:'Kapak', schedule:'Etkinlik takvimi', menu:'Yemek menüsü', features:'Hizmet kartları',
  portfolio:'Proje galerisi', articles:'Yazılar', courses:'Ders planı', shop:'Ürün vitrini',
  story:'Metin ve fotoğraf', faq:'Sık sorulan sorular', prices:'Fiyat paketleri',
  quotes:'Müşteri yorumları', stats:'Rakamlar', team:'Ekip', contact:'İletişim'
};
const sectors=['schedule','menu','features','portfolio','articles','features','courses','shop'];
const typefaces={auto:'Düzene uygun',sans:'Modern',serif:'Klasik',mono:'Teknik'};
const phases=['Taslak','İncelemede','Onaylandı','Teslim edildi'];
const swatches=[
  ['#ffb476','#92dbff','#efc5fd'],['#b44024','#24483b','#78442f'],
  ['#5940e6','#196654','#a33b45'],['#d5ff47','#ff916b','#a7c6ff'],
  ['#96c0ff','#f3bc75','#ffc8d9'],['#153f39','#a12c20','#182c51'],
  ['#c4dbf4','#f5b99f','#d2edb5'],['#603bd6','#ad341c','#166556']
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
function block(kind){
  const i=sectors.indexOf(kind);
  if(i>=0) return {kind,title:briefs[i][6],rows:briefs[i][7].split('\n').map(s=>row(s.split('|')))};
  return {kind,title:kinds[kind],rows:['intro','contact'].includes(kind)?[]:[row(exampleRows[kind])]};
}
function migrate(p) {
  const i=briefs.findIndex(b=>b[0]===p.sector);
  if(i<0||!Array.isArray(p.order)||p.order.length!==3||!['intro','list','contact'].every(k=>p.order.includes(k))) throw Error('Eski proje okunamadı');
  const {sector,brand,contact,color,layout,art,tag,title,description,cta,image,alt}=p;
  const blocks=p.order.map(k=>k==='list'?{kind:sectors[i],title:p.section,
    rows:p.items.split('\n').filter(Boolean).map(s=>{
      const [a,b,...c]=s.split('|');return row([a,b,c.join('|')]);
    })}:block(k));
  return {version:2,sector,brand,contact,color,layout,art,font:'auto',logo:'',url:'',phone:'',address:'',
    client:'',notes:'',phase:phases[0],projectName:'',pages:[{name:'Ana sayfa',tag,title,description,cta,image,alt,blocks}]};
}
const fresh=i=>migrate(preset(i));
function newPage(name,kind){
  return {name,title:name,tag:'',description:'',cta:kind==='contact'?'İletişime geç':'İncele',image:'',alt:'',
    blocks:kind==='contact'?[block('intro'),block('contact')]:[block('intro'),block(kind),block('contact')]};
}
function design(p,offset=1){
  const index=(layouts.indexOf(p.layout)+offset)%layouts.length;
  const art=Object.keys(arts)[(index+briefs.findIndex(b=>b[0]===p.sector))%3];
  return {...p,layout:layouts[index],color:swatches[index][0],art,font:'auto'};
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
  return {...clean,version:2,pages:p.pages.map(q=>{
    requireValue(Array.isArray(q.blocks)&&['intro','contact'].every(k=>q.blocks.filter(b=>b.kind===k).length===1));
    return {...fields(q,'name tag title description cta image alt'),blocks:q.blocks.map(b=>{
      requireValue(Object.hasOwn(kinds,b.kind)&&Array.isArray(b.rows));
      return {...fields(b,'kind title'),rows:b.rows.map(r=>fields(r,'tag title body image alt'))};
    })};
  })};
}
function baseURL(p){
  try{
    const u=new URL(p.url.trim());
    if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)return '';
    return u.href.replace(/\/?$/,'/');
  }catch{return '';}
}
function fileNames(p){
  const used=new Set(['index']);
  return p.pages.map((q,i)=>{
    if(!i)return 'index.html';
    let slug=q.name.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9]+/g,'-').slice(0,60).replace(/^-|-$/g,'')||'sayfa';
    if(/^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug))slug='sayfa-'+slug;
    let name=slug;
    for(let n=2;used.has(name);n++) name=slug+'-'+n;
    used.add(name);
    return name+'.html';
  });
}
function audit(p){
  const warnings=[];
  if(!p.brand.trim())warnings.push('Marka adını ekle.');
  if(!validEmail(p.contact)||/@example\.com$/i.test(p.contact)) warnings.push('Örnek e-posta yerine kendi adresini gir.');
  if(p.url&&!baseURL(p))warnings.push('Site adresini https:// ile ve sorgu parametresi olmadan gir.');
  if(p.phone&&!/^\+?[\d ()-]{6,25}$/.test(p.phone))warnings.push('Telefon numarasını kontrol et.');
  const seen=new Set();
  p.pages.forEach((q,i)=>{
    const warn=s=>warnings.push((q.name||'Sayfa '+(i+1))+' · '+s);
    if(!q.name.trim()||!q.title.trim()||!q.cta.trim())warn('Menü adı, başlık ve düğme gerekli.');
    if(!q.description.trim()||q.description.length>160)warn('SEO açıklaması için 1–160 karakter kullan.');
    if(seen.has(q.name.trim().toLocaleLowerCase('tr')))warn('Menü adları aynı.');
    seen.add(q.name.trim().toLocaleLowerCase('tr'));
    if(q.image&&!q.alt.trim())warn('Kapak görselini kısaca tarif et.');
    for(const b of q.blocks){
      if(['intro','contact'].includes(b.kind))continue;
      if(!b.title.trim()||!b.rows.length||b.rows.some(r=>!r.title.trim()))warn(kinds[b.kind]+' içeriğini tamamla.');
      if(b.rows.some(r=>r.image&&!r.alt.trim()))warn(b.title+' görsellerine açıklama ekle.');
    }
  });
  return warnings;
}
function check(p){return audit(p.version?p:migrate(p));}

