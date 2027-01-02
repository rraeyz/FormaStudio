"""Tek kartta SKU seçimi, filtreler ve bağımsız stok ile sipariş."""
import os
import subprocess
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
    output.add_init_script("Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined})")
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Torna · Mağaza")
    page.evaluate("()=>change(p=>{p.orders=true;p.effects.search=true;p.effects.categories=true})")
    click("Bölümler")
    click("Atölyeden seçkiler")
    tiles=page.locator("#panel .tile")
    def fill(n,label,value):
        tiles.nth(n).get_by_label(label,exact=True).fill(value)
    fill(0,"Renk","Kum")
    fill(0,"Kalıcı ürün kodu (SKU)","kupa-1")
    fill(0,"İlk stok · boş ise sınırsız","3")
    tiles.first.get_by_role("button",name="Renk ve bedenleri çoğalt").click()
    modal=page.locator("#dialog")
    modal.get_by_label("Renkler",exact=True).fill("Kum, Deniz mavisi")
    modal.get_by_label("Beden veya boyutlar").fill("S,M")
    modal.get_by_label("Seçenek başına ilk stok").fill("5")
    expect(modal.locator("li")).to_have_count(4)
    click("Taslakları ekle")
    expect(tiles.nth(4).get_by_label("Görünürlük")).to_have_value("hidden")
    expect(tiles.nth(4).get_by_label("Kalıcı ürün kodu (SKU)")).to_have_value("kupa-1-V4")
    expect(tiles.nth(4).get_by_label("İlk stok · boş ise sınırsız")).to_have_value("5")
    click("Geri al")
    expect(tiles.first.get_by_label("Varyant grubu")).to_have_value("")
    tiles.first.get_by_role("button",name="Varyant kopyası ekle").click()
    expect(tiles.nth(1).get_by_label("Varyant grubu")).to_have_value("kupa-1")
    expect(tiles.nth(1).get_by_label("Görünürlük")).to_have_value("hidden")
    fill(1,"Renk","Deniz mavisi")
    fill(1,"Kalıcı ürün kodu (SKU)","kupa-2")
    fill(1,"İlk stok · boş ise sınırsız","1")
    fill(1,"Fiyat","810 ₺")
    tiles.nth(1).get_by_label("Görünürlük").select_option("visible")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    expect(page.frame_locator("#preview").locator(".variant-picker select")).to_have_count(1)
    click("Bölümler")
    click("Katmanları aç")
    second=page.evaluate("sheet().blocks[1].rows[1].layerId")
    page.locator(f'.layer-row input[data-layer="{second}"]').check()
    expect(page.frame_locator("#preview").locator("[data-selected]:visible")).to_have_attribute("data-product-key","kupa-2")
    click("Dışa aktar ↓")
    picker=output.locator(".variant-picker select")
    chosen=output.locator("[data-variant]:visible")
    root=Path(tmp)
    for action in ["Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir","Sunuculu site · ZIP indir"]:
        with page.expect_download() as download:
            click(action)
        if "HTML" in action:
            download.value.save_as(root/"tek.html")
            output.goto(site+"tek.html")
        else:
            with ZipFile(download.value.path()) as archive:
                archive.extractall(root)
            if action.startswith("Sunuculu"):
                break
            output.goto(site+"index.html")
        expect(chosen).to_have_count(1)
        expect(chosen).to_have_attribute("data-product-key","kupa-1")
        expect(picker.locator("option")).to_have_count(2)
        picker.select_option(index=1)
        expect(chosen).to_have_attribute("data-product-key","kupa-2")
        expect(picker).to_be_focused()
        expect(chosen.locator("strong")).to_have_text("810 ₺")
        chosen.get_by_role("button",name="Hızlı bak").click()
        expect(output.get_by_role("dialog")).to_contain_text("Deniz mavisi")
        output.get_by_role("button",name="Ürün bağlantısını kopyala").click()
        shared=output.get_by_label("Ürün bağlantısı",exact=True).input_value()
        assert shared==output.url+"#urun-kupa-2"
        if "HTML" in action:
            output.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.copied=t}})""")
            output.get_by_role("button",name="Ürün bağlantısını kopyala").click()
            expect(output.get_by_role("dialog")).to_contain_text("Bağlantı kopyalandı.")
            assert output.evaluate("window.copied")==shared
        output.keyboard.press("Escape")
        search=output.get_by_role("searchbox")
        search.fill("kupa-1")
        expect(chosen).to_have_attribute("data-product-key","kupa-1")
        search.fill("")
        output.get_by_role("combobox",name="Renk",exact=True).select_option("Deniz mavisi")
        expect(chosen).to_have_attribute("data-product-key","kupa-2")
        for width in (320,390,768,1440):
            output.set_viewport_size({"width":width,"height":850})
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    env=dict(os.environ,PORT="0",PUBLIC_ORIGIN="",BIND_HOST="127.0.0.1",FORMA_DB=str(root/"test.sqlite"))
    proc=subprocess.Popen(["node","server.mjs"],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
    try:
        url=proc.stdout.readline().strip()
        output.set_viewport_size({"width":390,"height":900})
        output.goto(url+"?kaynak=deneme#urun-kupa-2")
        if os.getenv("FORMA_CAPTURE"):
            output.get_by_role("dialog").wait_for()
            output.screenshot(path="/tmp/urun-link.png")
        expect(output.get_by_role("dialog")).to_contain_text("Deniz mavisi")
        output.get_by_role("button",name="Ürün bağlantısını kopyala").click()
        link=output.get_by_label("Ürün bağlantısı",exact=True).input_value()
        assert link.split("#")[0].rstrip("/")==url.rstrip("/") and link.endswith("#urun-kupa-2")
        output.keyboard.press("Escape")
        expect(chosen).to_have_attribute("data-product-key","kupa-2")
        output.wait_for_function("!location.hash")
        buy=chosen.locator("[data-buy]")
        expect(buy).to_contain_text("1 adet")
        if os.getenv("FORMA_CAPTURE"):
            chosen.screenshot(path="/tmp/urun-varyanti.png")
        chosen.get_by_role("button",name="Hızlı bak").click()
        add=output.get_by_role("dialog").get_by_role("button",name="Sepete ekle · 1 adet")
        expect(add).to_be_enabled()
        add.click()
        expect(output.get_by_role("dialog")).not_to_be_visible()
        expect(buy).to_be_disabled()
        expect(output.locator("#basket")).to_contain_text("Deniz mavisi")
        picker.select_option(index=0)
        expect(buy).to_be_enabled()
        form=output.locator('form[data-kind="orders"]')
        form.locator('[name="name"]').fill("Deneme")
        form.locator('[name="email"]').fill("deneme@example.test")
        with output.expect_response(url+"/api/requests") as result:
            output.locator("#place").click()
        assert result.value.status==201
        picker.select_option(index=1)
        expect(buy).to_have_text("Tükendi")
        chosen.get_by_role("button",name="Hızlı bak").click()
        expect(output.get_by_role("dialog").get_by_role("button",name="Tükendi")).to_be_disabled()
        output.keyboard.press("Escape")
        stock={r["id"]:r["units"] for r in output.request.get(url+"/api/catalog").json()}
        assert stock["kupa-1"]==3 and stock["kupa-2"]==0
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
