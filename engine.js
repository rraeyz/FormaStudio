const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const validColor = x => /^#[\da-f]{6}$/i.test(x);
const validImage = x => /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(x);
const validEmail = x => /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(x);
function ink(hex) {
  const [r,g,b]=hex.slice(1).match(/../g).map(c=>{
    const x=parseInt(c,16)/255;
    return x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4;
  });
  return r*.2126+g*.7152+b*.0722>.179?'#000':'#fff';
}
function check(p) {
  const warnings=[];
  if(!p.brand.trim()||!p.title.trim()) warnings.push('Marka ve başlık gerekli.');
  if(!p.description.trim()||p.description.length>160) warnings.push('SEO açıklaması için 1–160 karakter kullan.');
  if(!validEmail(p.contact)||p.contact.endsWith('@example.com')) warnings.push('Örnek e-posta yerine kendi adresini gir.');
  if(!p.cta.trim()||!p.section.trim()) warnings.push('Düğme ve bölüm başlıklarını doldur.');
  if(p.image&&!p.alt.trim()) warnings.push('Kapak görselini kısaca tarif et.');
  if(!p.items.trim()||p.items.trim().split('\n').some(line=>line.split('|').length!==3||!line.split('|')[1]?.trim())) warnings.push('Her satırı etiket | başlık | açıklama şeklinde yaz.');
  return warnings;
}
function render(p) {
  const color=validColor(p.color)?p.color:'#ffb476';
  const name=esc(p.brand), label=esc(p.section);
  const mode=['wide','journal','grid','poster'][layouts.indexOf(p.layout)]||'wide';
  const visual=validImage(p.image)?`<img src="${p.image}" alt="${esc(p.alt)}">`:artwork(p.art,color);
  const rows=p.items.split('\n').filter(s=>s.trim()).map(line=>{
    const [tag,title='',...body]=line.split('|');
    return `<article><small>${esc(tag)}</small><h3>${esc(title)}</h3><p>${esc(body.join('|'))}</p></article>`;
  }).join('');
  const sections={
    intro:`<section id="intro"><div class="visual">${visual}</div><div class="copy"><small>${esc(p.tag)}</small><h1>${esc(p.title)}</h1><p>${esc(p.description)}</p><a class="action" href="#list">${esc(p.cta)}  ↘</a></div></section>`,
    list:`<section id="list"><h2>${label}</h2><div class="rows">${rows}</div></section>`,
    contact:`<section id="contact"><h2>İletişim</h2>${validEmail(p.contact)?`<a href="mailto:${esc(p.contact)}">${esc(p.contact)} ↗</a>`:esc(p.contact)}</section>`
  };
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} — ${esc(p.title)}</title><meta name="description" content="${esc(p.description)}">
<style>
*{box-sizing:border-box}body{margin:0;--a:${color};--ink:${ink(color)};background:#faf9f6;color:#181921;font:16px Arial,sans-serif;overflow-wrap:anywhere}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}header,nav,footer,#contact{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
header,footer{padding:24px 6%;font-size:14px}header>a{font-size:23px;font-weight:700;letter-spacing:-1px;max-width:100%}
header>a:before{content:'✳';margin-right:.35em}nav{gap:2em}nav a:last-child{border:1px solid;border-radius:30px;padding:10px 18px}
section{padding:6%}#intro{position:relative;isolation:isolate;display:flex;align-items:center;min-height:clamp(480px,53vw,800px)}
.visual{position:absolute;inset:0 0 0 29%;z-index:-1}.visual>*{display:block;width:100%;height:100%;object-fit:cover}
.wide header,.wide #intro{background:#0a0d19;color:white}.wide header>a:before,.wide .copy small{color:var(--a)}
.wide .visual{mask-image:linear-gradient(to right,transparent,black 35%)}.wide .copy{width:47%;text-shadow:0 1px 10px #000}
.wide .visual:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0a0d19 0%,transparent 55%)}
small{font:600 clamp(11px,1.22vw,15px) Arial;letter-spacing:.13em;text-transform:uppercase}
h1,h2,h3,p{margin:0}h1{margin:.24em 0;font-size:clamp(52px,9.4vw,160px);line-height:.96;letter-spacing:-.066em;text-wrap:balance}
p{line-height:1.6;opacity:.84;max-width:52ch}.action{display:inline-block;margin-top:30px;padding:16px 24px;background:var(--a);color:var(--ink);font-weight:bold;font-size:14px;border-radius:40px;text-shadow:none}
h2{font-size:clamp(32px,4vw,72px);letter-spacing:-.05em}h3{font-size:1.38em;letter-spacing:-.03em}
.rows{margin-top:34px}article{border-top:1px solid #8886;padding:26px 0;display:grid;gap:16px;grid-template-columns:1fr 2fr 3fr;align-items:baseline}
#contact{background:var(--a);color:var(--ink)}#contact a{font-size:clamp(18px,3vw,50px);text-decoration:underline}
.journal{background:#f5efdf}.journal :is(h1,h2,h3,header>a){font-family:Georgia,serif;font-weight:400}
.journal #intro,.grid #intro{gap:6%;padding-top:3%}.journal .visual,.grid .visual{position:relative;inset:auto;width:47%;align-self:stretch}
:is(.journal,.grid) .visual>*{position:absolute}.journal .visual{border-radius:50% 50% 0 0;overflow:hidden}
:is(.journal,.grid) .copy{width:47%}:is(.journal,.grid) h1{font-size:clamp(40px,6.7vw,120px)}
.journal .action,.poster .action{border-radius:0}.grid #intro{flex-direction:row-reverse}.grid .visual>*{border-radius:28px}
.grid .rows,.poster .rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:16px}
.grid article,.poster article{display:block;padding:30px;background:white;border:1px solid #8884;border-radius:22px}.rows h3{margin:.55em 0}
.poster #intro{background:var(--a);color:var(--ink);flex-direction:column-reverse;align-items:stretch;gap:30px}.poster h1{text-transform:uppercase;font-size:10vw}
.poster .visual{position:static;height:36vw}.poster .action{background:var(--ink);color:var(--a)}.poster article{border:2px solid;border-radius:0}
@media(max-width:680px){
header{padding:20px 6%}nav{gap:12px;font-size:13px}nav a:last-child{padding:7px 12px}
body #intro:is(#intro){display:flex;flex-direction:column-reverse;align-items:stretch;gap:24px;padding:32px 6%;min-height:auto}
#intro .copy,#intro .visual{width:100%}#intro .visual{position:relative;inset:auto;height:68vw;mask-image:none}
.wide #intro{padding-bottom:0!important}.wide #intro .visual{width:112%;margin:0 -6%}.wide .visual:after{background:linear-gradient(#0a0d19,transparent 25%)}
#intro h1{font-size:clamp(40px,12vw,74px)}article{display:block}#list,#contact{padding:44px 6%}
}</style></head><body class="${mode}"><header><a href="#intro">${name}</a><nav><a href="#list">${label}</a><a href="#contact">İletişim ↗</a></nav></header>
<main>${p.order.map(k=>sections[k]).join('')}</main><footer>© ${name}<a href="#intro">Yukarı ↑</a></footer></body></html>`;
}
