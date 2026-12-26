"""Taşınabilir editörden bağımsız kayıt detaylarına geçişi doğrula."""
from pathlib import Path
import os
import tempfile
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    page = browser.new_page(viewport={"width":1440,"height":970})
    output = browser.new_page()
    errors = []
    for tab in [page,output]:
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    def open_card():
        click("Bölümler")
        click("Seçili işler")
        page.locator("#panel summary").filter(has_text="Kayıt ayrıntıları").first.click()
    def field(label):
        return page.locator("#panel").get_by_label(label,exact=True).first

    page.goto(origin+"FormaStudio.html")
    page.get_by_role("combobox",name="Site türü").select_option(label="Portföy & kişisel")
    field("Site adresi (https://…)").fill("https://example.org/ada/")
    open_card()
    settings = page.locator(".collection-settings")
    settings.locator("summary").click()
    field("Yeni alan adı").fill("Baskı tekniği")
    click("Alan ekle")
    settings.get_by_role("combobox",name="Baskı tekniği görünürlüğü").select_option("public")
    field("Baskı tekniği").fill("İki renk serigrafi")
    page.locator("#panel summary").filter(has_text="Kayıt ayrıntıları").first.click()
    body = "Kapak desenini kıyı çizgisinin farklı yıllardaki haritalarından kurduk.\n\nİlk baskı için dokulu, kırık beyaz bir kâğıt seçtik."
    field("Ayrıntı metni").fill(body)
    field("Kayıt adresi · isteğe bağlı").fill("Kıyı Atlası")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    open_card()
    expect(field("Ayrıntı metni")).to_have_value(body)
    click("Dışa aktar ↓")
    with page.expect_download() as single:
        click("Bu sayfa · HTML indir")
    single.value.save_as(Path(tmp)/"tek.html")
    output.goto(site+"tek.html")
    output.locator(".record-more summary").focus()
    output.keyboard.press("Enter")
    expect(output.locator(".record-more p")).to_have_count(2)
    expect(output.locator(".record-more p").last).to_be_visible()
    for action in ["Tüm site · ZIP indir","Kaynak paketi · ZIP indir"]:
        with page.expect_download() as package:
            click(action)
        with ZipFile(package.value.path()) as archive:
            archive.extractall(tmp)
        output.goto(site+"index.html")
        output.locator("a.record-more").click()
        expect(output).to_have_url(site+"kayit-kiyi-atlasi.html")
        expect(output.locator("h1")).to_have_text("Katman")
        expect(output.locator("dd")).to_have_text("İki renk serigrafi")
        expect(output.locator('link[rel=canonical]')).to_have_attribute("href","https://example.org/ada/kayit-kiyi-atlasi.html")
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            output.set_viewport_size({"width":width,"height":900})
            assert output.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1440):
                output.screenshot(path=f"/tmp/record-page-{width}.png",full_page=True)
        output.get_by_role("link",name="Listeye dön").click()
        expect(output).to_have_url(site+"index.html#part-1")
    assert not errors,errors
    browser.close()
