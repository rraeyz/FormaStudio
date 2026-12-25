"""Tasarım tercihlerinin kilitlenmesi ve yeniden açma."""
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
    values={"Menü biçimi":"index","Başlık yazı tipi":"mono","Varsayılan çizim":"tower"}
    for name,value in values.items():
        page.get_by_role("combobox",name=name,exact=True).select_option(value)
    color=page.get_by_label("Vurgu rengi",exact=True)
    original=color.input_value()
    for name in [*values,"Vurgu rengi"]:
        page.get_by_role("checkbox",name=name+" tercihi").check()
    def check():
        expect(color).to_have_value(original)
        for name,value in values.items():
            expect(page.get_by_role("combobox",name=name,exact=True)).to_have_value(value)
        expect(page.locator(".design-locks input:checked")).to_have_count(4)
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
    assert not errors,errors
    browser.close()
