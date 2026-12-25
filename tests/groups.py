"""Nested grid / flex groups and standalone export at real breakpoints."""
import os
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    page.set_default_timeout(6000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+"FormaStudio.html")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()

    def tree():
        click("Bölümler")
        click("Katmanları aç")

    tree()
    checks=page.locator(".layer-row input")
    checks.first.check()
    checks.nth(2).check()
    expect(page.locator(".layer-layout")).to_contain_text("Ardışık")
    checks.nth(2).uncheck()
    checks.nth(1).check()
    page.get_by_text("Grup oluştur",exact=True).click()
    page.get_by_label("Öğe aralığı (px)").fill("12")
    click("Grupla")
    preview=page.frame_locator("#preview")
    expect(preview.locator(".row-group")).to_have_count(1)
    click("Tümünü seç")
    page.get_by_text("Grup oluştur",exact=True).click()
    page.get_by_role("combobox",name="Grup türü").select_option("flex")
    click("Grupla")
    nested=".group-flex > .group-grid"
    expect(preview.locator(nested)).to_have_css("gap","12px")
    expect(preview.locator(nested+" [data-row]")).to_have_count(2)
    page.wait_for_function("!saving && !dirty")
    page.reload()
    tree()
    click("Izgara · 2")
    page.get_by_label("Öğe aralığı (px)").fill("22")
    click("Düzeni uygula")
    expect(preview.locator(nested)).to_have_css("gap","22px")
    click("Izgara · 2")
    click("Grubu çöz")
    expect(preview.locator(".group-grid")).to_have_count(0)
    expect(preview.locator(".group-flex")).to_have_count(1)
    click("Geri al")
    expect(preview.locator(nested)).to_have_css("gap","22px")
    click("Esnek sıra · 3")
    click("Kopyala")
    click("Yapıştır")
    expect(preview.locator(nested)).to_have_count(2)
    click("Geri al")
    expect(preview.locator(nested)).to_have_count(1)
    if os.getenv("FORMA_CAPTURE"):
        preview.locator(".group-flex").scroll_into_view_if_needed()
        page.screenshot(path="/tmp/gruplar.png")
    click("Dışa aktar ↓")
    with page.expect_download() as result:
        click("Bu sayfa · HTML indir")
    result.value.save_as(Path(tmp)/"index.html")
    output=browser.new_page()
    output.goto(site+"index.html")
    expect(output.locator(".group-flex")).to_have_css("display","flex")
    expect(output.locator(nested)).to_have_css("display","grid")
    for w in [320,360,390,430,680,681,768,1024,1280,1440,1920]:
        output.set_viewport_size({"width":w,"height":920})
        assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
        cards=output.locator(nested+" [data-row]")
        one,two=[cards.nth(i).bounding_box() for i in range(2)]
        if w<=680:
            assert two["y"]>=one["y"]+one["height"]+21,w
        else:
            assert two["x"]>=one["x"]+one["width"]+21,w
    assert not errors,errors
    browser.close()
