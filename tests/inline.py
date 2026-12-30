"""Önizlemede düz metin, iptal, geri alma ve kalıcı kayıt."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    page = browser.new_page(viewport={"width":1440,"height":960})
    errors = []
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(origin+"FormaStudio.html")
    heading=page.frame_locator("#preview").locator("h1[data-edit]").first
    original=heading.text_content()
    fallback=page.locator("#preview").get_attribute("data-parent-input") is not None
    if fallback:
        for label in ("Bölümler","Katmanları aç"):
            page.get_by_role("button",name=label,exact=True).click()
    def edit(value,key):
        if fallback:
            box=heading.bounding_box()
            page.mouse.dblclick(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
            expect(page.get_by_label("Önizleme metni")).to_be_focused()
        else:
            heading.dblclick()
            expect(heading).to_be_editable()
        page.keyboard.press("Control+a")
        page.keyboard.insert_text(value)
        if key=="Escape" and os.getenv("FORMA_CAPTURE"):
            page.screenshot(path=f"/tmp/metin-{driver.name}.png")
        page.keyboard.press(key)
    steps=page.evaluate("before.length")
    edit("Gökyüzünü keşfet.","Escape")
    assert page.evaluate("before.length")==steps
    expect(heading).to_have_text(original)
    title="İstanbul <b>atölyesi</b>"
    edit(title,"Enter")
    expect(heading).to_have_text(title)
    expect(heading.locator("b")).to_have_count(0)
    expect(page.locator("#undo")).to_be_enabled()
    assert page.evaluate("before.length")==steps+1
    assert page.locator("#preview").get_attribute("sandbox")=="allow-same-origin"
    page.locator("#undo").click()
    expect(heading).to_have_text(original)
    page.locator("#redo").click()
    expect(heading).to_have_text(title)
    page.wait_for_function("!dirty && !saving")
    page.reload()
    expect(heading).to_have_text(title)
    assert not errors,errors
    browser.close()
