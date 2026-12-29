"""Studio ve geçici Node sitelerinde WCAG etiketli axe-core denetimi."""
import json
import os
from pathlib import Path
from hosted_fixture import hosted_site,samples
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

axe=Path(os.environ.get('FORMA_AXE','node_modules/axe-core/axe.min.js'))
if not axe.is_file():
    raise SystemExit('FORMA_AXE ile axe-core 4.14.1 paketinin axe.min.js dosyasını belirt.')
with sync_playwright() as pw,site_root(http=True) as studio:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(reduced_motion='reduce')
    page.add_init_script(path=str(axe))
    page.set_default_timeout(9000)
    failures=[]
    def check(name):
        for width in (390,1440):
            page.set_viewport_size({'width':width,'height':900})
            result=page.evaluate("""async()=>{
              await document.fonts.ready;
              const {violations,incomplete}=await axe.run(document,{runOnly:{type:'tag',
                values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
              return {review:incomplete.map(v=>v.id),errors:violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])])};
            }""")
            print(name,width,'elle kontrol',result['review'],'ihlal',len(result['errors']),flush=True)
            if result['errors']:
                print(json.dumps(result['errors'],ensure_ascii=False),flush=True)
                failures.append((name,width))
            if os.getenv('FORMA_CAPTURE'):
                page.screenshot(path=f'/tmp/eris-{name}-{width}.png',animations='disabled')
    page.goto(studio+'FormaStudio.html')
    expect(page.locator('#files')).to_be_visible()
    check('studio')
    page.locator('#files').click()
    check('projects')
    for name in samples:
        with hosted_site(name) as (origin,key):
            page.goto(origin)
            check(name)
            if name=='shop':
                page.goto(origin+'/panel.html')
                check('login')
                page.get_by_label('Yönetim anahtarı').fill(key)
                page.get_by_text('Giriş yap',exact=True).click()
                expect(page.locator('#panel')).to_be_visible()
                check('panel')
    browser.close()
    assert not failures,failures
