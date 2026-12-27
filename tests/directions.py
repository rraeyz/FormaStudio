"""Tasarım favorileri, oturum kalıcılığı, içerik koruma ve kilitler."""
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    page=browser.new_page(viewport={"width":1440,"height":920})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(9000)
    page.goto(origin+"FormaStudio.html")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    def reopen():
        page.wait_for_function("!saving&&!dirty")
        page.reload()
        click("Tasarım")
        click("Tasarım favorileri")
    modal=page.locator("#dialog")
    click("Tasarım")
    click("Kodla 3 tasarım üret")
    page.get_by_label("Tasarım kodu").fill("42")
    original=page.evaluate("JSON.stringify(current())")
    modal.locator(".direction-save button").first.click()
    expect(modal.locator(".direction-save button").first).to_have_attribute("aria-pressed","true")
    assert page.evaluate("JSON.stringify(current())")==original
    style=page.evaluate("state.preferences.directions[0]")
    assert set(style)==set("layout color font art shell footer composition placement tone".split())
    page.keyboard.press("Escape")
    click("5 alternatifi karşılaştır")
    for i in range(5):
        b=modal.locator(".direction-save button").nth(i)
        if b.get_attribute("aria-pressed")=="false":
            b.click()
    page.keyboard.press("Escape")
    reopen()
    expect(modal.locator(".project")).to_have_count(3)
    click("Sonraki üç")
    expect(modal.locator(".project").first).to_be_visible()
    click("Önceki üç")
    page.keyboard.press("Escape")
    page.evaluate("""()=>change((p,q)=>{
        p.designLocks=['color'];p.color='#116633';p.notes='Müşteri notu';q.title='Güncel sayfa';
        q.blocks[1].locked=true;q.blocks[1].placement='stack';
    })""")
    click("Tasarım favorileri")
    expect(modal.get_by_label("Tasarım kodu")).to_be_hidden()
    for i in range(3):
        expect(modal.locator("iframe").nth(i).content_frame.locator("main")).to_be_visible()
    if os.getenv("FORMA_CAPTURE"):
        modal.screenshot(path="/tmp/yonler.png")
    selected=page.evaluate("state.preferences.directions[0]")
    modal.locator(".project").first.click()
    current=page.evaluate("current()")
    assert current["layout"]==selected["layout"] and current["color"]=="#116633"
    assert current["notes"]=="Müşteri notu" and current["pages"][0]["title"]=="Güncel sayfa"
    assert current["pages"][0]["blocks"][1]["placement"]=="stack"
    assert "directions" not in current
    click("Geri al")
    assert page.evaluate("current().pages[0].title")=="Güncel sayfa"
    click("Tasarım favorileri")
    page.set_viewport_size({"width":320,"height":760})
    assert modal.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    for i in range(page.evaluate("state.preferences.directions.length")):
        modal.get_by_text("Favorilerden kaldır",exact=True).first.click()
    reopen()
    expect(modal).to_contain_text("Henüz favori yok")
    assert not errors,errors
    browser.close()
