"""Grid alignment, guide isolation and independent mobile rendering."""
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
    click("Tümünü seç")
    page.get_by_text("Izgarada hizala",exact=True).click()
    expect(page.locator('[data-align="spread"]')).to_be_disabled()
    click("Eşit genişlik")
    preview=page.frame_locator("#preview")
    cards=preview.locator(".free [data-row]")
    expect(cards).to_have_count(3)
    expect(cards.nth(1)).to_have_css("grid-column-start","5")
    click("Sağa hizala")
    expect(cards.first).to_have_css("grid-column-start","9")
    click("Ortala")
    expect(cards.first).to_have_css("grid-column-start","5")
    click("Sola hizala")
    expect(cards.first).to_have_css("grid-column-start","1")
    click("Geri al")
    expect(cards.first).to_have_css("grid-column-start","5")
    page.get_by_text("Izgarada hizala",exact=True).click()
    click("Aralığı dağıt")
    expect(cards.last).to_have_css("grid-column-start","9")
    click("Sütun kılavuzları")
    guides=preview.locator("[data-guides] .free > .rows")
    expect(guides).to_be_visible()
    assert "gradient" in guides.evaluate("n=>getComputedStyle(n,'::after').backgroundImage")
    if os.getenv("FORMA_CAPTURE"):
        guides.evaluate("node=>node.scrollIntoView({block:'center',behavior:'instant'})")
        page.screenshot(path="/tmp/izgara.png")
    page.wait_for_function("!saving && !dirty")
    page.reload()
    expect(cards.last).to_have_css("grid-column-start","9")
    expect(guides).to_have_count(0)
    click("Dışa aktar ↓")
    with page.expect_download() as result:
        click("Bu sayfa · HTML indir")
    path=Path(tmp)/"index.html"
    result.value.save_as(path)
    assert "data-guides" not in path.read_text()
    output=browser.new_page()
    output.goto(site+"index.html")
    for width in [320,360,390,430,680,681,768,1024,1280,1440,1920]:
        output.set_viewport_size({"width":width,"height":940})
        a,b,c=[output.locator(".free [data-row]").nth(i).bounding_box() for i in range(3)]
        assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        assert max(abs(a["width"]-other["width"]) for other in (b,c))<1
        if width>680:
            assert a["y"]==b["y"]==c["y"] and a["x"]<b["x"]<c["x"],width
        else:
            assert a["x"]==b["x"]==c["x"] and a["y"]<b["y"]<c["y"],width
    assert not errors,errors
    browser.close()
