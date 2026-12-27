"""Serbest kart dönüşü, açı yakalama, geri alma ve mobil yayın."""
import os
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1720,"height":970})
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
    click("Tümünü seç")
    page.get_by_text("Izgarada hizala",exact=True).click()
    expect(page.locator('[data-align="spread"]')).to_be_disabled()
    click("Eşit genişlik")
    preview=page.frame_locator("#preview")
    cards=preview.locator(".free [data-row]")
    expect(cards).to_have_count(3)
    checks=page.locator(".layer-row input")
    checks.nth(1).uncheck()
    checks.nth(2).uncheck()
    def rotate(cancel=False):
        grip=cards.first.locator('[data-grid-grip=rotate]')
        expect(grip).to_be_visible()
        grip.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        r=grip.bounding_box()
        card=cards.first.bounding_box()
        x,y=r["x"]+r["width"]/2,r["y"]+r["height"]/2
        page.mouse.move(x,y)
        page.keyboard.down("Shift")
        page.mouse.down()
        page.mouse.move(x+(card["y"]+card["height"]/2-y)*.27,y,steps=8)
        expect(cards.first).to_have_css("rotate","15deg")
        if cancel:
            page.keyboard.press("Escape")
        page.mouse.up()
        page.keyboard.up("Shift")
    depth=page.evaluate("before.length")
    rotate(True)
    expect(cards.first).to_have_css("rotate","none")
    assert page.evaluate("before.length")==depth
    rotate()
    expect(cards.first).to_have_css("rotate","15deg")
    assert page.evaluate("before.length")==depth+1
    if os.getenv("FORMA_CAPTURE"):
        cards.first.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.locator("#preview").screenshot(path="/tmp/dondurme.png")
    click("Geri al")
    expect(cards.first).to_have_css("rotate","none")
    click("Yinele")
    expect(cards.first).to_have_css("rotate","15deg")
    checks.first.check()
    page.get_by_text("Öğe biçimi",exact=True).click()
    angle=page.get_by_label("Döndürme açısı (°)")
    expect(angle).to_have_value("15")
    page.get_by_label("Biçim aralığı").select_option("phone")
    angle.fill("0")
    click("Uygula")
    page.wait_for_function("!saving&&!dirty")
    page.reload()
    expect(cards.first).to_have_css("rotate","15deg")
    click("Dışa aktar ↓")
    with page.expect_download() as result:
        click("Bu sayfa · HTML indir")
    path=Path(tmp)/"index.html"
    result.value.save_as(path)
    assert "data-grid-grip" not in path.read_text()
    output=browser.new_page()
    output.goto(site+"index.html")
    for width in [320,390,1280]:
        output.set_viewport_size({"width":width,"height":940})
        expect(output.locator(".free [data-row]").first).to_have_css("rotate","0deg" if width<680 else "15deg")
        assert output.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    browser.close()
