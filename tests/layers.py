"""Layer tree, canvas selection, undo and persisted document identity."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    page=browser.new_page(viewport={"width":1440,"height":940})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(origin+"FormaStudio.html",timeout=30000)
    def click(text):
        page.get_by_role("button",name=text,exact=True).click()

    def show_layers():
        click("Bölümler")
        click("Katmanları aç")

    show_layers()
    checks=page.locator(".layer-row input")
    frame=page.frame_locator("#preview")
    cards=frame.locator("main [data-row]")
    expect(checks).to_have_count(3)
    ids=checks.evaluate_all("nodes=>nodes.map(n=>n.dataset.layer)")
    checks.first.check()
    if driver.name=="webkit":
        cards.nth(1).evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        rect=cards.nth(1).bounding_box()
        page.keyboard.down("Shift")
        page.mouse.click(rect["x"]+32,rect["y"]+20)
        page.keyboard.up("Shift")
    else:
        cards.nth(1).click(modifiers=["Shift"])
    expect(page.locator(".layer-status")).to_have_text("2 öğe seçili")
    expect(frame.locator("[data-selected]")).to_have_count(2)
    click("Aşağı taşı")
    expect(checks.first).to_have_attribute("data-layer",ids[2])
    expect(checks.nth(1)).to_be_checked()
    expect(checks.nth(2)).to_be_checked()
    expect(frame.locator("[data-selected]")).to_have_count(2)
    if os.getenv("FORMA_CAPTURE"):
        page.screenshot(path="/tmp/katmanlar.png")
    click("Taslağa al")
    expect(cards).to_have_count(1)
    click("Geri al")
    expect(cards).to_have_count(3)
    click("Yinele")
    expect(cards).to_have_count(1)
    page.wait_for_function("!saving && !dirty")
    page.reload()
    show_layers()
    expect(checks.first).to_have_attribute("data-layer",ids[2])
    expect(page.locator(".layer-row small")).to_have_count(2)
    assert page.evaluate("!render(current(),0,true).includes('data-selected') && !render(current(),0,true).includes('layerId')")
    click("Tümünü seç")
    click("Yayımla")
    expect(cards).to_have_count(3)
    for width in [320,360,390,430,768,1024,1280,1440,1920]:
        page.set_viewport_size({"width":width,"height":920})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && panel.scrollWidth<=panel.clientWidth+1"),width
        if width==390 and os.getenv("FORMA_CAPTURE"):
            page.screenshot(path="/tmp/katmanlar-mobil.png")
    click("← Tüm bölümler")
    expect(frame.locator("[data-selected]")).to_have_count(0)
    page.get_by_role("button",name="Gece programı",exact=True).click()
    click("Bölümü çoğalt")
    click("← Tüm bölümler")
    click("Katmanları aç")
    branches=page.locator(".layer-list details")
    expect(branches).to_have_count(2)
    first,second=branches.nth(0).locator("input"),branches.nth(1).locator("input")
    first.first.check()
    first.nth(1).check()
    page.keyboard.press("Control+c")
    page.get_by_label("Hedef bölüm").select_option(index=1)
    click("Yapıştır")
    expect(second).to_have_count(5)
    expect(first).to_have_count(3)
    clones=second.evaluate_all("nodes=>nodes.slice(-2).map(n=>n.dataset.layer)")
    assert not set(clones).intersection(ids)
    click("Kes")
    expect(second).to_have_count(5)
    click("Vazgeç")
    expect(second).to_have_count(5)
    click("Kes")
    page.get_by_label("Hedef bölüm").select_option(index=0)
    page.keyboard.press("Control+v")
    expect(first).to_have_count(5)
    expect(second).to_have_count(3)
    assert first.evaluate_all("nodes=>nodes.slice(-2).map(n=>n.dataset.layer)")==clones
    click("Geri al")
    expect(first).to_have_count(3)
    expect(second).to_have_count(5)
    assert not errors,errors
    browser.close()
