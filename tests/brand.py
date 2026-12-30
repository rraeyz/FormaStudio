"""Çevrimdışı marka çizimi, dosya biçimleri ve kalıcı proje."""
import os,struct,io
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw, site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page()
    page.set_default_timeout(8000)
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.goto(origin+"FormaStudio.html")
    page.locator("#tabs button").first.wait_for()
    blocked=[]
    def block(route):
        blocked.append(route.request.url)
        route.abort()
    page.route('https://**',block)
    page.route('http://**',block)
    def click(name):
        page.get_by_role('button',name=name,exact=True).click()
    click("Logo ve favicon tasarla")
    dialog=page.locator('#dialog')
    dialog.get_by_label('Marka adı').fill("İz Atölye")
    click('Kemer')
    for width in (320,360,390,430,768,1024,1280,1440,1920):
        page.set_viewport_size({'width':width,'height':932})
        assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),width
        if os.getenv('FORMA_CAPTURE') and width in (390,1440):
            dialog.screenshot(path=f'/tmp/mark-{width}.png')
    with page.expect_download() as event:
        click('Marka paketini indir')
    with ZipFile(io.BytesIO(event.value.path().read_bytes())) as files:
        assert files.testzip() is None
        for name,size in [('apple-touch-icon.png',180),('icon-512.png',512),('icon-192.png',192)]:
            assert struct.unpack('>II',files.read(name)[16:24])==(size,size)
        assert struct.unpack('>II',files.read('social-1200x630.png')[16:24])==(1200,630)
        assert files.read('favicon.ico')[22:]==files.read('icon-32.png')
        assert 'İz Atölye' in files.read('logo.svg').decode()
        assert files.read('brand-guide.pdf').startswith(b'%PDF')
        if os.getenv('FORMA_CAPTURE'):
            event.value.save_as('/tmp/mark.zip')
    dialog.get_by_label('Simge',exact=True).select_option(label='Çizim')
    click('Siteye uygula')
    expect(dialog.get_by_role('status')).to_contain_text('dolu')
    grid=dialog.get_by_role('grid',name='Simge çizimi')
    expect(grid.get_by_role('row')).to_have_count(8)
    expect(grid.get_by_role('gridcell')).to_have_count(64)
    cells=grid.get_by_role('button')
    expect(grid.locator('button[tabindex="0"]')).to_have_count(1)
    dialog.get_by_label('Simge',exact=True).press('Tab')
    expect(cells.first).to_be_focused()
    for key,index in [('ArrowLeft',0),('ArrowUp',0),('ArrowRight',1),('ArrowDown',9),
                      ('End',15),('ArrowRight',15),('Home',8),('Control+End',63),('ArrowDown',63)]:
        page.keyboard.press(key)
        expect(cells.nth(index)).to_be_focused()
    page.keyboard.press('Space')
    expect(cells.last).to_have_attribute('aria-pressed','true')
    page.keyboard.press('Tab')
    expect(dialog.get_by_label('Yazı ailesi')).to_be_focused()
    page.keyboard.press('Shift+Tab')
    expect(cells.last).to_be_focused()
    page.keyboard.press('Control+Home')
    page.keyboard.press('Enter')
    expect(cells.first).to_have_attribute('aria-pressed','true')
    for width in (320,390,1440):
        page.set_viewport_size({'width':width,'height':940})
        assert grid.evaluate('g=>g.scrollWidth<=g.clientWidth+1')
        if os.getenv('FORMA_CAPTURE'):
            grid.screenshot(path=f'/tmp/mark-grid-{width}.png')
    cells.nth(22).click()
    expect(cells.nth(22)).to_have_attribute('tabindex','0')
    expect(grid.locator('button[tabindex="0"]')).to_have_count(1)
    click('Siteye uygula')
    expect(dialog).not_to_be_visible()
    assert page.evaluate("current().logo!==current().favicon && [0,22,63].every(i=>current().mark.pixels[i]==='1')")
    page.locator('#undo').click()
    assert page.evaluate("!current().logo")
    page.locator('#redo').click()
    page.wait_for_function('!dirty&&!saving')
    page.unroute_all()
    page.reload()
    click('Logo ve favicon tasarla')
    expect(dialog.get_by_label('Simge',exact=True)).to_have_value('12')
    expect(dialog.get_by_role('button',name='1. satır 1. sütun',exact=True)).to_have_attribute('aria-pressed','true')
    assert not errors and not blocked,(errors,blocked)
    browser.close()
