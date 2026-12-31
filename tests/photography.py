"""Download three photography sites and exercise their galleries outside Studio."""
import os
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    page.set_default_timeout(6500)
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.on("pageerror",lambda err:errors.append(str(err)))
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()

    for i,(label,layout,sections) in enumerate([
        ("Gece günlüğü","negative",["articles","portfolio"]),
        ("Ürün kataloğu","still",["portfolio","faq"]),
        ("Yemek hikâyesi","kitchen",["portfolio","story"])
    ]):
        page.goto(origin+"FormaStudio.html")
        click("+ Yeni site oluştur")
        click(label)
        expect(page.frame_locator("#preview").locator("body."+layout)).to_have_count(1)
        click("Dışa aktar ↓")
        with page.expect_download() as download:
            click("Bu sayfa · HTML indir")
        name=f"photo-{i}.html"
        download.value.save_as(Path(tmp)/name)
        output.goto(site+name)
        output.evaluate("document.fonts.ready")
        assert output.evaluate("Array.from(document.fonts).some(f=>f.status==='loaded')")
        modules=output.locator("main .module")
        assert modules.evaluate_all("nodes=>nodes.map(n=>n.classList[1])")==sections
        trigger=output.locator(".photo-open").first
        trigger.focus()
        output.keyboard.press("Enter")
        viewer=output.locator("dialog.photo-viewer")
        expect(viewer).to_be_visible()
        expect(viewer.locator("p")).to_contain_text("1 /")
        output.keyboard.press("ArrowRight")
        expect(viewer.locator("p")).to_contain_text("2 /")
        output.keyboard.press("Escape")
        expect(viewer).not_to_be_visible()
        expect(trigger).to_be_focused()
        output.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        for width in [320,360,390,430,680,681,768,1024,1280,1440,1920]:
            output.set_viewport_size({"width":width,"height":920})
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),(label,width)
            if os.getenv("FORMA_CAPTURE") and width in (390,1440):
                output.screenshot(path=f"/tmp/{layout}-{width}.png",animations="disabled")
        page.wait_for_function("!dirty && !saving")
    assert not errors,errors
    browser.close()
