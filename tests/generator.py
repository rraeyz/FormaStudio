"""Sihirbazda kişisel kapak, palet, üç öneri ve proje kaydı."""
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":960})
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(origin+'FormaStudio.html#yeni')
    modal=page.locator('#modal')
    upload=modal.get_by_label('Kapak fotoğrafı (isteğe bağlı)',exact=True)
    compare=modal.get_by_role('button',name='Önce 3 tasarım gör')
    upload.set_input_files({'name':'test.jpg','mimeType':'image/jpeg','buffer':b'x'})
    expect(modal.locator('.wizard-cover [role=status]')).to_contain_text('açılamadı')
    expect(compare).to_be_enabled()
    upload.set_input_files('home/negative.jpg')
    modal.get_by_role('button',name='Fotoğrafı kaldır').click()
    expect(modal.locator('.wizard-cover img')).to_be_hidden()
    upload.set_input_files('home/torna.jpg')
    modal.get_by_label('Fotoğraf açıklaması',exact=True).fill('Atölye çekimi')
    chips=modal.locator('.wizard-cover .strip span')
    colors=chips.evaluate_all('list=>list.map(n=>n.title)')
    assert len(colors)>=3,colors
    compare.click()
    previews=modal.locator('.miniature iframe')
    expect(previews).to_have_count(3)
    for i in range(3):
        html=previews.nth(i).get_attribute('srcdoc')
        assert 'Atölye çekimi' in html and '--a:'+colors[i] in html
    modal.locator('button.project').nth(1).click()
    page.wait_for_function('!dirty && !saving')
    page.reload()
    expect(page.frame_locator('#preview').locator('.visual img')).to_have_attribute('alt','Atölye çekimi')
    assert page.evaluate('current().color')==colors[1]
    page.get_by_role('button',name='Tasarım',exact=True).click()
    system=page.get_by_role('combobox',name='Görsel sistem',exact=True)
    system.select_option('classic')
    assert not page.evaluate('current().visualVersion')
    system.select_option('sector')
    assert page.evaluate('current().visualVersion')==1
    assert not errors,errors
    browser.close()
