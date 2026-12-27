"""Katman işlem menüsü, çoklu seçim, odak ve tuvalden yapıştırma."""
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
    page.goto(origin+"FormaStudio.html")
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
    menu=page.get_by_role("dialog",name="Katman işlemleri")
    checks.first.check()
    checks.nth(1).check()
    checks.first.press("Shift+F10")
    expect(menu).to_contain_text("2 öğe seçili")
    expect(menu.get_by_text("Çoğalt",exact=True)).to_be_focused()
    page.keyboard.press("ArrowDown")
    expect(menu.get_by_text("Kopyala",exact=True)).to_be_focused()
    page.keyboard.press("Escape")
    expect(checks.first).to_be_focused()
    expect(menu).not_to_be_visible()
    checks.first.click(button="right")
    menu.get_by_text("Kopyala",exact=True).click()
    cards.last.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
    rect=cards.last.bounding_box()
    page.mouse.click(rect["x"]+24,rect["y"]+24,button="right")
    expect(menu).to_contain_text("1 öğe seçili")
    if os.getenv("FORMA_CAPTURE"):
        menu.screenshot(path="/tmp/katman-islemleri.png")
    menu.get_by_text("Bu bölüme yapıştır",exact=True).click()
    expect(checks).to_have_count(5)
    expect(cards).to_have_count(5)
    click("Geri al")
    expect(checks).to_have_count(3)
    checks.last.press("Shift+F10")
    menu.get_by_text("Taslağa al",exact=True).click()
    expect(cards).to_have_count(2)
    checks.last.press("Shift+F10")
    menu.get_by_text("Yayımla",exact=True).click()
    expect(cards).to_have_count(3)
    checks.first.check()
    click("İşlemler")
    menu.get_by_text("Çoğalt",exact=True).click()
    expect(checks).to_have_count(5)
    expect(page.locator(".layer-clipboard")).to_be_visible()
    assert not errors,errors
    browser.close()
