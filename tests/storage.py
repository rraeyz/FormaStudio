"""Gerçek kullanım ölçümü ve kalıcılık izni sonuçlarının yerel benzetimi."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root(http=True) as origin:
    driver, opts = engine(pw)
    browser = driver.launch(**opts)
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(origin + "FormaStudio.html")
    panel = page.locator(".storage-panel")
    status = panel.get_by_role("status")
    request = panel.get_by_role("button", name="Kalıcı depolama iste")

    def open_panel():
        page.locator("#files").click()
        expect(panel).to_be_visible()
        panel.scroll_into_view_if_needed()
        expect(status).not_to_be_empty()

    open_panel()
    if page.evaluate("!!navigator.storage?.estimate"):
        estimate = page.evaluate("()=>navigator.storage.estimate().catch(()=>null)")
        if estimate and estimate.get("quota") and "usage" in estimate:
            expect(panel.locator("meter")).to_be_visible()
    page.keyboard.press("Escape")
    page.evaluate("""()=>{
        window.calls=0;
        window.mode='deny';
        Object.defineProperty(navigator,'storage',{configurable:true,value:{
          estimate:async()=>({usage:95*1048576,quota:100*1048576}),
          persisted:async()=>mode==='allow',
          persist:async()=>{
            calls++;
            if(mode==='error')throw Error();
            return mode==='allow';
          }
        }});
    }""")
    open_panel()
    assert page.evaluate("calls") == 0
    expect(panel).to_contain_text("95 MiB / 100 MiB")
    expect(panel).to_contain_text("Alan azalıyor")
    expect(request).to_be_visible()
    for width in (320, 390, 768, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        assert panel.evaluate("el=>el.scrollWidth<=el.clientWidth+1"), width
        if os.getenv("FORMA_CAPTURE") and width == 390:
            panel.screenshot(path="/tmp/storage-390.png")
    request.click()
    expect(status).to_contain_text("kapalı")
    page.evaluate("mode='error'")
    request.click()
    expect(status).to_contain_text("İzin alınamadı")
    page.evaluate("mode='allow'")
    request.click()
    expect(status).to_contain_text("açık")
    expect(request).to_have_count(0)
    page.keyboard.press("Escape")
    open_panel()
    expect(status).to_contain_text("açık")
    assert page.evaluate("calls") == 3
    page.keyboard.press("Escape")
    page.evaluate("Object.defineProperty(navigator,'storage',{value:undefined})")
    open_panel()
    expect(status).to_contain_text("doğrulanamadı")
    expect(request).to_have_count(0)
    expect(panel.locator("meter")).to_be_hidden()
    expect(page.get_by_text("Tüm projeleri yedekle", exact=True)).to_be_enabled()
    notices = []
    page.on("dialog", lambda d: (notices.append(d.message), d.accept()))
    page.evaluate("""()=>{
        const read=File.prototype.text;
        File.prototype.text=async function(){
          File.prototype.text=read;
          throw new DOMException("I/O","NotReadableError");
        };
    }""")
    upload=page.locator(".dash-import input")
    backup={"name":"deneme.json","mimeType":"application/json","buffer":b"{"}
    original=page.evaluate("JSON.stringify(state)")
    for message in ("Dosyaya erişilemedi", "Geçerli bir FormaStudio JSON"):
        with page.expect_event("dialog"):
            upload.set_input_files(backup)
        assert message in notices[-1], notices
        assert page.evaluate("JSON.stringify(state)")==original
    assert not errors, errors
    browser.close()
