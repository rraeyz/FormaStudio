"""Panelde kod yönetimi ve sunucu fiyatıyla sepet doğrulaması."""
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
        admin.locator("#coupons summary").click()
        def create(code):
            admin.locator("#couponCode").fill(code)
            admin.locator("#couponPercent").fill("15")
            admin.get_by_role("button",name="Kod oluştur").click()
            expect(admin.locator("#couponList")).to_contain_text(code.upper())
        create("yaz15")
        admin.locator("#shippingSettings summary").click()
        def shipping(fee):
            admin.locator("#shippingFee").fill(fee)
            admin.locator("#shippingThreshold").fill("1300")
            admin.locator("#shippingForm button").click()
            expect(admin.locator("#shippingStatus")).to_contain_text(fee+" TL")
        shipping("49,90")
        shop.goto(url)
        buy=shop.locator('[data-buy="urun0"]')
        buy.click()
        coupon=shop.locator("#coupon")
        apply=shop.locator("#applyCoupon")
        note=shop.locator("#couponStatus")
        submit=shop.locator("#place")
        coupon.fill("yaz15")
        expect(submit).to_be_disabled()
        apply.click()
        expect(shop.locator("#total")).to_contain_text("%15")
        expect(shop.locator("#total")).to_contain_text("602,40")
        buy.click()
        expect(note).to_contain_text("Sepet değişti")
        expect(shop.locator("#total")).to_contain_text("Ücretsiz")
        expect(submit).to_be_disabled()
        apply.click()
        expect(shop.locator("#total")).to_contain_text("%15")
        apply.click()
        expect(coupon).to_have_value("")
        coupon.fill("yaz15")
        apply.click()
        expect(shop.locator("#total")).to_contain_text("%15")
        admin.once("dialog",lambda dialog:dialog.accept())
        admin.get_by_role("button",name="Kodu kapat").click()
        expect(admin.locator("#couponList")).to_contain_text("Etkin indirim kodu yok")
        form=shop.locator('form[data-kind="orders"]')
        form.locator('[name="name"]').fill("Deneme")
        form.locator('[name="email"]').fill("test@example.test")
        submit.click()
        expect(note).to_contain_text("Kod veya fiyat değişti")
        expect(submit).to_be_disabled()
        create("KIS15")
        coupon.fill("kis15")
        apply.click()
        expect(shop.locator("#total")).to_contain_text("%15")
        expect(form.locator("output")).to_be_empty()
        expect(note).to_contain_text("KIS15 uygulandı")
        for width in (320,390,768,1440):
            shop.set_viewport_size({"width":width,"height":900})
            assert shop.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        shop.set_viewport_size({"width":390,"height":900})
        if os.getenv("FORMA_CAPTURE"):
            form.screenshot(path="/tmp/kargo.png")
        expect(shop.locator("#total")).to_contain_text("1.154,90")
        expect(shop.locator("#total small")).to_contain_text("195,00")
        shipping("39,90")
        submit.click()
        expect(note).to_contain_text("Kargo veya fiyat değişti")
        expect(submit).to_be_disabled()
        apply.click()
        expect(shop.locator("#total")).to_contain_text("1.144,90")
        submit.click()
        expect(form.locator("output")).to_contain_text("Talep alındı")
        admin.reload()
        admin.get_by_label("Yönetim anahtarı").fill(key)
        admin.get_by_text("Giriş yap",exact=True).click()
        expect(admin.locator("#records")).to_contain_text("KIS15")
        expect(admin.locator("#records")).to_contain_text("1.144,90")
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
