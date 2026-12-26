"""Local image library, export isolation and backup round trip."""
from pathlib import Path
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
    assert not errors, errors
    browser.close()
    print("Görsel yükleme, tekrar kontrolü, açıklama, kaldırma, HTML ve JSON doğrulandı.")
