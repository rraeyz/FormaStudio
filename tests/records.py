"""Koleksiyon alanlarını çevrimdışı düzenleyip proje yedeği ve yayında doğrula."""
import os
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    page = browser.new_page(viewport={"width":1440,"height":1000})
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    panel = page.locator("#panel")
    settings = panel.locator(".collection-settings")

    def click(name):
        page.get_by_role("button",name=name,exact=True).click()

    def edit():
        click("Bölümler")
        click("Gezi yazıları")

    def value(label):
        return panel.get_by_label(label,exact=True).first

    page.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Lale Su · Bağımsız yazar")
    edit()
    settings.locator("summary").click()
    for label, kind in [("Mesafe","number"),("Yolculuk","date"),("İç not","text")]:
        value("Yeni alan adı").fill(label)
        settings.get_by_role("combobox",name="Alan türü").select_option(kind)
        click("Alan ekle")
    value("Alan adı").fill("Mesafe (km)")
    settings.get_by_role("button",name="Adı güncelle").first.click()
    for label in ["Mesafe (km)","Yolculuk"]:
        settings.get_by_role("combobox",name=label+" görünürlüğü").select_option("public")
    if os.getenv("FORMA_CAPTURE"):
        settings.locator(".tile").first.screenshot(path="/tmp/records-settings.png")
    settings.locator("summary").click()
    value("Mesafe (km)").fill("94.5")
    value("Yolculuk").fill("2026-05-21")
    value("İç not · yalnızca projede").fill("Özel maliyet")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Projeler")
    with page.expect_download() as backup:
        click("Aktif projenin JSON yedeğini indir")
    assert "Özel maliyet" in backup.value.path().read_text()
    page.locator("dialog input[type=file]").set_input_files(backup.value.path())
    expect(page.locator("dialog")).not_to_be_visible()
    edit()
    expect(value("Mesafe (km)")).to_have_value("94.5")
    expect(value("Yolculuk")).to_have_value("2026-05-21")
    expect(value("İç not · yalnızca projede")).to_have_value("Özel maliyet")
    settings.locator("summary").click()
    page.on("dialog",lambda d:d.accept())
    click("Mesafe (km) alanını sil")
    expect(value("Mesafe (km)")).to_have_count(0)
    page.locator("#undo").click()
    expect(value("Mesafe (km)")).to_have_value("94.5")
    click("Dışa aktar ↓")
    with page.expect_download() as export:
        click("Bu sayfa · HTML indir")
    export.value.save_as(Path(tmp)/"records.html")
    page.goto(site+"records.html")
    assert "Özel maliyet" not in page.content() and "İç not" not in page.content()
    expect(page.locator(".record-fields dd").first).to_have_text("94,5")
    expect(page.locator(".record-fields time")).to_have_text("21.05.2026")
    for width in [320,360,390,430,768,1024,1280,1440,1920]:
        page.set_viewport_size({"width":width,"height":950})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        if os.getenv("FORMA_CAPTURE") and width in (390,1440):
            page.locator("#part-1 article").first.screenshot(path=f"/tmp/records-{width}.png")
    assert not errors,errors
    browser.close()
