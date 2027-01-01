"""Tarif alanını kullanıcı gibi doldurup üç gerçek önizlemenin içeriğini karşılaştır."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

cases=[
    ('Nar Avlu','Alaçatı’da butik otelim için sade bir site. Oda fotoğrafları, fiyatlar ve sık sorulan sorular olsun.',
     'Konaklama',['Alaçatı','Odalar','Oda fiyatları','Sık sorulan sorular'],['Gece vardiyası','Urla','Erzurum']),
    ('Kum','El yapımı seramik kupalarımı satmak istiyorum. Ürün fotoğrafları ve sepet olsun.',
     'E-ticaret vitrini',['El yapımı kupalar','Kum kupa'],['Gece vardiyası','Çakıl kâse']),
    ('İz','İstanbul’da mimarlık ofisimiz için proje fotoğrafları, hakkımızda ve ekip bölümü.',
     'Mimarlık',['İstanbul','Yapılar','Hakkımızda','Ekibimiz'],['Çekim planlayalım']),
    ('Fora','Bodrum’da kahve dükkanım için menü istiyorum. Logo, fiyat ve WhatsApp istemiyorum.',
     'Restoran & kafe',['Bodrum','Kahve menüsü','Espresso'],['Köz','Ocaktan','₺','WhatsApp']),
    ('Rota','Diş kliniğim için güven veren bir site. Hekimlerimiz ve randevu olsun.',
     'Sağlık & klinik',['Diş hekimliği','Hekimlerimiz','Randevu ve iletişim'],['Göz sağlığı','Fizyoterapi']),
    ('Halka','Takı mağazası. Sade bir tasarım.','E-ticaret vitrini',['Halka küpe'],['seramik','kupa']),
    ('Ada','Yazılımcıyım, kişisel portfolyo istiyorum.','Portföy & kişisel',['Projelerim','Yazılım geliştirme'],['Sergi kimliği','Kâğıt']),
    ('Keten','Giyim butiğim için ürünler ve sepet.','E-ticaret vitrini',['Keten gömlek'],['seramik','kupa'])
]
capture=os.getenv('FORMA_CAPTURE')
out=Path('test-output/brief-sites')
if capture:out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    p=browser.new_page(viewport={'width':1440,'height':940})
    q=browser.new_page(reduced_motion='reduce')
    errors=[]
    for tab in [p,q]:tab.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin+'FormaStudio.html')
    def click(label):
        p.get_by_role('button',name=label,exact=True).click()
    click('+ Yeni site oluştur')
    click('Hayalimi anlatarak oluştur')
    dlg=p.locator('#dialog')
    text=dlg.get_by_label('Ne yapmak istiyorsun?')
    sector=dlg.get_by_role('combobox',name='Çalışma alanı veya sektör')
    for i,(brand,prompt,industry,expected,excluded) in enumerate(cases):
        text.fill('Marka: '+brand+'\n'+prompt)
        expect(sector.locator('option:checked')).to_have_text('Öneri · '+industry)
        expect(sector.locator('option[value="0"]')).to_have_text('Etkinlik & organizasyon')
        click('Önizle')
        seen=set()
        for j in range(1,4):
            click('Tasarım '+str(j))
            html=dlg.locator('iframe').get_attribute('srcdoc')
            q.set_content(html)
            q.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}))}")
            body=q.locator('body').text_content().casefold()
            for value in [brand,*expected]:
                assert value.casefold() in body,(i,j,value,body[:300])
            for value in excluded+['Ad Soyad','Kısa biyografi','Pakete dahil olan hizmetleri ekle']:
                assert value.casefold() not in body,(i,j,value)
            seen.add(q.locator('body').get_attribute('class'))
            for w in [320,390,1440]:
                q.set_viewport_size({'width':w,'height':900})
                assert q.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(i,j,w)
                if capture and w!=320:
                    q.screenshot(path=str(out/f'{i}-{j}-{w}.jpg'),type='jpeg',quality=86,animations='disabled')
            if capture and j==1:p.screenshot(path=str(out/f'dialog-{i}.jpg'),type='jpeg',quality=85)
        assert len(seen)==3,(i,seen)
        print(brand,industry,flush=True)
    text.fill('Marka: Otel\nŞehir: Ankara\nKahve dükkanı')
    sector.select_option('13')
    click('Önizle')
    click('Bu tasarımla proje oluştur')
    assert p.evaluate("current().sector==='Mimarlık' && current().brand==='Otel' && sheet().tag==='Ankara'")
    assert not errors,errors
    browser.close()
