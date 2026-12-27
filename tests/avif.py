"""Çevrimdışı AVIF kodlama, eski editörde açma ve çıktı yalıtımı."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import base64
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin,TemporaryDirectory() as tmp,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":390,"height":900})
    page.set_default_timeout(12000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio-AVIF.html")
    click("Projeler")
    click("Medya")
    sample=page.screenshot(clip={"x":0,"y":0,"width":320,"height":240})
    page.locator(".media-drop input").set_input_files(dict(name="ornek.png",mimeType="image/png",buffer=sample))
    expect(page.locator(".media-grid img")).to_have_count(1)
    attempted=[]
    def block(route):
        attempted.append(route.request.url)
        route.abort()
    if driver.name!="webkit":
        page.context.set_offline(True)
    page.context.route("http**://**",block)
    click("AVIF kopyası oluştur")
    status=page.locator("dialog [role=status]")
    expect(status).to_contain_text("AVIF kopyası eklendi",timeout=25000)
    images=page.locator(".media-grid img")
    expect(images).to_have_count(2)
    expect(images.first).to_have_js_property("naturalWidth",320)
    src=images.first.get_attribute("src")
    assert src.startswith("data:image/avif;base64,")
    data=base64.b64decode(src.split(",")[1])
    assert data[4:12]==b"ftypavif"
    click("AVIF kopyası oluştur")
    expect(status).to_contain_text("zaten kütüphanede",timeout=25000)
    if os.getenv("FORMA_CAPTURE"):
        page.screenshot(path="/tmp/avif.png")
    page.wait_for_function("!saving&&!dirty")
    assert not attempted,attempted
    page.context.unroute("http**://**")
    page.context.set_offline(False)
    page.keyboard.press("Escape")
    click("Projeler")
    with page.expect_download() as backup:
        click("Tüm projeleri yedekle")
    page.goto(origin+"FormaStudio.html")
    click("Projeler")
    page.once("dialog",lambda dialog:dialog.accept())
    page.locator(".dash-import input").set_input_files(backup.value.path())
    expect(page.locator("dialog")).not_to_be_visible()
    click("Sayfa kapağı için kütüphaneden seç")
    expect(page.get_by_text("AVIF kopyası oluştur",exact=True)).to_have_count(0)
    page.get_by_role("searchbox").fill("ornek.avif")
    click("Kullan")
    page.wait_for_function("!saving&&!dirty")
    page.reload()
    expect(page.locator("#panel .preview-photo").first).to_have_attribute("src",src)
    click("Dışa aktar ↓")
    output=browser.new_page()
    for action in ("Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir"):
        with page.expect_download() as download:
            click(action)
        path=download.value.path()
        if "HTML" in action:
            text=path.read_text()
            assert src in text
            output.set_content(text)
        else:
            with ZipFile(path) as archive:
                files=[name for name in archive.namelist() if name.endswith(".avif")]
                assert len(files)==1 and archive.read(files[0])==data
                text=archive.read("index.html").decode()
                archive.extractall(tmp)
            output.goto(site+"index.html")
        assert "avifBundle" not in text and "avifControl" not in text
        expect(output.locator('img[src*="avif"]').first).to_have_js_property("naturalWidth",320)
    assert not errors,errors
    browser.close()
