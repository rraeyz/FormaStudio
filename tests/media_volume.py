"""Round-trip a multi-megabyte workspace using deterministic image fixtures."""
import json
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    browser_type, options = engine(pw)
    browser = browser_type.launch(**options)
    first = browser.new_page(viewport={"width": 390, "height": 844})
    first.goto(origin+"studio.html")
    first.locator("#files").click()
    first.keyboard.press("Escape")
    first.evaluate("""() => {
        const canvas = document.createElement('canvas');
        canvas.width=800;canvas.height=600;
        const ctx=canvas.getContext('2d');
        const images=[];
        let seed=42;
        for(let n=0;n<32;n++){
            const bytes=ctx.createImageData(canvas.width,canvas.height);
            for(let i=0;i<bytes.data.length;i+=4){
                seed=(Math.imul(1664525,seed)+1013904223)>>>0;
                bytes.data[i]=seed&255;
                bytes.data[i+1]=(seed>>8)&255;
                bytes.data[i+2]=(seed>>16)&255;
                bytes.data[i+3]=255;
            }
            ctx.putImageData(bytes,0,0);
            images.push({src:canvas.toDataURL('image/jpeg',.82),name:'Örnek '+n});
        }
        state.media=mediaCollection(images);
        save(false);
    }""")
    first.wait_for_function("!saving && !dirty")
    first.evaluate("""change(p=>{p.brand='Önceki atölye';p.pages[0].image=state.media[0].src})""")
    first.locator("#files").click()
    first.locator(".dash-menu summary").first.click()
    first.locator("#modal").get_by_text("Sürüm geçmişi",exact=True).click()
    first.get_by_label("Sürüm adı").fill("İlk görsel")
    first.get_by_role("button",name="Sürümü kaydet").click()
    first.keyboard.press("Escape")
    first.evaluate("""change(p=>{p.brand='Yeni atölye';p.pages[0].image=state.media[1].src})""")
    first.wait_for_function("!saving && !dirty")
    first.reload()
    first.locator("#files").click()
    with first.expect_download() as download:
        first.get_by_text("Tüm projeleri yedekle", exact=True).click()
    path = download.value.path()
    data = json.loads(path.read_text())
    assert len(data["media"]) == 32 and path.stat().st_size > 10_000_000
    second = browser.new_page(viewport={"width": 390, "height": 844})
    second.goto(origin+"studio.html")
    second.locator("#files").click()
    second.once("dialog", lambda d: d.accept())
    second.locator(".dash-import input").set_input_files(path)
    expect(second.locator("dialog")).not_to_be_visible()
    second.wait_for_function("!saving && !dirty")
    second.reload()
    second.locator("#files").click()
    with second.expect_download() as restored:
        second.get_by_text("Tüm projeleri yedekle", exact=True).click()
    result = json.loads(restored.value.path().read_text())
    assert result["media"] == data["media"] and len(result["projects"]) == 2
    second.get_by_text("Medya", exact=True).click()
    expect(second.locator(".media-grid img")).to_have_count(12)
    for count in [24, 32]:
        second.get_by_text("Daha fazla göster", exact=True).click()
        expect(second.locator(".media-grid img")).to_have_count(count)
    second.locator(".media-grid img").last.scroll_into_view_if_needed()
    second.wait_for_function("document.querySelectorAll('.media-grid img')[31]?.naturalWidth === 800")
    second.keyboard.press("Escape")
    second.locator("#files").click()
    second.locator(".dash-menu").filter(has_text="Sürüm geçmişi").locator("summary").click()
    second.locator("#modal").get_by_text("Sürüm geçmişi",exact=True).click()
    expect(second.locator("#modal")).to_contain_text("İlk görsel")
    second.once("dialog",lambda d:d.accept())
    second.locator("#modal").get_by_role("button",name="Geri yükle",exact=True).click()
    second.wait_for_function("!saving&&!dirty&&current().brand==='Önceki atölye'")
    second.reload()
    second.wait_for_function("current()?.brand==='Önceki atölye'")
    assert second.evaluate("current().pages[0].image===state.media[0].src")
    assert second.evaluate("state.meta[state.active].history[0].project.pages[0].image===state.media[1].src")
    print(path.stat().st_size, "bayt, 32 görsel, iki ayrı profil, içerik eşleşti.")
    browser.close()
