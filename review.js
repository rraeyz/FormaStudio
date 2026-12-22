// Only public, visible text travels with the revision form.
// Import applies a delta against the same source text and never replaces a project.
function revisionFields(p){
  const out=[];
  const add=(path,section,label,value)=>out.push({path,section,label,value});
  for(const [key,label] of Object.entries({brand:'Marka',contact:'E-posta',phone:'Telefon',address:'Adres'}))
    add([key],'Genel bilgiler',label,p[key]);
  p.pages.forEach((q,i)=>{
    const page=[ 'pages',i ];
    for(const [key,label] of Object.entries({name:'Menü adı',tag:'Üst bilgi',title:'Başlık',description:'Açıklama',cta:'Düğme'}))
      add([...page,key],q.name,label,q[key]);
    q.blocks.forEach((b,j)=>{
      if(['intro','contact'].includes(b.kind))return;
      const part=[...page,'blocks',j],section=q.name+' / '+b.title;
      add([...part,'title'],section,'Bölüm',b.title);
      b.rows.forEach((r,k)=>{
        if(r.hidden)return;
        for(const [key,label] of Object.entries({title:'Başlık',tag:'Etiket veya fiyat',body:'Metin'}))
          add([...part,'rows',k,key],section,(k+1)+'. '+label,r[key]);
      });
    });
  });
  return out;
}
function mergeRevision(p,packet){
  const current=revisionFields(p);
  if(packet?.type!=='forma-review-1'||packet.brand!==p.brand||!Array.isArray(packet.edits)||!packet.edits.length)
    throw Error('Bu proje için bir değişiklik dosyası seç.');
  const next=structuredClone(p),seen=new Set();
  for(const edit of packet.edits){
    const i=edit.index,field=current[i];
    if(!Number.isInteger(i)||!field||field.value!==edit.original||field.section!==edit.section||
      seen.has(i)||typeof edit.text!=='string'||edit.text.length>30000)
      throw Error('Çakışma bulundu. Dosya uygulanmadı. Güncel panelle tekrar dene.');
    seen.add(i);
    const path=field.path;
    const target=path.slice(0,-1).reduce((n,k)=>n[k],next);
    target[path.at(-1)]=edit.text;
  }
  return next;
}
function reviewUI(){
  const fields=JSON.parse(document.getElementById('content').textContent);
  const nodes=[];
  let section;
  const container=document.querySelector('main');
  fields.forEach(f=>{
    if(section!==f.section){
      section=f.section;
      const h=document.createElement('h2');h.textContent=section;container.append(h);
    }
    const label=document.createElement('label'),input=document.createElement('textarea');
    label.textContent=f.label;input.value=f.value;input.maxLength=30000;
    input.rows=f.value.length>75?4:2;nodes.push(input);label.append(input);container.append(label);
  });
  document.querySelector('button').onclick=()=>{
    const edits=[];
    nodes.forEach((n,index)=>{
      const {value,section}=fields[index];
      if(value!==n.value)edits.push({index,section,original:value,text:n.value});
    });
    if(!edits.length)return alert('Henüz bir değişiklik yok.');
    const data={type:'forma-review-1',brand:fields[0].value,edits};
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    link.download='duzeltmeler.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
}
function reviewFile(p){
  const fields=JSON.stringify(revisionFields(p)).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(p.brand)} · İçerik kontrolü</title>
  <style>body{max-width:720px;margin:auto;padding:24px;color:#212039;background:#f7f6fc;font:16px/1.5 system-ui;overflow-wrap:anywhere}
  button{background:#4736c9;color:white;border:0;border-radius:12px;padding:16px;font:inherit;position:sticky;top:8px;cursor:pointer}
  label{display:block;font-size:14px}textarea{width:100%;box-sizing:border-box;padding:12px;font:inherit;border:1px solid #dcdaea;margin:6px 0 14px;border-radius:8px}
  h2{margin-top:42px;border-bottom:1px solid #dcdaea}</style>
  <h1>${esc(p.brand)} · İçerik kontrolü</h1>
  <p>Metinleri düzenleyip değişiklik dosyasını indir ve proje sorumlusuna ilet. Sayfayı kapatmadan önce dosyayı al. Değişiklikler kendiliğinden yayımlanmaz.</p>
  <button>Değişiklikleri indir ↓</button><main></main>
  <script id="content" type="application/json">${fields}</script><script>(${reviewUI.toString()})();</script></html>`;
}
function revisionControls(p){
  const box=el('div'),label=el('label','Müşteri düzeltmelerini aç');
  const input=el('input');input.type='file';input.accept='.json';
  label.append(input);
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    input.value='';
    try{
      const packet=JSON.parse(await file.text());
      const start=current();
      const next=mergeRevision(start,packet);
      const changes=el('div');
      const fields=revisionFields(start);
      for(const edit of packet.edits){
        const card=el('div','','tile');
        card.append(el('h3',edit.section+' · '+fields[edit.index].label),el('p','Önce · '+edit.original),el('div',edit.text));
        changes.append(card);
      }
      showDialog('Önerilen düzenlemeler',changes,button('Değişiklikleri uygula',()=>{
        if(current()!==start)return alert('Proje değişti. Dosyayı tekrar aç.');
        $('dialog').close();change(n=>Object.assign(n,next));
      },'wide primary'));
    }catch(err){alert(err instanceof SyntaxError?'JSON dosyasını kontrol et.':err.message);}
  };
  box.append(el('h3','Müşteri onayı'),el('p','Görünür metinleri düzenlenebilir bir form olarak paylaş. Müşterinin geri gönderdiği JSON dosyasını inceleyerek uygula.'),
    button('İçerik paneli indir',()=>download('icerik-paneli.html',reviewFile(current())),'wide'),label);
  return box;
}

// The recipient sees only the selected page. Keep repeated embedded photos once.
function showcaseFile(project,index){
  const p=verifyProject(project),assets=new Map();
  const options=variants(p).map((v,i)=>{
    const html=render(v,index,true,'off')
      .replace(/ href="(?!#)[^"]*"/g,'')
      .replace(/ (src|srcset)="(data:image\/[^"]+)"/g,(_,attr,url)=>{
        if(!assets.has(url))assets.set(url,assets.size);
        return ' data-photo-'+attr+'="'+assets.get(url)+'"';
      });
    return {label:(i+1)+' · '+v.layout,html};
  });
  const data=JSON.stringify({options,photos:[...assets.keys()]}).replaceAll('<','\\u003c');
  const title=esc(p.brand+' / '+p.pages[index].name);
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${title} · Tasarım seçimi</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eceef4;color:#242138;font:15px system-ui,sans-serif;height:100vh;display:flex;flex-direction:column}
header{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:14px 3%;background:white;border-bottom:1px solid #ddd}
strong{margin-right:auto;max-width:100%;overflow-wrap:anywhere}
select,button{font:inherit;border:1px solid #cccddd;border-radius:8px;padding:10px;background:white;color:inherit;cursor:pointer;max-width:100%}
button[aria-pressed=true]{color:white;background:#5844ce}
main{flex:1;min-height:0;padding:16px}
iframe{width:100%;height:100%;display:block;margin:auto;border:0;background:white;border-radius:12px}
footer{text-align:center;font-size:13px;padding:0 12px 14px}
@media(max-width:620px){strong{width:100%;margin-bottom:6px}main{padding:6px}header{padding:8px}footer{padding:4px 8px 10px}}
</style></head><body><header><strong>${title}</strong>
<select id="choice" aria-label="Tasarım"></select>
<button id="phone" aria-pressed="false">Telefon</button></header>
<main><iframe sandbox="" title="Tasarım önizlemesi"></iframe></main>
<footer>Tercihini iletmek için seçtiğin tasarımın numarasını ve adını paylaş.</footer>
<script type="application/json">${data}</script>
<script>(${showcaseUI.toString()})();</script></body></html>`;
}
function showcaseUI(){
  const {options,photos}=JSON.parse(document.querySelector('script[type="application/json"]').textContent);
  const choice=document.getElementById('choice'),phone=document.getElementById('phone');
  const frame=document.querySelector('iframe');
  options.forEach((item,i)=>choice.add(new Option(item.label,i)));
  choice.onchange=()=>{
    const item=options[choice.selectedIndex];
    frame.title=item.label;
    frame.srcdoc=item.html.replace(/ data-photo-(src|srcset)="(\d+)"/g,(_,attr,i)=>' '+attr+'="'+photos[i]+'"');
  };
  phone.onclick=()=>{
    const compact=phone.getAttribute('aria-pressed')!=='true';
    phone.setAttribute('aria-pressed',String(compact));
    frame.style.maxWidth=compact?'390px':'100%';
  };
  choice.onchange();
}
