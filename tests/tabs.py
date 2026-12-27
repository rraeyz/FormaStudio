"""Sekme ve zaman çizelgesinin eklenmesi, klavye, kayıt ve bağımsız çıktılar."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":960})
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    def insert(name,kind):
        click("Bölümler")
        page.get_by_text("Bileşen kütüphanesi",exact=True).click()
        page.get_by_label("Bileşen kategorisi").select_option("content")
        page.get_by_label("Bileşen ara").fill(name)
        click(name+" önizle")
        expect(page.frame_locator(".section-preview").locator("."+kind)).to_be_visible()
        if kind=="tabs":
            expect(page.frame_locator(".section-preview").locator('[role="tab"]')).to_have_count(3)
        click("Bu bölümü ekle")
    page.goto(origin+"FormaStudio.html")
    canvas=page.frame_locator("#preview")
    insert("Sekmeler","tabs")
    native=page.locator("#preview").get_attribute("data-parent-input") is not None
    def choices():
        return canvas.locator(".tab-strip label" if native else '[role="tab"]')
    page.get_by_label("Sekme başlığı",exact=True).nth(1).fill("Torna dersi")
    expect(choices().filter(has_text="Torna dersi")).to_be_visible()
    insert("Zaman çizelgesi","timeline")
    expect(canvas.locator(".timeline article")).to_have_count(3)
    click("Geri al")
    expect(canvas.locator(".timeline")).to_have_count(0)
    click("Yinele")
    page.wait_for_function("!saving&&!dirty")
    page.reload()
    expect(choices()).to_have_count(3)
    choices().filter(has_text="Torna dersi").click()
    expect(canvas.locator(".tabs article:visible")).to_contain_text("90 dakika")
    click("Dışa aktar ↓")
    for action in ("Bu sayfa · HTML indir","Kaynak paketi · ZIP indir","Tüm site · ZIP indir"):
        with page.expect_download() as download:
            click(action)
        if "HTML" in action:
            download.value.save_as(Path(tmp)/"tek.html")
            output.goto(site+"tek.html")
        else:
            with ZipFile(download.value.path()) as archive:
                assert ("js/tabs.js" if action.startswith("Kaynak") else "tabs.js") in archive.namelist()
                archive.extractall(tmp)
            output.goto(site+"index.html")
        tabs=output.get_by_role("tab")
        expect(tabs).to_have_count(3)
        tabs.first.focus()
        for key,index in [("ArrowRight",1),("End",2),("ArrowRight",0),("ArrowLeft",2),("Home",0)]:
            output.keyboard.press(key)
            expect(tabs.nth(index)).to_be_focused()
            expect(tabs.nth(index)).to_have_attribute("aria-selected","true")
            panel=output.get_by_role("tabpanel")
            expect(panel).to_have_count(1)
            expect(panel).to_have_attribute("aria-labelledby",tabs.nth(index).get_attribute("id"))
        output.keyboard.press("Tab")
        expect(output.get_by_role("tabpanel")).to_be_focused()
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            output.set_viewport_size({"width":width,"height":900})
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
        if os.getenv("FORMA_CAPTURE"):
            output.set_viewport_size({"width":390,"height":900})
            output.locator(".tabs").screenshot(path="/tmp/sekmeler.png")
            output.locator(".timeline").screenshot(path="/tmp/cizelge.png")
    fallback=browser.new_page(java_script_enabled=False)
    fallback.goto(site+"index.html")
    expect(fallback.locator(".tabs article:visible")).to_have_count(3)
    assert not errors,errors
    browser.close()
