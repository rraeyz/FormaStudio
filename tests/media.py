"""Local image library, export isolation and backup round trip."""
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
    assert not errors, errors
    browser.close()
    print("Görsel yükleme, tekrar kontrolü, açıklama, kaldırma, HTML ve JSON doğrulandı.")
