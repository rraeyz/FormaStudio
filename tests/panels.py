"""Ayrıntı penceresi ve yan çekmece, klavye ve bağımsız çıktı denetimi."""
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
        sample=page.frame_locator(".section-preview")
        if page.evaluate("'commandForElement' in HTMLButtonElement.prototype"):
            sample.locator(".read-more").first.click()
            expect(sample.locator("dialog[open]")).to_be_visible()
            sample.locator("dialog[open] button").click()
            expect(sample.locator("dialog[open]")).to_have_count(0)
        click("Bu bölümü ekle")
    page.goto(origin+"FormaStudio.html")
    canvas=page.frame_locator("#preview")
    insert("Ayrıntı penceresi","modal")
    page.get_by_label("Pencere başlığı",exact=True).first.fill("Torna dersi")
    insert("Yan çekmece","drawer")
    click("Geri al")
    expect(canvas.locator(".drawer")).to_have_count(0)
    click("Yinele")
    page.wait_for_function("!saving&&!dirty")
    page.reload()
    trigger=canvas.locator(".modal .read-more").first
    expect(trigger).to_have_attribute("aria-label","Ayrıntıları aç · Torna dersi")
    trigger.click()
    expect(canvas.locator("dialog.reading-panel[open]")).to_be_visible()
    canvas.locator("dialog.reading-panel[open] button").click()
    click("Dışa aktar ↓")
    for action in ("Bu sayfa · HTML indir","Kaynak paketi · ZIP indir","Tüm site · ZIP indir"):
        with page.expect_download() as download:
            click(action)
        if "HTML" in action:
            download.value.save_as(Path(tmp)/"tek.html")
            output.goto(site+"tek.html")
        else:
            with ZipFile(download.value.path()) as archive:
                assert ("js/panels.js" if action.startswith("Kaynak") else "panels.js") in archive.namelist()
                archive.extractall(tmp)
            output.goto(site+"index.html")
        for kind,title in [("modal","Torna dersi"),("drawer","Teslimat ve paketleme")]:
            button=output.locator("."+kind+" .read-more").first
            button.focus()
            output.keyboard.press("Enter")
            dialog=output.get_by_role("dialog",name=title)
            expect(dialog).to_be_visible()
            expect(dialog.get_by_role("button",name="Kapat")).to_be_focused()
            for width in (320,360,390,430,768,1024,1280,1440,1920):
                output.set_viewport_size({"width":width,"height":860})
                assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth+1"),width
                if os.getenv("FORMA_CAPTURE") and width==(390 if kind=="drawer" else 1280):
                    output.screenshot(path="/tmp/"+kind+".png")
            output.keyboard.press("Escape")
            expect(dialog).to_have_count(0)
            expect(button).to_be_focused()
            output.locator("."+kind+" .read-more").last.click()
            output.get_by_role("button",name="Kapat",exact=True).click()
            expect(output.locator("dialog")).to_have_count(0)
    fallback=browser.new_page(java_script_enabled=False)
    fallback.goto(site+"index.html")
    expect(fallback.locator(".modal p:visible,.drawer p:visible")).to_have_count(4)
    assert not errors,errors
    browser.close()
