// Çizim, rasterleştirme ve indirme yalnız editörde çalışır.
const markNames=['Harfler','Mühür','Kemer','Dağ','Diyafram','Filiz','Ufuk','Küp','Dokuma','Yıldız','Dalga','İmza','Çizim'];
const markFonts={serif:'Georgia,serif',sans:'Arial,sans-serif',mono:'monospace'};
function markSvg(name,design,icon=false,textColor=design.ink){
  const {ink,paper,scale,symbol,face,gap,pixels}=design;
  const initials=esc(name.split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]).join('').toLocaleUpperCase('tr'));
  const repeat=(n,shape)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${360*i/n} 50 50)">${shape}</g>`).join('');
  const letters=`<text x="50" y="66" font-family="${markFonts[face]}" font-weight="bold" font-size="46" text-anchor="middle">${initials}</text>`;
  const shapes=[
    letters,`<circle cx="50" cy="50" r="44" fill="none" stroke="${paper}" stroke-width="2"/>`+letters,
    '<path fill-rule="evenodd" d="M15 85V44a35 35 0 0 1 70 0v41H15Zm14-12h42V44a21 21 0 0 0-42 0Zm14 0V44a7 7 0 0 1 14 0v29Z"/>',
    '<path d="M6 77 40 17 56 45 67 28 95 77H78L66 54 53 77H35L47 57 40 45 22 77Z"/>',
    repeat(6,'<path d="M50 9 82 28 42 30 25 50Z"/>'),
    '<path d="M44 83Q6 70 14 30Q55 39 44 83M53 82Q34 29 88 13Q92 64 53 82"/>',
    '<path d="M12 53a38 38 0 0 1 76 0ZM12 61H88V69H12ZM29 76H71V83H29Z"/>',
    '<path d="M50 7 87 28 50 48 13 28ZM11 36 45 56V94L11 73ZM89 36 55 56V94L89 73Z"/>',
    repeat(4,'<path d="M13 12H64V26H27V57H13Z"/>'),
    repeat(8,'<path d="M50 4 60 50 40 50Z"/>'),
    '<path fill="none" stroke="currentColor" stroke-width="9" d="M10 38Q31 13 50 38T90 38M10 62Q31 37 50 62T90 62"/>',
    `<text x="46" y="72" font-style="italic" font-family="serif" font-size="68" text-anchor="middle">${esc(Array.from(name)[0].toLocaleUpperCase('tr'))}</text><path d="M10 85 90 73V79Z"/>`,
    [...pixels].map((v,i)=>v==='1'?`<rect x="${10+i%8*10}" y="${10+Math.floor(i/8)*10}" width="10" height="10"/>`:'').join('')
  ];
  const width=icon?100:450+gap;
  const measure=icon?null:document.createElement('canvas').getContext('2d');
  if(measure)measure.font='bold 46px '+markFonts[face];
  const type=icon?'':`<text x="${100+gap}" y="65" fill="${textColor}" font-family="${markFonts[face]}" font-size="46" font-weight="bold" ${measure.measureText(name).width>338?'textLength="338" lengthAdjust="spacingAndGlyphs"':''}>${esc(name)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width*4}" height="400" viewBox="0 0 ${width} 100"><rect width="100" height="100" rx="${symbol===1?50:12}" fill="${ink}"/><g fill="${paper}" color="${paper}" transform="translate(50 50) scale(${scale/100}) translate(-50 -50)">${shapes[symbol]}</g>${type}</svg>`;
}
function svgSource(svg){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}
async function markCanvas(svg,w,h=w){
  const img=new Image();
  img.src=svgSource(svg);
  await img.decode();
  const canvas=el('canvas');
  canvas.width=w;canvas.height=h;
  canvas.getContext('2d').drawImage(img,0,0,w,h);
  return canvas;
}
function markBytes(canvas,type='image/png'){
  const url=canvas.toDataURL(type,.94);
  if(!url.startsWith('data:'+type+';'))return null;
  return Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0));
}
function markIco(png){
  const bytes=new Uint8Array(22+png.length);
  bytes.set([0,0,1,0,1,0,32,32,0,0,1,0,32,0]);
  const view=new DataView(bytes.buffer);
  view.setUint32(14,png.length,true);view.setUint32(18,22,true);
  bytes.set(png,22);
  return bytes;
}
// Görüntü tabanlı tek sayfalık PDF. Türkçe metinler çizim yüzeyinde korunur.
function brandPdf(canvas){
  const jpg=markBytes(canvas,'image/jpeg'),chunks=[],offsets=[];
  let length=0;
  const append=x=>{const bytes=typeof x==='string'?utf8.encode(x):x;chunks.push(bytes);length+=bytes.length;};
  const obj=s=>{offsets.push(length);append(offsets.length+' 0 obj\n'+s);};
  append('%PDF-1.4\n');
  obj('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 750] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
  obj(`<< /Type /XObject /Subtype /Image /Width 1200 /Height 1500 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
  append(jpg);append('\nendstream\nendobj\n');
  const paint='q 600 0 0 750 0 0 cm /Im Do Q\n';
  obj(`<< /Length ${paint.length} >>\nstream\n${paint}endstream\nendobj\n`);
  const start=length;
  append('xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  const out=new Uint8Array(length);
  let pos=0;
  for(const part of chunks){out.set(part,pos);pos+=part.length;}
  return out;
}
async function brandArchive(name,d){
  const icon=markSvg(name,d,true),logo=markSvg(name,d);
  const files=new Map([['logo.svg',logo],['favicon.svg',icon]]);
  const w=(450+d.gap)*4;
  const full=await markCanvas(logo,w,400);
  files.set('logo.png',markBytes(full));
  const webp=markBytes(full,'image/webp');
  if(webp)files.set('logo.webp',webp);
  for(const [key,color] of [['dark','#ffffff'],['light','#141722']])
    files.set('logo-'+key+'.png',markBytes(await markCanvas(markSvg(name,d,false,color),w,400)));
  for(const size of [16,32,180,192,512]){
    const png=markBytes(await markCanvas(icon,size));
    files.set(size===180?'apple-touch-icon.png':'icon-'+size+'.png',png);
    if(size===32)files.set('favicon.ico',markIco(png));
  }
  const guide=el('canvas');guide.width=1200;guide.height=1500;
  const g=guide.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,1200,1500);
  g.fillStyle='#161c20';g.font='bold 32px sans-serif';g.fillText('MARKA KILAVUZU     /     01',80,120);
  g.drawImage(full,80,230,1040,1040*400/w);
  for(const [i,color] of [d.ink,d.paper].entries()){
    g.fillStyle=color;g.fillRect(80+i*530,580,510,280);
    g.fillStyle='#161c20';g.fillText(color,80+i*530,926);
  }
  g.fillText('Yazı ailesi   /   '+markFonts[d.face],80,1080);
  g.fillText('Simge   /   '+markNames[d.symbol],80,1160);
  g.font='28px sans-serif';
  g.fillText('Açık zeminde logo-light, koyu zeminde logo-dark kullanın.',80,1330);
  g.fillText('Sekme simgesini kare tutun. Logoyu orantılı ölçekleyin.',80,1390);
  files.set('brand-guide.pdf',brandPdf(guide));
  const social=el('canvas');social.width=1200;social.height=630;
  const context=social.getContext('2d');
  context.fillStyle=luminance(d.ink)>.18?'#162121':'#f7f6f2';
  context.fillRect(0,0,1200,630);
  const width=960,height=width*400/w;
  context.drawImage(full,120,(630-height)/2,width,height);
  files.set('social-1200x630.png',markBytes(social));
  return zip(files);
}
function brandStudio(){
  const p=current(),light=luminance(p.color)>.17;
  const d=markOptions(p.mark||{ink:light?'#172f30':p.color,paper:light?p.color:'#ffffff'});
  const root=el('div','','mark-studio'),studio=el('div'),tools=el('div','','mark-tools');
  const preview=el('img'),stage=el('div','','mark-stage'),choices=el('div','','mark-choices');
  const status=el('p'),pad=el('div','','mark-pad');
  status.setAttribute('role','status');preview.alt='Logo önizlemesi';
  const guide=el('p','Ok tuşlarıyla ilerle. Boşluk veya Enter ile kareyi aç ya da kapat. Tab ile çizimden çık.');
  guide.id='mark-guide';
  pad.setAttribute('role','grid');
  pad.setAttribute('aria-label','Simge çizimi');
  pad.setAttribute('aria-describedby',guide.id);
  const name=el('input'),label=el('label','Marka adı');
  name.maxLength=64;name.value=p.brand;label.append(name);
  const title=()=>name.value.trim()||'Marka';
  const update=(key,value)=>{d[key]=value;refreshMark();};
  const options=Object.fromEntries(markNames.map((s,i)=>[i,s]));
  const picker=select('Simge',d.symbol,options,v=>update('symbol',Number(v)));
  picker.querySelector('select').setAttribute('aria-label','Simge');
  function refreshMark(){
    preview.src=svgSource(markSvg(title(),d));
    picker.querySelector('select').value=d.symbol;
    pad.hidden=guide.hidden=d.symbol!==12;
    for(const [i,b] of [...choices.children].entries()){
      b.setAttribute('aria-pressed',String(i===d.symbol));
      b.firstChild.src=svgSource(markSvg(title(),{...d,symbol:i},true));
    }
    const ratio=cardContrast({color:d.paper,background:d.ink});
    stage.style.background=luminance(d.ink)>.18?'#162121':'#f7f6f2';
    status.textContent=ratio<3?'Düşük kontrast. Küçük simgeler için renkleri ayrıştır.':'';
  }
  for(let i=0;i<12;i++){
    const b=button('',()=>update('symbol',i),'',markNames[i]);
    const image=el('img');image.alt='';
    b.append(image,el('span',markNames[i]));choices.append(b);
  }
  const cells=[];
  let cursor=0;
  function selectCell(i){
    cells[cursor].tabIndex=-1;
    cursor=i;
    cells[i].tabIndex=0;
  }
  for(let i=0;i<64;i++){
    if(i%8===0){
      const row=el('div');
      row.setAttribute('role','row');
      pad.append(row);
    }
    const slot=el('div');
    slot.setAttribute('role','gridcell');
    const cell=button('',()=>{
      selectCell(i);
      d.pixels=d.pixels.slice(0,i)+(d.pixels[i]==='1'?'0':'1')+d.pixels.slice(i+1);
      cell.setAttribute('aria-pressed',String(d.pixels[i]==='1'));refreshMark();
    },'',(1+Math.floor(i/8))+'. satır '+(1+i%8)+'. sütun');
    cell.setAttribute('aria-pressed',String(d.pixels[i]==='1'));
    cell.tabIndex=i===0?0:-1;
    cell.onfocus=()=>selectCell(i);
    cell.onkeydown=event=>{
      if(event.altKey||event.metaKey||event.shiftKey)return;
      const col=i%8;
      const next={
        ArrowRight:col<7?i+1:i,ArrowLeft:col?i-1:i,
        ArrowDown:i<56?i+8:i,ArrowUp:i>=8?i-8:i,
        Home:event.ctrlKey?0:i-col,End:event.ctrlKey?63:i-col+7
      };
      if(!Object.hasOwn(next,event.key))return;
      event.preventDefault();
      cells[next[event.key]].focus();
    };
    cells.push(cell);
    slot.append(cell);pad.lastElementChild.append(slot);
  }
  name.oninput=refreshMark;
  const range=(caption,key,min,max)=>{
    const box=el('label',caption),slider=el('input');
    slider.type='range';slider.min=min;slider.max=max;slider.value=d[key];
    slider.oninput=()=>update(key,Number(slider.value));box.append(slider);return box;
  };
  async function finish(apply){
    const brand=name.value.trim(),design=markOptions(d);
    if(!brand){status.textContent='Marka adını yaz.';name.focus();return;}
    if(d.ink===d.paper||d.symbol===12&&!d.pixels.includes('1')){
      status.textContent='Simge için farklı renkler ve dolu bir çizim seç.';return;
    }
    save.disabled=pack.disabled=true;
    status.textContent='Hazırlanıyor…';
    try{
      if(apply){
        const svg=markSvg(brand,design,true);
        const logo=(await markCanvas(svg,256)).toDataURL();
        const favicon=(await markCanvas(svg,64)).toDataURL();
        if(!root.isConnected||!$('dialog').open||current()!==p)return;
        $('dialog').close();
        change(project=>Object.assign(project,{brand,logo,favicon,mark:design}));
      }else{
        const blob=await brandArchive(brand,design);
        if(root.isConnected&&$('dialog').open){
          download('marka-paketi.zip',blob);status.textContent='Marka paketi hazır.';
        }
      }
    }catch{status.textContent='Görsel hazırlanamadı. Renkleri ve adı kontrol edip tekrar dene.';}
    finally{save.disabled=pack.disabled=false;}
  }
  const save=button('Siteye uygula',()=>finish(true),'primary wide');
  const pack=button('Marka paketini indir',()=>finish(false),'wide');
  stage.append(preview);
  studio.append(stage,el('h3','Simge seç'),choices);
  tools.append(label,picker,guide,pad,select('Yazı ailesi',d.face,{serif:'Klasik',sans:'Modern',mono:'Teknik'},v=>update('face',v)),
    group(field('Zemin',d.ink,v=>update('ink',v),'color'),field('İşaret',d.paper,v=>update('paper',v),'color')),
    range('Simge boyutu','scale',50,100),range('Yazı aralığı','gap',0,48),
    el('p','Site başlığında simge ve canlı marka adı kullanılır. Yatay logo, yazı ailesi ve aralık ayarı indirme paketine aittir.'),
    status,save,pack);
  root.append(studio,tools);refreshMark();
  showDialog('Logo ve favicon',root);
}
