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
    def tools(suffix):
        page.get_by_role('button',name='Tarifle oluştur veya düzenle',exact=True).click()
        page.locator('.assistant-settings summary').click()
        check('brief'+suffix)
        page.keyboard.press('Escape')
        page.get_by_role('button',name='Logo ve favicon tasarla',exact=True).click()
        page.locator('#dialog').get_by_label('Simge',exact=True).select_option(label='Çizim')
        check('brand'+suffix)
        page.keyboard.press('Escape')
        page.locator('#panel').evaluate('(p)=>p.scrollTop=0')
    check('studio')
    tools('')
    page.locator('#workspace').click()
    check('preferences')
    page.get_by_label('Editör teması').select_option(label='Koyu')
    check('preferences-dark')
    page.keyboard.press('Escape')
    page.locator('#panel').evaluate('(p)=>p.scrollTop=0')
    assert page.evaluate("getComputedStyle(document.querySelector('#export')).backgroundColor!==getComputedStyle(document.querySelector('#files')).backgroundColor")
    check('studio-dark')
    tools('-dark')
    page.locator('#files').click()
    check('projects-dark')
    page.keyboard.press('Escape')
    page.locator('#workspace').click()
    page.get_by_label('Editör teması').select_option(label='Açık')
    page.keyboard.press('Escape')
    page.locator('#files').click()
    check('projects')
    star=page.locator('.dash-star').first
    expect(star).to_have_accessible_name('Favorilere ekle')
    star.press('Enter')
    expect(star).to_have_accessible_name('Favorilerden çıkar')
    star.press('Enter')
    expect(star).to_have_accessible_name('Favorilere ekle')
    for name in samples:
        with hosted_site(name) as (origin,key):
            page.goto(origin)
            check(name)
            if name=='shop':
                next_slide=page.get_by_role('button',name='Sonraki görsel',exact=True)
                next_slide.press('Enter')
                expect(page.locator('.slidebar [aria-live]')).to_contain_text('2 /')
                heart=page.locator('.store-actions button[aria-pressed][aria-label]').first
                expect(heart).to_have_accessible_name('Kum kupa favori')
                heart.press('Space')
                expect(heart).to_have_attribute('aria-pressed','true')
                page.get_by_role('button',name='Favoriler',exact=True).press('Enter')
                expect(page.locator('.shop article:visible')).to_have_count(1)
                page.goto(origin+'/panel.html')
                check('login')
                page.get_by_label('Yönetim anahtarı').fill(key)
                page.get_by_text('Giriş yap',exact=True).click()
                expect(page.locator('#panel')).to_be_visible()
                check('panel')
    browser.close()
    assert not failures,failures
