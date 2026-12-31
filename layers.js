// Only layer IDs are saved. Selection and collapsed sections belong to this view.
const variantActions=new WeakMap();
const layerSelection=new Set(),foldedLayers=new Set();
let layerPage=null,updateLayerView=null,layerClipboard=null,layerShortcut=null;
function clearLayerState(){
  if(!layerPage)return;
  resetCanvasTools();
  layerClipboard=null;layerShortcut=null;
  layerSelection.clear();foldedLayers.clear();layerPage=null;updateLayerView=null;
  paintLayers();
}
// Seçimin dış kenarları aynı 12 sütun kuralına uyar. Kart genişlikleri değişmez.
function selectionBox(items){
  const boxes=items.map(box);
  const offset=Math.min(...boxes.map(item=>item.offset));
  return {offset,span:Math.max(...boxes.map(item=>item.offset+item.span))-offset};
}
function shiftCards(block,ids,step){
  for(const row of block.rows)if(ids.has(row.layerId))row.offset=box(row).offset+step;
}
function sortableCards(block){
  return !block.locked&&!block.recordSource&&block.placement!=='free'&&
    !['tabs','slider','faq','newsletter'].includes(block.kind)&&
    !layoutRanges(block).length&&block.rows.filter(row=>!row.hidden).length>1;
}
function startCardMove(){
  const block=sheet().blocks.find(b=>sortableCards(b));
  if(!block)return;
  switchTab('layers');
  layerSelection.clear();
  layerSelection.add(block.rows.find(row=>!row.hidden).layerId);
  updateLayerView();
  frame.contentDocument?.querySelector('[data-grid-grip="order"]')?.scrollIntoView({block:'center',behavior:'instant'});
}
function paintLayers(doc=frame.contentDocument){
  if(!doc)return;
  doc.documentElement.toggleAttribute('data-guides',tab==='layers'&&showGridGuides);
  doc.querySelectorAll('[data-grid-grip]').forEach(node=>node.remove());
  doc.querySelectorAll('[data-selected]').forEach(node=>node.removeAttribute('data-selected'));
  if(tab!=='layers'||!layerSelection.size)return;
  doc.querySelectorAll('main section').forEach((section,i)=>{
    const block=sheet().blocks[i];
    const multi=layerSelection.size>1;
    const selected=multi?[...section.querySelectorAll('.free>.rows>[data-row]')]
      .filter(node=>layerSelection.has(block?.rows[Number(node.dataset.row)]?.layerId)):[];
    const movable=multi&&selected.length===layerSelection.size&&
      selectionBox(selected.map(node=>block.rows[Number(node.dataset.row)])).span<12;
    section.querySelectorAll('[data-row]').forEach(node=>{
      const id=block?.rows[Number(node.dataset.row)]?.layerId;
      if(!layerSelection.has(id))return;
      if(layerSelection.size===1&&(node.hidden||node.closest('.module.tabs')))variantActions.get(node)?.();
      node.setAttribute('data-selected','');
      if(!multi&&sortableCards(block)&&node.matches('.rows>[data-row]')){
        const grip=doc.createElement('span');
        grip.dataset.gridGrip='order';
        grip.title='Sırasını değiştirmek için başka bir karta sürükle';
        grip.setAttribute('aria-hidden','true');
        node.append(grip);
        return;
      }
      if((multi&&!movable)||block.placement!=='free'||block.locked||!node.matches('.free>.rows>[data-row]'))return;
      const handles=multi?[['move','Seçili kartları birlikte taşı']]:
        [['move','Kartı taşı'],['resize','Genişliği değiştir'],['rotate','Döndür · Shift ile 15° adım']];
      for(const [mode,title] of handles){
        const grip=doc.createElement('span');
        grip.dataset.gridGrip=mode;
        grip.title=title;
        grip.setAttribute('aria-hidden','true');
        grip.textContent=mode==='move'?'⠿':mode==='rotate'?'↻':'↔';
        node.append(grip);
      }
    });
  });
}
function pickLayer(event){
  const node=event.target.closest('[data-row]');
  if(!node||event.target.closest('button,input,select,.variant-picker,[contenteditable]'))return false;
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
function layerActions(check,x,y){
  if(!check||tab!=='layers'||document.querySelector('dialog[open]'))return;
  const id=check.dataset.layer;
  if(!layerSelection.has(id)){
    layerSelection.clear();
    layerSelection.add(id);
    updateLayerView();
  }
  const box=el('dialog','','layer-actions');
  const heading=el('strong',layerSelection.size+' öğe seçili');
  box.setAttribute('aria-label','Katman işlemleri');
  box.append(heading);
  box.oncontextmenu=e=>e.preventDefault();
  const block=sheet().blocks.find(b=>b.rows.some(row=>row.layerId===id));
  const target=panel.querySelector('.layer-clipboard select');
  const commands=[];
  for(const key of ['duplicate','copy','cut','paste','up','down','hide','show']){
    const source=panel.querySelector('[data-batch="'+key+'"]');
    if(!source||source.disabled)continue;
    if(key==='paste'&&(!layerClipboard||!block||![...target.options].some(o=>o.value===block.layerId)))continue;
    const command=button(key==='paste'?'Bu bölüme yapıştır':source.textContent,()=>{
      box.close();
      if(key==='paste'){
        target.value=block.layerId;
        target.onchange();
      }
      source.click();
    });
    commands.push(command);
    box.append(command);
  }
  if(!commands.length)return;
  const close=button('Vazgeç',()=>{box.close();check.focus();});
  box.append(close);
  commands.push(close);
  box.addEventListener('close',()=>box.remove(),{once:true});
  box.addEventListener('click',e=>{
    const rect=box.getBoundingClientRect();
    if(e.target===box&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))box.close();
  });
  box.addEventListener('keydown',e=>{
    e.stopPropagation();
    const i=commands.indexOf(document.activeElement),n=commands.length;
    const pos={Home:0,End:n-1,ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n}[e.key];
    if(typeof pos==='number'){e.preventDefault();commands[pos].focus();}
    if(e.key==='Escape'){e.preventDefault();close.click();}
  });
  document.body.append(box);
  box.showModal();
  box.style.left=Math.max(8,Math.min(x,innerWidth-box.offsetWidth-8))+'px';
  box.style.top=Math.max(8,Math.min(y,innerHeight-box.offsetHeight-8))+'px';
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
      block.rows=moveGroupedRows(block,layerSelection,direction);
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
    if(layerClipboard&&!clipboard.hidden)insert(layerClipboard,destination.value);
  },'primary');
  function insert(clip,target){
    change((project,page)=>{
      const inserted=pasteLayers(project,page,clip,target);
      if(inserted.length){
        layerSelection.clear();
        for(const id of inserted)layerSelection.add(id);
        foldedLayers.delete(target);
      }
    });
    panel.querySelector('.layer-row input:checked')?.focus();
  }
  paste.dataset.batch="paste";
  clipboard.append(tip,destination,group(paste,cancel));
  function showClipboard(){
    clipboard.hidden=!layerClipboard;
    if(!layerClipboard)return;
    const {kind,rows,cut}=layerClipboard;
    tip.textContent=rows.length+' öğe · '+(cut?'Yapıştırdığında taşınacak.':'Hedef bölümün sonuna kopyalanacak.')+
      (!cut&&kind==='shop'?' Ürün kopyaları kod ve stok olmadan taslağa alınır.':'');
    const targets=q.blocks.filter(b=>!b.recordSource&&b.kind===kind&&recordSignature(b)===layerClipboard.signature);
    destination.replaceChildren(...targets.map((block,i)=>new Option((i+1)+' · '+(block.title||kinds[kind]),block.layerId)));
    destination.value=layerClipboard.target;
    destination.onchange=()=>{layerClipboard.target=destination.value;};
  }
  function selectionClip(cut){
    const sources=q.blocks.filter(b=>b.rows.some(isSelected));
    if(!sources.length||sources.some(b=>b.kind!==sources[0].kind))return;
    const groups=sources.flatMap(block=>layoutRanges(block).map(r=>r.layout))
      .filter(layout=>layout.items.every(id=>layerSelection.has(id)));
    return {groups,signature:recordSignature(sources[0]),kind:sources[0].kind,rows:structuredClone(rows.filter(isSelected)),cut,
      target:sources[0].layerId,source:cut?p:null};
  }
  const duplicate=button('Çoğalt',()=>{
    const clip=selectionClip(false);
    if(clip)insert(clip,clip.target);
  });
  const actions=button('İşlemler',()=>{
    const rect=actions.getBoundingClientRect();
    layerActions(panel.querySelector('.layer-row input:checked'),rect.left,rect.bottom);
  });
  function stage(cut){
    layerClipboard=selectionClip(cut);
    if(!layerClipboard)return;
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
  for(const [key,control] of Object.entries({up,down,hide,show,copy,cut,duplicate,actions})){
    control.dataset.batch=key;toolbar.append(control);
  }
  summary.tabIndex=-1;
  const inspector=layerInspector(rows),layout=groupInspector(q),grid=gridInspector(q);
  panel.append(button('← Tüm bölümler',()=>switchTab('blocks'),'back'),el('h2','Katmanlar'),
    el('p','Bir kart seç. Sırasını değiştirmek için sol üstteki tutamacı başka bir karta sürükle. Shift ile çoklu seçim yap, Esc ile vazgeç.'),
    canvasTools(),group(summary,selectAll),toolbar,clipboard,layout.box,grid.container,inspector.box,tree);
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
    function buildList(nodes,parent){
      for(const node of nodes){
        if(!node.row){
          const container=el('div','','layer-container');
          const {mode,items}=node.layout;
          const pick=button((mode==='grid'?'Izgara':'Esnek sıra')+' · '+items.length,()=>{
            layerSelection.clear();
            for(const id of items)layerSelection.add(id);
            updateLayerView();
            const settings=panel.querySelector('.layer-layout details');
            if(settings){settings.open=true;settings.querySelector('summary').focus();}
          },'wide');
          container.append(pick);
          buildList(node.children,container);
          parent.append(container);continue;
        }
        const {row,index:i}=node;
        const label=el('label','','layer-row'),check=el('input');
        check.type='checkbox';check.dataset.layer=row.layerId;
        check.onchange=()=>{
          if(check.checked)layerSelection.add(row.layerId);else layerSelection.delete(row.layerId);
          updateLayerView();
        };
        label.oncontextmenu=e=>{
          e.preventDefault();layerActions(check,e.clientX,e.clientY);
        };
        check.onkeydown=e=>{
          if(e.key!=='ContextMenu'&&!(e.key==='F10'&&e.shiftKey))return;
          e.preventDefault();
          const rect=check.getBoundingClientRect();
          layerActions(check,rect.right,rect.bottom);
        };
        label.append(check,el('span',row.title||'Öğe '+(i+1)));
        if(row.hidden)label.append(el('small','Taslak'));
        parent.append(label);checks.set(row.layerId,check);
      }
    }
    buildList(layoutTree(block),branch);
    tree.append(branch);
  });
  updateLayerView=(previewOnly=false)=>{
    for(const [id,check] of checks)check.checked=layerSelection.has(id);
    for(const {block,choose,count} of groups){
      const n=block.rows.filter(isSelected).length;
      count.textContent=n+' / '+block.rows.length;
      choose.textContent=n===block.rows.length?'Seçimi kaldır':'Bölümü seç';
    }
    summary.textContent=rows.length?layerSelection.size+' öğe seçili':'Seçilebilir öğe yok';
    if(previewOnly){paintLayers();return;}
    selectAll.disabled=!rows.length;
    selectAll.textContent=layerSelection.size===rows.length&&rows.length?'Seçimi temizle':'Tümünü seç';
    const kindsSelected=new Set(q.blocks.filter(b=>b.rows.some(isSelected)).map(b=>b.kind+recordSignature(b)));
    copy.disabled=cut.disabled=kindsSelected.size!==1;
    const sources=q.blocks.filter(b=>b.rows.some(isSelected));
    duplicate.disabled=sources.length!==1||!!sources[0].recordSource;
    actions.disabled=!layerSelection.size;
    duplicate.title=sources.length===1&&sources[0].kind==='shop'?'Ürün kopyaları kod ve stok olmadan taslağa alınır.':'Seçimi aynı bölümün sonuna ekle.';
    copy.title=cut.title=kindsSelected.size>1?'Aynı türde ve aynı koleksiyon alanlarına sahip bölümlerden öğeler seç.':'';
    if(kindsSelected.size>1)summary.textContent+=' · Kopyalamak için tek tür seç.';
    show.disabled=!rows.some(row=>isSelected(row)&&row.hidden);
    hide.disabled=!rows.some(row=>isSelected(row)&&!row.hidden);
    function movable(d){
      return q.blocks.some(block=>moveGroupedRows(block,layerSelection,d).some((item,i)=>item!==block.rows[i]));
    }
    up.disabled=!movable(-1);down.disabled=!movable(1);
    layout.refresh();grid.refresh();
    inspector.refreshFields();
    paintLayers();
  };
  updateLayerView();
}

// Keep unsaved inspector changes in the preview document only.
let renderCardDraft=null;
const originalCardRules=new Map();
function clearCardDraft(){
  renderCardDraft=null;
  for(const [node,css] of originalCardRules)node.textContent=css;
  originalCardRules.clear();
}
let cardDevice='base',cardInspectorOpen=false;
function layerInspector(rows){
  const box=el('details','','options card-inspector'),heading=el('summary','Öğe biçimi');
  const form=el('form'),device=select('Biçim aralığı',cardDevice,cardDevices,value=>{
    cardDevice=value;refreshFields();
    const width={base:'100%',tablet:'768px',phone:'390px'}[value];
    document.querySelector('[data-width="'+width+'"]')?.click();
    const selected=rows.filter(row=>layerSelection.has(row.layerId));
    if(value!=='base'&&(current().siteBreaks||selected.some(r=>r.cardBreaks))){
      const limits=selected.map(row=>cardBreaks(row.cardBreaks||current().siteBreaks));
      const max=Math.min(...limits.map(item=>item[value]));
      const min=value==='phone'?320:Math.max(...limits.map(item=>item.phone))+1;
      if(min<=max){
        const target=Math.max(min,Math.min(max,parseInt(width)));
        frame.dataset.device=(target+frame.offsetWidth-frame.clientWidth)+'px';
        frame.style.width=frame.dataset.device;
      }
    }
    frame.contentDocument?.querySelector('[data-selected]')?.scrollIntoView({block:'center'});
  });
  const limits=el('details','','card-limits');
  const variants=el('details','','card-limits card-presets');
  box.append(heading,variants,limits,device,form);
  box.open=cardInspectorOpen;
  box.ontoggle=()=>{if(box.isConnected)cardInspectorOpen=box.open;};
  const names={rotation:'Döndürme açısı',marginTop:'Üst dış boşluk',marginBottom:'Alt dış boşluk',zIndex:'Katman sırası',gradientAngle:'Degrade açısı',transitionMs:'Etkileşim süresi',minHeight:'En az yükseklik',maxWidth:'En fazla genişlik',titleLeading:'Başlık satır aralığı',padding:'İç boşluk',radius:'Köşe yarıçapı',title:'Başlık boyutu',text:'Metin boyutu',
    weight:'Başlık kalınlığı',leading:'Satır yüksekliği',border:'Kenar kalınlığı',tracking:'Başlık harf aralığı',opacity:'Opaklık',grayscale:'Gri tonlama',brightness:'Görsel parlaklığı'};
  function refreshFields(){
    clearCardDraft();
    const selection=rows.filter(row=>layerSelection.has(row.layerId));
    box.hidden=!selection.length;
    if(!selection.length)return;
    cardLimitFields(limits,selection);
    cardPresetFields(variants,selection);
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
    function editedStyle(row,reset=false){
      const style=cleanCardStyle(row.cardStyle);
      if(reset)delete style[cardDevice];
      else{
        const scope=style[cardDevice]??={};
        for(const [key,value] of edits){
          if(value===null)delete scope[key];else scope[key]=value;
        }
      }
      return cleanCardStyle(style);
    }
    const selected=new Set(layerSelection);
    function preview(){
      const doc=frame.contentDocument;
      if(!doc||!box.isConnected)return;
      const project=current();
      for(const node of doc.querySelectorAll('style[data-card-rules]')){
        const index=Number(node.dataset.cardRules);
        const source=sheet().blocks[index];
        if(!source)continue;
        const block=resolveSection(project,source);
        if(!block.rows.some(row=>selected.has(row.layerId)))continue;
        const rows=block.rows.map(row=>selected.has(row.layerId)?{...row,cardStyle:editedStyle(row)}:row);
        if(!originalCardRules.has(node))originalCardRules.set(node,node.textContent);
        node.textContent=cardRules({rows},'part-'+index,project.siteBreaks);
      }
    }
    function commit(reset){
      change((project,page)=>{
        for(const block of page.blocks)for(const row of block.rows){
          if(!selected.has(row.layerId))continue;
          row.cardStyle=editedStyle(row,reset);
          delete row.cardPresetId;
        }
      });
      panel.querySelector('.card-inspector summary')?.focus({preventScroll:true});
    }
    const reset=button('Aralığı sıfırla',()=>commit(true));
    reset.disabled=!values.some(value=>Object.keys(value).length);
    const common=key=>values.every(v=>v[key]===values[0][key])?values[0][key]:'mixed';
    const rotationHint=el('p','Döndürme kartın yerleşim alanını değiştirmez. Komşu kartlarla çakışmayı telefon ve tablet görünümünde de kontrol et.');
    const hint=el('output','','card-contrast');
    hint.setAttribute('role','status');
    function contrast(){
      let gradient=false,incomplete=false,rotated=false;
      const ratios=styles.flatMap((style,i)=>{
        const scope={...values[i]};
        for(const [key,value] of edits){
          if(value===null)delete scope[key];else scope[key]=value;
        }
        const merged=cardDevice==='base'?scope:{...style.base,...scope};
        if(merged.rotation)rotated=true;
        if(merged.fill!=='linear')return [cardContrast(merged)];
        if(!merged.background||!merged.gradientEnd){incomplete=true;return [];}
        gradient=true;
        return [cardContrast(merged),cardContrast({...merged,background:merged.gradientEnd})];
      }).filter(n=>n!==null);
      rotationHint.hidden=!rotated;
      const lowest=Math.min(...ratios);
      hint.hidden=!ratios.length&&!gradient&&!incomplete;
      if(incomplete){hint.textContent='Degrade için zemin ve bitiş renklerini belirle.';return;}
      hint.textContent=ratios.length?(gradient?'Degrade uçlarında en düşük kontrast · ':'Renk kontrastı (opak renkler) · ')+lowest.toFixed(2)+':1'+
        (lowest<4.5?' · Normal metin için en az 4,5:1 hedefle.':''):'';
      if(gradient)hint.textContent+=' Degrade boyunca okunabilirliği ayrıca kontrol et.';
    }
    const cancel=button('Vazgeç',()=>{
      refreshFields();
      heading.focus({preventScroll:true});
    });
    cancel.disabled=true;
    const message=el('p','Yalnız değiştirdiğin alanlar uygulanır. Değeri silerek varsayılana dön.');
    message.setAttribute('role','status');
    function set(key,value){
      edits.set(key,value);
      cancel.disabled=false;
      apply.disabled=!!form.querySelector(':invalid');
      contrast();
      if(apply.disabled){
        message.textContent='Geçersiz değeri düzelt. Tuval son geçerli biçimi gösteriyor.';
        return;
      }
      message.textContent='Önizleme · Kaydetmek için Uygula düğmesine bas.';
      renderCardDraft=preview;
      preview();
    }
    for(const [key,[min,max]] of Object.entries(cardBounds)){
      const value=common(key);
      const unit=key==='transitionMs'?' (ms)':['gradientAngle','rotation'].includes(key)?' (°)':['weight','zIndex'].includes(key)?'':['leading','opacity','grayscale','brightness','maxWidth','titleLeading'].includes(key)?' (%)':' (px)';
      const label=field(names[key]+unit,value==='mixed'?'':value??'',v=>set(key,v===''?null:Number(v)),'number');
      const input=label.firstElementChild;
      input.min=min;input.max=max;input.placeholder=value==='mixed'?'Farklı':inherited(key)??min+'–'+max;
      fields.append(label);
    }
    for(const [key,title,options] of [
      ['fill','Zemin türü',{solid:'Düz renk',linear:'Doğrusal degrade'}],
      ['borderStyle','Kenar çizgisi',{solid:'Düz',dashed:'Kesikli',dotted:'Noktalı',double:'Çift'}],
      ['focusRing','Klavye odağı',{solid:'Düz',dashed:'Kesikli',contrast:'İki renkli'}],
      ['placement','Kart konumu',{start:'Başta',center:'Ortada',end:'Sonda'}],
      ['align','Hizalama',{left:'Sol',center:'Orta',right:'Sağ'}],
      ['font','Yazı tipi',{sans:'Modern',serif:'Klasik',mono:'Teknik'}],
      ['shadow','Gölge',{none:'Yok',soft:'Hafif',deep:'Belirgin',hard:'Keskin'}],
      ['hover','Etkileşim',{none:'Yok',lift:'Yükselme',outline:'Çerçeve'}]
    ]){
      const v=common(key);
      const label=select(title,v??'',{'':'Varsayılan',...(v==='mixed'?{mixed:'Farklı'}:{}),...options},
        value=>set(key,value||null));
      if(v==='mixed')label.querySelector('[value=mixed]').disabled=true;
      fields.append(label);
    }
    for(const [key,title] of [['background','Zemin rengi'],['gradientEnd','Degrade bitiş rengi'],['color','Yazı rengi'],['stroke','Kenar rengi']]){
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
    form.replaceChildren(message,rotationHint,fields,hint,group(apply,cancel,reset));
    form.onsubmit=e=>{e.preventDefault();if(edits.size)commit(false);};
  }
  return {box,refreshFields};
}

// Only whole, contiguous ranges form containers. Overlapping selections never reorder content.
function groupInspector(page){
  const box=el('div','','layer-layout'),notice=el('p');
  function refresh(){
    box.replaceChildren();box.hidden=layerSelection.size<2;
    if(box.hidden)return;
    const block=page.blocks.find(b=>b.rows.filter(r=>layerSelection.has(r.layerId)).length===layerSelection.size);
    function help(text){notice.textContent=text;box.append(notice);}
    if(!block)return help('Gruplamak için aynı bölümden öğeler seç.');
    if(block.kind==='shop')return help('Ürünler arama ve sıralama için ayrı kalır.');
    const items=block.rows.filter(r=>layerSelection.has(r.layerId)).map(r=>r.layerId);
    const layouts=layoutRanges(block).map(r=>r.layout);
    const index=layouts.findIndex(g=>g.items.length===items.length&&g.items.every(id=>layerSelection.has(id)));
    const current=layouts[index]||{items,mode:'grid',columns:2,gap:16};
    if(index<0){
      const trial=layoutRanges({...block,groups:[...layouts,current]});
      if(trial.length!==layouts.length+1)
        return help('Ardışık öğeler seç. Gruplar kesişemez ve en fazla dört düzey iç içe olabilir.');
    }
    const settings=el('details','','options');
    const title=el('summary',index<0?'Grup oluştur':'Grup düzeni');
    const columns=select('Grup sütunları',current.columns,{1:'1',2:'2',3:'3',4:'4'},()=>{});
    const mode=select('Grup türü',current.mode,{grid:'Izgara',flex:'Esnek sıra'},v=>{columns.hidden=v==='flex';});
    columns.hidden=current.mode==='flex';
    const gap=field('Öğe aralığı (px)',current.gap,()=>{},'number');
    Object.assign(gap.firstElementChild,{min:0,max:60,required:true});
    function save(remove){
      const spacing=gap.firstElementChild;
      if(!remove&&!spacing.reportValidity())return;
      const next=layouts.slice();
      if(remove)next.splice(index,1);
      else next[index<0?layouts.length:index]={
        items,mode:mode.firstElementChild.value,columns:Number(columns.firstElementChild.value),gap:Number(spacing.value)
      };
      change((p,q)=>{
        q.blocks.find(b=>b.layerId===block.layerId).groups=next;
      });
      panel.querySelector('.layer-layout summary')?.focus({preventScroll:true});
    }
    settings.append(title,mode,columns,gap,button(index<0?'Grupla':'Düzeni uygula',()=>save(false),'primary wide'));
    if(index>=0)settings.append(button('Grubu çöz',()=>save(true),'wide'));
    box.append(settings);
  }
  return {box,refresh};
}

// Some engines suppress even parent-installed listeners on a sandboxed document.
// Keep the frame sandbox unchanged and route mouse input from the editor stage.
let stageInput;
function layerInput(doc){
  stageInput?.abort();
  delete frame.dataset.parentInput;
  let enabled=false;
  doc.addEventListener('forma-probe',()=>{enabled=true;},{once:true});
  doc.dispatchEvent(new Event('forma-probe'));
  if(enabled)return null;
  frame.dataset.parentInput='';
  stageInput=new AbortController();
  const stage=frame.parentElement,win=doc.defaultView;
  function listen(node,type,fn){
    node.addEventListener(type,fn,{signal:stageInput.signal,passive:false});
  }
  function point(event){
    const rect=frame.getBoundingClientRect();
    const x=(event.clientX-rect.left)*frame.offsetWidth/rect.width-frame.clientLeft;
    const y=(event.clientY-rect.top)*frame.offsetHeight/rect.height-frame.clientTop;
    return {target:doc.elementFromPoint(x,y),pageX:x+win.scrollX,pageY:y+win.scrollY};
  }
  // Sürükleme boyunca çerçeve yerine sahne olayları alır.
  function dropIndex(event){
    const {target,pageY}=point(event);
    const section=target?.closest('main section,main[data-empty]');
    if(!section)return -1;
    const after=dropAfter(section,target,pageY-win.scrollY);
    if(event.type==='dragover'){
      marked=section;
      markDrop(section,after);
    }
    return section.hasAttribute('data-empty')?0:[...doc.querySelectorAll('main section')].indexOf(section)+Number(after);
  }
  let marked;
  function unmark(){
    clearDrop(marked);
    marked=null;
  }
  listen(stage,'dragover',event=>{
    unmark();
    if(!inserting)return;
    const index=dropIndex(event);
    if(index<0)return;
    event.preventDefault();
    event.dataTransfer.dropEffect='copy';
  });
  listen(stage,'dragleave',unmark);
  listen(document,'dragend',unmark);
  listen(stage,'drop',event=>{
    unmark();
    if(!inserting)return;
    const index=dropIndex(event);
    if(index<0)return;
    event.preventDefault();
    const item=inserting;
    inserting=null;
    delete frame.dataset.inserting;
    insertSection(item,index);
  });
  function active(){return !panning&&tab==='layers'&&getComputedStyle(frame).pointerEvents==='none';}
  listen(stage,'dblclick',event=>{
    if(!active())return;
    const text=point(event).target?.closest('[data-edit]');
    if(!text)return;
    event.preventDefault();
    editPreviewText(text,stageInput.signal);
  });
  listen(stage,'touchstart',event=>{
    if(active()&&event.touches.length===1&&point(event.touches[0]).target?.closest('[data-grid-grip]'))
      event.preventDefault();
  });
  listen(stage,'wheel',event=>{
    if(!active()||event.ctrlKey||!point(event).target)return;
    const unit=event.deltaMode===1?16:event.deltaMode===2?win.innerHeight:1;
    win.scrollBy({left:event.deltaX*unit,top:event.deltaY*unit,behavior:'instant'});
    event.preventDefault();
  });
  return (type,fn)=>{
    const node=type==='keydown'?document:type==='blur'?window:stage;
    listen(node,type,event=>{
      if(!active())return;
      if(node!==stage)return fn(event);
      const hit=point(event);
      if(!hit.target&&['pointerdown','click','contextmenu'].includes(type))return;
      const {pointerId,button,pointerType,isPrimary,ctrlKey,shiftKey,altKey,metaKey,detail}=event;
      const input={...hit,clientX:event.clientX,clientY:event.clientY,pointerId,button,pointerType,isPrimary,ctrlKey,shiftKey,altKey,metaKey,detail,capture:stage,
        preventDefault:()=>event.preventDefault(),stopImmediatePropagation:()=>event.stopImmediatePropagation()};
      fn(input);
      if(type==='click'&&!event.cancelBubble){
        const radio=hit.target.closest('.tab-strip label')?.querySelector('input');
        if(radio)radio.checked=true;
        else pickLayer(input);
      }
    });
  };
}

function canvasGridDrag(doc,event){
  const grip=event.target.closest('[data-grid-grip]');
  const card=grip.closest('[data-row]'),grid=card.parentElement;
  const index=[...doc.querySelectorAll('main section')].indexOf(card.closest('section'));
  const block=sheet().blocks[index],row=block?.rows[Number(card.dataset.row)];
  if(!row||block.locked||!layerSelection.has(row.layerId))return;
  if(grip.dataset.gridGrip==='order'){
    const win=doc.defaultView;
    let target;
    return {
      move(e){
        const hit=doc.elementFromPoint(e.pageX-win.scrollX,e.pageY-win.scrollY)?.closest('[data-row]');
        target?.removeAttribute('data-order-target');
        target=hit&&hit!==card&&hit.parentElement===grid?hit:null;
        if(target)target.dataset.orderTarget='';
      },
      end(commit){
        target?.removeAttribute('data-order-target');
        if(!commit||!target||!target.isConnected||sheet().blocks[index]!==block||!sortableCards(block))return;
        const from=Number(card.dataset.row),to=Number(target.dataset.row);
        change((p,q)=>move(q.blocks[index].rows,from,to));
      }
    };
  }
  if(grip.dataset.gridGrip==='rotate'){
    if(renderCardDraft){
      const message=panel.querySelector('.card-inspector form p[role=status]');
      if(message){
        message.textContent='Tuvalde döndürmeden önce biçim değişikliklerini uygula veya Vazgeç düğmesine bas.';
        message.scrollIntoView({block:'nearest'});
      }
      return;
    }
    const win=doc.defaultView,rect=card.getBoundingClientRect();
    const cx=rect.left+rect.width/2+win.scrollX,cy=rect.top+rect.height/2+win.scrollY;
    const angle=e=>Math.atan2(e.pageY-cy,e.pageX-cx)*180/Math.PI;
    const {phone,tablet}=cardBreaks(row.cardBreaks||current().siteBreaks);
    const device=win.innerWidth<=phone?'phone':win.innerWidth<=tablet?'tablet':'base';
    const style=cleanCardStyle(row.cardStyle);
    const initial=style[device]?.rotation??style.base?.rotation??0;
    const origin=angle(event),old=card.style.rotate;
    let value=initial;
    return {
      move(e){
        if(Math.hypot(e.pageY-cy,e.pageX-cx)<6)return;
        const step=e.shiftKey?15:1;
        const raw=Math.round((initial+angle(e)-origin)/step)*step;
        value=((raw+540)%360)-180;
        card.style.rotate=value+'deg';
      },
      end(commit){
        card.style.rotate=old;
        if(!commit||value===initial||sheet().blocks[index]!==block)return;
        cardDevice=device;
        change((p,q)=>{
          const item=q.blocks[index].rows.find(r=>r.layerId===row.layerId);
          item.cardStyle=style;
          (style[device]??={}).rotation=value;
          delete item.cardPresetId;
        });
      }
    };
  }
  const ids=new Set(layerSelection),items=[],edges=new Set();
  for(const sibling of grid.children){
    if(!sibling.hasAttribute('data-row'))continue;
    const item=block.rows[Number(sibling.dataset.row)],pos=box(item);
    if(ids.has(item.layerId))items.push({node:sibling,...pos});
    else{edges.add(pos.offset);edges.add(pos.offset+pos.span);}
  }
  if(items.length!==ids.size)return;
  const start=selectionBox(items);
  const bounds=grid.getBoundingClientRect();
  const gap=bounds.width*.015,unit=(bounds.width+gap)/12;
  const resizing=grip.dataset.gridGrip==='resize';
  const marker=doc.createElement('div');
  marker.dataset.gridSnap='';
  marker.style.cssText='position:fixed;pointer-events:none;z-index:2147483646;width:2px;background:#b72f75';
  marker.hidden=true;
  doc.body.append(marker);
  let result=start;
  function paint({offset,span}){
    for(const item of items){
      item.node.style.setProperty('--x',item.offset+offset-start.offset+1);
      item.node.style.setProperty('--w',resizing?span:item.span);
    }
  }
  return {
    move(e){
      result=snapGridBox(start,(e.pageX-event.pageX)/unit,resizing,e.altKey?[]:edges);
      paint(result);
      marker.hidden=result.guide===null;
      if(!marker.hidden){
        const r=grid.getBoundingClientRect(),right=result.guide===result.offset+result.span;
        Object.assign(marker.style,{top:r.top+'px',height:r.height+'px',
          left:(r.left+unit*result.guide-(right?gap:0))+'px'});
      }
    },
    end(commit){
      marker.remove();paint(start);
      if(!commit||result.offset===start.offset&&result.span===start.span||sheet().blocks[index]!==block)return;
      change((p,q)=>{
        shiftCards(q.blocks[index],ids,result.offset-start.offset);
        if(resizing)q.blocks[index].rows.find(r=>r.layerId===row.layerId).span=result.span;
      });
    }
  };
}

// The selection rectangle lives only in the editor iframe.
function attachLayerMarquee(doc){
  const listen=layerInput(doc)||((type,fn,capture)=>(
    type==='blur'?doc.defaultView:doc
  ).addEventListener(type,fn,capture));
  let drag=null,skipClick=false;
  const win=doc.defaultView;
  function finish(commit){
    if(!drag)return;
    const {box,pointerId,target,initial,grid}=drag;
    drag=null;
    if(target.hasPointerCapture(pointerId))target.releasePointerCapture(pointerId);
    if(grid){skipClick=true;grid.end(commit);return;}
    if(!box)return;
    box.remove();
    skipClick=true;
    if(!commit){
      layerSelection.clear();
      initial.forEach(id=>layerSelection.add(id));
    }
    updateLayerView?.();
  }
  listen('pointerdown',event=>{
    skipClick=false;
    const target=event.target;
    if(event.capture&&event.button===2)return openActions(event);
    if(drag||tab!=='layers'||event.button!==0||!event.isPrimary)return;
    if(target.closest('[data-grid-grip]')){
      const grid=canvasGridDrag(doc,event);
      if(!grid)return;
      event.preventDefault();
      if(!event.capture)win.focus();
      const capture=event.capture||target;
      capture.setPointerCapture(event.pointerId);
      drag={pointerId:event.pointerId,target:capture,grid};
      return;
    }
    if(event.pointerType==='touch'||!target.closest('main .module')||target.closest('[data-row],[data-edit],a,button,input,textarea,select,summary,[contenteditable],dialog'))return;
    const items=[];
    doc.querySelectorAll('main section').forEach((section,i)=>{
      const block=sheet().blocks[i];
      section.querySelectorAll('[data-row]').forEach(node=>{
        const id=block?.rows[Number(node.dataset.row)]?.layerId;
        if(id)items.push({node,id});
      });
    });
    if(!items.length)return;
    event.preventDefault();
    if(!event.capture)win.focus();
    const capture=event.capture||target;
    capture.setPointerCapture(event.pointerId);
    drag={x:event.pageX,y:event.pageY,pointerId:event.pointerId,target:capture,items,
      initial:new Set(layerSelection),add:event.shiftKey||event.ctrlKey||event.metaKey};
  });
  listen('pointermove',event=>{
    if(!drag||event.pointerId!==drag.pointerId)return;
    if(drag.grid)return drag.grid.move(event);
    const {x,y,initial,add,items}=drag;
    const width=Math.abs(event.pageX-x),height=Math.abs(event.pageY-y);
    if(!drag.box){
      if(Math.max(width,height)<5)return;
      drag.box=doc.createElement('div');
      drag.box.setAttribute('aria-hidden','true');
      drag.box.dataset.marquee='';
      drag.box.style.cssText='position:fixed;pointer-events:none;z-index:2147483647;border:1px solid #4935ce;background:#5945ec22;box-shadow:0 0 0 1px #ffffffb0';
      doc.body.append(drag.box);
    }
    const left=Math.min(event.pageX,x)-win.scrollX,top=Math.min(event.pageY,y)-win.scrollY;
    Object.assign(drag.box.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    layerSelection.clear();
    if(add)initial.forEach(id=>layerSelection.add(id));
    for(const {node,id} of items){
      const r=node.getBoundingClientRect();
      if(r.width&&r.height&&r.right>left&&r.bottom>top&&r.left<left+width&&r.top<top+height)layerSelection.add(id);
    }
    updateLayerView?.(true);
  });
  listen('pointerup',e=>{if(e.pointerId===drag?.pointerId)finish(true);});
  listen('lostpointercapture',e=>{if(e.pointerId===drag?.pointerId)finish(false);});
  listen('pointercancel',()=>finish(false));
  listen('blur',()=>finish(false));
  listen('keydown',e=>{if(e.key==='Escape')finish(false);});
  function openActions(e){
    if(tab!=='layers'||!e.target||e.target.closest('input,textarea,select,button,[contenteditable]'))return;
    const card=e.target.closest('[data-row]');
    if(!card)return;
    const index=[...doc.querySelectorAll('main section')].indexOf(card.closest('section'));
    const id=sheet().blocks[index]?.rows[Number(card.dataset.row)]?.layerId;
    const check=panel.querySelector('[data-layer="'+id+'"]');
    if(!check)return;
    e.preventDefault();
    const rect=frame.getBoundingClientRect();
    layerActions(check,e.capture?e.clientX:rect.left+(frame.clientLeft+e.clientX)*rect.width/frame.offsetWidth,
      e.capture?e.clientY:rect.top+(frame.clientTop+e.clientY)*rect.height/frame.offsetHeight);
  }
  listen('contextmenu',openActions);
  listen('click',e=>{
    if(skipClick&&e.detail){skipClick=false;e.preventDefault();e.stopImmediatePropagation();}
  },true);
}

let showGridGuides=false;
function gridInspector(page){
  const container=el('div','','grid-tools');
  function refresh(){
    container.replaceChildren();
    const block=page.blocks.find(b=>b.rows.some(r=>layerSelection.has(r.layerId)));
    if(!block)return;
    const rows=block.rows.filter(r=>layerSelection.has(r.layerId));
    if(rows.length!==layerSelection.size||layoutRanges(block).some(g=>g.layout.items.some(id=>layerSelection.has(id))))return;
    const settings=el('details','','options');
    settings.append(el('summary','Izgarada hizala'),
      el('p','Bölüm 12 sütunlu serbest ızgaraya geçer. Çakışan kartlar alt satıra iner. Telefonda tek sütun korunur.'));
    const controls=el('div','','layer-tools');
    const adjacent=block.rows.indexOf(rows.at(-1))-block.rows.indexOf(rows[0])===rows.length-1;
    for(const [mode,label] of Object.entries({left:'Sola hizala',center:'Ortala',right:'Sağa hizala',equal:'Eşit genişlik',spread:'Aralığı dağıt'})){
      const batch=['equal','spread'].includes(mode);
      if(batch&&rows.length<2)continue;
      const boxes=alignGridRows(rows,mode);
      const action=button(label,()=>{
        change((p,q)=>{
          const section=q.blocks.find(b=>b.layerId===block.layerId);
          section.placement='free';
          section.rows.filter(r=>layerSelection.has(r.layerId)).forEach((r,i)=>Object.assign(r,boxes[i]));
        });
        const next=panel.querySelector('.grid-tools details');
        next.open=true;
        next.querySelector('[data-align="'+mode+'"]').focus({preventScroll:true});
      });
      action.dataset.align=mode;
      action.disabled=!boxes.length||batch&&!adjacent;
      controls.append(action);
    }
    settings.append(controls);
    if(rows.length>1){
      if(!adjacent)settings.append(el('p','Dağıtmak için ardışık kartlar seç.'));
      else{
        if(12%rows.length)settings.append(el('p','Eşit genişlik için 2, 3, 4, 6 veya 12 kart seç.'));
        if(!alignGridRows(rows,'spread').length)settings.append(el('p','Aralığı dağıtmak için toplam genişlik en fazla 12 sütun olmalı.'));
      }
    }
    if(block.placement==='free'){
      if(rows.length>1&&!block.locked){
        const area=selectionBox(rows);
        const arrows=group();
        for(const step of [-1,1]){
          const label=step<0?'Seçimi sola taşı':'Seçimi sağa taşı';
          const action=button(label,()=>{
            change((p,q)=>shiftCards(q.blocks.find(b=>b.layerId===block.layerId),layerSelection,step));
            const next=panel.querySelector('.grid-tools details');
            next.open=true;
            (next.querySelector('[data-step="'+step+'"]:enabled')||next.querySelector('[data-step]:enabled'))?.focus({preventScroll:true});
          });
          action.dataset.step=step;
          action.disabled=area.offset+step<0||area.offset+area.span+step>12;
          arrows.append(action);
        }
        settings.append(el('p',area.span===12?'Seçim 12 sütunun tamamına yayılıyor. Hareket için seçimi daralt.':
          'Seçili kartları sol üst tutamaçtan birlikte taşı veya düğmelerle bir sütun kaydır. Aralıkları korunur.'),arrows);
      }
      if(rows.length===1&&!block.locked)settings.append(
        el('p','Geniş ekranda kartın sol üstünden taşı, sağ üstünden genişlet. Alt ile yakalamayı kapat, Esc ile vazgeç.'),
        positionBoard(rows[0],block.rows.indexOf(rows[0]),patch=>{
          const label=document.activeElement.getAttribute('aria-label');
          change((p,q)=>{
            const target=q.blocks.find(b=>b.layerId===block.layerId);
            Object.assign(target.rows.find(r=>r.layerId===rows[0].layerId),patch);
          });
          const next=panel.querySelector('.grid-tools details');
          next.open=true;
          const controls=[...next.querySelectorAll('.position button:not(:disabled)')];
          (controls.find(b=>b.getAttribute('aria-label')===label)||controls[0])?.focus({preventScroll:true});
        },layoutTree(block).filter(node=>node.row).map(node=>node.row)));
      const guides=button('Sütun kılavuzları',()=>{
        showGridGuides=!showGridGuides;
        guides.setAttribute('aria-pressed',String(showGridGuides));
        paintLayers();
      },'wide');
      guides.setAttribute('aria-pressed',String(showGridGuides));
      settings.append(guides);
    }
    container.append(settings);
  }
  return {container,refresh};
}

function cardLimitFields(panelBox,selection){
  const site=selection===null;
  const defaults=cardBreaks(current().siteBreaks);
  const pairs=site?[defaults]:selection.map(r=>cardBreaks(r.cardBreaks||defaults));
  const form=el('form'),inputs={};
  const caption=el('summary',site?'Site genelinde ekran sınırları':'Ekran sınırları');
  const message=el('p',site?'Tüm sayfalarda kart biçimlerini ve bölüm boşluklarını etkiler. Özel sınırı olan kartlar ve menü düzeni değişmez.':'Yalnızca seçili kartların biçimini etkiler. Sınırlar aralığa dahildir.');
  panelBox.replaceChildren(caption,message,form);
  for(const [key,title,min,max] of [['phone','Telefon üst sınırı',320,960],['tablet','Tablet üst sınırı',321,1920]]){
    const same=pairs.every(pair=>pair[key]===pairs[0][key]);
    const fieldBox=field(title+' (px)',same?pairs[0][key]:'',()=>inputs.tablet.setCustomValidity(''),'number');
    const input=inputs[key]=fieldBox.firstElementChild;
    Object.assign(input,{min,max,required:true,placeholder:'Farklı'});
    form.append(fieldBox);
  }
  function apply(reset){
    const limits={phone:inputs.phone.valueAsNumber,tablet:inputs.tablet.valueAsNumber};
    if(!reset&&limits.phone>=limits.tablet){
      inputs.tablet.setCustomValidity('Tablet sınırı telefon sınırından büyük olmalı.');
      inputs.tablet.reportValidity();return;
    }
    change((p,q)=>{
      if(site){
        if(reset)delete p.siteBreaks;
        else p.siteBreaks=limits;
        return;
      }
      for(const b of q.blocks)for(const row of b.rows)if(layerSelection.has(row.layerId)){
        delete row.cardPresetId;
        if(reset)delete row.cardBreaks;
        else row.cardBreaks={...limits};
      }
    });
    const next=panel.querySelector('.card-limits:not(.card-presets)');
    next.open=true;next.querySelector('summary').focus({preventScroll:true});
  }
  form.onsubmit=event=>{event.preventDefault();apply(false);};
  const save=el('button','Sınırları uygula','primary wide');
  const reset=button(!site&&current().siteBreaks?'Site sınırlarını kullan':'680 ve 1024 px değerlerine dön',()=>apply(true),'wide');
  reset.type='button';
  form.append(save,reset);
}

function cardPresetFields(container,selection){
  const presets=cardPresets(current().cardPresets);
  const title=el('summary','Kayıtlı biçimler · '+presets.length);
  const info=el('p','Bir karttan biçim kaydet. Uygulama, seçili kartların tüm cihaz ayarlarını ve ekran sınırlarını değiştirir.');
  const status=el('p');status.setAttribute('role','status');
  container.replaceChildren(title,info);
  function finish(text,index){
    const next=panel.querySelector('.card-presets');
    const select=next.querySelector('select');
    if(select&&index!=null){select.selectedIndex=index;select.onchange();}
    next.open=true;
    next.querySelector('summary').focus({preventScroll:true});
    next.querySelector('[role=status]').textContent=text;
  }
  if(selection.length===1&&Object.keys(cleanCardStyle(selection[0].cardStyle)).length&&presets.length<50){
    const name=el('input'),label=el('label','Biçim adı'),form=el('form');
    name.required=true;name.maxLength=60;
    label.append(name);form.append(label,el('button','Biçimi kaydet','wide'));
    form.onsubmit=e=>{
      e.preventDefault();
      const variants=cardPresets([...presets,{...selection[0],cardBreaks:selection[0].cardBreaks||current().siteBreaks,name:name.value}]);
      if(variants.length===presets.length){
        status.textContent='Boş veya kullanılmış bir ad girdin.';name.focus();return;
      }
      change(p=>{p.cardPresets=variants;});
      finish('Biçim kaydedildi.',variants.length-1);
    };
    container.append(form);
  }else if(presets.length>=50)info.textContent+=' En fazla 50 biçim saklanabilir.';
  else info.textContent+=' Kaydetmek için biçimlendirilmiş tek bir kart seç.';
  if(presets.length){
    const label=el('label','Kayıtlı kart biçimi'),list=el('select');
    presets.forEach((item,i)=>list.add(new Option(item.name,i)));
    label.append(list);
    const connected=selection.filter(row=>row.cardPresetId);
    const allRows=current().pages.flatMap(page=>page.blocks.flatMap(section=>section.rows));
    const uses=preset=>preset.id?allRows.filter(row=>row.cardPresetId===preset.id).length:0;
    const usage=el('p');
    list.onchange=()=>{
      const count=uses(presets[list.selectedIndex]);
      usage.textContent=count?'Projedeki bağlı kart sayısı · '+count:'Bu biçime bağlı kart yok.';
    };
    if(connected.length===selection.length&&connected.every(row=>row.cardPresetId===connected[0].cardPresetId)){
      const index=presets.findIndex(item=>item.id===connected[0].cardPresetId);
      if(index>=0)list.selectedIndex=index;
    }
    list.onchange();
    function apply(linked){
      const index=list.selectedIndex,preset=presets[index];
      if(linked&&!preset.id){
        const bytes=crypto.getRandomValues(new Uint8Array(16));
        preset.id='c'+Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
      }
      change((p,q)=>{
        if(linked)p.cardPresets=presets;
        for(const section of q.blocks)for(const row of section.rows)
          if(layerSelection.has(row.layerId))applyCardPreset(row,preset,linked);
      });
      finish(preset.name+(linked?' biçimine bağlandı.':' biçimi uygulandı.'),index);
    }
    const actions=group(button('Biçimi uygula',()=>apply(false)),button('Bağlı uygula',()=>apply(true)));
    if(connected.length){
      info.textContent=connected.length+' seçili kart bağlı. Kartın biçimini veya ekran sınırlarını düzenlersen bağlantısı ayrılır.';
      actions.append(button('Bağı ayır',()=>{
        change((p,q)=>{
          for(const section of q.blocks)for(const row of section.rows)
            if(layerSelection.has(row.layerId))delete row.cardPresetId;
        });
        finish('Bağlantı ayrıldı. Kartların görünümü korundu.',list.selectedIndex);
      }));
    }
    if(selection.length===1&&Object.keys(cleanCardStyle(selection[0].cardStyle)).length){
      actions.append(button('Biçimi güncelle',()=>{
        const index=list.selectedIndex,preset=presets[index],source=selection[0];
        if(!confirm(preset.name+' biçimi seçili karttan güncellensin mi? Etkilenecek bağlı kart sayısı: '+uses(preset)))return;
        change(p=>{
          p.cardPresets=presets.map((item,i)=>i===index?{...item,
            cardStyle:cleanCardStyle(source.cardStyle),cardBreaks:cardBreaks(source.cardBreaks||p.siteBreaks)}:item);
        });
        finish('Kayıtlı biçim ve bağlı kartlar güncellendi.',index);
      }));
    }
    const remove=button('Biçimi sil',()=>{
      const index=list.selectedIndex;
      if(!confirm(presets[index].name+' kayıtlı biçimlerden silinsin mi? Uygulanan kartlar korunur.'))return;
      change(p=>{p.cardPresets=presets.filter((_,i)=>i!==index);});
      finish('Biçim silindi.');
    },'danger');
    actions.append(remove);
    container.append(label,usage,actions);
  }
  container.append(status);
}
// Cetveller ve el aracı yalnızca editör oturumu boyunca yaşar.
let measuring=false,panning=false,stopMeasures,refreshMeasures;
const guidePositions={x:[''],y:['']};
function resetCanvasTools(){
  stopMeasures?.();
  measuring=false;panning=false;
  guidePositions.x=[''];guidePositions.y=[''];
  frame.parentElement.classList.remove('pan-ready','panning');
}
function canvasTools(){
  const stage=frame.parentElement;
  const pan=button('El aracı',()=>setPan(!panning));
  const ruler=button('Cetveller',()=>{
    measuring=!measuring;
    guides.hidden=!measuring;
    ruler.setAttribute('aria-pressed',String(measuring));
    drawMeasures(frame.contentDocument);
  });
  ruler.setAttribute('aria-pressed',String(measuring));
  const tip=el('p','Tuvali sürükle veya ok tuşlarını kullan. Esc ile seçim aracına dön.');
  function setPan(active){
    panning=active;
    pan.setAttribute('aria-pressed',String(active));
    stage.classList.toggle('pan-ready',active);
    tip.hidden=!active;
    if(active)pan.focus({preventScroll:true});
  }
  setPan(panning);
  pan.onkeydown=e=>{
    if(!panning)return;
    if(e.key==='Escape'){e.preventDefault();setPan(false);return;}
    const by={ArrowLeft:[-64,0],ArrowRight:[64,0],ArrowUp:[0,-64],ArrowDown:[0,64]}[e.key];
    if(Array.isArray(by)){
      e.preventDefault();
      stage.scrollLeft+=by[0];
      frame.contentWindow.scrollBy({left:by[0],top:by[1],behavior:'instant'});
    }
  };
  const box=el('div','','canvas-tools');
  const guides=el('div','','canvas-guides');
  guides.hidden=!measuring;
  for(const [axis,label] of [['x','Dikey kılavuz · X (px)'],['y','Yatay kılavuz · Y (px)']]){
    const column=el('div','','guide-column'),fields=el('div'),values=guidePositions[axis];
    const name=axis==='x'?'Dikey':'Yatay';
    const add=button('+ '+axis.toUpperCase(),()=>{
      values.push('');
      renderInputs(values.length-1);
    },'',name+' kılavuz ekle');
    function renderInputs(focus){
      fields.replaceChildren();
      values.forEach((value,i)=>{
        const line=el('div','','guide-field'),input=el('input');
        Object.assign(input,{type:'number',min:0,max:100000,placeholder:'Kapalı',value});
        input.setAttribute('aria-label',i?name+' kılavuz '+(i+1)+' (px)':label);
        input.oninput=()=>{
          values[i]=input.validity.valid?input.value:'';
          refreshMeasures?.();
        };
        line.append(input,button('×',()=>{
          if(values.length===1)values[0]='';
          else values.splice(i,1);
          renderInputs(Math.min(i,values.length-1));
        },'',name+' kılavuz '+(i+1)+' sil'));
        fields.append(line);
      });
      add.disabled=values.length>=16;
      if(focus!==undefined)fields.children[focus].firstChild.focus();
      refreshMeasures?.();
    }
    renderInputs();
    column.append(el('span',label),fields,add);
    guides.append(column);
  }
  guides.append(button('Kılavuzları temizle',()=>{
    for(const axis of ['x','y'])guidePositions[axis].splice(0,guidePositions[axis].length,'');
    box.replaceWith(canvasTools());
    drawMeasures(frame.contentDocument);
    panel.querySelector('.canvas-guides input')?.focus();
  },'clear-guides'));
  box.append(group(ruler,pan),tip,guides);
  return box;
}
function bindPan(){
  const stage=frame.parentElement;
  let drag;
  stage.addEventListener('pointerdown',e=>{
    if(!panning||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    const win=frame.contentWindow;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:win.scrollY,inner:win.scrollX,
      scale:frame.offsetWidth/frame.getBoundingClientRect().width};
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('panning');
  });
  stage.addEventListener('pointermove',e=>{
    if(!panning||e.pointerId!==drag?.id)return;
    const dx=drag.x-e.clientX;
    stage.scrollLeft=drag.left+dx;
    frame.contentWindow.scrollTo({left:drag.inner+(dx-(stage.scrollLeft-drag.left))*drag.scale,
      top:drag.top+(drag.y-e.clientY)*drag.scale,behavior:'instant'});
  });
  stage.addEventListener('lostpointercapture',e=>{
    if(e.pointerId===drag?.id){drag=null;stage.classList.remove('panning');}
  });
  stage.addEventListener('wheel',e=>{
    if(!panning||e.ctrlKey||!e.deltaY)return;
    e.preventDefault();
    frame.contentWindow.scrollBy({top:e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?frame.clientHeight:1),behavior:'instant'});
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&panning&&!document.querySelector('dialog[open]')){
      e.preventDefault();e.stopImmediatePropagation();
      panel.querySelector('.canvas-tools button:last-child')?.click();
    }
  },true);
}
function drawMeasures(doc){
  stopMeasures?.();
  if(!measuring||tab!=='layers'||!doc?.body)return;
  const win=doc.defaultView;
  const bars=['x','y'].map(axis=>{
    const bar=doc.createElement('div');
    bar.dataset.ruler=axis;bar.setAttribute('aria-hidden','true');
    bar.style.cssText='position:fixed;top:0;left:0;z-index:100000;pointer-events:none;overflow:hidden;background:#202635;color:white;font:10px/1 sans-serif;letter-spacing:normal';
    const ticks=doc.createElement('div');
    ticks.style.cssText='position:absolute;left:0;top:0;height:20px;transform-origin:0 0;background:repeating-linear-gradient(90deg,#9ba8bd 0 1px,transparent 1px 10px) 0 bottom/100% 4px no-repeat,repeating-linear-gradient(90deg,#fff 0 1px,transparent 1px 50px) 0 bottom/100% 8px no-repeat';
    bar.append(ticks);
    doc.body.append(bar);
    return bar;
  });
  const guides={x:[],y:[]};
  function makeGuide(axis){
    const line=doc.createElement('div');
    line.dataset.guide=axis;
    line.setAttribute('aria-hidden','true');
    line.style.cssText='position:fixed;pointer-events:none;z-index:99999;background:#00bfd8;box-shadow:0 0 0 1px #08273866;'+
      (axis==='x'?'top:0;width:1px;height:100%':'left:0;height:1px;width:100%');
    doc.body.append(line);
    return line;
  }
  const fallback=frame.hasAttribute('data-parent-input');
  let task,previous='';
  function paint(){
    const w=doc.documentElement.clientWidth,h=doc.documentElement.clientHeight;
    const state=[w,h,win.scrollX,win.scrollY,guidePositions.x.join(':'),guidePositions.y.join(':')].join(',');
    if(previous!==state){
      previous=state;
      bars.forEach((bar,index)=>{
        const length=index?h:w,start=index?win.scrollY:win.scrollX;
        const axis=bar.dataset.ruler,lines=guides[axis],positions=guidePositions[axis];
        while(lines.length>positions.length)lines.pop().remove();
        positions.forEach((value,i)=>{
          const guide=lines[i]??=makeGuide(axis);
          guide.hidden=value==='';
          guide.style[index?'top':'left']=(Number(value)-start)+'px';
        });
        const width=index?20:w,height=index?h:20;
        bar.style.width=width+'px';bar.style.height=height+'px';
        const ticks=bar.firstChild,offset=Math.floor(start/100)*100;
        ticks.style.width=length+100+'px';
        ticks.style.transform=(index?'translateX(20px) rotate(90deg) ':'')+'translateX('+(offset-start)+'px)';
        const count=Math.ceil(length/100)+1;
        while(ticks.children.length>count)ticks.lastChild.remove();
        for(let i=0;i<count;i++){
          const label=ticks.children[i]||doc.createElement('span');
          if(!label.parentNode){
            label.style.cssText='position:absolute;top:2px;left:'+(i*100+3)+'px';
            ticks.append(label);
          }
          const v=offset+i*100;
          label.textContent=v-start<20?'':String(v);
        }
      });
    }
    if(fallback)task=requestAnimationFrame(paint);
  }
  if(!fallback){
    refreshMeasures=paint;
    win.addEventListener('scroll',paint,{passive:true});
    win.addEventListener('resize',paint);
  }
  stopMeasures=()=>{
    cancelAnimationFrame(task);
    win.removeEventListener('scroll',paint);
    win.removeEventListener('resize',paint);
    [...bars,...guides.x,...guides.y].forEach(bar=>bar.remove());
    stopMeasures=refreshMeasures=null;
  };
  paint();
}
