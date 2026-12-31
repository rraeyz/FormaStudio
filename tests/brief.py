"""İnternetsiz tarif, üç seçenek, proje ekleme ve geri alma."""
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root
with sync_playwright() as pw,site_root() as origin:
    d,opts=engine(pw)
    b=d.launch(**opts)
    p=b.new_page(viewport={'width':1440,'height':920})
    p.set_default_timeout(8000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin+'FormaStudio.html')
    def click(label):
        p.get_by_role('button',name=label,exact=True).click()
    click('+ Yeni site oluştur')
    click('Hayalimi anlatarak oluştur')
    dialog=p.locator('#dialog')
    text=dialog.get_by_label('Ne yapmak istiyorsun?')
    click('Önizle')
    expect(text).to_be_focused()
    status=dialog.locator('.brief-form > [role=status]')
    expect(status).to_be_empty()
    expect(text).to_have_accessible_description('İstediğin değişikliği veya siteyi anlat.')
    text.fill('Düğün fotoğrafçılığı. Sinematik portfolyo, logo, fiyat paketleri ve WhatsApp istiyorum.')
    expect(text).not_to_have_attribute('aria-invalid','true')
    expect(dialog.locator('#brief-error')).to_have_count(0)
    click('Önizle')
    expect(dialog.locator('#brief-error')).to_contain_text('Markanın')
    dialog.get_by_label('Ad soyad veya marka').fill('İz Atölye')
    click('Önizle')
    expect(dialog.locator('#brief-error')).to_contain_text('telefon')
    dialog.get_by_label('WhatsApp numarası').fill('+90 555 000 00 00')
    dialog.get_by_label('Şehir veya üst bilgi').fill('İzmir')
    click('Önizle')
    view=dialog.locator('iframe')
    expect(view).to_be_visible()
    seen=set()
    for i in range(1,4):
        click('Tasarım '+str(i))
        seen.add(view.get_attribute('srcdoc'))
    assert len(seen)==3
    standalone=b.new_page(reduced_motion='reduce')
    for doc in seen:
        standalone.set_content(doc)
        assert 'assistantPanel' not in doc and 'brandStudio' not in doc
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            standalone.set_viewport_size({'width':width,'height':900})
            assert standalone.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
            expect(standalone.locator('h1').first).to_be_in_viewport()
        assert standalone.locator('a[href="https://wa.me/905550000000"]').count()>0
    standalone.close()
    assert all("Antakya" not in doc and "Düğün hikâyeleri" in doc for doc in seen)
    for width in (320,360,390,430,768,1024,1280,1440,1920):
        p.set_viewport_size({'width':width,'height':912})
        assert dialog.evaluate("e=>e.scrollWidth<=e.clientWidth+1"),width
        if os.getenv('FORMA_CAPTURE') and width in (390,1440):
            dialog.screenshot(path=f'/tmp/brief-{width}.png')
    assert p.evaluate("state.projects.length")==1
    click('Bu tasarımla proje oluştur')
    assert p.evaluate("current().sector==='Fotoğrafçılık' && current().whatsapp==='+90 555 000 00 00' && current().logo && current().favicon && state.projects.length===2")
    click('Tarifle oluştur veya düzenle')
    expect(dialog.get_by_label('WhatsApp numarası')).to_have_value('+90 555 000 00 00')
    text.fill('SEO hazırla')
    dialog.get_by_role('button',name='Önizle',exact=True).press('Enter')
    expect(view).to_be_visible()
    dialog.get_by_role('button',name='Önizle',exact=True).press('Tab')
    skip=dialog.get_by_role('button',name='Site önizlemesini geç')
    expect(skip).to_be_focused()
    expect(skip).to_be_in_viewport()
    skip.press('Enter')
    expect(dialog.get_by_text('Arama metnini düzenle',exact=True)).to_be_focused()
    text.fill('Başlık: Düğün gününüz')
    click('Önizle')
    expect(view).to_be_visible()
    skip.press('Enter')
    expect(dialog.get_by_role('button',name='Değişiklikleri uygula')).to_be_focused()
    before=p.evaluate("JSON.stringify([current().color,current().logo,sheet().blocks])")
    text.fill('Başlık: Işık ve gölge\nDüğme: Galeri\nSEO başlığı: Kırmızı Fiyatlar\nAçıklama: WhatsApp ve logo')
    expect(dialog.get_by_text('Değişiklikleri uygula',exact=True)).not_to_be_visible()
    click('Önizle')
    click('Değişiklikleri uygula')
    assert p.evaluate("sheet().title")== 'Işık ve gölge'
    p.locator('#undo').click()
    assert p.evaluate("sheet().title")!='Işık ve gölge'
    p.locator('#redo').click()
    p.wait_for_function('!saving&&!dirty')
    p.reload()
    p.locator('#tabs button').first.wait_for()
    assert p.evaluate("sheet().title")=='Işık ve gölge'
    assert p.evaluate("sheet().cta==='Galeri' && sheet().seoTitle==='Kırmızı Fiyatlar' && sheet().description==='WhatsApp ve logo'")
    assert p.evaluate("JSON.stringify([current().color,current().logo,sheet().blocks])")==before
    panel=p.locator('#panel')
    panel.get_by_label('Randevu bağlantısı (HTTPS)').fill('https://example.org/randevu')
    panel.get_by_label('Telefon',exact=True).fill('+90 212 000 00 00')
    click('Tarifle oluştur veya düzenle')
    text.fill('WhatsApp ekle')
    dialog.get_by_label('WhatsApp numarası').fill('0555 111 22 33')
    click('Önizle')
    expect(view).to_be_visible()
    html=view.get_attribute('srcdoc')
    for url in ['https://example.org/randevu','https://wa.me/905551112233','tel:+902120000000']:
        assert 'href="'+url+'"' in html
    click('Değişiklikleri uygula')
    p.locator('#undo').click()
    expect(panel.get_by_label('WhatsApp (ülke koduyla)')).to_have_value('+90 555 000 00 00')
    p.locator('#redo').click()
    p.wait_for_function('!saving&&!dirty')
    p.reload()
    expect(panel.get_by_label('WhatsApp (ülke koduyla)')).to_have_value('0555 111 22 33')
    expect(panel.get_by_label('Telefon',exact=True)).to_have_value('+90 212 000 00 00')
    expect(panel.get_by_label('Randevu bağlantısı (HTTPS)')).to_have_value('https://example.org/randevu')
    click('Tarifle oluştur veya düzenle')
    p.set_viewport_size({'width':320,'height':256})
    p.add_style_tag(content="""*{letter-spacing:.12em!important;line-height:1.5!important;
        word-spacing:.16em!important}p{margin-bottom:2em!important}""")
    dialog.locator('.brief-form select').first.focus()
    p.keyboard.press('Tab')
    expect(text).to_be_focused()
    expect(text).to_be_in_viewport(ratio=0.9)
    assert dialog.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    assert not errors,errors
    b.close()
