"""SKU bazında yönetim paneli ürün açıklamaları."""
import os
import secrets
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright,expect
from runtime import engine
from store_fixture import export

with TemporaryDirectory() as root,sync_playwright() as pw:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    subprocess.run(["node","-e",export,root,"shop","photos"],check=True)
    key=secrets.token_urlsafe(32)
    env=dict(os.environ,PORT="0",FORMA_ADMIN_KEY=key,BIND_HOST="127.0.0.1",
             PUBLIC_ORIGIN="",FORMA_DB=str(Path(root)/"test.sqlite"))
    proc=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
    try:
        url=proc.stdout.readline().strip()
        admin=browser.new_page()
        shop=browser.new_page(viewport={"width":390,"height":900})
        errors=[]
        for page in (admin,shop):
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.set_default_timeout(6000)
        admin.goto(url+"/panel.html")
        admin.get_by_label("Yönetim anahtarı").fill(key)
        admin.get_by_text("Giriş yap",exact=True).click()
        panel=admin.locator("#descriptionPanel")
        panel.locator("summary").click()
        panel.get_by_label("Ürün adı veya koduyla ara").fill("urun0")
        expect(panel.locator("#descriptionSku")).to_have_value("urun0")
        shop.goto(url+"/")
        product=shop.locator('[data-product-key="urun0"]')
        original=product.locator("strong").first.inner_text()
        product.locator("[data-buy]").click()
        desktop=panel.locator("#itemCover")
        mobile=panel.locator("#itemMobile")
        desktop.select_option(index=1)
        mobile.select_option(index=2)
        panel.locator("#itemAlt").fill("Kum rengi kupa")
        panel.locator("#productPrice").fill("735,25")
        panel.get_by_label("Ürün açıklaması").fill("Elde şekillendirilmiş taşçömlek.")
        panel.get_by_label("Teknik özellikler").fill("Çap 8 cm · 320 ml")
        panel.get_by_label("Kullanım ve bakım").fill("Yumuşak süngerle elde yıkayın.")
        panel.get_by_label("Hazırlık ve teslimat").fill("Üç iş gününde kargoya verilir.")
        admin.once("dialog",lambda d:d.accept())
        panel.get_by_role("button",name="Ürün bilgilerini yayımla").click()
        expect(panel.get_by_role("status")).to_have_text("Ürün bilgileri yayımlandı.")
        form=shop.locator('form[data-kind="orders"]')
        form.locator('[name="name"]').fill("Deneme")
        form.locator('[name="email"]').fill("deneme@example.test")
        with shop.expect_response(url+"/api/requests") as result:
            shop.locator("#place").click()
        assert result.value.status==409 and result.value.json()["priceChanged"]
        expect(shop.locator("#basket")).to_contain_text("735,25 ₺")
        expect(product.locator("strong").first).to_have_text("735,25 ₺")
        with shop.expect_response(url+"/api/requests") as result:
            shop.locator("#place").click()
        assert result.value.status==201
        shop.reload()
        expect(product.locator("strong").first).to_have_text("735,25 ₺")
        expect(product.locator("p").first).to_have_text("Elde şekillendirilmiş taşçömlek.")
        image=product.locator("img").first
        expect(image).to_have_attribute("alt","Kum rengi kupa")
        product.locator(".product-info summary").click()
        expect(product.locator(".product-info")).to_contain_text("Çap 8 cm")
        expect(product.locator(".product-info")).to_contain_text("Yumuşak süngerle")
        expect(product.locator(".product-info")).to_contain_text("Üç iş gününde")
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            for page in (shop,admin):
                page.set_viewport_size({"width":width,"height":940})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            source=mobile.input_value() if width<=680 else desktop.input_value()
            expect(image).to_have_js_property("currentSrc",url+"/"+source)
            if width==1024 and os.getenv("FORMA_CAPTURE"):
                panel.screenshot(path="/tmp/urun-metinleri.png")
        panel.get_by_label("Ürün adı veya koduyla ara").fill("urun1")
        expect(panel.get_by_label("Teknik özellikler")).to_have_value("")
        panel.get_by_label("Ürün adı veya koduyla ara").fill("urun0")
        expect(panel.get_by_label("Teknik özellikler")).to_have_value("Çap 8 cm · 320 ml")
        admin.once("dialog",lambda d:d.accept())
        panel.get_by_role("button",name="Ürünün paket değerlerine dön").click()
        expect(panel.get_by_role("status")).to_have_text("Paket değerlerine dönüldü.")
        shop.reload()
        expect(product.locator(".product-info")).to_have_count(0)
        expect(product.locator("img")).to_have_count(0)
        expect(product.locator("strong").first).to_have_text(original)
        panel.locator("#openProduct").click()
        create=panel.locator("#createProduct")
        create.locator("[name=host]").select_option("urun1")
        for field,value in dict(name="Sırlı fincan",id="Kupa-04",price="425,25",units="1",body="Çömlekçi çarkında şekillendirildi.").items():
            create.locator('[name="'+field+'"]').fill(value)
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            admin.set_viewport_size({"width":width,"height":940})
            assert admin.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            if width==1024 and os.getenv("FORMA_CAPTURE"):
                create.screenshot(path="/tmp/yeni-urun.png")
        admin.once("dialog",lambda d:d.accept())
        create.get_by_role("button").click()
        expect(panel.locator("#descriptionSku")).to_have_value("Kupa-04")
        expect(panel.locator("#descriptionStatus")).to_have_text("Yeni ürün yayımlandı.")
        desktop.select_option(index=1)
        panel.locator("#itemAlt").fill("Sırlı fincan")
        panel.get_by_role("button",name="Ürün bilgilerini yayımla").click()
        expect(panel.locator("#descriptionStatus")).to_have_text("Ürün bilgileri yayımlandı.")
        shop.reload()
        new=shop.locator('[data-product-key="Kupa-04"]')
        assert new.evaluate("el=>el.previousElementSibling.dataset.productKey")=="urun1"
        expect(new.locator("h3")).to_have_text("Sırlı fincan")
        expect(new.locator("img")).to_have_attribute("alt","Sırlı fincan")
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            shop.set_viewport_size({"width":width,"height":940})
            assert shop.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            if width==1280 and os.getenv("FORMA_CAPTURE"):
                new.locator("xpath=..").screenshot(path="/tmp/yeni-urun-vitrin.png")
        new.locator("[data-buy]").click()
        shop.reload()
        expect(shop.locator("#basket")).to_contain_text("Sırlı fincan")
        expect(shop.locator("#basket")).to_contain_text("425,25 ₺")
        admin.once("dialog",lambda d:d.accept())
        panel.locator("#archiveProduct").click()
        expect(panel.locator("#descriptionStatus")).to_contain_text("Ürün arşivlendi")
        expect(panel.locator("#descriptionForm")).to_be_hidden()
        form.locator('[name="name"]').fill("Deneme")
        form.locator('[name="email"]').fill("deneme@example.test")
        with shop.expect_response(url+"/api/requests") as result:
            shop.locator("#place").click()
        assert result.value.status==409
        expect(shop.locator("#basket")).to_contain_text("Satıştan kaldırıldı")
        shop.locator("#basket").get_by_role("button",name="Sırlı fincan · 425,25 ₺ azalt").click()
        expect(shop.locator("#basket")).to_contain_text("Sepet boş")
        shop.reload()
        expect(new).to_have_count(0)
        panel.locator("#descriptionSku").select_option("Kupa-04")
        expect(panel.locator("#archiveProduct")).to_have_text("Ürünü yeniden yayımla")
        admin.once("dialog",lambda d:d.accept())
        panel.locator("#archiveProduct").click()
        expect(panel.locator("#descriptionStatus")).to_have_text("Ürün yeniden yayımlandı.")
        shop.reload()
        expect(new.locator("img")).to_have_attribute("alt","Sırlı fincan")
        new.locator("[data-buy]").click()
        form.locator('[name="name"]').fill("Deneme")
        form.locator('[name="email"]').fill("deneme@example.test")
        with shop.expect_response(url+"/api/requests") as result:
            shop.locator("#place").click()
        assert result.value.status==201
        shop.reload()
        expect(new.locator("[data-buy]")).to_be_disabled()
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
