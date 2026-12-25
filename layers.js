// Only layer IDs are saved. Selection and collapsed sections belong to this view.
const layerSelection=new Set(),foldedLayers=new Set();
let layerPage=null,updateLayerView=null,layerClipboard=null,layerShortcut=null;
function clearLayerState(){
  if(!layerPage)return;
  layerClipboard=null;layerShortcut=null;
  layerSelection.clear();foldedLayers.clear();layerPage=null;updateLayerView=null;
  paintLayers();
}
function paintLayers(doc=frame.contentDocument){
  if(!doc)return;
  doc.querySelectorAll('[data-selected]').forEach(node=>node.removeAttribute('data-selected'));
  if(tab!=='layers'||!layerSelection.size)return;
  doc.querySelectorAll('main section').forEach((section,i)=>{
    const block=sheet().blocks[i];
    section.querySelectorAll('[data-row]').forEach(node=>{
      const id=block?.rows[Number(node.dataset.row)]?.layerId;
      if(layerSelection.has(id))node.setAttribute('data-selected','');
    });
  });
}
function pickLayer(event){
  const node=event.target.closest('[data-row]');
  if(!node||event.target.closest('button,input,select,[contenteditable]'))return false;
  const index=[...node.ownerDocument.querySelectorAll('main section')].indexOf(node.closest('section'));
  const block=sheet().blocks[index];
  const id=block?.rows[Number(node.dataset.row)]?.layerId;
  if(!id)return false;
  event.preventDefault();
  const add=event.ctrlKey||event.metaKey||event.shiftKey;
  if(!add)layerSelection.clear();
  if(add&&layerSelection.has(id))layerSelection.delete(id);else layerSelection.add(id);
  const parent=panel.querySelector('[data-group="'+block.layerId+'"]');
  if(parent)parent.open=true;
  updateLayerView?.();
  return true;
}
function layerPanel(p,q){
  if(layerPage!==q.layerId)clearLayerState();
  layerPage=q.layerId;
  const rows=q.blocks.flatMap(b=>b.rows),all=new Set(rows.map(r=>r.layerId));
  for(const id of layerSelection)if(!all.has(id))layerSelection.delete(id);
  const isSelected=row=>layerSelection.has(row.layerId);
  const summary=el('p','','layer-status');
  summary.setAttribute('role','status');
  const toolbar=el('div','','layer-tools'),tree=el('div','','layer-list');
  const checks=new Map(),groups=[];
  const selectAll=button('Tümünü seç',()=>{
    if(layerSelection.size===rows.length)layerSelection.clear();
    else for(const row of rows)layerSelection.add(row.layerId);
    updateLayerView();
  });
  function apply(action,fn){
    change((project,page)=>{for(const section of page.blocks)fn(section);});
    const next=panel.querySelector('[data-batch="'+action+'"]');
    (next?.disabled?panel.querySelector('.layer-status'):next)?.focus({preventScroll:true});
  }
  const show=button('Yayımla',()=>visibility(false));
  const hide=button('Taslağa al',()=>visibility(true));
  function visibility(hidden){
    apply(hidden?'hide':'show',block=>{
      for(const row of block.rows)if(isSelected(row))row.hidden=hidden;
    });
  }
  function shift(direction){
    apply(direction<0?'up':'down',block=>{
      block.rows=moveLayers(block.rows,layerSelection,direction);
    });
  }
  const up=button('Yukarı taşı',()=>shift(-1)),down=button('Aşağı taşı',()=>shift(1));
  const clipboard=el('div','','layer-clipboard');
  const copy=button('Kopyala',()=>stage(false)),cut=button('Kes',()=>stage(true));
  const destination=el('select'),tip=el('p');
  destination.setAttribute('aria-label','Hedef bölüm');
  tip.setAttribute('role','status');
  const cancel=button('Vazgeç',()=>{
    layerClipboard=null;clipboard.hidden=true;copy.focus();
  });
  const paste=button('Yapıştır',()=>{
    if(!layerClipboard||clipboard.hidden)return;
    const target=destination.value,clip=layerClipboard;
    change((project,page)=>{
      const inserted=pasteLayers(project,page,clip,target);
      if(inserted.length){
        layerSelection.clear();
        for(const id of inserted)layerSelection.add(id);
        foldedLayers.delete(target);
      }
    });
    panel.querySelector('.layer-row input:checked')?.focus();
  },'primary');
  clipboard.append(tip,destination,group(paste,cancel));
  function showClipboard(){
    clipboard.hidden=!layerClipboard;
    if(!layerClipboard)return;
    const {kind,rows,cut}=layerClipboard;
    tip.textContent=rows.length+' öğe · '+(cut?'Yapıştırdığında taşınacak.':'Hedef bölümün sonuna kopyalanacak.')+
      (!cut&&kind==='shop'?' Ürün kopyaları kod ve stok olmadan taslağa alınır.':'');
    const targets=q.blocks.filter(b=>b.kind===kind);
    destination.replaceChildren(...targets.map((block,i)=>new Option((i+1)+' · '+(block.title||kinds[kind]),block.layerId)));
    destination.value=layerClipboard.target;
    destination.onchange=()=>{layerClipboard.target=destination.value;};
  }
  function stage(cut){
    const sources=q.blocks.filter(b=>b.rows.some(isSelected));
    if(!sources.length||sources.some(b=>b.kind!==sources[0].kind))return;
    layerClipboard={kind:sources[0].kind,rows:structuredClone(rows.filter(isSelected)),cut,
      target:sources[0].layerId,source:cut?p:null};
    showClipboard();
    destination.focus();
  }
  if(layerClipboard?.cut&&layerClipboard.source!==p)layerClipboard=null;
  showClipboard();
  layerShortcut=key=>{
    const action={c:copy,x:cut,v:paste}[key];
    if(!action||action.disabled||(key==='v'&&clipboard.hidden))return false;
    action.click();return true;
  };
  for(const [key,control] of Object.entries({up,down,hide,show,copy,cut})){
    control.dataset.batch=key;toolbar.append(control);
  }
  summary.tabIndex=-1;
  panel.append(button('← Tüm bölümler',()=>switchTab('blocks'),'back'),el('h2','Katmanlar'),
    el('p','Öğeleri işaretle veya tuvalde Shift ile tıkla. Taşıma her bölümün kendi içinde yapılır.'),
    group(summary,selectAll),toolbar,clipboard,tree);
  q.blocks.forEach((block,index)=>{
    const title=block.title||kinds[block.kind];
    const edit=button('Düzenle',()=>switchTab('blocks',index),'',title+' bölümünü düzenle');
    if(!block.rows.length){
      tree.append(group(el('b',title),edit));return;
    }
    const branch=el('details'),heading=el('summary',title),count=el('span');
    branch.dataset.group=block.layerId;
    branch.open=!foldedLayers.has(block.layerId);
    branch.ontoggle=()=>{
      if(!branch.isConnected)return;
      if(branch.open)foldedLayers.delete(block.layerId);else foldedLayers.add(block.layerId);
    };
    const choose=button('Bölümü seç',()=>{
      const remove=block.rows.every(isSelected);
      for(const row of block.rows){
        if(remove)layerSelection.delete(row.layerId);else layerSelection.add(row.layerId);
      }
      updateLayerView();
    });
    groups.push({block,choose,count});
    heading.append(count);branch.append(heading,group(choose,edit));
    block.rows.forEach((row,i)=>{
      const label=el('label','','layer-row'),check=el('input');
      check.type='checkbox';check.dataset.layer=row.layerId;
      check.onchange=()=>{
        if(check.checked)layerSelection.add(row.layerId);else layerSelection.delete(row.layerId);
        updateLayerView();
      };
      label.append(check,el('span',row.title||'Öğe '+(i+1)));
      if(row.hidden)label.append(el('small','Taslak'));
      branch.append(label);checks.set(row.layerId,check);
    });
    tree.append(branch);
  });
  updateLayerView=()=>{
    for(const [id,check] of checks)check.checked=layerSelection.has(id);
    for(const {block,choose,count} of groups){
      const n=block.rows.filter(isSelected).length;
      count.textContent=n+' / '+block.rows.length;
      choose.textContent=n===block.rows.length?'Seçimi kaldır':'Bölümü seç';
    }
    summary.textContent=rows.length?layerSelection.size+' öğe seçili':'Seçilebilir öğe yok';
    selectAll.disabled=!rows.length;
    selectAll.textContent=layerSelection.size===rows.length&&rows.length?'Seçimi temizle':'Tümünü seç';
    const kindsSelected=new Set(q.blocks.filter(b=>b.rows.some(isSelected)).map(b=>b.kind));
    copy.disabled=cut.disabled=kindsSelected.size!==1;
    copy.title=cut.title=kindsSelected.size>1?'Aynı türdeki bölümlerden öğeler seç.':'';
    if(kindsSelected.size>1)summary.textContent+=' · Kopyalamak için tek tür seç.';
    show.disabled=!rows.some(row=>isSelected(row)&&row.hidden);
    hide.disabled=!rows.some(row=>isSelected(row)&&!row.hidden);
    function movable(d){
      return q.blocks.some(({rows})=>rows.some((row,i)=>isSelected(row)&&rows[i+d]&&!isSelected(rows[i+d])));
    }
    up.disabled=!movable(-1);down.disabled=!movable(1);
    paintLayers();
  };
  updateLayerView();
}
