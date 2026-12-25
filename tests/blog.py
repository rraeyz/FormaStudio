"""Blog düzenleme, tek dosya okuma ve paket bağlantılarının bağımsız testi."""
import os
from pathlib import Path
import tempfile
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(6500)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Lale Su · Bağımsız yazar")
    click("Bölümler")
    click("Gezi yazıları")
    page.locator("#panel summary").filter(has_text="Yazı ayrıntıları").first.click()
    def fill(label,value):
        page.locator("#panel").get_by_label(label,exact=True).first.fill(value)
    fill("Tam metin","Sabah treni Kars’a yaklaşırken ovada henüz gün ağarmamıştı.\n\nİstasyondan çıkınca ilk açık fırında durdum. Tezgahta sıcak kete vardı.")
    fill("Yazar","Lale Su")
    fill("Yazı tarihi","2025-01-17")
    fill("Etiketler · virgülle ayır","Demiryolu, Kars")
    fill("Yazı adresi · isteğe bağlı","Kış treni")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Dışa aktar ↓")
    with page.expect_download() as single:
        click("Bu sayfa · HTML indir")
    single.value.save_as(Path(tmp)/"tek.html")
    output.goto(site+"tek.html")
    output.locator(".post-full summary").focus()
    output.keyboard.press("Enter")
    expect(output.get_by_text("Sabah treni",exact=False)).to_be_visible()
    for label in ["Tüm site · ZIP indir","Kaynak paketi · ZIP indir"]:
        with page.expect_download() as download:
            click(label)
        with ZipFile(download.value.path()) as archive:
            assert "yazi-kis-treni.html" in archive.namelist()
            archive.extractall(tmp)
        output.goto(site+"index.html")
        output.locator(".post-link").click()
        expect(output).to_have_url(site+"yazi-kis-treni.html")
        expect(output.locator("h1")).to_have_text("Doğuya açılan peron")
        expect(output.locator("time")).to_have_text("17.01.2025")
        expect(output.locator(".post-tags span")).to_have_count(2)
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            output.set_viewport_size({"width":width,"height":920})
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1440):
                output.screenshot(path=f"/tmp/post-{width}.png")
        output.get_by_role("link",name="Yazılara dön").click()
        expect(output).to_have_url(site+"index.html#part-1")
    assert not errors,errors
    browser.close()
