"""Taşınabilir editörden gece bazlı oda talebi, takip ve iptal."""
import os
import secrets
import subprocess
import tempfile
from datetime import date, timedelta
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as root, sync_playwright() as pw, site_root() as origin:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    editor = browser.new_page(viewport={"width":1440,"height":950})
    visitor = browser.new_page(locale="tr-TR")
    errors = []
    for tab in (editor, visitor):
        tab.set_default_timeout(8500)
        tab.on("pageerror",lambda error:errors.append(str(error)))
    def click(name):
        editor.get_by_role("button",name=name,exact=True).click()
    editor.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Avlu · Taş evler")
    if not editor.get_by_label("Oda rezervasyonu").is_visible():
        click("Site")
    editor.get_by_label("Oda rezervasyonu").select_option("yes")
    editor.get_by_label("Aynı tip oda sayısı").select_option("1")
    editor.get_by_label("Oda başına en fazla konuk").select_option("3")
    click("+ Oda tipi ekle")
    name=editor.get_by_label("Oda tipi adı")
    name.fill("Avlu süiti")
    name.press("Tab")
    editor.get_by_label("Konuk sınırı").select_option("4")
    expect(name).to_have_value("Avlu süiti")
    click("Dışa aktar ↓")
    with editor.expect_download() as download:
        click("Sunuculu site · ZIP indir")
    with ZipFile(download.value.path()) as archive:
        archive.extractall(root)
    key=secrets.token_urlsafe(32)
    env=dict(os.environ,PORT="0",BIND_HOST="127.0.0.1",PUBLIC_ORIGIN="",FORMA_DB=str(Path(root)/"test.sqlite"),FORMA_ADMIN_KEY=key)
    server=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
    try:
        url=server.stdout.readline().strip()
        visitor.goto(url)
        form=visitor.locator('form[data-kind="lodging"]')
        expect(visitor.locator("form.stay")).to_have_count(0)
        first,last=[(date.today()+timedelta(days=n)).isoformat() for n in (4,7)]
        def dates():
            form.get_by_label("Oda tipi").select_option(index=1)
            expect(form.get_by_label("Konuk sayısı")).to_have_attribute("max","4")
            form.get_by_label("Giriş tarihi").fill(first)
            form.get_by_label("Çıkış tarihi").fill(last)
            form.get_by_label("Konuk sayısı").fill("3")
            form.locator("#checkRooms").click()
        dates()
        expect(form.locator("#roomResult")).to_contain_text("3 gece boyunca 1 oda müsait")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            visitor.set_viewport_size({"width":width,"height":950})
            assert visitor.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1024):
                form.screenshot(path=f"/tmp/oda-{width}.png")
        email="test@example.test"
        form.get_by_label("Ad soyad").fill("Örnek Konuk")
        form.get_by_label("E-posta").fill(email)
        with visitor.expect_response(lambda r:r.url.endswith("/api/requests")) as response:
            form.get_by_text("Oda talep et").click()
        assert response.value.status==201
        ref=response.value.json()["ref"]
        expect(form.locator("output")).to_contain_text(ref)
        dates()
        expect(form.locator("#roomResult")).to_contain_text("boş oda yok")
        form.get_by_label("Oda tipi").select_option(index=0)
        form.locator("#checkRooms").click()
        expect(form.locator("#roomResult")).to_contain_text("1 oda müsait")
        editor.goto(url+"/panel.html")
        editor.get_by_label("Yönetim anahtarı").fill(key)
        editor.get_by_text("Giriş yap",exact=True).click()
        editor.locator("#filter").select_option("lodging")
        expect(editor.locator("#records")).to_contain_text(first+" → "+last+" · 3 konuk")
        expect(editor.locator("#records")).to_contain_text("Avlu süiti")
        editor.on("dialog",lambda d:d.accept())
        click("Onayla")
        expect(editor.locator("#records")).to_contain_text("Onaylandı")
        visitor.locator(".lookup summary").click()
        lookup=visitor.locator(".lookup")
        lookup.get_by_label("Takip kodu").fill(ref)
        lookup.get_by_label("E-posta").fill(email)
        lookup.get_by_text("Durumu sorgula").click()
        expect(lookup.locator("output")).to_contain_text(first+" → "+last)
        expect(lookup.locator("output")).to_contain_text("Onaylandı")
        expect(lookup.locator("output")).to_contain_text("Avlu süiti")
        click("İptal et")
        expect(editor.locator("#records")).to_contain_text("İptal")
        dates()
        expect(form.locator("#roomResult")).to_contain_text("1 oda müsait")
        care=editor.locator("#roomCare")
        care.locator("summary").click()
        care.get_by_label("Oda tipi").select_option(label="Avlu süiti")
        care.get_by_label("Bakım gecesi").fill(first)
        units=care.get_by_label("Kapalı oda sayısı")
        units.fill("1")
        click("Bakımı kaydet")
        expect(care.get_by_role("status")).to_have_text("Bakım kaydedildi.")
        dates()
        expect(form.locator("#roomResult")).to_contain_text("boş oda yok")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            editor.set_viewport_size({"width":width,"height":920})
            assert editor.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1024):
                care.screenshot(path=f"/tmp/bakim-{width}.png")
        care.get_by_role("button",name="oda kapalı").click()
        expect(units).to_have_value("1")
        units.fill("0")
        click("Bakımı kaydet")
        expect(care.get_by_role("status")).to_have_text("Bakım kaldırıldı.")
        dates()
        expect(form.locator("#roomResult")).to_contain_text("1 oda müsait")
        assert not errors,errors
    finally:
        server.terminate()
        server.wait(timeout=8)
        browser.close()
