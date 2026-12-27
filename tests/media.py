"""Local image library, export isolation and backup round trip."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    browser_type, options = engine(pw)
    browser = browser_type.launch(**options)
    p = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))

    def click(label):
        p.get_by_role("button", name=label, exact=True).click()

    p.goto(origin + "FormaStudio.html")
    click("Projeler")
    click("Medya")
    image = p.screenshot(clip={"x": 0, "y": 0, "width": 160, "height": 120})
    file = {"name": "deneme.png", "mimeType": "image/png", "buffer": image}
    invalid = {"name": "hata.png", "mimeType": "image/png", "buffer": b"broken"}
    p.locator(".media-drop input").set_input_files([file, file, invalid])
    expect(p.locator("dialog [role=status]")).to_have_text("1 yeni görsel · 1 tekrar · 1 okunamayan dosya")
    click("Düzenle")
    p.get_by_label("Medya klasörü").fill("Klasör-Özel")
    p.get_by_label("Görsel açıklaması", exact=True).fill("Örnek başlık")
    click("Kaydet")
    p.wait_for_function("!dirty && !saving")
    p.reload()
    click("Sayfa kapağı için kütüphaneden seç")
    p.get_by_role("searchbox").fill("klasör")
    expect(p.locator(".media-grid img")).to_have_count(1)
    click("Kullan")
    expect(p.locator("#panel").get_by_label("Görsel açıklaması", exact=True)).to_have_value("Örnek başlık")
    click("Projeler")
    with p.expect_download() as backup:
        click("Tüm projeleri yedekle")
    click("Medya")
    p.once("dialog", lambda d: d.accept())
    click("Kaldır")
    expect(p.locator(".media-grid img")).to_have_count(0)
    p.keyboard.press("Escape")
    click("Dışa aktar ↓")
    with p.expect_download() as export:
        click("Bu sayfa · HTML indir")
    text = export.value.path().read_text()
    assert 'alt="Örnek başlık"' in text and 'Klasör-Özel' not in text
    assert "mediaDialog" not in text
    p.keyboard.press("Escape")
    click("Projeler")
    p.once("dialog", lambda d: d.accept())
    p.locator(".dash-import input").set_input_files(backup.value.path())
    expect(p.locator("dialog")).not_to_be_visible()
    click("Projeler")
    click("Medya")
    expect(p.locator(".media-grid img")).to_have_attribute("alt", "Örnek başlık")
    p.keyboard.press("Escape")
    p.reload()
    sample=Path(__file__).parent/"fixtures"/"teal.avif"
    source={"name":sample.name,"mimeType":"image/avif","buffer":sample.read_bytes()}
    click("Projeler")
    click("Medya")
    files=p.locator(".media-drop input")
    assert "image/avif" in files.get_attribute("accept").split(",")
    upload_status=p.locator("dialog [role=status]")
    files.set_input_files([source,source,dict(source,buffer=b"broken")])
    expect(upload_status).to_have_text("1 yeni görsel · 1 tekrar · 1 okunamayan dosya")
    image=p.locator(".media-grid img").first
    expect(image).to_have_js_property("naturalWidth",1800)
    assert image.get_attribute("src").startswith(("data:image/webp;","data:image/png;"))
    p.keyboard.press("Escape")
    p.get_by_label("Sayfa kapağı",exact=True).set_input_files(source)
    expect(p.locator("#panel .preview-photo").first).to_have_js_property("naturalWidth",1800)
    p.wait_for_function("!dirty && !saving")
    p.reload()
    expect(p.locator("#panel .preview-photo").first).to_have_js_property("naturalWidth",1800)
    mobile="Kapaktan mobil kopya oluştur"
    click(mobile)
    pictures=p.locator("#panel .preview-photo")
    expect(pictures.nth(1)).to_have_js_property("naturalWidth",960)
    click("Geri al")
    expect(pictures).to_have_count(1)
    click("Yinele")
    expect(pictures.nth(1)).to_have_js_property("naturalWidth",960)
    p.wait_for_function("!dirty && !saving")
    p.reload()
    expect(p.get_by_role("button",name=mobile)).to_have_count(0)
    click("Dışa aktar ↓")
    with p.expect_download() as export:
        click("Bu sayfa · HTML indir")
    text=export.value.path().read_text()
    assert "data:image/avif" not in text
    site=browser.new_page()
    site.set_content(text)
    expect(site.locator("picture img").first).to_have_js_property("naturalWidth",1800)
    site.set_viewport_size({"width":390,"height":844})
    expect(site.locator("picture img").first).to_have_js_property("naturalWidth",960)
    p.keyboard.press("Escape")
    click("Bölümler")
    click("Gece programı")
    tile=p.locator("#panel .tile").first
    upload=tile.locator("input[type=file]").first
    upload.set_input_files(source)
    expect(tile.locator(".preview-photo")).to_have_js_property("naturalWidth",1800)
    tile.get_by_label("Görsel açıklaması",exact=True).fill("Karttaki fotoğraf")
    click("Kart için mobil kopya oluştur")
    remove=p.get_by_role("button",name="Mobil kopyayı kaldır",exact=True)
    expect(remove).to_be_visible()
    click("Geri al")
    expect(remove).to_have_count(0)
    click("Yinele")
    expect(remove).to_be_visible()
    p.wait_for_function("!dirty && !saving")
    p.reload()
    click("Bölümler")
    click("Gece programı")
    expect(remove).to_be_visible()
    click("Dışa aktar ↓")
    with p.expect_download() as export:
        click("Bu sayfa · HTML indir")
    site.set_content(export.value.path().read_text())
    card=site.locator('[data-row] picture img').first
    expect(card).to_have_attribute("alt","Karttaki fotoğraf")
    for width in [390,680,681,1440,320]:
        site.set_viewport_size({"width":width,"height":920})
        card.scroll_into_view_if_needed()
        expect(card).to_have_js_property("naturalWidth",960 if width<=680 else 1800)
        assert site.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    for action in ["Tüm site · ZIP indir","Kaynak paketi · ZIP indir"]:
        with p.expect_download() as package:
            click(action)
        with TemporaryDirectory() as tmp, site_root(tmp,http=True) as host:
            with ZipFile(package.value.path()) as archive:
                archive.extractall(tmp)
            phone=browser.new_page(viewport={"width":390,"height":920})
            loaded=[]
            phone.on("request", lambda request:loaded.append(request.url))
            phone.goto(host+"index.html")
            image=phone.locator('[data-row] picture img').first
            image.scroll_into_view_if_needed()
            expect(image).to_have_js_property("naturalWidth",960)
            large=image.evaluate("el=>el.src")
            small=image.evaluate("el=>el.currentSrc")
            assert small.startswith(host+"assets/") and small in loaded and large not in loaded
            phone.set_viewport_size({"width":1280,"height":920})
            expect(image).to_have_js_property("naturalWidth",1800)
            assert large in loaded
            phone.close()
    p.keyboard.press("Escape")
    remove.click()
    expect(remove).to_have_count(0)
    click("Geri al")
    expect(remove).to_be_visible()
    upload.set_input_files(file)
    expect(tile.locator(".preview-photo")).to_have_js_property("naturalWidth",160)
    expect(remove).to_have_count(0)
    assert not errors, errors
    browser.close()
    print("Görsel yükleme, tekrar kontrolü, açıklama, kaldırma, HTML ve JSON doğrulandı.")
