"""Aynı sektör içeriğini üç tarif tasarımında bağımsız sayfa olarak görüntüle."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from runtime import engine,site_root

folder=Path('test-output/brief-compositions')
folder.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    studio=browser.new_page()
    studio.goto(origin+'FormaStudio.html')
    page=browser.new_page(reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    for sector in [15,8,16]+[i for i in range(24) if i not in (15,8,16)]:
        copy=None
        signatures={1440:set(),390:set()}
        for option in range(3):
            result=studio.evaluate("""([n,i])=>{
              const plan=briefPlan(''),source=briefSeed(n,i,plan);
              const {project:p}=composeBrief(source,0,plan,{name:'Ada',place:'İzmir'});
              const q=p.pages[0];
              return {copy:[p.brand,q.title,q.description,q.cta],html:render(p,0),sector:p.sector}
            }""",[sector,option])
            if copy is None:copy=result['copy']
            assert copy==result['copy'],(sector,option)
            page.set_viewport_size({'width':1440,'height':960})
            page.set_content(result['html'])
            page.evaluate("""async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))}""")
            for width,height in [(1440,960),(390,844)]:
                page.set_viewport_size({'width':width,'height':height})
                metrics=page.evaluate("""()=>{
                  const rect=s=>{const r=document.querySelector(s)?.getBoundingClientRect();
                    return r?[r.x,r.y,r.width,r.height].map(x=>Math.round(x/10)):[]};
                  const header=document.querySelector('body.shell-print>header');
                  if(header&&getComputedStyle(header).backgroundColor!=='rgba(0, 0, 0, 0)'&&header.getBoundingClientRect().left>1)
                    throw Error('Üst çubuk içeri çekilmiş');
                  return {width:document.documentElement.scrollWidth,geometry:['h1','.visual','.lead','header'].map(rect)}
                }""")
                assert metrics['width']<=width+1,(sector,option,width,metrics)
                signatures[width].add(str(metrics['geometry']))
                page.screenshot(path=folder/f'{width}-{sector:02d}-{option}.jpg',type='jpeg',quality=85)
        print(sector,result['sector'],[len(v) for v in signatures.values()],flush=True)
        assert all(len(v)==3 for v in signatures.values()),sector
    assert not errors,errors
    browser.close()
