"""Tuvalde kenar yakalama, genişlik değiştirme ve iptal."""
import os
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970},has_touch=driver.name=="chromium")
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
    expect(cards.locator('[data-grid-grip="move"]')).to_have_count(0)
    checks.nth(2).uncheck()
    def drag(mode,delta,guide=False,cancel=False,alt=False):
        grip=cards.first.locator('[data-grid-grip="'+mode+'"]')
        expect(grip).to_be_visible()
        grip.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        rect=grip.bounding_box()
        unit=preview.locator(".free>.rows").bounding_box()["width"]*1.015/12
        x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
        if alt:
            page.keyboard.down("Alt")
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+delta*unit,y,steps=10)
        marker=preview.locator("[data-grid-snap]")
        expect(marker).to_have_count(1)
        if guide:
            expect(marker).to_be_visible()
            if os.getenv("FORMA_CAPTURE"):
                page.screenshot(path="/tmp/tuval-hizalama.png")
        else:
            expect(marker).to_be_hidden()
        if cancel:
            page.keyboard.press("Escape")
        page.mouse.up()
        if alt:
            page.keyboard.up("Alt")
        expect(marker).to_have_count(0)
    page.get_by_text("Izgarada hizala",exact=True).click()
    expect(cards.locator('[data-grid-grip="move"]')).to_have_count(2)
    expect(cards.locator('[data-grid-grip="resize"]')).to_have_count(0)
    def positions(x,y):
        for i,value in enumerate((x,y,9)):
            expect(cards.nth(i)).to_have_css("grid-column-start",str(value))
            expect(cards.nth(i)).to_have_css("grid-column-end","span 4")
    positions(1,5)
    left=page.get_by_role("button",name="Seçimi sola taşı",exact=True)
    right=page.get_by_role("button",name="Seçimi sağa taşı",exact=True)
    expect(left).to_be_disabled()
    right.press("Enter")
    positions(2,6)
    expect(right).to_be_focused()
    click("Geri al")
    positions(1,5)
    if driver.name=="chromium":
        grip=cards.first.locator('[data-grid-grip="move"]')
        grip.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        rect=grip.bounding_box()
        unit=preview.locator(".free>.rows").bounding_box()["width"]*1.015/12
        session=page.context.new_cdp_session(page)
        for kind,delta in [("touchStart",0),("touchMove",1),("touchMove",2),("touchEnd",None)]:
            points=[] if delta is None else [{"x":rect["x"]+12+delta*unit,"y":rect["y"]+12}]
            session.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
        session.detach()
        positions(3,7)
        click("Geri al")
        positions(1,5)
    drag("move",2,cancel=True)
    positions(1,5)
    drag("move",6)
    positions(5,9)
    if os.getenv("FORMA_CAPTURE"):
        page.screenshot(path="/tmp/kart-secimi.png")
    click("Geri al")
    positions(1,5)
    drag("move",3.4,guide=True)
    positions(5,9)
    click("Geri al")
    positions(1,5)
    checks.nth(1).uncheck()
    page.get_by_text("Izgarada hizala",exact=True).click()
    arrow=page.get_by_role("button",name="Sağa 1",exact=True)
    arrow.focus()
    page.keyboard.press("Enter")
    expect(cards.first).to_have_css("grid-column-start","2")
    expect(arrow).to_be_focused()
    click("Geri al")
    expect(cards.first).to_have_css("grid-column-start","1")
    drag("move",3.4,guide=True,cancel=True)
    expect(cards.first).to_have_css("grid-column-start","1")
    drag("move",3.4,alt=True)
    expect(cards.first).to_have_css("grid-column-start","4")
    click("Geri al")
    expect(cards.first).to_have_css("grid-column-start","1")
    drag("move",3.4,guide=True)
    expect(cards.first).to_have_css("grid-column-start","5")
    click("Geri al")
    expect(cards.first).to_have_css("grid-column-start","1")
    drag("resize",-1.9)
    expect(cards.first).to_have_css("grid-column-end","span 2")
    checks.nth(1).check()
    drag("move",2,alt=True)
    expect(cards.first).to_have_css("grid-column-start","3")
    expect(cards.nth(1)).to_have_css("grid-column-start","7")
    page.wait_for_function("!saving && !dirty")
    page.reload()
    expect(cards.first).to_have_css("grid-column-start","3")
    expect(cards.nth(1)).to_have_css("grid-column-start","7")
    expect(cards.first).to_have_css("grid-column-end","span 2")
    click("Dışa aktar ↓")
    with page.expect_download() as result:
        click("Bu sayfa · HTML indir")
    path=Path(tmp)/"index.html"
    result.value.save_as(path)
    assert "data-grid-grip" not in path.read_text()
    output=browser.new_page()
    output.goto(site+"index.html")
    card=output.locator(".free [data-row]").first
    expect(card).to_have_css("grid-column-end","span 2")
    expect(card).to_have_css("grid-column-start","3")
    expect(output.locator(".free [data-row]").nth(1)).to_have_css("grid-column-start","7")
    output.set_viewport_size({"width":390,"height":920})
    expect(card).to_have_css("grid-column-end","auto")
    assert not errors,errors
    browser.close()
