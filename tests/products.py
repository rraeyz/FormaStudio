"""Ürün ayrıntılarının kaydı ve bağımsız çıktılarda klavye testi."""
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
    click("Torna · Mağaza")
    click("Bölümler")
    click("Atölyeden seçkiler")
    page.locator("#panel summary").filter(has_text="Ürün ayrıntıları").first.click()
    fields={"Teknik özellikler":"280 ml · 9 cm\nTaş çamuru","Kullanım ve bakım":"Elde yıkayın.","Hazırlık ve teslimat":"3 iş gününde kargoda."}
    for label,value in fields.items():
        page.locator("#panel").get_by_label(label,exact=True).first.fill(value)
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Dışa aktar ↓")
    for label in ["Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir"]:
        with page.expect_download() as download:
            click(label)
        if "HTML" in label:
            download.value.save_as(Path(tmp)/"tek.html")
            output.goto(site+"tek.html")
        else:
            with ZipFile(download.value.path()) as archive:
                archive.extractall(tmp)
            output.goto(site+"index.html")
        info=output.locator(".product-info")
        expect(info).to_have_count(1)
        info.locator("summary").focus()
        output.keyboard.press("Enter")
        expect(info.locator("dl")).to_be_visible()
        for value in fields.values():
            expect(info).to_contain_text(value)
        for width in (320,390,768,1440):
            output.set_viewport_size({"width":width,"height":880})
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if width==390 and os.getenv("FORMA_CAPTURE"):
                info.locator("..").screenshot(path="/tmp/product-card.png")
        output.keyboard.press("Enter")
        expect(info.locator("dl")).to_be_hidden()
        output.get_by_role("button",name="Hızlı bak").first.click()
        dialog=output.get_by_role("dialog")
        expect(dialog.locator("dl")).to_be_visible()
        expect(dialog).to_contain_text("Taş çamuru")
        output.keyboard.press("Escape")
        expect(dialog).to_have_count(0)
    assert not errors,errors
    browser.close()
