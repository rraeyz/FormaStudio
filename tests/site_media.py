"""Panel görsel yüklemesi, kalıcılık, kapak kullanımı ve silme."""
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
        library=admin.locator("#mediaPanel")
        library.locator("summary").click()
        def upload():
            library.get_by_label("Görsel adı").fill("Karaköy fincan")
            library.locator("#mediaFile").set_input_files(next((Path(root)/"public/assets").glob("*.webp")))
            library.get_by_role("button",name="Görseli yükle").click()
        upload()
        expect(library.get_by_role("status")).to_contain_text("Görsel yüklendi")
        img=library.locator("li img")
        path=img.get_attribute("src")
        assert path.startswith("/media/") and path.endswith(".png")
        img.scroll_into_view_if_needed()
        expect(img).to_have_js_property("complete",True)
        assert img.evaluate("img=>img.naturalWidth")>0
        if os.getenv("FORMA_CAPTURE"):
            library.screenshot(path="/tmp/site-medya.png")
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            admin.set_viewport_size({"width":width,"height":900})
            assert admin.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        library.get_by_label("Yüklemelerde ara").fill("kahve")
        expect(img).to_have_count(0)
        library.get_by_label("Yüklemelerde ara").fill("FİNCAN")
        expect(img).to_have_count(1)
        upload()
        expect(library.get_by_role("status")).to_contain_text("zaten")
        panel=admin.locator("#sitePages")
        panel.locator(":scope > summary").click()
        panel.locator("#pageCover").select_option(path[1:])
        panel.locator("#pageMobile").select_option("")
        panel.get_by_role("button",name="Değişiklikleri yayımla").click()
        expect(panel.get_by_role("status")).to_have_text("Değişiklikler yayımlandı.")
        def remove():
            admin.once("dialog",lambda d:d.accept())
            library.get_by_role("button",name="Karaköy fincan görselini sil").click()
        remove()
        expect(library.get_by_role("status")).to_contain_text("kapağını değiştir")
        proc.terminate()
        proc.wait(timeout=8)
        proc=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
        url=proc.stdout.readline().strip()
        shop.goto(url+"/")
        cover=shop.locator("#intro .visual img")
        expect(cover).to_have_js_property("currentSrc",url+path)
        assert cover.evaluate("img=>img.naturalWidth")>0
        admin.goto(url+"/panel.html")
        admin.get_by_label("Yönetim anahtarı").fill(key)
        admin.get_by_text("Giriş yap",exact=True).click()
        panel.locator(":scope > summary").click()
        admin.once("dialog",lambda d:d.accept())
        panel.get_by_role("button",name="Paket ayarlarına dön").click()
        expect(panel.get_by_role("status")).to_have_text("Paket ayarlarına dönüldü.")
        library.locator("summary").click()
        remove()
        expect(library.get_by_role("status")).to_have_text("Görsel silindi.")
        assert admin.request.get(url+path).status==404
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
