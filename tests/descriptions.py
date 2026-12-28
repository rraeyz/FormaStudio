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
    subprocess.run(["node","-e",export,root,"shop"],check=True)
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
        panel.get_by_label("Ürün adı veya koduyla ara").fill("urun1")
        expect(panel.locator("#descriptionSku")).to_have_value("urun1")
        panel.get_by_label("Ürün açıklaması").fill("Elde şekillendirilmiş porselen.")
        panel.get_by_label("Teknik özellikler").fill("Çap 24 cm · 420 g")
        panel.get_by_label("Kullanım ve bakım").fill("Yumuşak süngerle elde yıkayın.")
        panel.get_by_label("Hazırlık ve teslimat").fill("Üç iş gününde kargoya verilir.")
        panel.get_by_role("button",name="Ürün metinlerini yayımla").click()
        expect(panel.get_by_role("status")).to_have_text("Ürün metinleri yayımlandı.")
        shop.goto(url+"/")
        product=shop.locator('[data-product-key="urun1"]')
        expect(product.locator("p").first).to_have_text("Elde şekillendirilmiş porselen.")
        product.locator(".product-info summary").click()
        expect(product.locator(".product-info")).to_contain_text("Çap 24 cm")
        expect(product.locator(".product-info")).to_contain_text("Yumuşak süngerle")
        expect(product.locator(".product-info")).to_contain_text("Üç iş gününde")
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            for page in (shop,admin):
                page.set_viewport_size({"width":width,"height":940})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            if width==1024 and os.getenv("FORMA_CAPTURE"):
                panel.screenshot(path="/tmp/urun-metinleri.png")
        panel.get_by_label("Ürün adı veya koduyla ara").fill("urun0")
        expect(panel.get_by_label("Teknik özellikler")).to_have_value("")
        panel.get_by_label("Ürün adı veya koduyla ara").fill("urun1")
        expect(panel.get_by_label("Teknik özellikler")).to_have_value("Çap 24 cm · 420 g")
        admin.once("dialog",lambda d:d.accept())
        panel.get_by_role("button",name="Ürünün paket metinlerine dön").click()
        expect(panel.get_by_role("status")).to_have_text("Paket metinlerine dönüldü.")
        shop.reload()
        expect(product.locator(".product-info")).to_have_count(0)
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
