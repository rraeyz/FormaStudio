"""Tariften mağaza kur, kayıt ve geri almayı dene, bağımsız ZIP çıktısını aç."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

out=Path('test-output/brief-details')
capture=os.getenv('FORMA_CAPTURE')
if capture:out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw,site_root() as origin,TemporaryDirectory() as tmp:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    p=browser.new_page(viewport={'width':1440,'height':960})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin+'FormaStudio.html')
    def click(label):
        p.get_by_role('button',name=label,exact=True).click()
    click('+ Yeni site oluştur')
    click('Hayalimi anlatarak oluştur')
    dlg=p.locator('#dialog')
    text=dlg.get_by_label('Ne yapmak istiyorsun?')
    text.fill('Markam Kıyı Kahve, şehrim İzmir. Sade bir kafe sitesi istiyorum. Menümde Espresso 90 TL ve Latte 125,50 TL. Çalışma saatlerim her gün 09:00–19:00.')
    click('Önizle')
    expect(dlg.locator('iframe')).to_be_visible()
    sample=dlg.locator('iframe').get_attribute('srcdoc')
    for value in ['Kıyı Kahve','İzmir','Espresso','125,50 ₺','09:00–19:00']:
        assert value in sample,value
    text.fill('Marka: Sır\nÜrün: Kupa 1.250 TL')
    click('Önizle')
    expect(dlg.locator('#brief-error')).to_contain_text('1250')
    text.fill("""Marka: Sır
Şehir: Urla
El yapımı seramik kupalarımı satmak istiyorum. Ürünler ve fiyatlar olsun.
Başlık: Sabahın ilk fincanı.
Ürün: Deniz kupa 325,50 TL | kod: DK1 | stok: 12 | kategori: Seramik | Mavi sır, 250 ml
Ürün: Kum fincan 240 TL | stok: 4
E-posta: atolye@example.org
Çalışma saatleri: Salı – Pazar 10.00–18.00""")
    click('Önizle')
    for j in range(1,4):
        click('Tasarım '+str(j))
        dlg.locator('summary',has_text='Tariften alınan bilgiler').click()
        expect(dlg.locator('li',has_text='Deniz kupa')).to_contain_text('Stok 12')
        html=dlg.locator('iframe').get_attribute('srcdoc')
        for value in ['Deniz kupa','Kum fincan','325,50 ₺','Mavi sır','atolye@example.org','Salı – Pazar']:
            assert value in html,value
    if capture:p.screenshot(path=out/'tarif.png')
    click('Bu tasarımla proje oluştur')
    p.wait_for_function('!saving&&!dirty&&current().brand==="Sır"')
    p.reload()
    p.wait_for_function('current()?.brand==="Sır"')
    def tags():
        return p.evaluate('current().pages[0].blocks.find(b=>b.kind==="shop").rows.map(r=>r.tag)')
    assert tags()==['325,50 ₺','240 ₺']
    click('Tarifle oluştur veya düzenle')
    text.fill('Ürün: Deniz kupa 349 TL')
    click('Önizle')
    click('Değişiklikleri uygula')
    assert tags()==['349 ₺','240 ₺']
    p.locator('#undo').click()
    assert tags()==['325,50 ₺','240 ₺']
    p.locator('#redo').click()
    assert tags()==['349 ₺','240 ₺']
    click('Dışa aktar ↓')
    with p.expect_download() as download:click('Tüm site · ZIP indir')
    with ZipFile(download.value.path()) as z:z.extractall(tmp)
    if capture:download.value.save_as(out/"sir-site.zip")
    with site_root(tmp) as url:
        q=browser.new_page(reduced_motion='reduce')
        q.on('pageerror',lambda e:errors.append(str(e)))
        q.goto(url+'index.html')
        for w in [390,1440]:
            q.set_viewport_size({'width':w,'height':920})
            body=q.locator('body').text_content()
            for value in ['349 ₺','Kum fincan','Mavi sır','10.00–18.00','atolye@example.org']:
                assert value in body,value
            assert '325,50 ₺' not in body
            assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if capture:q.screenshot(path=out/f'sir-{w}.jpg',full_page=True)
    assert not errors,errors
    browser.close()
