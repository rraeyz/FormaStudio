// Ortak anahtar ve kullanım sayacı yalnızca Studio sunucusunda tutulur.
import {createCipheriv,createDecipheriv,hkdfSync,randomBytes,randomUUID} from 'node:crypto';

const endpoints={
  router:'https://openrouter.ai/api/v1/chat/completions',
  openai:'https://api.openai.com/v1/chat/completions',
  gemini:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
};
const modelId=s=>typeof s==='string'&&/^[a-z0-9._:/@-]{1,150}$/i.test(s);
const validLimit=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;

// USD tutarlarını kayan nokta yuvarlaması olmadan milyonda bir dolar olarak sakla.
function micros(value){
  if(typeof value!=='string'||!/^\d{1,6}(?:[.,]\d{1,6})?$/.test(value))return 0;
  const [whole,part='']=value.split(/[.,]/);
  return Number(whole)*1000000+Number(part.padEnd(6,'0'));
}

export function teamAssistant(db,secret,send=fetch){
  db.exec(`CREATE TABLE IF NOT EXISTS assistant_settings(
    space TEXT PRIMARY KEY, revision TEXT NOT NULL, settings TEXT NOT NULL, credential BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS assistant_usage(
    space TEXT PRIMARY KEY, day TEXT NOT NULL, tokens INTEGER NOT NULL, images INTEGER NOT NULL);`);
  if(!db.prepare('PRAGMA table_info(assistant_usage)').all().some(c=>c.name==='reserved_usd_micro'))
    db.exec('ALTER TABLE assistant_usage ADD COLUMN reserved_usd_micro INTEGER NOT NULL DEFAULT 0');
  const get=db.prepare('SELECT * FROM assistant_settings WHERE space=?');
  const meter=db.prepare('SELECT tokens,images AS usedImages,reserved_usd_micro AS reservedMicros FROM assistant_usage WHERE space=? AND day=?');
  const today=()=>new Date().toISOString().slice(0,10);
  const key=space=>Buffer.from(hkdfSync('sha256',secret,'FormaStudio/team-assistant/v1',space,32));
  function seal(space,provider,token){
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(space),iv);
    cipher.setAAD(Buffer.from(provider));
    const encrypted=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);
    return Buffer.concat([iv,cipher.getAuthTag(),encrypted]);
  }
  function open(row,provider){
    const data=Buffer.from(row.credential);
    const cipher=createDecipheriv('aes-256-gcm',key(row.space),data.subarray(0,12));
    cipher.setAAD(Buffer.from(provider));
    cipher.setAuthTag(data.subarray(12,28));
    return cipher.update(data.subarray(28),'binary','utf8')+cipher.final('utf8');
  }
  function info(space){
    const row=get.get(space);
    if(!row)return null;
    return {...JSON.parse(row.settings),revision:row.revision,...(meter.get(space,today())||{tokens:0,usedImages:0,reservedMicros:0})};
  }
  async function handle(user,data,json){
    const {space,role}=user;
    const fail=(code,error)=>json(code,{error});
    if(role==='client'||!space)return fail(403,'Bu işlem ekip üyelerine açık.');
    if(!data||typeof data!=='object')return fail(400,'Geçersiz istek.');
    const row=get.get(space),current=info(space);
    if(data.action!=='run'){
      if(role!=='admin')return fail(403,'Yalnızca ekip yöneticisi ayarları değiştirebilir.');
      if(data.action==='remove'){
        db.prepare('DELETE FROM assistant_settings WHERE space=?').run(space);
        return json(200,{assistant:null});
      }
      const {provider,model,limit,imageModel,images,token}=data;
      if(data.action!=='save'||typeof provider!=='string'||!Object.hasOwn(endpoints,provider)||
        !modelId(model)||!validLimit(limit,1,100000000)||!validLimit(images,0,1000)||
        (images>0&&(provider!=='router'||!modelId(imageModel))))return fail(400,'Sağlayıcı, model ve günlük sınırları kontrol et.');
      if(typeof token!=='string'||(token?!/^[!-~]{8,1024}$/.test(token):current?.provider!==provider))
        return fail(400,'Bu sağlayıcı için geçerli bir API anahtarı gir.');
      if(token&&(model.includes(token)||(images&&imageModel.includes(token))))
        return fail(400,'Anahtarı yalnızca API anahtarı alanına gir.');
      const settings={provider,model,limit,images,imageModel:images?imageModel:''};
      if(data.pricing!==undefined&&data.pricing!==null){
        const {daily,input,output,perImage}=data.pricing;
        if(!micros(daily)||!micros(input)||!micros(output)||(images&&!micros(perImage)))
          return fail(400,'Pozitif USD fiyatlarını en fazla altı ondalık basamakla gir.');
        settings.pricing={daily,input,output,perImage:images?perImage:''};
      }else if(current?.pricing&&data.pricing===undefined){
        return fail(409,'Bütçe ayarlarını korumak için sayfayı yenile.');
      }
      const encrypted=token?seal(space,provider,token):row.credential;
      db.prepare('INSERT OR REPLACE INTO assistant_settings VALUES(?,?,?,?)')
        .run(space,randomUUID(),JSON.stringify(settings),encrypted);
      return json(200,{assistant:info(space)});
    }
    if(!row||data.revision!==row.revision)return fail(409,'Ortak ayarlar değişti. Ekip alanını yenile.');
    const {task,prompt}=data;
    const image=['logo','cover'].includes(task);
    if(!image&&!['write','translate','seo','symbol'].includes(task)||typeof prompt!=='string'||!prompt.trim()||Buffer.byteLength(prompt)>6000)
      return fail(400,'İşlem veya metin geçersiz.');
    const {provider,model,limit,imageModel,images}=current;
    if(image&&!images)return fail(403,'Ortak görsel üretimi kapalı.');
    let token;
    try{token=open(row,provider);}catch{return fail(503,'Yöneticinin API anahtarını yeniden kaydetmesi gerekiyor.');}
    const max=240,charge=image?0:Buffer.byteLength(prompt)+64+max;
    // Her isteğin payı dış bağlantıdan önce tek SQL ifadesiyle ayrılır.
    const day=today(),count=Number(image);
    const rates=current.pricing;
    const ceiling=rates?micros(rates.daily):Number.MAX_SAFE_INTEGER;
    const amount=!rates?0:image?micros(rates.perImage):
      Math.ceil(((charge-max)*micros(rates.input)+max*micros(rates.output))/1000000);
    if(amount>ceiling)return fail(429,'Tahmini günlük USD bütçesi yetersiz.');
    const reserved=db.prepare(`INSERT INTO assistant_usage(space,day,tokens,images,reserved_usd_micro)
      SELECT ?,?,?,?,? WHERE ?<=? AND ?<=?
      ON CONFLICT(space) DO UPDATE SET day=excluded.day,
        tokens=iif(day=excluded.day,tokens,0)+excluded.tokens,
        images=iif(day=excluded.day,images,0)+excluded.images,
        reserved_usd_micro=iif(day=excluded.day,reserved_usd_micro,0)+excluded.reserved_usd_micro
      WHERE (excluded.tokens=0 OR iif(day=excluded.day,tokens,0)+excluded.tokens<=?)
        AND (excluded.images=0 OR iif(day=excluded.day,images,0)+excluded.images<=?)
        AND (excluded.reserved_usd_micro=0 OR iif(day=excluded.day,reserved_usd_micro,0)+excluded.reserved_usd_micro<=?)`)
      .run(space,day,charge,count,amount,charge,limit,count,images,limit,images,ceiling);
    if(!reserved.changes)return fail(429,'Ekip için günlük kullanım sınırına ulaşıldı.');
    const body=image?{model:imageModel,prompt,n:1,response_format:'b64_json'}:
      {model,messages:[{role:'user',content:prompt}],...(provider==='openai'?{max_completion_tokens:max}:{max_tokens:max})};
    try{
      const response=await send(image?'https://openrouter.ai/api/v1/images':endpoints[provider],{
        method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
        redirect:'error',signal:AbortSignal.timeout(image?140000:40000),body:JSON.stringify(body)});
      if(!response.ok)throw Error();
      const chunks=[];let bytes=0;
      for await(const chunk of response.body){
        bytes+=chunk.length;
        if(bytes>(image?17000000:131072))throw Error();
        chunks.push(chunk);
      }
      const reply=JSON.parse(Buffer.concat(chunks));
      const value=image?reply.data?.[0]?.b64_json:reply.choices?.[0]?.message?.content;
      if(typeof value!=='string'||!value||value.includes(token))throw Error();
      const output=image?{data:[{b64_json:value}]}:{choices:[{message:{content:value}}]};
      return json(200,{...output,assistant:info(space)});
    }catch{return fail(502,'Ortak sağlayıcı yanıt vermedi. Yönetici model, anahtar ve bakiyeyi kontrol edebilir.');}
  }
  return {info,handle};
}
