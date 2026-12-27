'use strict';
let avifBusy=false;
function avifControl(item,status,refresh){
  const create=button('AVIF kopyası oluştur',async()=>{
    if(avifBusy){status.textContent='Önceki dönüşümün bitmesini bekle.';return;}
    avifBusy=true;
    create.disabled=true;
    status.textContent='AVIF kopyası hazırlanıyor…';
    let url,worker,timer;
    try{
      const image=new Image();
      image.src=item.src;
      await image.decode();
      const canvas=document.createElement('canvas');
      const width=canvas.width=image.naturalWidth,height=canvas.height=image.naturalHeight;
      if(!width||!height||width*height>4096000)throw Error();
      const ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0);
      const pixels=ctx.getImageData(0,0,width,height).data.buffer;
      const wasm=Uint8Array.from(atob(avifBundle.wasm),c=>c.charCodeAt(0));
      url=URL.createObjectURL(new Blob([avifBundle.worker],{type:'text/javascript'}));
      worker=new Worker(url,{type:'module'});
      const output=await new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(Error()),90000);
        worker.onerror=reject;
        worker.onmessage=event=>event.data?resolve(event.data):reject(Error());
        worker.postMessage({pixels,width,height,wasm},[pixels,wasm.buffer]);
      });
      const src=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=reject;
        reader.readAsDataURL(new Blob([output],{type:'image/avif'}));
      });
      image.src=src;
      await image.decode();
      if(image.naturalWidth!==width||image.naturalHeight!==height)throw Error();
      if(!$('dialog').open||!status.isConnected||!state.media.includes(item))return;
      if(state.media.some(entry=>entry.src===src)){
        status.textContent='Bu AVIF kopyası zaten kütüphanede.';return;
      }
      const name=item.name.replace(/\.[a-z0-9]+$/i,'').slice(0,115)+'.avif';
      const [copy]=mediaCollection([{...item,name,src}]);
      state.media.unshift(copy);
      save(false);refresh();
      const kb=value=>Math.ceil(value.split(',')[1].length*0.75/1024);
      status.textContent='AVIF kopyası eklendi · '+kb(item.src)+' KB → '+kb(src)+' KB. Özgün görsel korundu.';
    }catch{
      status.textContent='AVIF kopyası oluşturulamadı. Tarayıcı desteğini ve görsel boyutunu kontrol et.';
    }finally{
      clearTimeout(timer);worker?.terminate();
      if(url)URL.revokeObjectURL(url);
      create.disabled=false;avifBusy=false;
    }
  },'wide');
  return create;
}
