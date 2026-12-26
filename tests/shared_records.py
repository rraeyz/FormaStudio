"""Tek kaynaktaki kayıtları iki sayfada düzenle, ayır ve geri al."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    page = browser.new_page(viewport={"width":1440,"height":970})
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())
    frame = page.locator("#preview").content_frame
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    def field(label):
        return page.locator("#panel").get_by_label(label,exact=True).first
    def open_source():
        click("Sayfalar")
        click("Ana sayfa")
        click("Bölümler")
        click("Seçili işler")
    page.goto(origin+"FormaStudio.html")
    page.get_by_role("combobox",name="Site türü").select_option(label="Portföy & kişisel")
    click("Sayfalar")
    click("+ Sayfa ekle")
    page.get_by_role("textbox",name="Sayfa adı",exact=True).fill("Galeri")
    click("Sayfayı oluştur")
    open_source()
    page.locator("#panel summary").filter(has_text="Başka sayfada göster").click()
    click("Bağlı bölüm ekle")
    expect(frame.locator(".portfolio h3").first).to_have_text("Katman")
    field("Bölüm başlığı").fill("Yeni projeler")
    click("Kaynak kayıtları düzenle")
    field("Proje").fill("Sahil")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Sayfalar")
    click("Galeri")
    expect(frame.locator(".portfolio h3").first).to_have_text("Sahil")
    expect(frame.locator(".portfolio h2")).to_have_text("Yeni projeler")
    click("Bölümler")
    click("Yeni projeler")
    if os.getenv("FORMA_CAPTURE"):
        page.locator("aside").screenshot(path="/tmp/linked-editor.png")
    click("Bağımsız kopyaya dönüştür")
    expect(field("Proje")).to_have_value("Sahil")
    click("Geri al")
    click("Kaynak kayıtları düzenle")
    click("Bölümü kaldır")
    click("Sayfalar")
    click("Galeri")
    click("Bölümler")
    click("Yeni projeler")
    expect(field("Proje")).to_have_value("Sahil")
    assert not errors,errors
    browser.close()
