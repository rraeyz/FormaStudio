"""Check guided dragging of the free-grid placement and resize handle."""
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    page.set_default_timeout(6000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+"FormaStudio.html")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()

    click("Bölümler")
    click("Gece programı")
    page.get_by_role("combobox",name="Yerleşim",exact=True).select_option("free")
    click("Daralt 1")
    click("Daralt 1")
    track=page.locator(".track").first
    bar=track.locator(".position-bar")
    card=page.frame_locator("#preview").locator(".free [data-row]").first
    expect(card).to_have_attribute("style","--x:1;--w:4")
    def drag(resize=False,alt=False):
        track.scroll_into_view_if_needed()
        rect=(bar.locator(".resize") if resize else bar).bounding_box()
        x,y=rect["x"]+7,rect["y"]+12
        page.mouse.move(x,y)
        if alt:
            page.keyboard.down("Alt")
        page.mouse.down()
        page.mouse.move(x+track.bounding_box()["width"]*1.34/12,y,steps=7)
        if alt:
            expect(track.locator(".snap-line")).to_be_hidden()
        else:
            expect(track.locator(".snap-line")).to_be_visible()
            expect(track.locator(".snap-line")).to_have_attribute("style","left: 50%;")
        page.mouse.up()
        page.keyboard.up("Alt")

    drag()
    expect(card).to_have_attribute("style","--x:3;--w:4")
    click("Geri al")
    drag(alt=True)
    expect(card).to_have_attribute("style","--x:2;--w:4")
    click("Geri al")
    drag(resize=True)
    expect(card).to_have_attribute("style","--x:1;--w:6")
    assert not errors,errors
    browser.close()
