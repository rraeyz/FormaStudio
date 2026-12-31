"""24 sektörün üç sayfasını dokuz genişlikte kontrol et. FORMA_CAPTURE=1 ile görselleri sakla."""
import os
from runtime import site_root,engine
from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('test-output/sector-pages')
if os.getenv('FORMA_CAPTURE'):out.mkdir(parents=True,exist_ok=True)
with site_root() as url,sync_playwright() as pw:
 driver,opts=engine(pw)
 b=driver.launch(**opts)
 studio=b.new_page()
 studio.goto(url+'FormaStudio.html')
 p=b.new_page(reduced_motion='reduce')
 errs=[]
 p.on('pageerror',lambda exc:errs.append(str(exc)))
 p.on('response',lambda r:errs.append(r.url) if r.status>=400 else None)
 n=0
 count=studio.evaluate('briefs.length')
 assert count==24
 for i in range(count):
  pages=studio.evaluate("""sector=>{
   const project=generate({sector,density:'modern',multi:true});
   project.effects={...project.effects,theme:true};
   return project.pages.map((_,index)=>render(project,index));
  }""",i)
  assert len(pages)==3
  for j,html in enumerate(pages):
   p.goto('about:blank')
   p.set_content(html)
   assert p.locator('header nav a:not([href^="#"])').count()==3
   p.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}))}")
   for w in [320,360,390,430,768,1024,1280,1440,1920]:
    p.set_viewport_size({'width':w,'height':900})
    result=p.evaluate(r"""()=>{
     const h=document.querySelector('h1'),r=document.createRange(),errors=[];
     if(document.documentElement.scrollWidth>innerWidth+1)errors.push('taşma');
     for(const m of h.firstChild.data.matchAll(/\S+/gu)){
      r.setStart(h.firstChild,m.index);r.setEnd(h.firstChild,m.index+m[0].length);
      if(r.getClientRects().length>1)errors.push(m[0]);
     }
     for(const a of document.querySelectorAll('a[href^="#"]'))if(!document.getElementById(a.hash.slice(1)))errors.push(a.href);
     return errors
    }""")
    if result:errs.append((i,j,w,result));print(errs[-1],flush=True)
    n+=1
    if os.getenv('FORMA_CAPTURE') and w in [390,1440]:
     p.screenshot(path=str(out/f'{i}-{j}-{w}.jpg'),full_page=True,type='jpeg',quality=84,animations='disabled')
  print(i,n,len(errs),flush=True)
 print(n,errs)
 assert not errs,errs
 b.close()
