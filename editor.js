'use strict';
const $ = id=>document.getElementById(id);
const key='formastudio.v1';
const fields=Object.keys(preset(0)).filter(k=>$(k));
const names={intro:'Kapak',list:'İçerikler',contact:'İletişim'};
const before=[],after=[];
let state={active:0,projects:[preset(0)]};
let lastField='', lastTime=0, dirty=false;
function validate(p){
  const keys=Object.keys(preset(0));
  if(!p||keys.some(k=>k!=='order'&&typeof p[k]!=='string')||
    !briefs.some(b=>b[0]===p.sector)||!layouts.includes(p.layout)||
    !validColor(p.color)||!Object.hasOwn(arts,p.art)||(p.image&&!validImage(p.image))||
    !Array.isArray(p.order)||p.order.length!==3||!Object.keys(names).every(k=>p.order.includes(k)))
    throw Error('Geçersiz proje');
  return Object.fromEntries(keys.map(k=>[k,p[k]]));
}
try{
  const cached=JSON.parse(localStorage.getItem(key));
  if(cached){
    const projects=cached.projects.map(validate);
    if(!Number.isInteger(cached.active)||!projects[cached.active]) throw Error();
    state={projects,active:cached.active};
  }
}catch{ alert('Yerel kayıt açılamadı. Gerekirse JSON yedeğini içe aktar.'); }
const current=()=>state.projects[state.active];
function save(){
  try{
    localStorage.setItem(key,JSON.stringify(state));
    $('status').textContent='✓ Kaydedildi';
    dirty=false;
  }catch{
    $('status').textContent='Kaydedilemedi';
    if(!dirty) alert('Yerel depolama kullanılamıyor veya dolu. Projeler menüsünden JSON yedeği al.');
    dirty=true;
  }
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true;}};
const makeButton=(label,click,active=false)=>{
  const b=document.createElement('button');
  b.textContent=label;
  b.onclick=click;
  if(active) b.className='active';
  return b;
};
function paint(sync=true,reset=false){
  const p=current();
  if(sync){
    fields.forEach(k=>$(k).value=p[k]);
    $('layouts').replaceChildren(...layouts.map(l=>makeButton(l,()=>edit({...current(),layout:l}),p.layout===l)));
    $('order').replaceChildren(...p.order.map((k,i)=>{
      const box=document.createElement('div');
      box.textContent=names[k];
      for(const step of [-1,1]){
        const b=makeButton(step<0?'↑':'↓',()=>{
          const order=p.order.slice();
          order.splice(i,1);order.splice(i+step,0,k);
          edit({...current(),order});
        });
        b.disabled=!p.order[i+step];
        b.ariaLabel=names[k]+(step<0?' yukarı':' aşağı');
        box.append(b);
      }
      return box;
    }));
    $('remove').hidden=!p.image;
  }
  $('undo').disabled=!before.length;
  $('redo').disabled=!after.length;
  const frame=$('preview');
  let scroll=0;
  try{if(!reset) scroll=frame.contentWindow.scrollY;}catch{}
  frame.onload=()=>{try{frame.contentWindow.scrollTo(0,scroll);}catch{}};
  frame.srcdoc=render(p);
  const warnings=check(p);
  $('summary').textContent=warnings.length?warnings.length+' öneri var.':'Metin kontrolleri tamamlandı.';
  $('warnings').replaceChildren(...warnings.map(w=>{
    const li=document.createElement('li');li.textContent=w;return li;
  }));
}
function edit(next,field=''){
  if(!field||lastField!==field||Date.now()-lastTime>900) before.push(current());
  if(before.length>40) before.shift();
  lastField=field;lastTime=Date.now();after.length=0;
  state.projects[state.active]=next;
  paint(!field);save();
}
function travel(src,dest){
  if(!src.length)return;
  dest.push(current());state.projects[state.active]=src.pop();
  lastField='';paint();save();
}
$('undo').onclick=()=>travel(before,after);
$('redo').onclick=()=>travel(after,before);
briefs.forEach(([sector])=>$('sector').add(new Option(sector,sector)));
Object.entries(arts).forEach(([k,v])=>$('art').add(new Option(v,k)));
for(const k of fields){
  $(k).oninput=()=>{
    if(k==='sector'){
      const next=preset($('sector').selectedIndex);
      if(JSON.stringify(current())!==JSON.stringify(preset(briefs.findIndex(b=>b[0]===current().sector)))){
        $('sector').value=current().sector;
        add(next);
      }else edit(next);
    }else if(k==='art'){
      edit({...current(),art:$(k).value,image:''});
    }else edit({...current(),[k]:$(k).value},k);
  };
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-tab]').forEach(t=>{
    t.classList.toggle('active',t===b);
    $(t.dataset.tab).hidden=t!==b;
  });
  document.querySelector('aside').scrollTop=0;
});
document.querySelectorAll('[data-width]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-width]').forEach(t=>t.classList.toggle('active',t===b));
  $('preview').style.width=b.dataset.width;
});
$('expand').onclick=()=>{
  const full=document.querySelector('section').classList.toggle('full');
  $('expand').textContent=full?'Editöre dön ↙':'Tam ekran ⤢';
};
$('remove').onclick=()=>edit({...current(),image:'',alt:''});
$('photo').onchange=async e=>{
  const file=e.target.files[0],project=state.active;
  if(!file)return;
  e.target.value='';
  try{
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000)throw Error();
    const bitmap=await createImageBitmap(file);
    const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    if(project===state.active) edit({...current(),image:canvas.toDataURL('image/webp',.86),alt:''});
  }catch{alert('En fazla 12 MB boyutunda JPEG, PNG veya WebP seç.');}
};
function download(file,type,data){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const a=document.createElement('a');
  a.download=file;a.href=url;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('download').onclick=()=>download('index.html','text/html;charset=utf-8',render(current()));
$('backup').onclick=()=>download('forma.local.json','application/json',JSON.stringify(current(),null,2));
function openProject(i){
  state.active=i;before.length=after.length=0;lastField='';
  $('dialog').close();paint(true,true);save();
}
function add(p){openProject(state.projects.push(p)-1);}
$('files').onclick=()=>{
  $('projects').replaceChildren(...state.projects.map((p,i)=>makeButton((i+1)+'. '+p.brand,()=>openProject(i),state.active===i)));
  $('dialog').showModal();
};
$('new').onclick=()=>add({...preset(0),brand:'Yeni proje'});
$('import').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  e.target.value='';
  try{add(validate(JSON.parse(await file.text())));}
  catch{alert('Geçerli bir FormaStudio JSON yedeği seç.');}
};
paint();
