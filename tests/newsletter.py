"""Bülten talebi, statik taslak ve sunuculu mesaj kutusu."""
import os
import secrets
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from urllib.parse import parse_qs,urlparse
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":960})
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    page.evaluate("""()=>change(p=>{p.inbox=true;p.contact='editor@example.test';p.privacy='https://example.test/gizlilik'})""")
    click("Bölümler")
    page.get_by_text("Bileşen kütüphanesi",exact=True).click()
    page.get_by_label("Bileşen ara").fill("Bülten")
    click("Bülten formu önizle")
    expect(page.frame_locator(".section-preview").locator(".newsletter .bulletin")).to_be_visible()
    click("Bu bölümü ekle")
    page.get_by_label("Bülten adı",exact=True).fill("Gökyüzü notları")
    page.wait_for_function("!dirty&&!saving")
    page.reload()
    expect(page.frame_locator("#preview").locator(".bulletin button")).to_be_disabled()
    click("Dışa aktar ↓")
    form=output.locator(".bulletin")
    email=form.locator("[name=email]")
    choice=form.locator("select")
    consent=form.locator("[name=permission]")
    action=form.locator("button")
    result=form.locator("output")
    for label in ("Bu sayfa · HTML indir","Kaynak paketi · ZIP indir","Tüm site · ZIP indir","Sunuculu site · ZIP indir"):
        with page.expect_download() as package:
            click(label)
        root=Path(tmp)/label.split()[0]
        root.mkdir()
        if "HTML" in label:
            package.value.save_as(root/"index.html")
        else:
            with ZipFile(package.value.path()) as archive:
                archive.extractall(root)
        server=None
        try:
            if label.startswith("Sunuculu"):
                key=secrets.token_urlsafe(32)
                env=dict(os.environ,PORT="0",PUBLIC_ORIGIN="",BIND_HOST="127.0.0.1",FORMA_DB=str(root/"test.sqlite"),FORMA_ADMIN_KEY=key)
                server=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
                url=server.stdout.readline().strip()
                output.goto(url)
            else:
                output.goto(site+root.name+"/index.html")
            expect(form).to_be_visible()
            expect(form).to_have_attribute("aria-label","Gökyüzü notları")
            for width in [320,360,390,430,768,1024,1280,1440,1920]:
                output.set_viewport_size({"width":width,"height":900})
                assert form.evaluate("el=>el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1"),width
                if server and os.getenv("FORMA_CAPTURE") and width in (390,1280):
                    output.locator(".newsletter").screenshot(path=f"/tmp/bulten-{width}.png")
            email.fill("okur+test@example.test")
            assert not form.evaluate("f=>f.checkValidity()")
            consent.check()
            assert form.evaluate("f=>f.checkValidity()")
            for option in ("join","leave"):
                choice.select_option(option)
                if option=="leave":
                    expect(consent).to_be_hidden()
                    email.fill("okur+test@example.test")
                if server:
                    with output.expect_response(url+"/api/requests") as response:
                        action.click()
                    assert response.value.status==201
                    expect(result).to_contain_text(response.value.json()["ref"])
                else:
                    action.click()
                    link=form.get_by_role("link",name="E-posta uygulamasında aç")
                    uri=urlparse(link.get_attribute("href"))
                    assert uri.scheme=="mailto" and uri.path=="editor@example.test"
                    data=parse_qs(uri.query)
                    assert "okur+test@example.test" in data["body"][0]
                    assert "Gökyüzü notları" in data["subject"][0]
                    assert ("ayrılma" in data["subject"][0])==(option=="leave")
                    email.fill("diger@example.test")
                    expect(link).to_be_hidden()
            if server:
                output.goto(url+"/panel.html")
                output.get_by_label("Yönetim anahtarı").fill(key)
                output.get_by_text("Giriş yap",exact=True).click()
                expect(output.locator("#requests")).to_contain_text("Bülten kayıt talebi")
                expect(output.locator("#requests")).to_contain_text("Bültenden ayrılma talebi")
        finally:
            if server:
                server.terminate()
                server.wait(timeout=8)
    assert not errors,errors
    browser.close()
