"""Üretilen Node.js sitelerini yalnız yerel bağlantıda ölç. İnternet gecikmesi veya üretim puanı değildir."""
import argparse
import json
import os
from pathlib import Path
from statistics import median
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from runtime import engine

BUILD = """
const fs=require('node:fs'),path=require('node:path');
const source=['photos','presets','typefaces','art','model','experience','engine','export','backup','mail','service']
  .map(f=>fs.readFileSync(f+'.js','utf8')).join('\\n');
const {generate,serverEntries}=new Function(source+';return {generate,serverEntries}')();
const p=generate({sector:Number(process.argv[2]),density:'modern',multi:true});
p.inbox=true;p.effects={...p.effects,theme:true};
for(const [name,data] of serverEntries(p)){
  const file=path.join(process.argv[1],name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,data);
}
"""

def measure(browser,sector,mobile):
    with TemporaryDirectory() as tmp:
        subprocess.run(['node','-e',BUILD,tmp,str(sector)],check=True)
        env=dict(os.environ,PORT='0',BIND_HOST='127.0.0.1',FORMA_DB=str(Path(tmp)/'test.sqlite'))
        server=subprocess.Popen(['node','server.mjs'],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
        try:
            origin=server.stdout.readline().strip()
            assert origin.startswith('http://127.0.0.1:'),origin
            for width in ([390] if mobile else [390,1440]):
                samples=[]
                for trial in range(1 if mobile else 3):
                    context=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce')
                    try:
                        page=context.new_page()
                        if mobile:
                            session=context.new_cdp_session(page)
                            session.send('Network.enable')
                            session.send('Network.emulateNetworkConditions',dict(
                                offline=False,latency=100,downloadThroughput=500000,uploadThroughput=125000))
                        errors=[]
                        page.on('pageerror',lambda error:errors.append(str(error)))
                        page.on('response',lambda r:errors.append(r.status) if r.status>=400 else None)
                        page.set_default_timeout(12000)
                        page.goto(origin+'/')
                        page.evaluate("""()=>new Promise((done,fail)=>{
                          const timer=setTimeout(()=>fail(Error('İlk içerik ölçülemedi')),12000);
                          const obs=new PerformanceObserver(entries=>{
                            if(entries.getEntriesByName('first-contentful-paint').length){clearTimeout(timer);obs.disconnect();done(true);}
                          });
                          obs.observe({type:'paint',buffered:true});
                        })""")
                        page.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode()))}")
                        samples.append(page.evaluate("""()=>{
                          const n=performance.getEntriesByType('navigation')[0];
                          return [n.responseStart-n.requestStart,performance.getEntriesByName('first-contentful-paint')[0].startTime,
                            n.loadEventEnd,n.transferSize+performance.getEntriesByType('resource').reduce((sum,r)=>sum+r.transferSize,0)];
                        }"""))
                        before=page.locator('.switch-mode').get_attribute('aria-pressed')
                        page.locator('.switch-mode').click()
                        pressed=page.locator('.switch-mode').get_attribute('aria-pressed')
                        assert pressed in ('true','false') and pressed!=before
                        page.locator('#intro .action').click()
                        page.locator('body.cover-band').wait_for()
                        # İkinci sayfanın HTML'i, ertelenmiş tema betiğinden önce gelebilir.
                        page.wait_for_load_state('load')
                        assert page.locator('.switch-mode').get_attribute('aria-pressed')==pressed
                        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
                        assert not errors,errors
                    finally:
                        context.close()
                values=[round(median(col),1) for col in zip(*samples)]
                print(json.dumps(dict(sector=sector,width=width,ttfb_ms=values[0],fcp_ms=values[1],load_ms=values[2],bytes=values[3])),flush=True)
        finally:
            server.terminate()
            server.wait(timeout=8)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mobile',action='store_true',
                        help='24 sektörü birer kez 390 pikselde, 4 Mbit/sn indirme ve 100 ms gecikme ile tara.')
    mobile=parser.parse_args().mobile
    with sync_playwright() as pw:
        driver,opts=engine(pw)
        if driver.name!='chromium':
            raise RuntimeError('Bu ölçüm Chromium Paint Timing API gerektirir.')
        browser=driver.launch(**opts)
        for sector in (range(24) if mobile else [7,8,13]):
            measure(browser,sector,mobile)
        browser.close()
