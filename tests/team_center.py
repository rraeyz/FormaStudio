"""Sekme çalışmaları, ekip merkezi ve eşzamanlı kayıt denetimi."""
import os
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright,expect
from runtime import engine

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    env=dict(os.environ,PORT='0',PUBLIC_ORIGIN='',BIND_HOST='127.0.0.1',FORMA_DB=str(Path(tmp)/'team.sqlite'),FORMA_ACCOUNTS='0')
    def key(user,role):
        return subprocess.check_output(['node','team.mjs','add','atolye',user,role],env=env,text=True).strip()
    editor=key('deniz','editor')
    reader=key('ozge','viewer')
    server=subprocess.Popen(['node','team.mjs'],env=env,stdout=subprocess.PIPE,text=True)
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    try:
        url=server.stdout.readline().strip()
        page=browser.new_page(viewport={"width":1440,"height":960})
        page.set_default_timeout(8500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def click(text):
            page.get_by_role('button',name=text,exact=True).click()
        def login(secret):
            click('Ekip')
            page.get_by_label('Kişisel ekip anahtarı').fill(secret)
            click('Bağlan')
            expect(page.get_by_label('Proje veya yazar ara')).to_be_visible()
        page.goto(url+"/studio")
        page.evaluate("()=>change(p=>{p.projectName='Kadıköy konutları';p.notes='Özel görüşme'})")
        files=page.get_by_role('button',name='Ekip',exact=True)
        expect(files).to_have_attribute('data-record','Bekliyor')
        expect(files).to_have_accessible_description('Bekleyen proje · 1')
        pending=[]
        page.route("**/team/projects",lambda route:pending.append(route),times=1)
        click('Ekip')
        page.get_by_label('Kişisel ekip anahtarı').fill(editor)
        with page.expect_request("**/team/projects"):
            click('Bağlan')
        click('Bu sekme 1')
        with page.expect_event('requestfinished',predicate=lambda req:req.url.endswith('/team/projects')):
            pending[0].continue_()
        click('Ekip alanı')
        expect(page.get_by_label('Kişisel ekip anahtarı')).to_be_visible()
        assert page.evaluate("teamKey===''")
        page.keyboard.press('Escape')
        login(editor)
        expect(page.locator('.team-cards')).to_contain_text('henüz')
        click('Bu sekme 1')
        expect(page.locator('.library')).to_contain_text('Kadıköy konutları')
        expect(page.locator('.library')).to_contain_text('Kaydedilmedi')
        click('Ekip alanı')
        expect(page.locator('.team-cards')).to_contain_text('henüz')
        click('Aktif projeyi ekibe kaydet')
        expect(page.locator('.team-cards')).to_contain_text('v1 · deniz')
        click('Yedeklere git')
        expect(page.get_by_role('button',name='Aktif projenin JSON yedeğini indir')).to_be_focused()
        expect(page.locator('.library')).to_contain_text('Ekip sürümü v1')
        page.keyboard.press('Escape')
        page.evaluate("()=>add({...fresh(1),projectName:'Avlu restoran'})")
        click('Ekip')
        click('Aktif projeyi ekibe kaydet')
        cards=page.locator('.team-cards .tile')
        expect(cards).to_have_count(2)
        page.get_by_label('Ortak proje sırası').select_option('name')
        expect(cards.first).to_contain_text('Avlu restoran')
        search=page.get_by_label('Proje veya yazar ara')
        search.fill('KADIKÖY')
        expect(cards).to_have_count(1)
        expect(cards).to_contain_text('Kadıköy konutları')
        search.fill('')
        page.get_by_label('Projedeki rolüm').select_option('editor')
        expect(cards).to_have_count(2)
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            page.set_viewport_size({"width":width,"height":900})
            assert page.locator('#dialog').evaluate("el=>el.scrollWidth<=el.clientWidth+1"),width
            if os.getenv('FORMA_CAPTURE') and width in (390,1440):
                page.locator('#dialog').screenshot(path=f'/tmp/ekip-{width}.png')
        headers={'Authorization':'Bearer '+editor,'Origin':url}
        projects=url+'/team/projects'
        rows=page.request.get(projects,headers=headers).json()['projects']
        target=next(r for r in rows if r['title']=='Avlu restoran')
        endpoint=projects+'/'+target['id']
        project=page.request.get(endpoint,headers=headers).json()['project']
        assert page.request.post(endpoint,headers=headers,data={'rev':1,'project':project}).status==201
        click('Ortak projeleri yenile')
        expect(page.locator('.team-publish')).to_contain_text('daha yeni bir sürüm')
        expect(page.get_by_role('button',name='Yeni sürüm kaydet · v2')).to_have_count(0)
        cards.filter(has_text='Avlu restoran').get_by_text('Geçmiş').click()
        expect(page.locator('.team-list')).to_contain_text('v2 · deniz')
        click('← Projelere dön')
        expect(cards).to_have_count(2)
        page.goto(url+"/studio")
        login(reader)
        expect(cards).to_have_count(2)
        expect(page.locator('.team-publish')).to_have_count(0)
        cards.filter(has_text='Avlu restoran').get_by_text('Aç',exact=True).click()
        expect(page.locator('#dialog')).not_to_be_visible()
        assert page.evaluate("current().projectName")=='Avlu restoran'
        assert not errors,errors
    finally:
        browser.close()
        server.terminate()
        server.wait(timeout=8)
