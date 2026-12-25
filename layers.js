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
  const inspector=layerInspector(rows);
  panel.append(button('← Tüm bölümler',()=>switchTab('blocks'),'back'),el('h2','Katmanlar'),
    el('p','Öğeleri işaretle veya tuvalde Shift ile tıkla. Taşıma her bölümün kendi içinde yapılır.'),
    group(summary,selectAll),toolbar,clipboard,inspector.box,tree);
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
    inspector.refreshFields();
    paintLayers();
  };
  updateLayerView();
}

let cardDevice='base',cardInspectorOpen=false;
function layerInspector(rows){
  const box=el('details','','options card-inspector'),heading=el('summary','Öğe biçimi');
  const form=el('form'),device=select('Biçim aralığı',cardDevice,cardDevices,value=>{
    cardDevice=value;refreshFields();
    const width={base:'100%',tablet:'768px',phone:'390px'}[value];
    document.querySelector('[data-width="'+width+'"]')?.click();
    frame.contentDocument?.querySelector('[data-selected]')?.scrollIntoView({block:'center'});
  });
  box.append(heading,device,form);
  box.open=cardInspectorOpen;
  box.ontoggle=()=>{if(box.isConnected)cardInspectorOpen=box.open;};
  const names={padding:'İç boşluk',radius:'Köşe yarıçapı',title:'Başlık boyutu',text:'Metin boyutu',
    weight:'Başlık kalınlığı',leading:'Satır yüksekliği',border:'Kenar kalınlığı'};
  function refreshFields(){
    const selection=rows.filter(row=>layerSelection.has(row.layerId));
    box.hidden=!selection.length;
    if(!selection.length)return;
    const styles=selection.map(row=>cleanCardStyle(row.cardStyle));
    const values=styles.map(style=>style[cardDevice]||{});
    const inherited=key=>{
      if(cardDevice==='base')return;
      const value=styles[0].base?.[key];
      if(styles.every(style=>style.base?.[key]===value))return value;
    };
    const edits=new Map();
    const fields=el('div','','card-fields'),apply=el('button','Uygula','primary');
    apply.disabled=true;
    function commit(reset){
      const selected=new Set(layerSelection);
      change((project,page)=>{
        for(const block of page.blocks)for(const row of block.rows){
          if(!selected.has(row.layerId))continue;
          const style=cleanCardStyle(row.cardStyle);
          if(reset)delete style[cardDevice];
          else{
            const scope=style[cardDevice]??={};
            for(const [key,value] of edits){
              if(value===null)delete scope[key];else scope[key]=value;
            }
          }
          row.cardStyle=cleanCardStyle(style);
        }
      });
      panel.querySelector('.card-inspector summary')?.focus({preventScroll:true});
    }
    const reset=button('Aralığı sıfırla',()=>commit(true));
    reset.disabled=!values.some(value=>Object.keys(value).length);
    const common=key=>values.every(v=>v[key]===values[0][key])?values[0][key]:'mixed';
    const hint=el('output','','card-contrast');
    hint.setAttribute('role','status');
    function contrast(){
      const ratios=styles.map((style,i)=>{
        const scope={...values[i]};
        for(const [key,value] of edits){
          if(value===null)delete scope[key];else scope[key]=value;
        }
        return cardContrast(cardDevice==='base'?scope:{...style.base,...scope});
      }).filter(n=>n!==null);
      const lowest=Math.min(...ratios);
      hint.hidden=!ratios.length;
      hint.textContent=ratios.length?'Renk kontrastı · '+lowest.toFixed(2)+':1'+
        (lowest<4.5?' · Normal metin için en az 4,5:1 hedefle.':''):'';
    }
    function set(key,value){edits.set(key,value);apply.disabled=false;contrast();}
    for(const [key,[min,max]] of Object.entries(cardBounds)){
      const value=common(key);
      const unit=key==='weight'?'':key==='leading'?' (%)':' (px)';
      const label=field(names[key]+unit,value==='mixed'?'':value??'',v=>set(key,v===''?null:Number(v)),'number');
      const input=label.firstElementChild;
      input.min=min;input.max=max;input.placeholder=value==='mixed'?'Farklı':inherited(key)??min+'–'+max;
      fields.append(label);
    }
    for(const [key,title,options] of [
      ['align','Hizalama',{left:'Sol',center:'Orta',right:'Sağ'}],
      ['shadow','Gölge',{none:'Yok',soft:'Hafif',deep:'Belirgin'}]
    ]){
      const v=common(key);
      const label=select(title,v??'',{'':'Varsayılan',...(v==='mixed'?{mixed:'Farklı'}:{}),...options},
        value=>set(key,value||null));
      if(v==='mixed')label.querySelector('[value=mixed]').disabled=true;
      fields.append(label);
    }
    for(const [key,title] of [['background','Zemin rengi'],['color','Yazı rengi'],['stroke','Kenar rengi']]){
      const value=common(key);
      const label=field(title,value==='mixed'?'':value??'',v=>set(key,v||null));
      const input=label.firstElementChild;
      input.pattern='#[0-9a-fA-F]{6}';input.placeholder=value==='mixed'?'Farklı':inherited(key)||'#rrggbb';input.maxLength=7;
      input.title='Örnek #124c48';
      const picker=el('input');picker.type='color';picker.setAttribute('aria-label',title+' seç');
      picker.value=input.value||inherited(key)||(key==='background'?'#ffffff':'#142f33');
      picker.oninput=()=>{input.value=picker.value;set(key,picker.value);};
      input.onchange=()=>{if(validColor(input.value))picker.value=input.value;};
      const pair=el('div','','color-pair');pair.append(label,picker);fields.append(pair);
    }
    contrast();
    form.replaceChildren(el('p','Yalnız değiştirdiğin alanlar uygulanır. Değeri silerek varsayılana dön.'),
      fields,hint,group(apply,reset));
    form.onsubmit=e=>{e.preventDefault();if(edits.size)commit(false);};
  }
  return {box,refreshFields};
}
