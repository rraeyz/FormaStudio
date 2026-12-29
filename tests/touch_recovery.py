"""Dokunma benzetimi ile çevrimdışı kayıt, kota hatası ve farklı profilde kurtarma."""
import os
import json
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root(http=True) as origin:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    errors = []
    notices = []
    blocked = []
    def reject_network(route):
        blocked.append(route.request.url)
        route.abort()

    def offline_studio(width):
        context = browser.new_context(viewport={"width": width, "height": 844},
                                      is_mobile=driver.name != "firefox", has_touch=True)
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("dialog", lambda d: (notices.append(d.message), d.accept()))
        page.goto(origin + "FormaStudio.html")
        brand = page.get_by_role("textbox", name="Marka adı", exact=True)
        expect(brand).to_be_visible()
        # WebKit'te set_offline, yerel Blob okumalarını da engelliyor.
        if driver.name=="webkit":
            context.route("http://**",reject_network)
            context.route("https://**",reject_network)
        else:
            context.set_offline(True)
        return page, brand

    page, brand = offline_studio(390)
    brand.tap()
    brand.fill("Son sağlam kayıt")
    page.wait_for_function("!saving && !dirty")
    page.evaluate("""()=>{
        const put=IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put=function(){
            IDBObjectStore.prototype.put=put;
            throw new DOMException('full','QuotaExceededError');
        };
    }""")
    brand.fill("Kurtarılacak çalışma")
    page.wait_for_function("dirty && !saving")
    assert len(notices)==1 and "alanı dolu" in notices[0], notices
    assert page.evaluate("async()=> (await read()).projects[0].brand")=="Son sağlam kayıt"
    page.locator("#files").tap()
    expect(page.locator("#save-warning")).to_be_visible()
    if os.getenv("FORMA_CAPTURE"):
        page.locator("#save-warning").scroll_into_view_if_needed()
        page.screenshot(path="/tmp/touch-recovery.png")
    with page.expect_download() as saved:
        page.locator("#save-rescue").tap()
    page.get_by_text("Kaydı tekrar dene", exact=True).tap()
    page.wait_for_function("!saving && !dirty")
    expect(page.locator("#save-warning")).to_be_hidden()
    expect(page.locator("#save-rescue")).to_be_hidden()
    restored, title = offline_studio(320)
    restored.locator("#files").tap()
    data=saved.value.path().read_bytes()
    snapshot=json.loads(data)
    assert snapshot["projects"][snapshot["active"]]["brand"]=="Kurtarılacak çalışma"
    restored.locator(".dash-import input").set_input_files({
        "name":saved.value.suggested_filename,"mimeType":"application/json","buffer":data})
    expect(restored.locator("#dialog"), str(notices)).not_to_be_visible(timeout=12000)
    expect(title).to_have_value("Kurtarılacak çalışma")
    restored.wait_for_function("!saving && !dirty")
    for tab in (page, restored):
        if driver.name=="webkit":
            tab.context.unroute_all()
        else:
            tab.context.set_offline(False)
        tab.reload()
        expect(tab.get_by_role("textbox",name="Marka adı",exact=True)).to_have_value("Kurtarılacak çalışma")
        assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert len(notices)==2 and not errors and not blocked,(notices,errors,blocked)
    browser.close()
