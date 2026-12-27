"""Bölüm biçiminin kalıcılığı, cihaz aralıkları ve bağımsız çıktılar."""
import os
from pathlib import Path
import tempfile, subprocess
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(6500)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Torna · Mağaza")
    page.evaluate("()=>change(p=>{p.orders=true})")
    click("Bölümler")
    click("Atölyeden seçkiler")
    panel=page.locator(".section-inspector")
    panel.locator("summary").click()
    def field(name):
        return panel.get_by_label(name,exact=True)
    block=page.frame_locator("#preview").locator("#part-1")
    field("Zemin rengi").fill("#17332c")
    field("Yazı rengi").fill("#ffffff")
    field("Başlık boyutu").fill("48")
    field("Kartlar arası boşluk").fill("27")
    field("Köşe yarıçapı").fill("16")
    panel.get_by_role("combobox",name="Başlık yazı tipi",exact=True).select_option("serif")
    expect(block).to_have_css("background-color","rgb(23, 51, 44)")
    expect(block.locator("h2")).to_have_css("font-size","48px")
    expect(block.locator(".rows").first).to_have_css("gap","27px")
    if os.getenv("FORMA_CAPTURE"):
        block.scroll_into_view_if_needed()
        page.screenshot(path="/tmp/bolum-bicimi.png",animations="disabled")
    panel.get_by_role("combobox",name="Bölüm biçim aralığı",exact=True).select_option("tablet")
    field("Başlık boyutu").fill("36")
    expect(block.locator("h2")).to_have_css("font-size","36px")
    panel.get_by_role("combobox",name="Bölüm biçim aralığı",exact=True).select_option("phone")
    field("Başlık boyutu").fill("25")
    expect(block.locator("h2")).to_have_css("font-size","25px")
    field("Kartlar arası boşluk").fill("12")
    expect(block.locator(".rows").first).to_have_css("gap","12px")
    click("Bölüm aralığını sıfırla")
    expect(block.locator("h2")).to_have_css("font-size","48px")
    click("Geri al")
    expect(block.locator("h2")).to_have_css("font-size","25px")
    click("Yinele")
    expect(block.locator("h2")).to_have_css("font-size","48px")
    click("Geri al")
    page.wait_for_function("!dirty && !saving")
    page.reload()
    click("Bölümler")
    click("Atölyeden seçkiler")
    click("Bölüm varyantları")
    page.get_by_label("Varyant adı").fill("Özel Torna düzeni")
    click("Mevcut görünümü kaydet")
    for name,selector,desktop,mobile in [("Kapak","#intro h1",52,31),("İletişim","#contact h2",37,23)]:
        click("← Tüm bölümler")
        click(name)
        panel.locator("summary").click()
        field("Başlık boyutu").fill(str(desktop))
        field("Öğeler arası boşluk").fill("18")
        heading=page.frame_locator("#preview").locator(selector)
        expect(heading).to_have_css("font-size",f"{desktop}px")
        device=panel.get_by_role("combobox",name="Bölüm biçim aralığı",exact=True)
        device.select_option("phone")
        field("Başlık boyutu").fill(str(mobile))
        expect(heading).to_have_css("font-size",f"{mobile}px")
        device.select_option("base")
        if name=="Kapak":
            panel.locator("summary").click()
            action=page.locator(".action-inspector")
            action.locator("summary").click()
            def setting(label):
                if label in ("Klavye odağı","Üzerine gelince","Kapak düğmesi biçim aralığı"):
                    return action.get_by_role("combobox",name=label,exact=True)
                return action.get_by_label(label,exact=True)
            setting("Zemin rengi").fill("#143b40")
            setting("Yazı rengi").fill("#ffffff")
            setting("Yazı boyutu").fill("19")
            setting("Köşe yarıçapı").fill("8")
            setting("Klavye odağı").select_option("dashed")
            setting("Üzerine gelince").select_option("lift")
            setting("Geçiş süresi (ms)").fill("150")
            setting("Kapak düğmesi biçim aralığı").select_option("phone")
            setting("Yazı boyutu").fill("15")
            expect(page.frame_locator("#preview").locator("#intro .action")).to_have_css("font-size","15px")
            setting("Kapak düğmesi biçim aralığı").select_option("base")
        click("Bölüm varyantları")
        page.get_by_label("Varyant adı").fill("Sade")
        click("Mevcut görünümü kaydet")
        click("Bölüm varyantları")
        page.get_by_role("combobox",name="Varyant önizlemesi").select_option(label="Sade")
        preview=page.frame_locator(".section-preview")
        expect(preview.locator(selector)).to_be_visible()
        expect(preview.locator("main>section")).to_have_count(1)
        if name=="Kapak" and os.getenv("FORMA_CAPTURE"):
            page.locator("#dialog").screenshot(path="/tmp/kapak-varyanti.png")
        click("Varyantı uygula")
    expected=page.evaluate("current().sectionVariants")
    assert len(expected)==3
    click("Projeler")
    with page.expect_download() as backup:
        click("Aktif projenin JSON yedeğini indir")
    page=browser.new_page(viewport={"width":1440,"height":970})
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(7000)
    page.goto(origin+"FormaStudio.html")
    assert not page.evaluate("current().sectionVariants")
    click("Projeler")
    page.locator("dialog input[type=file]").set_input_files(backup.value.path())
    expect(page.locator("dialog")).not_to_be_visible()
    page.wait_for_function("!dirty && !saving")
    page.reload()
    page.wait_for_selector("#tabs button")
    assert expected and page.evaluate("current().sectionVariants")==expected
    click("Bölümler")
    click("Atölyeden seçkiler")
    click("Bölüm varyantları")
    page.get_by_role("combobox",name="Varyant önizlemesi").select_option(label="Özel Torna düzeni")
    expect(page.frame_locator(".section-preview").locator("#part-1")).to_have_css("border-radius","16px")
    click("Varyantı uygula")
    click("Dışa aktar ↓")

    def check_output():
        assert "Özel Torna düzeni" not in output.content()
        action=output.locator("#intro .action")
        expect(action).to_have_css("background-color","rgb(20, 59, 64)")
        expect(action).to_have_css("border-radius","8px")
        output.keyboard.press("Tab")
        action.focus()
        expect(action).to_have_css("outline-style","dashed")
        output.keyboard.press("Tab")
        output.emulate_media(reduced_motion="reduce")
        action.hover()
        expect(action).to_have_css("translate","none")
        output.emulate_media(reduced_motion="no-preference")
        action.hover()
        expect(action).to_have_css("translate","0px -4px")
        if os.getenv("FORMA_CAPTURE"):
            output.locator("#intro").screenshot(path="/tmp/kapak-dugmesi.png")
        section=output.locator("#part-1")
        for width in [320,360,390,430,680,681,768,1024,1025,1280,1440,1920]:
            output.set_viewport_size({"width":width,"height":860})
            expect(action).to_have_css("font-size","15px" if width<=680 else "19px")
            size=25 if width<=680 else 36 if width<=1024 else 48
            expect(section.locator("h2")).to_have_css("font-size",f"{size}px")
            expect(section).to_have_css("border-radius","16px")
            expect(section.locator(".rows").first).to_have_css("gap","12px" if width<=680 else "27px")
            expect(output.locator("#intro h1")).to_have_css("font-size","31px" if width<=680 else "52px")
            expect(output.locator("#contact h2")).to_have_css("font-size","23px" if width<=680 else "37px")
            for selector in ("#intro","#contact"):
                expect(output.locator(selector)).to_have_css("gap","18px")
            assert output.evaluate("document.documentElement.scrollWidth<=innerWidth"),width

    for label in ["Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir","Sunuculu site · ZIP indir"]:
        with page.expect_download() as download:
            click(label)
        folder=Path(tmp)/label.split()[0]
        folder.mkdir()
        if "HTML" in label:
            download.value.save_as(folder/"index.html")
        else:
            with ZipFile(download.value.path()) as archive:
                archive.extractall(folder)
        if label.startswith("Sunuculu"):
            env=dict(os.environ,PORT="0",PUBLIC_ORIGIN="",BIND_HOST="127.0.0.1",FORMA_DB=str(folder/"test.sqlite"))
            proc=subprocess.Popen(["node","server.mjs"],cwd=folder,env=env,stdout=subprocess.PIPE,text=True)
            try:
                output.goto(proc.stdout.readline().strip())
                check_output()
            finally:
                proc.terminate()
                proc.wait(timeout=8)
        else:
            output.goto(site+folder.name+"/index.html")
            check_output()
    assert not errors,errors
    browser.close()
