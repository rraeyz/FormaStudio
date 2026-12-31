"""Run from repository root with Playwright and Chrome installed."""
import subprocess
import re
import shutil
import tempfile
from runtime import engine, site_root
import zipfile
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

out = Path("test-output")
out.mkdir(exist_ok=True)
with (sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp,
      site_root(http=True) as origin, site_root() as portable, site_root(Path(tmp)/"exports") as exported):
    browser_type, options = engine(pw)
    browser = browser_type.launch(**options)
    p = browser.new_page(viewport={"width": 1440, "height": 920})
    errors = []
    p.on("pageerror", lambda exc: errors.append(str(exc)))
    def console_error(msg):
        if msg.type!="error":
            return
        # WebKit ayrıca üst sayfanın korumalı alt belgeye bağladığı dinleyicileri bildirir.
        if browser_type.name=="webkit" and msg.text=="Blocked script execution in 'about:srcdoc' because the document's frame is sandboxed and the 'allow-scripts' permission is not set.":
            return
        errors.append(msg.text)
    p.on("console", console_error)
    p.set_default_timeout(6000)
    def button(name):
        return p.get_by_role("button", name=name, exact=True)
    def click(name):
        button(name).click()
    def fits():
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert p.locator("#preview").evaluate("f=>f.contentDocument.documentElement.scrollWidth<=f.clientWidth+1")
    def capture(name):
        p.screenshot(path=str(out / (name + ".png")))
    try:
        p.goto(origin+"studio.html")
        frame = p.frame_locator("#preview")
        expect(p.locator("#preview")).to_have_attribute("sandbox","allow-same-origin")
        expect(frame.locator("script:not([type='application/ld+json'])")).to_have_count(0)
        expect(frame.locator("h1")).to_have_text("Geceyi keşfet.")
        fits()
        capture("studio")
        click("Bölümler")
        p.get_by_text("Bileşen kütüphanesi",exact=True).click()
        def drag(source,target):
            if browser_type.name != "chromium":
                # Headless Firefox and WebKit may not initiate native cross-frame drags.
                print("Sürükleme olayları sentetik olarak sınanıyor")
                source.evaluate("""source => {
                    const frame=document.querySelector('#preview');
                    const heading=frame.contentDocument.querySelector('h1');
                    const rect=heading.getBoundingClientRect(),box=frame.getBoundingClientRect();
                    const clientX=box.left+frame.clientLeft+rect.left+15;
                    const clientY=box.top+frame.clientTop+rect.top+12;
                    const dataTransfer = new DataTransfer();
                    const send = (el, type) => el.dispatchEvent(new DragEvent(type, {
                        bubbles:true, cancelable:true, dataTransfer, clientX, clientY
                    }));
                    send(source, 'dragstart');
                    const target=frame.hasAttribute('data-parent-input')?document.elementFromPoint(clientX,clientY):heading;
                    if (!send(target, 'dragover')) send(target, 'drop');
                    send(source, 'dragend');
                }""")
                return
            source.scroll_into_view_if_needed()
            target.scroll_into_view_if_needed()
            a,b=source.bounding_box(),target.bounding_box()
            p.mouse.move(a["x"]+12,a["y"]+12)
            p.mouse.down()
            p.mouse.move(a["x"]+24,a["y"]+12,steps=4)
            for offset in [0,4]:
                p.mouse.move(b["x"]+15+offset,b["y"]+12,steps=12)
            p.mouse.up()
        drag(button("Hizmet kartları"),frame.locator("h1"))
        expect(frame.locator("main section").first).to_have_class(re.compile("features"))
        expect(p.locator("#preview[data-inserting]")).to_have_count(0)
        expect(frame.locator("[data-drop-before]")).to_have_count(0)
        click("Kütüphaneye ekle")
        click("Yerleşimi kilitle")
        p.get_by_text("Cihaza göre boşluk ve köşeler",exact=True).click()
        p.get_by_role("combobox",name="Kart köşeleri").select_option("16")
        expect(frame.locator(".features [data-row]").first).to_have_css("border-radius","16px")
        click("← Tüm bölümler")
        p.get_by_text("Bileşen kütüphanesi",exact=True).click()
        p.locator("aside details button").first.click()
        expect(frame.locator(".features")).to_have_count(2)
        click("Bölümü kaldır")
        expect(frame.locator(".features")).to_have_count(1)
        click("Tasarım")
        click("Kodla 3 tasarım üret")
        p.get_by_label("Tasarım kodu").fill("42")
        expect(p.locator("dialog iframe")).to_have_count(3)
        p.locator("dialog .project").first.click()
        expect(frame.locator(".features [data-row]").first).to_have_css("border-radius","16px")
        click("Dışa aktar ↓")
        with p.expect_download() as single:
            click("Bu sayfa · HTML indir")
        assert "border-radius:16px" in single.value.path().read_text()
        p.keyboard.press("Escape")
        click("Site")
        p.get_by_role("combobox",name="Site türü").select_option(index=0)
        p.get_by_label("Marka adı").fill("Test Marka")
        click("Tasarım")
        for layout in ["Dergi","Afiş","Katalog","Sinema","Tuval","Stüdyo","Sofra","Raf","Vitrin","Panorama"]:
            click(layout)
            expect(frame.locator("header > a")).to_have_text("Test Marka")
            fits()
        click("5 alternatifi karşılaştır")
        expect(p.locator("dialog iframe")).to_have_count(5)
        p.keyboard.press("Escape")
        click("Sayfalar")
        click("+ Sayfa ekle")
        name=p.get_by_role("textbox",name="Sayfa adı",exact=True)
        expect(name).to_be_focused()
        name.fill("   ")
        expect(button("Sayfayı oluştur")).to_be_disabled()
        name.fill("Gözlem Günlüğü")
        expect(p.locator("#modal")).to_contain_text("gozlem-gunlugu.html")
        name.press("Enter")
        expect(frame.locator("h1")).to_have_text("Gözlem Günlüğü")
        expect(frame.locator("main .module")).to_have_count(0)
        click("Geri al")
        click("+ Sayfa ekle")
        name.fill("Şefin Seçkisi")
        p.get_by_role("combobox",name="Başlangıç içeriği").select_option("menu")
        click("Sayfayı oluştur")
        expect(frame.locator("main .menu")).to_have_count(1)
        expect(frame.locator("h1")).to_have_text("Şefin Seçkisi")
        p.get_by_label("Menü adı").fill("Özel Menü")
        expect(p.locator("#panel .grow.active")).to_have_text("Özel Menü")
        click("Bölümler")
        click("+ Bölüm ekle")
        click("Sık sorulan sorular")
        expect(frame.locator("details")).to_have_count(1)
        click("Geri al")
        expect(frame.locator("details")).to_have_count(0)
        click("Yinele")
        expect(frame.locator("details")).to_have_count(1)
        p.get_by_role("combobox", name="Yerleşim", exact=True).select_option("free")
        click("Daralt 1")
        expect(frame.locator(".free [data-row]").first).to_have_attribute("style","--x:1;--w:5")
        click("Müşteri")
        p.get_by_label("Revizyonlar ve özel notlar").fill("PRIVATE_NOTE")
        with p.expect_download() as review:
            click("İçerik paneli indir")
        assert "PRIVATE_NOTE" not in Path(review.value.path()).read_text()
        expect(p.locator("#status")).to_contain_text("kayıtlı")
        p.reload()
        expect(frame.locator("header > a")).to_have_text("Test Marka")
        frame.get_by_text("Özel Menü", exact=True).click()
        expect(frame.locator("details")).to_have_count(1)
        click("Kontrol")
        click("Sayfaları tara")
        expect(p.get_by_text("Yatay taşma veya yüklenemeyen görsel bulunmadı.")).to_be_visible()
        click("Dışa aktar ↓")
        with p.expect_download() as download:
            click("Tüm site · ZIP indir")
        with zipfile.ZipFile(download.value.path()) as z:
            assert z.testzip() is None
            assert set(z.namelist()) == {"index.html","ozel-menu.html"}
            for f in z.namelist():
                assert b"PRIVATE_NOTE" not in z.read(f)
            z.extractall(Path(tmp)/"exports")
        p.keyboard.press("Escape")
        click("Projeler")
        expect(p.locator(".miniature iframe").first.content_frame.locator("h1")).to_be_visible()
        button("Favorilere ekle").first.click()
        p.once("dialog", lambda d: d.accept("Atölye"))
        button("Klasöre taşı").first.click()
        p.get_by_role("combobox", name="Klasör", exact=True).select_option(label="Atölye")
        click("Favoriler 1")
        expect(p.locator(".project-card")).to_have_count(1)
        p.keyboard.press("Escape")
        click("Çalışma alanı")
        p.get_by_label("Editör teması").select_option(label="Koyu")
        p.get_by_label("Önizleme ölçeği").select_option("75")
        click("Bitti")
        p.reload()
        expect(p.locator("body")).to_have_attribute("data-theme","dark")
        click("Projeler")
        click("Favoriler 1")
        expect(button("Atölye")).to_be_visible()
        expect(p.locator(".miniature iframe").first.content_frame.locator("h1")).to_be_visible()
        capture("projects")
        p.keyboard.press("Escape")
        click("Çalışma alanı")
        p.get_by_label("Editör teması").select_option(label="Açık")
        p.get_by_label("Önizleme ölçeği").select_option("100")
        click("Bitti")
        click("Projeler")
        with p.expect_download() as backup:
            click("Aktif projenin JSON yedeğini indir")
        p.locator("dialog input[type=file]").set_input_files(backup.value.path())
        expect(p.locator("dialog")).not_to_be_visible()
        click("Site")
        p.get_by_role("combobox", name="Site türü").select_option(label="Restoran & kafe")
        expect(frame.locator("h1")).to_have_text("Aynı sofrada.")
        capture("restaurant")
        click("Tasarım")
        click("5 alternatifi karşılaştır")
        for mode in ["desktop","phone"]:
            if mode == "phone":
                click("Mobil görünüm")
            for i in range(5):
                preview = p.locator("dialog iframe").nth(i)
                expect(preview.content_frame.locator("h1")).to_have_text("Aynı sofrada.")
                assert (preview.evaluate("f=>f.clientWidth") <= 680) == (mode == "phone")
                preview.locator("xpath=..").screenshot(path=str(out / f"restaurant-{mode}-{i}.png"))
        click("Vazgeç")
        click("Site")
        # Different aspect ratios make the selected source observable without network access.
        for label, width, height in [("Sayfa kapağı", 100, 60), ("Mobil kapak (isteğe bağlı)", 50, 100)]:
            png = p.screenshot(clip={"x": 0, "y": 0, "width": width, "height": height})
            p.get_by_label(label, exact=True).set_input_files(
                {"name": "cover.png", "mimeType": "image/png", "buffer": png})
            expect(frame.locator("picture img" if width == 100 else "picture source")).to_have_count(1)
        for device, width in [("Telefon", 50), ("Masaüstü", 100)]:
            click(device)
            p.wait_for_function("""width => document.querySelector('#preview')
                .contentDocument.querySelector('picture img')?.naturalWidth === width""", arg=width)
            fits()
        for width in [320,360,390,412,768,851,1024,1120,1366,1440,1920]:
            p.set_viewport_size({"width":width,"height":840})
            fits()
            if width == 360:
                capture("phone")
        p.goto(exported+"index.html")
        p.get_by_role("link",name="Özel Menü").click()
        expect(p.locator("details")).to_have_count(1)
        p.goto(portable+"studio.html")
        expect(frame.locator("h1")).to_have_text("Geceyi keşfet.")
        p.goto(portable+"FormaStudio.html")
        expect(frame.locator("h1")).to_have_text("Geceyi keşfet.")
        # Run the portable starters through local persistence and real ZIP downloads.
        p.set_viewport_size({"width":1440,"height":950})
        for brand,card in [("Torna","Torna · Mağaza"),("Suma","Suma · Restoran"),("Gök Atlası","Gök Atlası · Astronomi")]:
            p.goto(portable+"FormaStudio.html")
            click("+ Yeni site oluştur")
            click(card)
            expect(frame.locator("header>a")).to_have_text(brand)
            p.get_by_role("textbox",name="Marka adı",exact=True).fill(brand+" Test")
            expect(p.locator("#status")).to_contain_text("kayıtlı")
            p.reload()
            expect(frame.locator("header>a")).to_have_text(brand+" Test")
            click("Kontrol")
            click("Sayfaları tara")
            expect(p.get_by_text("Yatay taşma veya yüklenemeyen görsel bulunmadı.")).to_be_visible()
            click("Dışa aktar ↓")
            with p.expect_download() as download:
                click("Kaynak paketi · ZIP indir" if brand=="Gök Atlası" else "Tüm site · ZIP indir")
            folder=Path(tmp)/"exports"/brand
            with zipfile.ZipFile(download.value.path()) as z:
                assert z.testzip() is None
                z.extractall(folder)
            p.goto(exported+folder.name+"/index.html")
            expect(p.locator("header>a")).to_have_text(brand+" Test")
            for width in [320,360,390,412,430,768,1024,1280,1366,1440,1920]:
                p.set_viewport_size({"width":width,"height":950})
                assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(brand,width)
            if brand=="Gök Atlası":
                assert (folder/"404.html").exists()
                expect(p.locator("h1")).to_have_css("color","rgb(255, 255, 255)")
                capture("atlas")
                p.set_viewport_size({"width":360,"height":840})
                capture("atlas-mobile")
            if brand=="Torna":
                click("Sonraki görsel")
                expect(p.locator(".slide img")).to_be_visible()
                button("Hızlı bak").first.click()
                expect(p.locator("dialog[open] img")).to_be_visible()
                click("Kapat ×")
                p.locator(".store-actions button[aria-label]").first.click()
                favorite=p.locator(".store-actions button[aria-label]").first
                expect(favorite).to_have_attribute("aria-pressed","true")
                expect(favorite.locator("svg")).to_have_attribute("aria-hidden","true")
                click("Favoriler")
                expect(p.locator(".shop article:visible")).to_have_count(1)
        # Use a separate persistent profile and a real generated Node package.
        profile=Path(tmp)/"profile"
        for first in (True,False):
            context=browser_type.launch_persistent_context(profile,**options)
            try:
                tab=context.new_page()
                tab.goto(origin+"studio.html")
                brand_input=tab.get_by_role("textbox",name="Marka adı",exact=True)
                if first:
                    brand_input.fill("Kalıcı marka")
                    expect(tab.locator("#status")).to_contain_text("kayıtlı")
                else:
                    expect(brand_input).to_have_value("Kalıcı marka")
            finally:
                context.close()
        p.goto(origin+"studio.html")
        with p.expect_download() as package:
            p.evaluate("""() => {
              const site=fresh(7);
              site.orders=site.inbox=true;
              site.effects={categories:true,search:true};
              Object.assign(site.pages[0].blocks[1].rows[0],{sku:'cup-m',shade:'Mavi',size:'M',subcategory:'Mat',stock:'3'});
              download('demo.zip',zip(serverEntries(site)),'application/zip');
            }""")
        folder=Path(tmp)/"server"
        with zipfile.ZipFile(package.value.path()) as z:
            assert z.testzip() is None
            z.extractall(folder)
        proc=subprocess.Popen([shutil.which("node"),"server.mjs"],cwd=folder,
            env={"PORT":"0","BIND_HOST":"127.0.0.1"},stdout=subprocess.PIPE,text=True)
        try:
            url=proc.stdout.readline().strip()
            assert url.startswith("http://127.0.0.1:"),url
            p.goto(url)
            for label,value in [('Alt kategori','Mat'),('Renk','Mavi'),('Beden veya boyut','M')]:
                p.get_by_role('combobox',name=label).select_option(label=value)
            expect(p.locator("[data-buy]:visible")).to_have_count(1)
            p.locator("[data-buy]:visible").click()
            expect(p.locator('#basket')).to_contain_text('Mavi · M')
            expect(p.locator("#basket li")).to_have_count(1)
            for kind in ["orders","inbox"]:
                form=p.locator(f'form[data-kind="{kind}"]')
                form.locator("[name=name]").fill("Demo Kullanıcı")
                form.locator("[name=email]").fill("demo@example.com")
                form.locator("[name=message]").fill("Test mesajı")
                form.locator("button[type=submit]").click()
                expect(form.locator("output")).to_contain_text("Talep alındı")
            capture("requests")
        finally:
            proc.terminate()
            proc.wait(timeout=10)
        assert not errors,errors
        print("Editor, round trip, audit and export passed")
    except Exception:
        print("Page errors:", errors)
        capture("failure")
        raise
    finally:
        browser.close()
