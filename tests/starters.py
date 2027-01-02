"""Şablon grubu, arama ve proje oluşturmadan önce önizleme."""
import os,re
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    p=browser.new_page(viewport={"width":1440,"height":960})
    p.set_default_timeout(12000)
    errors=[]
    p.on("pageerror",lambda err:errors.append(str(err)))
    p.goto(origin+"FormaStudio.html")
    def click(name):
        p.get_by_role("button",name=name,exact=True).click()
    click("+ Yeni site oluştur")
    count=p.evaluate("state.projects.length")
    gallery=p.locator(".starter-library")
    expect(gallery.locator("button:visible")).to_have_count(75)
    # Galeri henüz açıldığında tüm projelerin görselleri hazırlanmamalı.
    gallery.locator("img").first.evaluate("img=>img.decode()")
    loaded=gallery.locator("img[src]").count()
    assert 3<=loaded<25,loaded
    last=gallery.locator("img").last
    assert last.get_attribute("src") is None
    last.scroll_into_view_if_needed()
    expect(last).to_have_attribute("src",re.compile("^data:image/"))
    last.evaluate("img=>img.decode()")
    category=p.get_by_label("Şablon grubu")
    category.select_option("Otomotiv")
    expect(gallery.locator("button:visible")).to_have_count(3)
    gallery.locator("img:visible").first.evaluate("img=>img.decode()")
    if os.getenv("FORMA_CAPTURE"):
        p.locator("dialog").screenshot(path="/tmp/catalogue-ui.png")
    search=p.get_by_label("Şablon ara")
    search.fill("DEVİR")
    expect(gallery.locator("button:visible")).to_have_count(1)
    p.get_by_role("checkbox",name="Önce tam sayfa önizle").check()
    click("Devir · Özel servis")
    frame=p.locator(".starter-preview")
    expect(frame).to_be_visible()
    expect(p.frame_locator(".starter-preview").locator("h1")).to_have_text("Bakım öncesi net plan")
    assert frame.get_attribute("sandbox")==""
    click("Telefon görünümü")
    expect(frame).to_have_css("max-width","390px")
    click("Şablonlara dön")
    assert p.evaluate("state.projects.length")==count
    expect(search).to_have_value("DEVİR")
    expect(category).to_have_value("Otomotiv")
    search.fill("")
    category.select_option("Dergi & blog")
    for width in (320,360,390,430,768,1024):
        p.set_viewport_size({"width":width,"height":920})
        assert p.locator("dialog").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        assert gallery.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    click("Yol Ağzı · Kent defteri")
    click("Bu şablonla oluştur")
    expect(p.frame_locator("#preview").locator(".post-full")).to_have_count(1)
    assert p.evaluate("state.projects.length")==count+1
    assert not errors,errors
    browser.close()
