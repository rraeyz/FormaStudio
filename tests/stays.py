"""Standalone stay inquiries generate drafts only."""
import os
from urllib.parse import unquote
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
        ("Avlu · Taş evler","journal",["features","faq"]),
        ("Kıyı · Konuk evi","canvas",["story","articles"]),
        ("Kuzey · Gözlem kampı","cinema",["schedule","features"])
    ]):
        page.goto(origin+"FormaStudio.html")
        click("+ Yeni site oluştur")
        click(label)
        expect(page.frame_locator("#preview").locator("body."+layout)).to_have_count(1)
        click("Dışa aktar ↓")
        with page.expect_download() as download:
            click("Bu sayfa · HTML indir")
        name=f"stay-{i}.html"
        download.value.save_as(Path(tmp)/name)
        output.goto(site+name)
        modules=output.locator("main .module")
        assert modules.evaluate_all("nodes=>nodes.map(n=>n.classList[1])")==sections
        form=output.locator("form.stay")
        arrival=form.get_by_label("Giriş tarihi")
        departure=form.get_by_label("Çıkış tarihi")
        guests=form.get_by_label("Konuk sayısı")
        draft=form.get_by_role("button",name="Talebi hazırla")
        link=form.locator("a")
        arrival.fill("2096-02-28")
        departure.fill("2096-02-28")
        draft.click()
        assert not departure.evaluate("el=>el.validity.valid")
        expect(link).to_be_hidden()
        departure.fill("2096-03-01")
        guests.fill("3")
        draft.click()
        expect(link).to_be_visible()
        href=unquote(link.get_attribute("href"))
        assert href.startswith("mailto:") and "2 gece, 3 konuk" in href,href
        if os.getenv("FORMA_CAPTURE") and i==0:
            output.set_viewport_size({"width":390,"height":920})
            form.evaluate("node=>node.scrollIntoView({block:'center',behavior:'instant'})")
            output.screenshot(path="/tmp/stay-request.png",animations="disabled")
        guests.fill("1")
        expect(link).to_be_hidden()
        assert link.get_attribute("href") is None
        output.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        for width in [320,360,390,430,680,681,768,1024,1280,1440,1920]:
            output.set_viewport_size({"width":width,"height":920})
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),(label,width)
            if os.getenv("FORMA_CAPTURE") and width in (390,1440):
                output.screenshot(path=f"/tmp/stay-{layout}-{width}.png",animations="disabled")
        page.wait_for_function("!dirty && !saving")
    assert not errors,errors
    browser.close()
