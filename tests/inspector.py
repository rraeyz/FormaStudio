"""Check responsive card styling in both the editor and downloaded HTML."""
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    page=browser.new_page(viewport={"width":1440,"height":940})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(origin+"FormaStudio.html")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()

    def enter():
        click("Bölümler")
        click("Katmanları aç")
        checks=page.locator(".layer-row input")
        checks.first.check()
        checks.nth(1).check()
        page.get_by_text("Öğe biçimi",exact=True).click()

    enter()
    scope=page.get_by_label("Biçim aralığı")
    padding=page.get_by_label("İç boşluk (px)")
    title=page.get_by_label("Başlık boyutu (px)")
    padding.fill("20")
    title.fill("30")
    page.get_by_label("Başlık harf aralığı (px)").fill("2")
    page.get_by_label("Opaklık (%)").fill("92")
    page.get_by_role("combobox",name="Yazı tipi",exact=True).select_option("serif")
    page.get_by_role("combobox",name="Etkileşim",exact=True).select_option("lift")
    page.get_by_label("Köşe yarıçapı (px)").fill("14")
    page.get_by_label("Zemin rengi",exact=True).fill("#123c38")
    page.get_by_label("Yazı rengi",exact=True).fill("#ffffff")
    page.get_by_role("combobox",name="Gölge",exact=True).select_option("soft")
    click("Uygula")
    for device,size,space in [("tablet","24","16"),("phone","18","8")]:
        scope.select_option(device)
        padding.fill(space)
        title.fill(size)
        if device=="phone":
            page.get_by_label("Opaklık (%)").fill("100")
            page.get_by_label("Başlık harf aralığı (px)").fill("0")
        click("Uygula")
    click("Aralığı sıfırla")
    expect(title).to_have_value("")
    click("Geri al")
    expect(title).to_have_value("18")
    page.wait_for_function("!saving && !dirty")
    page.reload()
    enter()
    scope.select_option("phone")
    expect(title).to_have_value("18")
    for width in (320,390,768,1440):
        page.set_viewport_size({"width":width,"height":940})
        assert page.evaluate("""() => {
            const form=document.querySelector('.card-inspector > form').getBoundingClientRect();
            const tree=document.querySelector('.layer-list').getBoundingClientRect();
            return form.bottom<=tree.top && form.height>100;
        }"""),width
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && panel.scrollWidth<=panel.clientWidth+1"),width
    if os.getenv("FORMA_CAPTURE"):
        page.locator(".card-inspector").evaluate("el=>el.scrollIntoView({block:'start'})")
        expect(page.frame_locator("#preview").locator("[data-row] h3").first).to_have_css("font-size","18px")
        page.screenshot(path="/tmp/bicim.png")
    click("Dışa aktar ↓")
    with page.expect_download() as download:
        click("Bu sayfa · HTML indir")
    download.value.save_as(Path(tmp)/"index.html")
    output=browser.new_page()
    output.goto(site+"index.html")
    cards=output.locator("main [data-row]")
    for width in (320,360,390,430,680,681,768,1024,1025,1280,1440,1920):
        output.set_viewport_size({"width":width,"height":920})
        size,space=(18,8) if width<=680 else (24,16) if width<=1024 else (30,20)
        for index in (0,1):
            row=cards.nth(index)
            expect(row).to_have_css("padding-left",str(space)+"px")
            expect(row).to_have_css("border-radius","14px")
            expect(row).to_have_css("opacity","1" if width<=680 else "0.92")
            expect(row.locator("h3")).to_have_css("letter-spacing","normal" if width<=680 else "2px")
            assert row.locator("h3").evaluate("el=>getComputedStyle(el).fontFamily.includes('Georgia')")
            expect(row).to_have_css("background-color","rgb(18, 60, 56)")
            expect(row.locator("h3")).to_have_css("font-size",str(size)+"px")
        expect(cards.nth(2)).not_to_have_css("background-color","rgb(18, 60, 56)")
        assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        if width==390 and os.getenv("FORMA_CAPTURE"):
            cards.first.evaluate("el=>el.scrollIntoView({block:'center'})")
            output.screenshot(path="/tmp/bicim-mobil.png")
    output.emulate_media(reduced_motion="no-preference")
    cards.first.hover()
    expect(cards.first).to_have_css("translate","0px -4px")
    output.emulate_media(reduced_motion="reduce")
    expect(cards.first).to_have_css("translate","none")
    page.keyboard.press("Escape")
    page.get_by_text("Ekran sınırları",exact=True).click()
    phone=page.get_by_label("Telefon üst sınırı (px)")
    tablet=page.get_by_label("Tablet üst sınırı (px)")
    phone.fill("820")
    tablet.fill("810")
    click("Sınırları uygula")
    assert not tablet.evaluate("el=>el.validity.valid")
    tablet.fill("1120")
    click("Sınırları uygula")
    click("680 ve 1024 px değerlerine dön")
    expect(phone).to_have_value("680")
    click("Geri al")
    expect(phone).to_have_value("820")
    page.wait_for_function("!saving && !dirty")
    page.reload()
    enter()
    scope.select_option("tablet")
    expect(page.frame_locator("#preview").locator("[data-row] h3").first).to_have_css("font-size","24px")
    click("Dışa aktar ↓")
    with page.expect_download() as download:
        click("Bu sayfa · HTML indir")
    download.value.save_as(Path(tmp)/"custom.html")
    output.goto(site+"custom.html")
    for width,size in [(390,18),(820,18),(821,24),(1120,24),(1121,30),(1440,30)]:
        output.set_viewport_size({"width":width,"height":940})
        for i in (0,1):
            expect(cards.nth(i).locator("h3")).to_have_css("font-size",str(size)+"px")
    page.keyboard.press("Escape")
    checks=page.locator(".layer-row input")
    checks.nth(1).uncheck()
    page.locator(".card-presets summary").click()
    page.get_by_label("Biçim adı").fill("Gece kartı")
    click("Biçimi kaydet")
    expect(page.get_by_label("Kayıtlı kart biçimi")).to_contain_text("Gece kartı")
    page.wait_for_function("!saving && !dirty")
    page.reload()
    enter()
    checks.first.uncheck()
    checks.nth(2).check()
    page.locator(".card-presets summary").click()
    click("Biçimi uygula")
    expect(phone).to_have_value("820")
    preview=page.frame_locator("#preview")
    expect(preview.locator("[data-row]").last).to_have_css("background-color","rgb(18, 60, 56)")
    page.once("dialog",lambda d:d.accept())
    click("Biçimi sil")
    expect(page.get_by_label("Kayıtlı kart biçimi")).to_have_count(0)
    expect(preview.locator("[data-row]").last).to_have_css("background-color","rgb(18, 60, 56)")
    click("Geri al")
    expect(page.get_by_label("Kayıtlı kart biçimi")).to_have_count(1)
    click("Geri al")
    expect(preview.locator("[data-row]").last).not_to_have_css("background-color","rgb(18, 60, 56)")
    assert not errors,errors
    browser.close()
