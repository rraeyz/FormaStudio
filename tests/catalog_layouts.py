"""Hazır sektör tasarımlarını editörden bağımsız aç ve ekran aralıklarını denetle."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    studio=browser.new_page()
    studio.goto(origin+'FormaStudio.html')
    studio.evaluate("""()=>{
      window.designs=[
        ...['negative','still','kitchen'].map(key=>()=>photoProject(key)),
        ...Object.keys(stayStarters).map(key=>()=>stayProject(key)),
        ...Object.keys(clinicStarters).map(key=>()=>clinicProject(key)),
        ...Object.keys(diningStarters).map(key=>()=>diningProject(key)),
        ...Object.entries(industryCatalog).flatMap(([name,items])=>items.map((_,i)=>()=>industryProject(name,i)))
      ];
    }""")
    count=studio.evaluate("designs.length")
    assert count==72,count
    page=browser.new_page(reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    folder=Path('test-output/catalog')
    folder.mkdir(parents=True,exist_ok=True)
    widths=(320,360,390,430,768,1024,1280,1440,1920)
    checked=0
    footers=set()
    for i in range(count):
        brand,html=studio.evaluate("i=>{const p=designs[i]();return [p.brand,render(p,0,true)]}",i)
        if i%3==0:footers.clear()
        page.goto('about:blank')
        page.set_content(html)
        footer,missing=page.evaluate("""()=>{
          const links=[...document.querySelectorAll('header a[href^="#"],footer a[href^="#"]')];
          const missing=links.filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.href);
          return [document.querySelector('footer').className,missing];
        }""")
        if missing:errors.append((i,brand,missing))
        assert footer not in footers,(brand,footer)
        footers.add(footer)
        for w in widths:
            page.set_viewport_size({'width':w,'height':900})
            checked+=1
            broken=page.evaluate(r"""()=>{
              const h=document.querySelector('h1');
              if(document.documentElement.scrollWidth>innerWidth+1)return ['yatay taşma'];
              if(!h?.innerText.trim())return ['başlık yok'];
              const words=[],range=document.createRange();
              for(const item of document.querySelectorAll('main h2,main h3,main summary,main figcaption,footer a')){
                if(!item.getClientRects().length)continue;
                if(!item.textContent.trim())words.push('Boş başlık veya bağlantı');
                if(item.clientWidth&&item.scrollWidth>item.clientWidth+2)
                  words.push('Taşma · '+item.textContent.trim().slice(0,80));
              }
              for(const element of [h,...document.querySelectorAll('.schedule article>strong')]){
                const text=element.firstChild;
                if(text?.nodeType!==3)continue;
                for(const match of text.data.matchAll(/\S+/gu)){
                  range.setStart(text,match.index);
                  range.setEnd(text,match.index+match[0].length);
                  if(range.getClientRects().length>1)words.push(match[0]);
                }
              }
              return words;
            }""")
            if broken:
                errors.append((i,brand,w,broken))
                print(errors[-1],flush=True)
            if os.getenv('FORMA_CAPTURE') and w in (390,1440):
                if os.getenv('FORMA_FULL_CATALOG'):
                    page.evaluate('''async()=>{
                      for(const img of document.images)img.loading='eager';
                      await Promise.all([...document.images].filter(img=>img.getAttribute('src')||img.getAttribute('srcset')).map(img=>img.decode().catch(()=>{throw Error(img.outerHTML.slice(0,135))})));
                    }''')
                    page.screenshot(path=str(folder/f'full-{w}-{i:02}.jpg'),full_page=True,type='jpeg',quality=82,animations='disabled')
                else:
                    page.screenshot(path=str(folder/f'{w}-{i:02}.jpg'),type='jpeg',quality=83)
                if i in (1,2,4,5,6,9):
                    page.locator('footer').screenshot(path=str(folder/f'footer-{w}-{i:02}.png'))
                    page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
    browser.close()
    print(checked,'yerleşim kontrolü',len(errors),'hata')
    assert not errors,errors
