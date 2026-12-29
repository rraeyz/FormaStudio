"""İki ayrı profilde eski JSON ve varlıkları paylaşan çalışma alanı yedekleri."""
import json
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw, site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    errors=[]
    def open_studio():
        page=browser.new_page(viewport={'width':1280,'height':900})
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(origin+'FormaStudio.html')
        page.locator('#files').click()
        return page
    page=open_studio()
    page.keyboard.press('Escape')
    page.evaluate("""()=>{
        const src=photoSets.torna[0],p=fresh(7);
        p.logo=src;p.pages[0].image=src;p.brand='Mavi Kâse';p.notes='Özel';
        p.pages[0].blocks[1].rows[0].image=src;
        state.projects=[p,structuredClone(p)];state.active=1;
        state.meta=[projectMeta({archived:true}),projectMeta({history:[{title:'İlk',time:1,project:p}]})];
        state.templates=[{name:'Kâse',project:templateProject(p)}];
        state.media=[{src,name:'Kâse',folder:'Atölye',alt:'Toprak vazo'}];
        save(false)
    }""")
    page.wait_for_function('!saving&&!dirty')
    page.locator('#files').click()
    def backup(title):
        with page.expect_download() as downloaded:
            page.get_by_text(title,exact=True).click()
        return downloaded.value.path()
    old=backup('Tüm projeleri yedekle')
    new=backup('Kompakt yedek indir')
    print('JSON',old.stat().st_size,'Kompakt',new.stat().st_size,flush=True)
    assert new.stat().st_size < old.stat().st_size/3
    packed=json.loads(new.read_text())
    assert packed['type']=='forma-workspace-2' and len(packed['assets'])==1
    for width in (320,360,390,430,768,1024,1280,1440,1920):
        page.set_viewport_size({'width':width,'height':900})
        assert page.locator('#dialog').evaluate('el=>el.scrollWidth<=el.clientWidth+1'),width
        if os.getenv('FORMA_CAPTURE') and width in (390,1280):
            page.locator('.backup-panel').screenshot(path=f'/tmp/compact-{width}.png')
    for path in (new,old):
        other=open_studio()
        upload=other.locator('.dash-import input')
        if path==new:
            packed['assets'][0]['data']+='X'
            notices=[]
            other.once('dialog',lambda d:(notices.append(d.message),d.dismiss()))
            with other.expect_event('dialog'):
                upload.set_input_files({'name':'bozuk.json','mimeType':'application/json','buffer':json.dumps(packed).encode()})
            other.wait_for_function("document.querySelector('.dash-import input').value===''")
            expect(other.locator('#dialog')).to_be_visible()
            assert other.evaluate('state.projects.length')==1
            assert notices and 'okunamadı' in notices[0],notices
        other.once('dialog',lambda d:d.accept())
        upload.set_input_files(path)
        expect(other.locator('#dialog')).not_to_be_visible()
        other.wait_for_function('!saving&&!dirty')
        other.reload()
        other.locator('#files').click()
        assert other.evaluate("""()=>{
            const src=photoSets.torna[0];
            return state.active===2&&state.meta[1].archived&&current().notes==='Özel'&&
              state.projects.length===3&&current().pages[0].image===src&&
              state.templates[0].project.logo===src&&state.media[0].src===src&&
              state.meta[2].history[0].project.pages[0].image===src;
        }""")
        other.keyboard.press('Escape')
        other.evaluate("()=>change(p=>{p.pages[0].image=photoSets.torna[1]})")
        assert other.evaluate('current().pages[0].image!==state.projects[1].pages[0].image&&state.media[0].src===photoSets.torna[0]')
        other.close()
    assert not errors,errors
    browser.close()
