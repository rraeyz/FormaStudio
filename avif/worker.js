// Tek iş için oluşturulan modül işçisi. Kodlayıcı ve bellek iş bitince bırakılır.
self.onmessage=async({data})=>{
  try{
    const encoder=await Module({wasmBinary:data.wasm,locateFile:name=>name});
    const output=encoder.encode(new Uint8Array(data.pixels),data.width,data.height,ENCODER_OPTIONS);
    if(!output?.length)throw Error();
    self.postMessage(output);
  }catch{
    self.postMessage(null);
  }
};
