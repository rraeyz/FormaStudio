"""Ana sayfadan taşınabilir editöre ve gerçek şablonlara geçiş."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    page=browser.new_page(reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(origin+"index.html")
    page.evaluate("document.fonts.ready")
    for width in [320,360,390,430,768,1024,1280,1440,1920]:
        page.set_viewport_size({"width":width,"height":900})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        assert page.evaluate("document.querySelector('h1 svg').getBoundingClientRect().right<=innerWidth"),width
    for name in ["Torna","Avlu","Sofra Defteri","Form Fotoğraf","Uzun Poz"]:
        page.get_by_role("button",name="Sonraki şablon").press("Enter")
        expect(page.locator("#current")).to_contain_text(name)
        page.wait_for_function("Array.from(document.querySelectorAll('.stage img')).every(i=>i.complete&&i.naturalWidth)")
    page.get_by_role("button",name="Önceki şablon").click()
    with page.expect_download() as result:
        page.locator(".download").click()
    assert result.value.path().read_bytes()==Path("FormaStudio.html").read_bytes()
    expect(page.locator(".stage")).to_have_attribute("href",origin+"FormaStudio.html#sablon=still")
    page.locator(".stage").click()
    # Taşınabilir dosya yüklendikten sonra IndexedDB açılışı da tamamlanmalı.
    expect(page.locator("#dialog")).to_be_visible(timeout=20000)
    expect(page.locator("#modal")).to_contain_text("Form Fotoğraf")
    page.get_by_role("button",name="Telefon görünümü").click()
    expect(page.locator(".starter-preview.narrow")).to_be_visible()
    page.get_by_role("button",name="Bu şablonla oluştur").click()
    page.wait_for_function("current().composition==='still' && !dirty && !saving")
    page.reload()
    expect(page.frame_locator("#preview").locator("h1")).to_have_text("Nesne etütleri")
    for target,title in [("yeni","Site oluştur"),("tarif","Forma Asistan")]:
        page.goto(origin+"index.html")
        page.locator(f'a[href$="#{target}"]').first.click()
        expect(page.locator("#modal")).to_contain_text(title,timeout=20000)
    page.goto(origin+"index.html")
    page.locator('a[href$="#sablon=travelogue"]').click()
    expect(page.locator("#modal")).to_contain_text("Lale Su",timeout=20000)
    expect(page.frame_locator(".starter-preview").locator("[data-landscape=railway]")).to_be_visible()
    assert not errors,errors
    browser.close()
