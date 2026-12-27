"""Bölüm biçiminin kalıcılığı, cihaz aralıkları ve bağımsız çıktılar."""
import os
from pathlib import Path
import tempfile
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(6500)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Torna · Mağaza")
    click("Bölümler")
    click("Atölyeden seçkiler")
    panel=page.locator(".section-inspector")
    panel.locator("summary").click()
    def field(name):
        return panel.get_by_label(name,exact=True)
    block=page.frame_locator("#preview").locator("#part-1")
    field("Zemin rengi").fill("#17332c")
    field("Yazı rengi").fill("#ffffff")
    field("Başlık boyutu").fill("48")
    field("Kartlar arası boşluk").fill("27")
    field("Köşe yarıçapı").fill("16")
    panel.get_by_role("combobox",name="Başlık yazı tipi",exact=True).select_option("serif")
    expect(block).to_have_css("background-color","rgb(23, 51, 44)")
    expect(block.locator("h2")).to_have_css("font-size","48px")
    expect(block.locator(".rows").first).to_have_css("gap","27px")
    if os.getenv("FORMA_CAPTURE"):
        block.scroll_into_view_if_needed()
        page.screenshot(path="/tmp/bolum-bicimi.png",animations="disabled")
    panel.get_by_role("combobox",name="Bölüm biçim aralığı",exact=True).select_option("tablet")
    field("Başlık boyutu").fill("36")
    expect(block.locator("h2")).to_have_css("font-size","36px")
    panel.get_by_role("combobox",name="Bölüm biçim aralığı",exact=True).select_option("phone")
    field("Başlık boyutu").fill("25")
    expect(block.locator("h2")).to_have_css("font-size","25px")
    field("Kartlar arası boşluk").fill("12")
    expect(block.locator(".rows").first).to_have_css("gap","12px")
    click("Bölüm aralığını sıfırla")
    expect(block.locator("h2")).to_have_css("font-size","48px")
    click("Geri al")
    expect(block.locator("h2")).to_have_css("font-size","25px")
    click("Yinele")
    expect(block.locator("h2")).to_have_css("font-size","48px")
    click("Geri al")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Dışa aktar ↓")
    for label in ["Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir"]:
        with page.expect_download() as download:
            click(label)
        if "HTML" in label:
            download.value.save_as(Path(tmp)/"tek.html")
            output.goto(site+"tek.html")
        else:
            with ZipFile(download.value.path()) as archive:
                archive.extractall(tmp)
            output.goto(site+"index.html")
        section=output.locator("#part-1")
        for width in [320,360,390,430,680,681,768,1024,1025,1280,1440,1920]:
            output.set_viewport_size({"width":width,"height":860})
            size=25 if width<=680 else 36 if width<=1024 else 48
            expect(section.locator("h2")).to_have_css("font-size",f"{size}px")
            expect(section).to_have_css("border-radius","16px")
            expect(section.locator(".rows").first).to_have_css("gap","12px" if width<=680 else "27px")
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    assert not errors,errors
    browser.close()
