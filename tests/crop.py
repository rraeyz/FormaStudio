"""Yerel kırpma, kopya, iptal, erişilebilir açıklama ve geri alma."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    browser_type, options = engine(pw)
    browser = browser_type.launch(**options)
    p = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))

    def click(label):
        p.get_by_role("button", name=label, exact=True).click()

    p.goto(origin + "FormaStudio.html")
    click("Projeler")
    click("Medya")
    image = p.screenshot(clip={"x": 0, "y": 0, "width": 160, "height": 120})
    file = {"name": "deneme.png", "mimeType": "image/png", "buffer": image}
    invalid = {"name": "hata.png", "mimeType": "image/png", "buffer": b"broken"}
    p.locator(".media-drop input").set_input_files([file, file, invalid])
    expect(p.locator("dialog [role=status]")).to_have_text("1 yeni görsel · 1 tekrar · 1 okunamayan dosya")
    p.set_default_timeout(6500)
    original=p.locator(".media-grid img").get_attribute("src")
    click("deneme.png görselini kırp")
    canvas=p.locator("dialog canvas")
    expect(canvas).to_have_attribute("width","120")
    expect(canvas).to_have_attribute("height","120")
    assert p.locator("dialog").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    p.get_by_role("slider",name="Yatay konum").press("Home")
    assert p.get_by_role("slider",name="Yatay konum").input_value()=="0"
    click("Kopya olarak kaydet")
    expect(p.locator(".media-grid img")).to_have_count(2)
    expect(p.locator(".media-grid img").last).to_have_attribute("src",original)
    p.wait_for_function("!dirty && !saving")
    p.reload()
    click("Sayfa kapağı için kütüphaneden seç")
    expect(p.locator(".media-grid img")).to_have_count(2)
    p.get_by_role("button",name="Kullan",exact=True).last.click()
    alt=p.get_by_label("Görsel açıklaması",exact=True)
    alt.fill("Düzenlenmiş açıklama")
    click("Sayfa kapağı görselini kırp")
    click("Vazgeç")
    assert p.evaluate("sheet().image")==original
    click("Sayfa kapağı görselini kırp")
    p.get_by_role("combobox",name="Kırpma oranı").select_option("wide")
    expect(canvas).to_have_attribute("height","90")
    p.get_by_role("slider",name="Yakınlaştırma (%)").press("End")
    expect(canvas).to_have_attribute("width","40")
    for width in (320,360,390):
        p.set_viewport_size({"width":width,"height":844})
        assert p.locator("dialog").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        assert canvas.bounding_box()["width"]>190
    rect=canvas.bounding_box()
    x=rect["x"]+rect["width"]/2
    y=rect["y"]+rect["height"]/2
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+10,y)
    p.mouse.up()
    assert int(p.get_by_role("slider",name="Yatay konum").input_value())<50
    if os.getenv("FORMA_CAPTURE"):
        p.locator("dialog").screenshot(path="/tmp/crop.png")
    click("Kırpmayı uygula")
    expect(alt).to_have_value("Düzenlenmiş açıklama")
    assert p.evaluate("sheet().image")!=original
    click("Geri al")
    assert p.evaluate("sheet().image")==original
    click("Yinele")
    p.wait_for_function("!dirty && !saving")
    p.reload()
    expect(alt).to_have_value("Düzenlenmiş açıklama")
    with p.expect_download() as download:
        click("Dışa aktar ↓")
        click("Bu sayfa · HTML indir")
    html=download.value.path().read_text()
    assert p.evaluate("sheet().image") in html and original not in html and "cropDialog" not in html
    p.keyboard.press("Escape")
    p.set_viewport_size({"width":1440,"height":920})
    click("+ Yeni site oluştur")
    click("Köz · Ocakbaşı")
    click("Sayfa kapağı görselini kırp")
    p.get_by_role("combobox",name="Kırpma oranı").select_option("wide")
    expect(canvas).to_be_visible()
    expect(p.get_by_role("button",name="Kırpmayı uygula")).to_be_enabled()
    if os.getenv("FORMA_CAPTURE"):
        p.locator("dialog").screenshot(path="/tmp/crop-cover.png")
    assert not errors,errors
    browser.close()
