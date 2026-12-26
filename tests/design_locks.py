"""Tasarım tercihlerinin kilitlenmesi ve yeniden açma."""
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw, site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":920})
    page.set_default_timeout(5500)
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.goto(origin+"FormaStudio.html")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    click("Tasarım")
    values={"Menü biçimi":"index","Başlık yazı tipi":"mono","Varsayılan çizim":"tower","Alt bilgi biçimi":"directory"}
    for name,value in values.items():
        page.get_by_role("combobox",name=name,exact=True).select_option(value)
    color=page.get_by_label("Vurgu rengi",exact=True)
    original=color.input_value()
    layout=page.locator("#panel .grid button.active").first.inner_text()
    for name in [*values,"Vurgu rengi","Kapak düzeni"]:
        page.get_by_role("checkbox",name=name+" tercihi").check()
    def check():
        expect(color).to_have_value(original)
        for name,value in values.items():
            expect(page.get_by_role("combobox",name=name,exact=True)).to_have_value(value)
        expect(page.locator(".design-locks input:checked")).to_have_count(6)
        expect(page.locator("#panel .grid button.active").first).to_have_text(layout)
        expect(page.frame_locator("#preview").locator("footer .foot-links")).to_be_visible()
    page.get_by_label("Hazır stil uygula").select_option("hotel")
    check()
    click("Kodla 3 tasarım üret")
    page.locator("dialog .project").first.click()
    check()
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Tasarım")
    check()
    page.get_by_role("checkbox",name="Menü biçimi tercihi").uncheck()
    page.get_by_label("Hazır stil uygula").select_option("hotel")
    expect(page.get_by_role("combobox",name="Menü biçimi",exact=True)).to_have_value("center")
    click("Geri al")
    expect(page.get_by_role("combobox",name="Menü biçimi",exact=True)).to_have_value("index")
    site=browser.new_page(reduced_motion="reduce")
    for style in ("plain","center","tech","dark","directory"):
        site.set_content(page.evaluate("footer=>render({...fresh(0),footer,shell:'index'},0,true,'off')",style))
        for w in (320,390,768,1024,1440):
            site.set_viewport_size({"width":w,"height":900})
            assert site.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(style,w)
            if style=="directory" and w==390 and os.getenv("FORMA_CAPTURE"):
                site.locator("footer").screenshot(path="/tmp/directory-footer.png")
    link=site.locator("footer .foot-links a").first
    target=link.get_attribute("href")
    link.focus()
    site.keyboard.press("Enter")
    expect(site.locator(target)).to_be_in_viewport()
    assert not errors,errors
    browser.close()
