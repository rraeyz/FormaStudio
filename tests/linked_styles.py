"""Kayıtlı biçimin bağlı ve bağımsız kartlardaki yaşam döngüsü."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    page=browser.new_page(viewport={"width":1440,"height":920})
    page.set_default_timeout(8000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())
    page.goto(origin+"FormaStudio.html")
    checks=page.locator(".layer-row input")
    cards=page.frame_locator("#preview").locator("main [data-row]")
    saved=page.locator(".card-presets")
    def click(text):
        page.get_by_role("button",name=text,exact=True).click()
    def open_list():
        if not saved.evaluate("el=>el.open"):
            saved.locator("summary").click()
    def start():
        click("Bölümler")
        click("Katmanları aç")
        checks.first.check()
        if not page.locator(".card-inspector").evaluate("el=>el.open"):
            page.get_by_text("Öğe biçimi",exact=True).click()
    def radius(n):
        page.get_by_label("Köşe yarıçapı (px)").fill(str(n))
        click("Uygula")
    def check(values):
        for i,value in enumerate(values):
            expect(cards.nth(i)).to_have_css("border-radius",str(value)+"px")
    start()
    radius(12)
    open_list()
    page.get_by_label("Biçim adı").fill("Etkinlik kartı")
    click("Biçimi kaydet")
    checks.nth(1).check()
    checks.nth(2).check()
    checks.first.uncheck()
    open_list()
    click("Bağlı uygula")
    check([12,12,12])
    expect(saved).to_contain_text("bağlı kart sayısı · 2")
    page.wait_for_function("!saving && !dirty")
    page.reload()
    start()
    radius(36)
    check([36,12,12])
    open_list()
    click("Biçimi güncelle")
    check([36,36,36])
    click("Geri al")
    check([36,12,12])
    click("Yinele")
    check([36,36,36])
    checks.nth(1).check()
    checks.first.uncheck()
    open_list()
    if os.getenv("FORMA_CAPTURE"):
        saved.screenshot(path="/tmp/bagli-bicimler.png")
    click("Bağı ayır")
    expect(saved).to_contain_text("bağlı kart sayısı · 1")
    radius(22)
    open_list()
    click("Biçimi güncelle")
    check([36,22,22])
    checks.nth(2).check()
    checks.nth(1).uncheck()
    radius(17)
    open_list()
    expect(saved).to_contain_text("bağlı kart yok")
    click("Bağlı uygula")
    click("Biçimi sil")
    check([36,22,22])
    assert page.evaluate("!sheet().blocks.some(b=>b.rows.some(r=>r.cardPresetId))")
    click("Geri al")
    open_list()
    expect(saved).to_contain_text("bağlı kart sayısı · 1")
    page.set_viewport_size({"width":320,"height":820})
    assert page.evaluate("panel.scrollWidth<=panel.clientWidth+1")
    page.set_viewport_size({"width":1440,"height":920})
    count=page.evaluate("state.projects.length")
    click("Projeler")
    with page.expect_download() as backup:
        click("Aktif projenin JSON yedeğini indir")
    page.locator("dialog input[type=file]").set_input_files(backup.value.path())
    expect(page.locator("dialog")).not_to_be_visible()
    assert page.evaluate("state.projects.length")==count+1
    start()
    radius(41)
    open_list()
    click("Biçimi güncelle")
    check([41,22,41])
    assert not errors,errors
    browser.close()
