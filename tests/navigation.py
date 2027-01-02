"""Editör, HTML ve ZIP menülerinde dar ekran ve klavye davranışları."""
import os
import subprocess
from store_fixture import export
from pathlib import Path
import tempfile
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw, site_root() as origin, site_root(tmp) as site:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    page = browser.new_page(viewport={"width":1440,"height":960})
    output = browser.new_page(viewport={"width":390,"height":850})
    errors = []
    for tab in (page,output):
        tab.set_default_timeout(7000)
        tab.on("pageerror",lambda e:errors.append(str(e)))

    def click(label):
        page.get_by_role("button",name=label,exact=True).click()

    page.goto(origin+"FormaStudio.html",timeout=30000)
    click("Tasarım")
    behavior = page.get_by_role("combobox",name="Menü davranışı")
    behavior.select_option("mobile")
    limit = page.get_by_label("Menü üst sınırı (px)")
    limit.fill("319")
    click("Menü sınırını uygula")
    assert not limit.evaluate("el=>el.validity.valid")
    limit.fill("800")
    click("Menü sınırını uygula")
    click("Geri al")
    expect(limit).to_have_value("768")
    page.locator("#redo").click()
    expect(limit).to_have_value("800")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Tasarım")
    expect(limit).to_have_value("800")
    click("Telefon")
    frame = page.locator("#preview").content_frame
    frame.locator(".nav-trigger").click()
    expect(frame.locator("#site-navigation")).to_be_visible()
    frame.locator("#site-navigation a").first.press("Escape")
    expect(frame.locator(".nav-trigger")).to_be_focused()
    click("Masaüstü")
    click("Dışa aktar ↓")
    with page.expect_download() as single:
        click("Bu sayfa · HTML indir")
    single.value.save_as(Path(tmp)/"tek.html")
    output.goto(site+"tek.html")
    toggle = output.locator(".nav-trigger")
    nav = output.locator("#site-navigation")
    first = nav.locator("a").first
    for width in [320,360,390,430,768,800,801,1024,1280,1440,1920]:
        output.set_viewport_size({"width":width,"height":850})
        if width<=800:
            expect(toggle).to_be_visible()
            expect(nav).to_be_hidden()
            toggle.press("Enter")
            expect(nav).to_be_visible()
            expect(toggle).to_have_attribute("aria-expanded","true")
            output.keyboard.press("Tab")
            expect(first).to_be_focused()
            if width==390 and os.getenv("FORMA_CAPTURE"):
                output.screenshot(path="/tmp/menu-phone.png")
            output.keyboard.press("Escape")
            expect(nav).to_be_hidden()
            expect(toggle).to_be_focused()
        else:
            expect(toggle).to_be_hidden()
            expect(nav).to_be_visible()
        assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    first.focus()
    output.set_viewport_size({"width":800,"height":850})
    expect(toggle).to_be_focused()
    output.set_viewport_size({"width":801,"height":850})
    expect(first).to_be_focused()
    output.set_viewport_size({"width":390,"height":850})
    toggle.click()
    output.locator("h1").click()
    expect(nav).to_be_hidden()
    toggle.press("Space")
    first.press("Enter")
    expect(nav).to_be_hidden()
    expect(output.locator("#part-1")).to_be_focused()
    page.keyboard.press("Escape")
    click("Sayfalar")
    click("+ Sayfa ekle")
    name = page.get_by_role("textbox",name="Sayfa adı",exact=True)
    name.fill("Program")
    page.get_by_role("combobox",name="Başlangıç içeriği").select_option("features")
    name.press("Enter")
    click("Dışa aktar ↓")
    for action in ["Tüm site · ZIP indir","Kaynak paketi · ZIP indir"]:
        with page.expect_download() as package:
            click(action)
        with ZipFile(package.value.path()) as archive:
            archive.extractall(tmp)
        output.goto(site+"index.html")
        toggle.click()
        nav.get_by_role("link",name="Program").click()
        expect(output).to_have_url(site+"program.html")
        expect(nav).to_be_hidden()
        toggle.click()
        expect(nav.locator("[aria-current]")).to_have_text("Program")
    # Betik gecikirse ilk çizimde başlık zıplamamalı ve açılmış menü kapanmamalı.
    delayed=browser.new_page(viewport={"width":390,"height":850})
    delayed.set_default_timeout(8000)
    for opened in (False,True):
        delayed.route("**/experience.js",lambda route:route.abort())
        delayed.goto(site+"index.html")
        delayed.unroute("**/experience.js")
        delayed.evaluate("document.fonts.ready")
        pending=delayed.locator(".nav-pending summary")
        links=delayed.locator("#site-navigation")
        if not delayed.evaluate("matchMedia('(scripting:enabled)').matches"):
            expect(links).to_be_visible()
            break
        expect(links).to_be_hidden()
        expect(pending).to_be_visible()
        top=delayed.locator("main").evaluate("el=>el.offsetTop")
        if opened:
            pending.press("Enter")
            expect(links).to_be_visible()
        delayed.add_script_tag(url=delayed.locator('script[src$="experience.js"]').evaluate("el=>el.src"))
        expect(pending).to_have_count(0)
        active=delayed.locator("button.nav-trigger")
        if opened:
            expect(active).to_be_focused()
            expect(links).to_be_visible()
            active.press("Escape")
        expect(links).to_be_hidden()
        assert abs(delayed.locator("main").evaluate("el=>el.offsetTop")-top)<=1
    delayed.close()
    plain = browser.new_page(java_script_enabled=False,viewport={"width":360,"height":800})
    plain.goto(site+"index.html")
    expect(plain.locator(".nav-trigger")).to_be_hidden()
    expect(plain.locator("#site-navigation")).to_be_visible()
    page.keyboard.press("Escape")
    click("Tasarım")
    behavior.select_option("always")
    click("Dışa aktar ↓")
    with page.expect_download() as legacy:
        click("Bu sayfa · HTML indir")
    legacy.value.save_as(Path(tmp)/"legacy.html")
    output.goto(site+"legacy.html")
    summary = output.locator(".jump-menu summary")
    summary.press("Enter")
    output.locator(".jump-menu a").first.press("Escape")
    expect(summary).to_be_focused()
    expect(output.locator(".jump-menu nav")).to_be_hidden()
    # Çok sayfalı çıktıda uzun bağlantılar ve tema anahtarıyla tüm menü biçimleri.
    shells = page.evaluate("Object.keys(shells)")
    for shell in shells:
        html = page.evaluate("""shell=>{
          const p=fresh(3);
          Object.assign(p,{shell,menuLimit:1024,effects:{theme:true}});
          p.pages.push(newPage('Uygulama ve proje danışmanlığı','features'));
          p.pages.push(newPage('Fotoğrafçılık ve belgesel üretimi','portfolio'));
          return render(p);
        }""",shell)
        output.goto("about:blank")
        output.set_content(html)
        for width in [320,390,768,1024,1025,1440]:
            output.set_viewport_size({"width":width,"height":780})
            if width<=1024:
                expect(toggle).to_be_visible()
                toggle.click()
                expect(nav).to_be_visible()
                assert nav.evaluate("el=>el.scrollWidth<=el.clientWidth+1"),(shell,width)
                output.keyboard.press("Escape")
                expect(nav).to_be_hidden()
            else:
                expect(toggle).to_be_hidden()
                expect(nav).to_be_visible()
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(shell,width)

    # Sunucu paketinin sonradan eklediği sepet bağlantısı da menüde çalışmalı.
    with tempfile.TemporaryDirectory() as root:
        fixture = export.replace("const p={","const p={menuLimit:800,")
        subprocess.run(["node","-e",fixture,root,"shop"],check=True)
        env=dict(os.environ,PORT="0",BIND_HOST="127.0.0.1",PUBLIC_ORIGIN="",FORMA_DB=str(Path(root)/"site.sqlite"))
        server=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
        try:
            url=server.stdout.readline().strip()
            output.set_viewport_size({"width":360,"height":800})
            output.goto(url)
            toggle.click()
            output.locator("#cart-count").press("Enter")
            expect(nav).to_be_hidden()
            expect(output.locator("#requests")).to_be_focused()
        finally:
            server.terminate()
            server.wait()
    page.keyboard.press("Escape")
    click("Tasarım")
    behavior.select_option("mega")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Tasarım")
    expect(behavior).to_have_value("mega")
    frame.locator(".mega-menu summary").click()
    expect(frame.locator(".mega-menu .menu-column").first).to_be_visible()
    click("Dışa aktar ↓")
    for action in ("Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir"):
        with page.expect_download() as package:
            click(action)
        if "HTML" in action:
            package.value.save_as(Path(tmp)/"mega.html")
            output.goto(site+"mega.html")
        else:
            with ZipFile(package.value.path()) as archive:
                archive.extractall(tmp)
            output.goto(site+"index.html")
        summary=output.locator(".mega-menu summary")
        summary.press("Enter")
        menu=output.locator(".mega-menu nav")
        expect(menu.locator(".menu-column").first).to_be_visible()
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            output.set_viewport_size({"width":width,"height":850})
            assert menu.evaluate("n=>n.scrollWidth<=n.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1280) and action.startswith("Tüm"):
                output.screenshot(path=f"/tmp/genis-menu-{width}.png")
        menu.locator("a").first.press("Escape")
        expect(menu).to_be_hidden()
        expect(summary).to_be_focused()
        summary.press("Space")
        if "HTML" in action:
            menu.locator("a").first.press("Enter")
            expect(output.locator("#part-1")).to_be_focused()
        else:
            menu.locator('a[href="program.html#part-1"]').press("Enter")
            expect(output).to_have_url(site+"program.html#part-1")
            expect(output.locator("#part-1")).to_be_visible()
    plain.goto(site+"index.html")
    plain.locator(".mega-menu summary").click()
    expect(plain.locator('.mega-menu a[href="program.html"]')).to_be_visible()
    assert not errors,errors
    browser.close()
