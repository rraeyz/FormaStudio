"""Bölüm seçmeden önce filtreleme ve bağımsız önizleme."""
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw, site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":920})
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.goto(origin+"FormaStudio.html")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    click("Bölümler")
    page.get_by_text("Bileşen kütüphanesi",exact=True).click()
    search=page.get_by_label("Bileşen ara")
    category=page.get_by_label("Bileşen kategorisi")
    category.select_option("saved")
    expect(page.locator(".section-choice:visible")).to_have_count(0)
    category.select_option("templates")
    expect(page.locator(".section-choice:visible")).to_have_count(120)
    search.fill("mimarlık")
    expect(page.locator(".section-choice:visible")).to_have_count(6)
    click("Saçak · Avlulu evler önizle")
    expect(page.frame_locator(".section-preview").locator(".portfolio.pair")).to_be_visible()
    click("Bu bölümü ekle")
    expect(page.frame_locator("#preview").locator(".portfolio.pair")).to_contain_text("İki avlu")
    click("Geri al")
    click("Bölümler")
    page.get_by_text("Bileşen kütüphanesi",exact=True).click()
    category.select_option("business")
    search.fill("HİZMET")
    expect(page.locator(".section-choice:visible")).to_have_count(1)
    preview=page.frame_locator(".section-preview")
    canvas=page.frame_locator("#preview")
    for accept in (False,True):
        click("Hizmet kartları önizle")
        expect(preview.locator(".features")).to_be_visible()
        expect(preview.locator("#intro")).to_be_hidden()
        expect(canvas.locator(".features")).to_have_count(0)
        if accept:
            click("Bu bölümü ekle")
        else:
            page.keyboard.press("Escape")
            expect(search).to_have_value("HİZMET")
    expect(canvas.locator(".features")).to_have_count(1)
    click("Geri al")
    expect(canvas.locator(".features")).to_have_count(0)
    assert not errors,errors
    browser.close()
