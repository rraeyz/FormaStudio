// Functions in this file are also serialized into the optional server ZIP.
// They must be self-contained and must never embed the editor's project state.
async function runService(){
  const {createServer}=await import('node:http');
  const {readFileSync}=await import('node:fs');
  const {DatabaseSync}=await import('node:sqlite');
  const {randomUUID}=await import('node:crypto');
  const {fileURLToPath}=await import('node:url');
  const root=new URL('.',(await import('node:url')).pathToFileURL(process.argv[1]));
  const config=JSON.parse(readFileSync(new URL('config.json',root),'utf8'));
  const db=new DatabaseSync(fileURLToPath(new URL('requests.sqlite',root)));
  db.exec("PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, created TEXT, kind TEXT, status TEXT, slot TEXT, name TEXT, email TEXT, message TEXT, items TEXT); CREATE INDEX IF NOT EXISTS slot_index ON requests(slot,status)");
  const [, ,command,id]=process.argv;
  if(command){
    if(command==='list') console.log(JSON.stringify(db.prepare('SELECT * FROM requests ORDER BY created DESC').all(),null,2));
    else if(['confirm','cancel','complete'].includes(command)&&id){
      const result=db.prepare("UPDATE requests SET status=? WHERE id=? AND status IN ('new','confirm')").run(command,id);
      if(!result.changes)throw Error('Açık kayıt bulunamadı.');
      console.log(command,id);
    }else throw Error('list | confirm ID | cancel ID | complete ID');
    db.close();return;
  }
  const counts=db.prepare("SELECT COUNT(*) AS n FROM requests WHERE slot=? AND status!='cancel'");
  const insert=db.prepare("INSERT INTO requests VALUES(?,?,?,'new',?,?,?,?,?)");
  const remaining=slot=>Math.max(0,config.capacity-counts.get(slot).n);
  const currentDay=()=>new Date(Date.now()+3*3600000).toISOString().slice(0,10);
  function available(day){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<currentDay())return [];
    const ms=Date.parse(day+'T00:00:00Z');
    if(!Number.isFinite(ms)||ms>Date.now()+180*86400000||new Date(ms).toISOString().slice(0,10)!==day)return [];
    const slots=[];
    for(let h=config.start;h<config.end;h++){
      const slot=day+'T'+String(h).padStart(2,'0')+':00';
      if(Date.parse(slot+':00+03:00')>Date.now()&&remaining(slot)>0)slots.push(slot);
    }
    return slots;
  }
  const products=new Map(config.products.map(r=>[r.id,r]));
  const allowed=new Set(config.files);
  const limits=new Map();
  const server=createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    const json=(code,body)=>{
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify(body));
    };
    try{
      const url=new URL(req.url,'http://localhost');
      if(req.method==='GET'){
        if(url.pathname==='/api/slots'&&config.book)return json(200,available(url.searchParams.get('day')||''));
        const path=url.pathname==='/'?'index.html':url.pathname.slice(1);
        if(!allowed.has(path))return json(404,{error:'Bulunamadı.'});
        const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png',jpeg:'image/jpeg',webp:'image/webp',xml:'application/xml',txt:'text/plain'};
        const file=readFileSync(new URL('public/'+path,root));
        res.writeHead(200,{'Content-Type':mime[path.split('.').pop()]});return res.end(file);
      }
      if(req.method!=='POST'||url.pathname!=='/api/requests')return json(404,{error:'Bulunamadı.'});
      const origin=process.env.PUBLIC_ORIGIN||'http://127.0.0.1:'+server.address().port;
      if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{error:'Site adresi doğrulanamadı.'});
      const key=req.socket.remoteAddress;
      const now=Date.now();
      for(const [ip,entry] of limits)if(entry.until<=now)limits.delete(ip);
      const rate=limits.get(key)||{n:0,until:now+60000};
      limits.set(key,rate);
      if(++rate.n>60)return json(429,{error:'Bir dakika sonra tekrar dene.'});
      let size=0;
      const chunks=[];
      for await(const chunk of req){
        size+=chunk.length;
        if(size>16384)return json(413,{error:'İstek çok büyük.'});
        chunks.push(chunk);
      }
      let data;
      try{data=JSON.parse(Buffer.concat(chunks).toString());}catch{return json(400,{error:'Geçersiz istek.'});}
      const fail=()=>json(422,{error:'Bilgileri kontrol et.'});
      const {kind,email,name,message='',items=[],slot=''}=data||{};
      if(!['inbox','orders','book'].includes(kind)||!config[kind])return fail();
      if(typeof name!=='string'||!name.trim()||name.length>100||typeof email!=='string'||email.length>254||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof message!=='string'||message.length>1500||
        (kind==='inbox'&&!message.trim()))return fail();
      const lines=[];
      if(kind==='orders'){
        if(!Array.isArray(items)||!items.length||items.length>100)return fail();
        const ids=new Set();
        for(const item of items){
          if(!products.has(item?.id)||!Number.isInteger(item.qty)||item.qty<1||item.qty>99||ids.has(item.id))return fail();
          ids.add(item.id);lines.push({...products.get(item.id),qty:item.qty});
        }
      }
      db.exec('BEGIN IMMEDIATE');
      try{
        if(kind==='book'&&(typeof slot!=='string'||!available(slot.slice(0,10)).includes(slot))){
          db.exec('ROLLBACK');return json(409,{error:'Bu saat uygun değil. Başka bir saat seç.'});
        }
        const ref=randomUUID();
        insert.run(ref,new Date().toISOString(),kind,kind==='book'?slot:null,name.trim(),email.trim(),message.trim(),JSON.stringify(lines));
        db.exec('COMMIT');
        return json(201,{ref});
      }catch(e){db.exec('ROLLBACK');throw e;}
    }catch{
      if(!res.headersSent)json(500,{error:'İşlem tamamlanamadı.'});
    }
  });
  server.listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
}


function visitor(){
  const byId=id=>document.getElementById(id);
  const cart=new Map();
  const el=(tag,label)=>{const n=document.createElement(tag);n.textContent=label;return n;};
  const catalog=Array.from(document.querySelectorAll('[data-buy]'));
  function showCart(){
    const list=byId('basket');list.replaceChildren();
    for(const [id,line] of cart){
      const row=el('li',line.title+' × '+line.qty+' ');
      for(const d of [-1,1]){
        const b=el('button',d===1?'+':'−');b.type='button';
        b.ariaLabel=line.title+(d===1?' artır':' azalt');
        b.onclick=()=>{
          line.qty=Math.min(line.qty+d,99);
          if(!line.qty)cart.delete(id);
          showCart();
        };
        row.append(b);
      }
      list.append(row);
    }
    byId('cart-count').textContent=cart.size?'Sepet ('+cart.size+')':'Sepet';
    if(!cart.size)list.append(el('li','Sepet boş.'));
    byId('place').disabled=!cart.size;
  }
  if(byId('basket')){
    showCart();
    for(const b of catalog)b.onclick=()=>{
      const id=b.dataset.buy;
      const line=cart.get(id)||{title:b.dataset.product,qty:0};
      line.qty=Math.min(99,line.qty+1);cart.set(id,line);
      b.textContent='Eklendi · Tekrar ekle';showCart();
      byId('cart-count').textContent='Sepet ('+cart.size+')';
    };
  }
  const day=byId('date'),hour=byId('hour');
  async function slots(){
    const chosen=day.value;
    hour.replaceChildren(new Option('Saat aranıyor…',''));
    try{
      const res=await fetch('/api/slots?day='+encodeURIComponent(chosen));
      if(!res.ok)throw Error();
      const times=await res.json();
      if(chosen!==day.value)return;
      hour.replaceChildren(new Option(times.length?'Saat seç':'Uygun saat yok',''));
      times.forEach(t=>hour.add(new Option(t.slice(11),t)));
    }catch{hour.replaceChildren(new Option('Saatler alınamadı',''));}
  }
  if(day){
    day.min=new Date(Date.now()+10800000).toISOString().slice(0,10);
    day.max=new Date(Date.now()+180*86400000).toISOString().slice(0,10);
    day.onchange=slots;
  }
  document.querySelectorAll('.requests form').forEach(form=>{
    const submit=form.querySelector('[type=submit]'),status=form.querySelector('output');
    form.onsubmit=async e=>{
      e.preventDefault();
      const kind=form.dataset.kind;
      const payload={...Object.fromEntries(new FormData(form)),kind};
      if(kind==='orders')payload.items=Array.from(cart,([id,line])=>({id,qty:line.qty}));
      submit.disabled=true;status.textContent='Gönderiliyor…';
      try{
        const res=await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        const info=await res.json();
        if(!res.ok){
          status.textContent=info.error;
          if(res.status===409)await slots();
          return;
        }
        status.textContent='Talep alındı. Takip kodu '+info.ref;form.reset();
        if(kind==='orders'){cart.clear();showCart();byId('cart-count').textContent='Sepet';catalog.forEach(b=>b.textContent='Sepete ekle');}
        if(kind==='book')hour.replaceChildren(new Option('Önce tarih seç',''));
      }catch{status.textContent='Sonuç doğrulanamadı. Yeniden göndermeden önce işletmeye ulaş.';}
      finally{submit.disabled=kind==='orders'&&!cart.size;}
    };
  });
}
function requestMarkup(s,hasProducts){
  function form(kind,title,fields,submit){
    return `<form data-kind="${kind}" method="post" action="/api/requests">
      <h3>${title}</h3>${fields}
      <label>Ad soyad<input name="name" autocomplete="name" maxlength="100" required></label>
      <label>E-posta<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
      <label>${kind==='inbox'?'Mesaj':'Not (isteğe bağlı)'}<textarea name="message" maxlength="1500" ${kind==='inbox'?'required':''}></textarea></label>
      <button type="submit" ${kind==='orders'?'id="place" disabled':''}>${submit}</button><output aria-live="polite"></output></form>`;
  }
  return `<section class="requests" id="requests"><h2>Talepler</h2>
    <p>İşletme talepleri e-posta ile yanıtlar. Kart bilgisi yazmayın.</p>
    <div class="forms">
    ${hasProducts?form('orders','Sepet','<ul id="basket"></ul><p>Bu işlem sipariş talebidir. Ödeme alınmaz.</p>','Sipariş talebi gönder'):''}
    ${s.book?form('book','Randevu','<label>Tarih · Türkiye saati<input type="date" required id="date"></label><label>Saat<select required name="slot" id="hour"><option value="">Önce tarih seç</option></select></label>','Randevu talep et'):''}
    ${s.inbox?form('inbox','Mesaj bırak','','Gönder'):''}
    </div></section>`;
}
const requestCSS=`
.requests .forms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:24px;margin-top:28px}
.requests form{border:1px solid #8887;border-radius:12px;padding:22px;min-width:0}
.requests :is(label,output){display:block;margin-top:16px}
.requests :is(input,select,textarea){display:block;width:100%;min-width:0;margin-top:6px;padding:10px;border:1px solid #8888;border-radius:6px;font:inherit}
.requests button,button[data-buy]{font:inherit;font-weight:600;border:0;margin:10px 5px 0 0;padding:12px 18px;border-radius:10px;background:var(--a);color:var(--ink);cursor:pointer}
.requests button:disabled{opacity:.5;cursor:default}
#basket{padding-left:18px}#basket button{padding:4px 9px}
`;
function serverEntries(project){
  const p=verifyProject(project),settings=studioOptions(p);
  if(settings.book&&settings.end<=settings.start)throw Error('Randevu bitiş saati başlangıçtan sonra olmalı.');
  if(!settings.inbox&&!settings.book&&!settings.orders)throw Error('Önce en az bir hizmeti aç.');
  const entries=new Map(),config={...settings,products:[],files:[]};
  const files=fileNames(p);
  for(let [path,data] of siteEntries(p)){
    if(files.includes(path)){
      const idx=files.indexOf(path),page=p.pages[idx];
      let hasProducts=false;
      if(settings.orders){
        page.blocks.forEach((b,j)=>{
          if(b.kind!=='shop')return;
          b.rows.forEach((r,k)=>{
            if(r.hidden)return;
            const id=idx+'-'+j+'-'+k;
            const marker='data-sku="part-'+j+'-'+k+'"';
            const pos=data.indexOf(marker);
            if(pos<0)throw Error('Ürün kartı bulunamadı.');
            const end=data.indexOf('</article>',pos);
            const product=esc(r.title+' · '+r.tag);
            data=data.slice(0,end)+`<button type="button" data-buy="${id}" data-product="${product}">Sepete ekle</button>`+data.slice(end);
            config.products.push({id,name:r.title,price:r.tag});hasProducts=true;
          });
        });
      }
      if(hasProducts||settings.book||settings.inbox){
        data=data.replace('</nav>',(hasProducts?'<a id="cart-count" href="#requests">Sepet</a>':'<a href="#requests">Talep oluştur</a>')+'</nav>')
          .replace('</style>',requestCSS+'</style>')
          .replace('</main>',()=>requestMarkup(settings,hasProducts)+'</main>')
          .replace('</body>','<script src="visitor.js" defer></script></body>');
      }
    }
    entries.set('public/'+path,data);config.files.push(path);
  }
  if(settings.orders&&!config.products.length)throw Error('Sipariş için görünür ürünleri olan bir Ürün vitrini ekle.');
  config.files.push('visitor.js');
  entries.set('public/visitor.js','('+visitor.toString()+')();');
  entries.set('config.json',JSON.stringify(config,null,2));
  entries.set('server.mjs','await ('+runService.toString()+')();');
  entries.set('KURULUM.txt',`Node.js 24 ile bu klasörde node server.mjs çalıştır.
http://127.0.0.1:3000 adresini aç. PORT ortam değişkeni ile portu değiştirebilirsin.
Sadece yerel adrese bağlanır. İnternete açmadan önce alan adı kökünde HTTPS ters vekil yapılandır.
PUBLIC_ORIGIN ortam değişkenine https://alan.adin yaz (sonunda eğik çizgi yok).
Ters vekilde ziyaretçi başına hız sınırı ve spam koruması ekle. Özel kayıt dosyalarını yayımlama.
Sunucuyu dizin listeleyen bir statik servisten sunma. Veriler requests.sqlite dosyasındadır.
Veri saklama, yedekleme, aydınlatma metni ve silme süreçlerini işletme belirlemelidir.
node server.mjs list       Kayıtları yalnızca sunucu terminalinde gösterir
node server.mjs confirm ID Talebi onaylar
node server.mjs cancel ID  Talebi iptal eder ve varsa kapasiteyi açar
node server.mjs complete ID Talebi kapatır
Randevular Türkiye saatine göre her gün birer saatliktir. Her talep bir yer tutar.
Müşteriye e-posta ile yanıtı işletme gönderir. Otomatik tahsilat veya ödeme takibi yoktur.
Sürüm yenilerken mevcut veritabanını koru.`);
  return entries;
}
