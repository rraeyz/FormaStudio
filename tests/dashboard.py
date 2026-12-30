"""Exercise the portable project center with real IndexedDB reloads and JSON files."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

out = Path("test-output")
out.mkdir(exist_ok=True)
with sync_playwright() as pw, site_root() as origin:
    browser_type, options = engine(pw)
    browser = browser_type.launch(**options)
    p = browser.new_page(viewport={"width": 1440, "height": 960})
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.set_default_timeout(5000)
    p.goto(origin + "FormaStudio.html")
    cards = p.locator(".project-card")

    def click(name):
        p.get_by_role("button", name=name, exact=True).click()

    def action(card, name):
        card.locator("summary").click()
        card.get_by_role("button", name=name, exact=True).click()

    def reload():
        p.wait_for_function("!saving && !dirty")
        p.reload()
        click("Projeler")

    def backup():
        with p.expect_download() as data:
            click("Tüm projeleri yedekle")
        return json.loads(data.value.path().read_text())

    click("Projeler")
    expect(cards).to_have_count(1)
    assert cards.first.evaluate("card=>card.clientWidth>card.parentElement.clientWidth*.95")
    assert cards.first.locator('.miniature').evaluate("el=>el.clientWidth>350")
    if os.environ.get('FORMA_CAPTURE'):
        p.locator('.miniature iframe').content_frame.locator('body').wait_for()
        p.screenshot(path='/tmp/tek-proje.png')
    cards.first.locator("summary").click()
    expect(cards.first.get_by_text("Arşivle", exact=True)).to_be_disabled()
    cards.first.locator("summary").click()
    action(cards.first, "Çoğalt")
    click("Projeler")
    expect(cards).to_have_count(2)
    action(cards.first, "Yeniden adlandır")
    name = p.get_by_label("Proje adı", exact=True)
    name.fill(" ")
    expect(p.get_by_text("Kaydet", exact=True)).to_be_disabled()
    name.fill("İzmir Stüdyo")
    name.press("Enter")
    copy = cards.filter(has_text="İzmir Stüdyo")
    copy.get_by_role("button", name="Favorilere ekle").click()
    click("Liste görünümü")
    reload()
    expect(p.locator(".dash-list")).to_be_visible()
    click("Favoriler 1")
    expect(cards).to_have_count(1)
    p.once("dialog", lambda d: d.accept())
    action(copy, "Arşivle")
    click("Arşiv 1")
    expect(copy).to_have_count(1)
    reload()
    expect(copy).to_have_count(0)
    data = backup()
    assert data["meta"][1]["archived"] and data["active"] == 0
    click("Arşiv 1")
    click("Arşivden çıkar")
    click("Favoriler 1")
    expect(copy).to_have_count(1)
    p.once("dialog", lambda d: d.accept())
    p.locator("dialog input[type=file]").set_input_files(
        {"name": "transfer.json", "mimeType": "application/json", "buffer": json.dumps(data).encode()})
    expect(p.locator("dialog")).not_to_be_visible()
    reload()
    restored = backup()
    assert restored["active"] == 2 and restored["meta"][2:] == data["meta"]
    assert len(restored["projects"]) == 4
    events = restored["meta"][1]["activity"]
    assert [e["type"] for e in events] == ["restored", "archived", "starred", "renamed", "copied"]
    assert all(set(e) == {"time", "type"} for e in events)
    click("Etkinlik geçmişi")
    p.get_by_role("combobox", name="İşlem", exact=True).select_option("archived")
    expect(p.locator(".activity-feed li")).to_have_count(2)
    p.get_by_role("combobox", name="Proje", exact=True).select_option("p1")
    expect(p.locator(".activity-feed li")).to_have_count(1)
    expect(p.locator(".activity-feed")).to_contain_text("İzmir Stüdyo")
    p.set_viewport_size({"width": 320, "height": 840})
    assert p.locator("#dialog").evaluate("d => d.scrollWidth <= d.clientWidth+1")
    click("Projelere dön")
    click("Kart görünümü")
    p.get_by_role("searchbox").fill("izmir")
    expect(cards).to_have_count(1)
    p.get_by_role("searchbox").fill("")
    expect(cards).to_have_count(3)
    for width in [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]:
        p.set_viewport_size({"width": width, "height": 960})
        assert p.locator("#dialog").evaluate("d => d.scrollWidth <= d.clientWidth+1"), width
        if width in [390, 1440]:
            p.screenshot(path=str(out / f"projects-{browser_type.name}-{width}.png"))
    click("Müşteriler")
    click("Açık projenin müşterisini düzenle")
    p.get_by_label("Müşteri", exact=True).fill("İzmir Ajans")
    p.get_by_label("Revizyonlar ve özel notlar", exact=True).fill("ÖZEL NOT")
    click("Projeler")
    click("Müşteriler")
    p.get_by_role("searchbox").fill("izmir")
    expect(p.locator(".client-group")).to_have_count(1)
    p.locator(".client-group button").click()
    expect(p.get_by_label("Müşteri", exact=True)).to_have_value("İzmir Ajans")
    click("Projeler")
    action(cards.filter(has_text="İzmir Ajans"), "Şablon olarak kaydet")
    p.get_by_label("Şablon adı").fill("Gece teması")
    click("Şablonu kaydet")
    click("Yeniden adlandır")
    p.get_by_label("Şablon adı").fill("Gökyüzü")
    click("Şablonu kaydet")
    reload()
    saved = backup()
    assert len(saved["templates"]) == 1
    assert saved["templates"][0]["project"]["notes"] == ""
    assert saved["templates"][0]["project"]["client"] == ""
    click("Şablonlar")
    p.get_by_role("searchbox").fill("gökyüzü")
    p.get_by_text("Şablondan oluştur",exact=True).click()
    click("Müşteri")
    expect(p.get_by_label("Revizyonlar ve özel notlar",exact=True)).to_have_value("")
    click("Projeler")
    click("Şablonlar")
    p.once("dialog", lambda d: d.accept())
    click("Sil")
    reload()
    assert not backup()["templates"]
    expect(cards.filter(has_text="Gökyüzü")).to_have_count(1)
    assert not errors, errors
    browser.close()
    print("Proje merkezi, arşiv, geri yükleme ve görünüm testleri geçti.")
