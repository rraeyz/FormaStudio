"""İl tarifelerinin panelden sepete ve eski siparişe aktarımı."""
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
        admin.locator("#shippingSettings summary").click()
        admin.locator("#shippingFee").fill("70")
        admin.locator("#shippingProvince").select_option(label="İstanbul")
        admin.get_by_role("button",name="İl ekle").click()
        admin.get_by_label("İl ücreti (TL)").fill("35")
        admin.get_by_label("İl eşiği (TL)").fill("630")
        admin.get_by_role("button",name="Kargoyu kaydet").click()
        expect(admin.locator("#shippingStatus")).to_contain_text("1 il tarifesi")
        admin.locator("#coupons summary").click()
        admin.locator("#couponCode").fill("IL10")
        admin.locator("#couponPercent").fill("10")
        admin.get_by_role("button",name="Kod oluştur").click()
        expect(admin.locator("#couponList")).to_contain_text("IL10")
        shop.goto(url)
        shop.locator('[data-buy="urun0"]').click()
        city=shop.get_by_label("Teslimat ili")
        expect(city).to_be_visible()
        expect(city.locator("option")).to_have_count(82)
        expect(shop.locator("#place")).to_be_disabled()
        city.select_option(label="İstanbul")
        total=shop.locator("#total")
        expect(total).to_contain_text("Ücretsiz")
        shop.locator("#coupon").fill("IL10")
        shop.locator("#applyCoupon").click()
        expect(total).to_contain_text("620,00")
        city.select_option(label="İzmir")
        expect(shop.locator("#place")).to_be_disabled()
        shop.locator("#applyCoupon").click()
        expect(total).to_contain_text("655,00")
        city.select_option(label="İstanbul")
        shop.locator("#applyCoupon").click()
        expect(total).to_contain_text("620,00")
        for width in (320,390,768,1440):
            for tab in (admin,shop):
                tab.set_viewport_size({"width":width,"height":900})
                assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(tab.url,width)
        if os.getenv("FORMA_CAPTURE"):
            admin.set_viewport_size({"width":768,"height":920})
            admin.locator("#shippingSettings").screenshot(path="/tmp/iller.png")
        form=shop.locator('form[data-kind="orders"]')
        form.locator('[name=name]').fill("Alıcı")
        form.locator('[name=email]').fill("alici@example.test")
        shop.locator("#place").click()
        expect(form.locator("output")).to_contain_text("Talep alındı")
        admin.get_by_role("button",name="Kaldır",exact=True).click()
        admin.get_by_role("button",name="Kargoyu kaydet").click()
        expect(admin.locator("#shippingStatus")).not_to_contain_text("1 il tarifesi")
        expect(admin.locator("#records")).to_contain_text("Teslimat ili · İstanbul")
        shop.reload()
        expect(city).to_be_hidden()
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
