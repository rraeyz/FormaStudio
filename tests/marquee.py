"""Select cards by dragging over the actual preview, including reverse drags."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    page=browser.new_page(viewport={"width":1440,"height":970})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+"FormaStudio.html")
    for label in ("Bölümler","Katmanları aç"):
        page.get_by_role("button",name=label,exact=True).click()
    frame=page.frame_locator("#preview")
    cards=frame.locator("main [data-row]")
    expect(cards).to_have_count(3)
    cards.first.evaluate("node=>node.scrollIntoView({block:'center',behavior:'instant'})")
    a,b,c=[cards.nth(i).bounding_box() for i in range(3)]
    box=frame.locator("[data-marquee]")
    def drag(x,y,end_x,end_y):
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(end_x,end_y,steps=8)
        expect(box).to_be_visible(timeout=2000)

    drag(a["x"]-14,a["y"]-10,b["x"]+60,b["y"]+62)
    expect(frame.locator("[data-selected]")).to_have_count(2)
    if os.getenv("FORMA_CAPTURE"):
        page.screenshot(path="/tmp/secim.png")
    page.mouse.up()
    status=page.locator(".layer-status")
    expect(status).to_have_text("2 öğe seçili")
    expect(box).to_have_count(0)
    for cancel in (True,False):
        if not cancel:
            page.keyboard.down("Shift")
        drag(c["x"]+c["width"]+12,c["y"]+80,c["x"]+33,c["y"]+8)
        expect(frame.locator("[data-selected]")).to_have_count(1 if cancel else 3)
        if cancel:
            page.keyboard.press("Escape")
        page.mouse.up()
        page.keyboard.up("Shift")
        expect(status).to_have_text("2 öğe seçili" if cancel else "3 öğe seçili")
        expect(box).to_have_count(0)
    preview=page.locator("#preview")
    expect(preview).to_have_attribute("sandbox","allow-same-origin")
    if driver.name=="webkit":
        assert preview.evaluate("e=>e.hasAttribute('data-parent-input')")
        before=preview.evaluate("e=>e.contentWindow.scrollY")
        page.mouse.move(a["x"]+40,a["y"]+20)
        page.mouse.wheel(0,-180)
        page.wait_for_function("y=>document.querySelector('#preview').contentWindow.scrollY<y",arg=before,timeout=3000)
        page.locator("#expand").click()
        expect(preview).to_have_css("pointer-events","auto")
        page.locator("#expand").click()
        expect(preview).to_have_css("pointer-events","none")
        page.get_by_role("button",name="Tasarım",exact=True).click()
        expect(preview).to_have_css("pointer-events","auto")
    assert page.evaluate("!render(current(),0,true).includes('data-marquee')")
    assert not errors,errors
    browser.close()
