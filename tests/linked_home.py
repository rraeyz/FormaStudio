"""Sihirbaz bağlantıları ve birden fazla bölüm için tarif hedefi."""
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    p=browser.new_page(viewport={'width':1280,'height':900})
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def click(label):
        p.get_by_role('button',name=label,exact=True).click()
    p.goto(origin+'FormaStudio.html#yeni')
    modal=p.locator('#modal')
    sector=modal.get_by_role('combobox',name='Sektör',exact=True)
    links=modal.get_by_role('combobox',name='Ana sayfa içeriği',exact=True)
    sector.select_option('7')
    expect(links).to_have_count(0)
    sector.select_option('11')
    links.select_option('both')
    click('Önerilen siteyi hazırla')
    p.wait_for_function('current().pages[0].blocks[2]?.recordSource&&!dirty&&!saving')
    p.evaluate("""change(p=>{
      p.pages[1].blocks[1].rows[0].tag='Pazar 16.30';
      p.pages[2].blocks[1].rows[0].tag='1729 ₺';
    })""")
    p.wait_for_function('!dirty&&!saving')
    p.reload()
    preview=p.frame_locator('#preview').locator('body')
    expect(preview).to_contain_text('Pazar 16.30')
    expect(preview).to_contain_text('1729 ₺')
    p.evaluate("""change(p=>{
      p.pages[0].blocks.splice(3,0,{kind:'prices',title:'Özel ücretler',rows:[]});
      assignLayers(p);
    })""")
    click('Tarifle oluştur veya düzenle')
    modal.get_by_label('Ne yapmak istiyorsun?').fill('Paketler: Yıllık 6750 TL')
    target=modal.get_by_label('Fiyatlar için hedef bölüm')
    click('Önizle')
    expect(target).to_be_focused()
    assert target.locator('option').nth(1).evaluate('o=>o.disabled')
    target.select_option(index=2)
    click('Önizle')
    click('Değişiklikleri uygula')
    expect(preview).to_contain_text('6750 ₺')
    expect(preview).to_contain_text('1729 ₺')
    p.locator('#undo').click()
    expect(preview).not_to_contain_text('6750 ₺')
    assert not errors,errors
    browser.close()
