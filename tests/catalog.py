"""Check all catalog exports independently of the editor."""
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

    groups=[
        ("E-ticaret vitrini","shelf journal canvas"),
        ("Mimarlık","journal catalog cinema"),
        ("Emlak","catalog wide grid"),
        ("Kreatif ajans","poster cinema journal"),
        ("SaaS & girişim","wide grid studio"),
        ("Portföy & kişisel","canvas poster journal"),
        ("Etkinlik & organizasyon","cinema poster journal"),
        ("Dergi & blog","journal wide table"),
        ("Kurumsal","grid catalog canvas"),
        ("Eğitim","studio grid catalog"),
        ("Kuaför & bakım","journal poster canvas"),
        ("Spor & fitness","poster journal wide"),
        ("Bilim & kulüp","cinema catalog grid"),
        ("Sanat & sergi","studio shelf cinema"),
        ("Hukuk bürosu","catalog journal grid"),
        ("Otomotiv","grid cinema journal"),
        ("İnşaat","wide journal catalog"),
        ("Turizm & seyahat","cinema canvas table"),
        ("Dernek & topluluk","grid journal wide"),
        ("Oyun stüdyosu","poster cinema catalog")
    ]
    for group,(sector,layouts) in enumerate(groups):
        if os.getenv("FORMA_CATALOG_SECTOR") and sector!=os.environ["FORMA_CATALOG_SECTOR"]:
            continue
        for i,layout in enumerate(layouts.split()):
            page.goto(origin+"FormaStudio.html")
            click("+ Yeni site oluştur")
            page.get_by_label("Şablon ara").fill(sector)
            cards=page.locator(".starter-library button:visible")
            expect(cards).to_have_count(3)
            image=cards.nth(i).locator("img")
            image.scroll_into_view_if_needed()
            image.evaluate("img=>img.decode()")
            assert image.evaluate("img=>img.naturalWidth>0"),sector
            label=cards.nth(i).inner_text()
            print(label,flush=True)
            cards.nth(i).click()
            expect(page.frame_locator("#preview").locator("body."+layout)).to_have_count(1)
            click("Dışa aktar ↓")
            with page.expect_download() as download:
                click("Bu sayfa · HTML indir")
            name=f"catalog-{group}-{i}"
            download.value.save_as(Path(tmp)/(name+".html"))
            output.goto(site+name+".html")
            expect(output.locator("body."+layout)).to_have_count(1)
            expect(output.locator("main .module")).to_have_count(2)
            expect(output.locator("[data-product-key]")).to_have_count(3-i if group==0 else 0)
            if sector=="Emlak" and i in (0,2):
                listing=output.locator("#part-1")
                field,value,title=("Oda düzeni","3+1","Moda") if i==0 else ("Kapasite (kişi)","18","Kordon")
                listing.get_by_label(field+" filtresi").select_option(label=value)
                visible=listing.locator("article:visible")
                expect(visible).to_have_count(1)
                expect(visible.locator("h3")).to_have_text(title)
                visible.locator("details.record-more summary").click()
                expect(visible.locator("details.record-more p").first).to_be_visible()
                visible.locator("details.record-more summary").click()
                listing.get_by_role("button",name="Temizle").click()
                expect(visible).to_have_count(2)
            for width in [320,360,390,430,680,681,768,1024,1280,1440,1920]:
                output.set_viewport_size({"width":width,"height":920})
                assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),(label,width)
                if os.getenv("FORMA_CAPTURE") and width in (390,1440) and (group<6 or i==0):
                    output.screenshot(path=f"/tmp/{name}-{width}.png",animations="disabled")
                    if sector=="Emlak" and i in (0,2):
                        listing.screenshot(path=f"/tmp/{name}-list-{width}.png",animations="disabled")
                        output.evaluate("scrollTo(0,0)")
            page.wait_for_function("!dirty && !saving")
    assert not errors,errors
    browser.close()
