"""Bölüm alternatiflerini seçme, geri alma ve bağımsız HTML kontrolü."""
import os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    page.set_default_timeout(6000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+"FormaStudio.html")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()

    click("Bölümler")
    click("Gece programı")
    def compare():
        click("Bölüm düzenlerini karşılaştır")
    def snapshot():
        return page.evaluate("JSON.parse(JSON.stringify(current()))")
    before=snapshot()
    compare()
    click("Mevcut düzen")
    expect(page.get_by_role("button",name="Seçili düzeni uygula")).to_be_disabled()
    page.keyboard.press("Escape")
    assert snapshot()==before
    compare()
    click("İkili · Yumuşak")
    expect(page.frame_locator(".section-preview").locator(".schedule.pair")).to_be_visible()
    if os.getenv("FORMA_CAPTURE"):
        page.locator("dialog").screenshot(path="/tmp/section-options.png")
    click("Seçili düzeni uygula")
    after=snapshot()
    target=after["pages"][0]["blocks"][1]
    assert target["placement"]=="pair" and target["tone"]=="soft"
    before["pages"][0]["blocks"][1].update(placement="pair",tone="soft",center=False)
    assert before==after
    click("Geri al")
    expect(page.frame_locator("#preview").locator(".schedule.pair")).to_have_count(0)
    click("Yinele")
    assert snapshot()==after
    click("Yerleşimi kilitle")
    expect(page.get_by_role("button",name="Bölüm düzenlerini karşılaştır")).to_have_count(0)
    click("Yerleşim kilidini aç")
    click("Bölüm varyantları")
    page.get_by_label("Varyant adı").fill("Akşam düzeni")
    click("Mevcut görünümü kaydet")
    expect(page.locator("#dialog")).not_to_be_visible()
    page.locator(".section-inspector summary").click()
    page.locator(".section-inspector").get_by_label("Köşe yarıçapı").fill("29")
    click("Bölüm varyantları")
    page.get_by_label("Varyant adı").fill("akşam düzeni")
    click("Mevcut görünümü kaydet")
    expect(page.locator("#dialog [role=status]")).to_contain_text("farklı bir ad")
    page.get_by_label("Varyant adı").fill("Yuvarlak")
    click("Mevcut görünümü kaydet")
    expect(page.locator("#dialog")).not_to_be_visible()
    assert snapshot()["sectionVariants"][1]["look"]["sectionStyle"]["base"]["radius"]==29
    page.wait_for_function("!dirty && !saving")
    page.reload()
    expect(page.frame_locator("#preview").locator(".schedule.pair")).to_be_visible()
    click("Bölümler")
    click("Gece programı")
    def choose(name):
        click("Bölüm varyantları")
        page.get_by_role("combobox",name="Varyant önizlemesi").select_option(label=name)
    section=page.frame_locator("#preview").locator(".schedule.pair")
    expect(section).to_have_css("border-radius","29px")
    original=snapshot()["pages"][0]["blocks"][1]["rows"]
    choose("Akşam düzeni")
    expect(page.frame_locator(".section-preview").locator(".schedule.pair")).not_to_have_css("border-radius","29px")
    expect(section).to_have_css("border-radius","29px")
    if os.getenv("FORMA_CAPTURE"):
        page.locator("#dialog").screenshot(path="/tmp/bolum-varyantlari.png")
    for width in (320,390,768,1440):
        page.set_viewport_size({"width":width,"height":920})
        assert page.locator("#dialog").evaluate("e=>e.scrollWidth<=e.clientWidth && e.offsetWidth<=innerWidth"),width
    click("Varyantı uygula")
    expect(section).not_to_have_css("border-radius","29px")
    assert snapshot()["pages"][0]["blocks"][1]["rows"]==original
    click("Geri al")
    expect(section).to_have_css("border-radius","29px")
    click("Yinele")
    choose("Yuvarlak")
    click("Varyantı uygula")
    expect(section).to_have_css("border-radius","29px")
    choose("Akşam düzeni")
    page.once("dialog",lambda d:d.accept())
    click("Mevcut görünümle güncelle")
    assert snapshot()["sectionVariants"][0]["look"]["sectionStyle"]["base"]["radius"]==29
    choose("Akşam düzeni")
    page.once("dialog",lambda d:d.accept())
    click("Varyantı sil")
    assert len(snapshot()["sectionVariants"])==1
    click("Dışa aktar ↓")
    with tempfile.TemporaryDirectory() as tmp,site_root(tmp) as exported:
        with page.expect_download() as download:
            click("Bu sayfa · HTML indir")
        download.value.save_as(Path(tmp)/"site.html")
        page.goto(exported+"site.html")
        expect(page.locator(".schedule.pair")).to_be_visible()
        expect(page.locator(".schedule.pair")).to_have_css("border-radius","29px")
        assert "Yuvarlak" not in page.content()
        for width in [320,390,768,1440]:
            page.set_viewport_size({"width":width,"height":920})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    browser.close()
