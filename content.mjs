// Yalnızca bu listede üretilen metin anahtarları ekip içerik ekranına açılır.
// Nesne yollarını istemci belirlemez. Konumlar sadece aynı sürümde geçerlidir.
function textFields(project,visit){
  for(const [page,q] of project.pages.entries()){
    function field(group,prefix,object,key,label){
      if(typeof object[key]!=='string')return;
      visit({page,group,key:page+'.'+prefix+key,label,value:object[key]},object,key);
    }
    const cover=(key,label)=>field('Kapak','',q,key,label);
    cover('title','Ana başlık');
    cover('tag','Üst bilgi');
    cover('description','Kapak açıklaması');
    cover('cta','Düğme metni');
    if(q.image)cover('alt','Kapak görseli açıklaması');
    for(const [i,b] of q.blocks.entries()){
      if(['intro','contact','shop','prices','menu'].includes(b.kind))continue;
      const group=b.title||'Bölüm '+(i+1);
      field(group,i+'.',b,'title','Bölüm başlığı');
      let visible=0;
      for(const [j,row] of b.rows.entries()){
        if(row.hidden)continue;
        const number=++visible;
        const card=(key,label)=>field(group,i+'.'+j+'.',row,key,number+'. '+label);
        card('title',b.kind==='faq'?'Soru':'Başlık');
        card('body',b.kind==='faq'?'Yanıt':'Metin');
        if(b.kind==='articles'&&row.articleBody)card('articleBody','Tam metin');
        if(row.image)card('alt','Görsel açıklaması');
      }
    }
  }
}

export function textView(project){
  const fields=[];
  textFields(project,field=>fields.push(field));
  return {pages:project.pages.map(q=>q.name),fields};
}

export function updateTexts(original,changes){
  if(!changes||typeof changes!=='object'||Array.isArray(changes))return null;
  const pending=new Map(Object.entries(changes));
  if(!pending.size||[...pending.values()].some(value=>typeof value!=='string'))return null;
  const next=structuredClone(original);
  let changed=false;
  textFields(next,({key},object,prop)=>{
    if(!pending.has(key))return;
    const value=pending.get(key);
    if(value!==object[prop])changed=true;
    object[prop]=value;
    pending.delete(key);
  });
  return pending.size||!changed?null:next;
}
