"""Chromium'da yalnızca geçici test adresine ait IndexedDB kotasını sınırla."""
import json
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with TemporaryDirectory() as profile, sync_playwright() as pw, site_root(http=True) as site:
    driver,options=engine(pw)
    if driver.name!="chromium":
        raise SystemExit("Bu senaryo Chromium depolama kotası denetimini gerektirir.")
    context=driver.launch_persistent_context(profile,viewport={"width":390,"height":844},**options)
    page=context.pages[0]
    page.set_default_timeout(8000)
    warnings=[]
    def handle(dialog):
        warnings.append(dialog.message)
        dialog.accept()
    page.on("dialog",handle)
    page.goto(site+"FormaStudio.html")
    brand=page.get_by_role("textbox",name="Marka adı",exact=True)
    brand.fill("Önceki proje")
    page.wait_for_function("!saving && !dirty")
    origin=page.evaluate("location.origin")
    context.close()
    context=driver.launch_persistent_context(profile,viewport={"width":390,"height":844},**options)
    page=context.pages[0]
    page.on("dialog",handle)
    session=context.new_cdp_session(page)
    session.send("Storage.overrideQuotaForOrigin",{"origin":origin,"quotaSize":131072})
    try:
        info=session.send("Storage.getUsageAndQuota",{"origin":origin})
        assert info["overrideActive"] and info["usage"]<info["quota"]==131072
        page.goto(site+"FormaStudio.html")
        brand=page.get_by_role("textbox",name="Marka adı",exact=True)
        expect(brand).to_have_value("Önceki proje")
        page.evaluate("""()=>{
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=768;
            const ctx=canvas.getContext('2d'),img=ctx.createImageData(768,768);
            for(let i=0;i<img.data.length;i+=65536)crypto.getRandomValues(img.data.subarray(i,i+65536));
            ctx.putImageData(img,0,0);
            state.media=mediaCollection([{src:canvas.toDataURL('image/jpeg',.88),name:'Kota'}]);
        }""")
        brand.fill("Yeni proje")
        page.wait_for_function("!saving")
        assert warnings and "alanı dolu" in warnings[-1]
        assert page.evaluate("dirty && !temporary")
        assert page.evaluate("async()=> (await read()).projects[0].brand")=="Önceki proje"
        page.locator("#files").click()
        with page.expect_download() as download:
            page.get_by_text("Tüm projeleri yedekle",exact=True).click()
        backup=json.loads(download.value.path().read_text())
        assert backup["projects"][0]["brand"]=="Yeni proje"
        assert len(backup["media"][0]["src"])>info["quota"]
    finally:
        session.send("Storage.overrideQuotaForOrigin",{"origin":origin})
    page.get_by_text("Kaydı tekrar dene",exact=True).click()
    expect(page.locator("#save-warning")).to_be_hidden()
    page.reload()
    expect(brand).to_have_value("Yeni proje")
    assert page.evaluate("state.media[0].src")==backup["media"][0]["src"]
    context.close()
