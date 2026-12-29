"""IndexedDB kullanılamıyorsa eski sekme daha güncel çalışma alanını ezmemeli."""
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root
import json

with sync_playwright() as pw, site_root(http=True) as origin:
    driver, opts = engine(pw)
    browser = driver.launch(**opts)
    for locked in (True, False):
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        ctx.add_init_script("Object.defineProperty(window,'indexedDB',{value:undefined})")
        if not locked:
            ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        tabs = [ctx.new_page(), ctx.new_page()]
        messages = []
        for tab in tabs:
            tab.on("dialog", lambda d: (messages.append(d.message), d.accept()))
            tab.goto(origin + "FormaStudio.html")
            tab.wait_for_selector("#tabs button")
            assert tab.evaluate("!storage && !temporary")
        first, second = tabs
        has_locks = first.evaluate("!!navigator.locks?.request")
        if has_locks:
            # İki sekmenin değişikliklerini aynı kilit kuyruğuna al.
            first.evaluate("""async()=>{
              await new Promise(ready=>navigator.locks.request('formastudio.v2',()=>{
                ready();
                return new Promise(resolve=>window.releaseWrite=resolve);
              }));
            }""")
        def edit(tab, name):
            tab.get_by_role("textbox", name="Marka adı", exact=True).fill(name)
        edit(first, "İlk düzenleme")
        edit(first, "Güncel proje")
        edit(second, "Diğer sekme")
        if has_locks:
            first.evaluate("window.releaseWrite()")
        first.wait_for_function("!dirty && !saving")
        second.wait_for_function("temporary && dirty && !saving")
        assert any("Başka bir sekme" in text for text in messages), messages
        expect(first.locator("#files")).to_have_attribute("data-record","Kayıtlı")
        expect(second.locator("#files")).to_have_attribute("data-record","Çakışma")
        expect(second.locator("#files")).to_have_accessible_description("Kayıt çakışması")
        second.locator("#files").click()
        expect(second.locator("#save-warning")).to_be_visible()
        with second.expect_download() as ready:
            second.get_by_text("Tüm projeleri yedekle", exact=True).click()
        assert json.loads(ready.value.path().read_text())["projects"][0]["brand"] == "Diğer sekme"
        first.reload()
        expect(first.get_by_role("textbox", name="Marka adı", exact=True)).to_have_value("Güncel proje")
        print("Yerel kayıt çakışması korundu. Web Locks", has_locks)
        ctx.close()
    browser.close()
