"""İlgili ürün seçimi, kalıcı kodlar, filtreler ve varyantlara erişim."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":900})
    output=browser.new_page(viewport={"width":390,"height":840})
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Torna · Mağaza")
    page.evaluate("""()=>change(p=>{
      Object.assign(p.effects,{search:true,categories:true,favorites:true});
      const rows=p.pages[0].blocks[1].rows;
      rows.forEach((r,i)=>Object.assign(r,{sku:'item'+i,category:i?'Çömlek':'Aksesuar'}));
      rows[0].title='Kum kupası';
      Object.assign(rows[1],{variantGroup:'Kase',shade:'Bakır'});
      Object.assign(rows[2],{variantGroup:'Kase',shade:'Mavi'});
    })""")
    click("Bölümler")
    click("Atölyeden seçkiler")
    page.locator("#panel summary").filter(has_text="İlgili ürünler").first.click()
    page.locator("#panel").get_by_label("item2").first.check()
    page.wait_for_function("!dirty && !saving")
    page.reload()
    page.wait_for_function("typeof current==='function' && current()?.pages")
    page.evaluate("()=>change(p=>p.pages[0].blocks[1].rows.push(p.pages[0].blocks[1].rows.shift()))")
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
        expect(output.locator('[data-product-key="item2"]')).to_be_hidden()
        search=output.get_by_role("searchbox",name="Ürün ara")
        search.fill("kupası")
        output.get_by_role("button",name="Aksesuar",exact=True).click()
        target=output.locator('[data-product-key="item2"]')
        expect(target).to_be_hidden()
        output.locator(".related-products summary").click()
        link=output.locator(".related-products a")
        expect(link).to_contain_text("Mavi")
        if os.environ.get("FORMA_CAPTURE"):
            link.scroll_into_view_if_needed()
            output.locator('[data-product-key="item0"]').screenshot(path="/tmp/ilgili-urunler.png")
        link.press("Enter")
        expect(target).to_be_visible()
        expect(target).to_be_focused()
        expect(search).to_have_value("")
        expect(target.locator(".variant-picker select option:checked")).to_contain_text("Mavi")
        expect(output.get_by_role("button",name="Tümü",exact=True)).to_have_attribute("aria-pressed","true")
        search.fill("kupası")
        link.click()
        expect(target).to_be_visible()
        assert output.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    browser.close()
