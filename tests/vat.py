"""Farklı ürün KDV oranları ve sipariş dökümü."""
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
        admin.locator("#vatSettings > summary").click()
        admin.locator("#goodsRate").fill("20")
        admin.locator("#shippingRate").fill("10")
        admin.locator("#vatExceptions summary").click()
        admin.locator("#vatSearch").fill("urun0")
        expect(admin.locator("#vatProducts input:visible")).to_have_count(1)
        admin.locator("#vatProducts input:visible").fill("10")
        admin.locator("#vatSearch").fill("urun1")
        admin.locator("#vatProducts input:visible").fill("0")
        admin.locator("#vatForm button").click()
        expect(admin.locator("#vatStatus")).to_contain_text("2 özel oran")
        shop.goto(url)
        for i in range(3):
            shop.locator('[data-buy="urun'+str(i)+'"]').click()
        total=shop.locator("#total")
        for rate in (0,10,20):
            expect(total).to_contain_text("Dahil ürün KDV’si (%"+str(rate)+")")
        expect(total).to_contain_text("59,09")
        for width in (320,390,768,1440):
            for tab in (admin,shop):
                tab.set_viewport_size({"width":width,"height":900})
                assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(tab.url,width)
        if os.getenv("FORMA_CAPTURE"):
            admin.set_viewport_size({"width":390,"height":920})
            admin.locator("#vatSettings").screenshot(path="/tmp/urun-kdv.png")
        form=shop.locator('form[data-kind="orders"]')
        form.locator('[name=name]').fill("Alıcı")
        form.locator('[name=email]').fill("alici@example.test")
        shop.locator("#place").click()
        expect(form.locator("output")).to_contain_text("Talep alındı")
        admin.locator("#vatProducts input").first.fill("")
        admin.locator("#vatForm button").click()
        expect(admin.locator("#vatStatus")).to_contain_text("1 özel oran")
        records=admin.locator("#records")
        for rate in (0,10,20):
            expect(records).to_contain_text("Dahil ürün KDV’si (%"+str(rate)+")")
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
