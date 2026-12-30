"""Sunuculu sayfa ve menü ayarları, geri dönüş ve ekran genişlikleri."""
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
    subprocess.run(["node","-e",export,root,"pages"],check=True)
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
        panel=admin.locator("#sitePages")
        panel.locator(":scope > summary").click()
        panel.get_by_role("combobox",name="Sayfa seç").select_option("atolye.html")
        panel.get_by_label("Kapak başlığı").fill("Karaköy’de buluşalım")
        panel.get_by_label("Kapak açıklaması").fill("Vapur iskelesinden beş dakika yürüyün.")
        desktop=panel.locator("#pageCover")
        mobile=panel.locator("#pageMobile")
        desktop.select_option(index=1)
        mobile.select_option(index=2)
        main_path=desktop.input_value()
        phone_path=mobile.input_value()
        panel.get_by_label("Alternatif metin").fill("Taşçömlek fincan ve tabak")
        panel.get_by_label("Menü adı").fill("Bize ulaşın")
        panel.get_by_label("Sekme ve paylaşım başlığı").fill("Atölyeye yol tarifi")
        panel.get_by_label("Arama ve paylaşım açıklaması").fill("Hafta içi Karaköy’de buluşalım.")
        panel.get_by_label("Menüde göster").uncheck()
        def save():
            panel.get_by_role("button",name="Değişiklikleri yayımla").click()
            expect(panel.get_by_role("status")).to_have_text("Değişiklikler yayımlandı.")
        save()
        shop.goto(url+"/atolye.html")
        expect(shop.locator("#intro h1")).to_have_text("Karaköy’de buluşalım")
        expect(shop.locator("#intro .copy>p")).to_have_text("Vapur iskelesinden beş dakika yürüyün.")
        image=shop.locator("#intro .visual img")
        expect(image).to_have_attribute("alt","Taşçömlek fincan ve tabak")
        expect(shop.locator('meta[property="og:image"]')).to_have_attribute("content","https://example.test/"+main_path)
        def loaded(path):
            expect(image).to_have_js_property("currentSrc",url+"/"+path)
            expect(image).to_have_js_property("complete",True)
            assert image.evaluate("img=>img.naturalWidth")>0
        loaded(phone_path)
        shop.set_viewport_size({"width":1280,"height":920})
        loaded(main_path)
        expect(shop).to_have_title("Atölyeye yol tarifi")
        expect(shop.locator('meta[name="twitter:description"]')).to_have_attribute("content","Hafta içi Karaköy’de buluşalım.")
        expect(shop.locator('nav a[href="atolye.html"]')).to_have_count(0)
        proc.terminate()
        proc.wait(timeout=8)
        subprocess.run(["node","-e",export,root,"pages","Yeni atölye"],check=True)
        proc=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
        url=proc.stdout.readline().strip()
        admin.goto(url+"/panel.html")
        admin.get_by_label("Yönetim anahtarı").fill(key)
        admin.get_by_text("Giriş yap",exact=True).click()
        panel.locator(":scope > summary").click()
        panel.get_by_role("combobox",name="Sayfa seç").select_option("atolye.html")
        expect(panel.get_by_label("Menü adı")).to_have_value("Bize ulaşın")
        expect(desktop).to_have_value(main_path)
        expect(mobile).to_have_value(phone_path)
        panel.get_by_label("Menüde göster").check()
        save()
        shop.goto(url+"/")
        expect(shop.locator('nav a[href="atolye.html"]')).to_have_text("Bize ulaşın")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            for tab in (admin,shop):
                tab.set_viewport_size({"width":width,"height":950})
                assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            if width==1024 and os.getenv("FORMA_CAPTURE"):
                panel.screenshot(path="/tmp/sayfa-ayarlari.png")
        admin.once("dialog",lambda d:d.accept())
        panel.get_by_role("button",name="Paket ayarlarına dön").click()
        expect(panel.get_by_role("status")).to_have_text("Paket ayarlarına dönüldü.")
        shop.reload()
        expect(shop.locator('nav a[href="atolye.html"]')).to_have_text("Yeni atölye")
        panel.locator("#newPage summary").click()
        panel.get_by_label("Yeni sayfanın adı").fill("Atölye ziyaretleri")
        panel.get_by_label("Sabit adres").fill("ziyaret")
        panel.get_by_role("button",name="Taslak oluştur").click()
        expect(panel.get_by_role("status")).to_contain_text("Taslak oluşturuldu")
        address=url+"/sayfa.ziyaret.html"
        assert shop.request.get(address).status==404
        panel.get_by_label("Kapak başlığı").fill("Atölyemizi ziyaret edin")
        panel.get_by_label("Kapak açıklaması").fill("Karaköy’de bir cumartesi.")
        panel.get_by_label("Sayfa içeriği").fill("Her cumartesi 11.00’de kapılarımızı açıyoruz.\n\nVapur iskelesinden beş dakika yürüyün.")
        panel.locator("#pageCover").select_option(index=1)
        panel.locator("#pageAlt").fill("Atölyenin seramik koleksiyonu")
        panel.get_by_role("button",name="Taslağı kaydet").click()
        expect(panel.get_by_role("status")).to_contain_text("Taslak kaydedildi")
        assert shop.request.get(address).status==404
        clock=panel.locator("#pageTime")
        stamp=admin.evaluate("()=>{const d=new Date(Date.now()+86400000);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}")
        await_time=panel.get_by_role("button",name="Yayını zamanla")
        await_time.click()
        expect(panel.get_by_role("status")).to_contain_text("tarihini")
        clock.fill(stamp)
        await_time.click()
        expect(panel.get_by_role("status")).to_contain_text("Planlanan yayın")
        expect(clock).to_have_value(stamp)
        assert shop.request.get(address).status==404
        assert 'sayfa.ziyaret.html' not in shop.request.get(url+'/').text()
        if os.getenv('FORMA_CAPTURE'):
            panel.locator('#pageSchedule').screenshot(path='/tmp/page-time.png')
        panel.get_by_role("button",name="Zamanlamayı iptal et ve taslağı kaydet").click()
        expect(panel.get_by_role("status")).to_contain_text("Taslak kaydedildi")
        expect(clock).to_have_value('')
        publish_button=panel.get_by_role("button",name="Değişiklikleri yayımla")
        publish_button.click()
        expect(panel.get_by_role("status")).to_have_text("Değişiklikler yayımlandı.")
        shop.goto(address)
        expect(shop.locator("h1")).to_have_text("Atölyemizi ziyaret edin")
        expect(shop.locator(".page-text p")).to_have_count(2)
        expect(shop.locator("nav [aria-current=page]")).to_have_text("Atölye ziyaretleri")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            shop.set_viewport_size({"width":width,"height":900})
            assert shop.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
            if width in (390,1280) and os.getenv("FORMA_CAPTURE"):
                shop.screenshot(path=f"/tmp/yeni-sayfa-{width}.png",animations="disabled")
        admin.once("dialog",lambda d:d.accept())
        panel.get_by_role("button",name="Yayından kaldır").click()
        expect(panel.get_by_role("status")).to_contain_text("Sayfa yayında değil")
        assert shop.request.get(address).status==404
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
