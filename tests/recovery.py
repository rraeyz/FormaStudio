"""Isolated browser profiles for failed writes, damaged data and conflicting tabs."""
import json
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root


def brand(page):
    return page.get_by_role("textbox", name="Marka adı", exact=True)


def ready(page):
    expect(brand(page)).to_be_visible()


def accept(page, messages):
    def handle(dialog):
        messages.append(dialog.message)
        dialog.accept()
    page.on("dialog", handle)


with sync_playwright() as pw, site_root(http=True) as origin:
    browser_type, options = engine(pw)
    browser = browser_type.launch(**options)
    context = browser.new_context(viewport={"width": 390, "height": 844})
    p, other = context.new_page(), context.new_page()
    messages = []
    accept(p, messages)
    accept(other, messages)
    for page in [p, other]:
        page.goto(origin+"studio.html")
        ready(page)
    brand(p).fill("Önceki")
    brand(p).fill("Son kayıt")
    p.wait_for_function("!saving && !dirty")
    brand(other).fill("Başka sekme")
    other.wait_for_function("temporary && dirty && !saving")
    assert "Başka bir sekme" in messages[-1]
    other.locator("#files").click()
    expect(other.locator("#save-warning")).to_be_visible()
    with other.expect_download() as download:
        other.get_by_text("Tüm projeleri yedekle", exact=True).click()
    assert json.loads(download.value.path().read_text())["projects"][0]["brand"] == "Başka sekme"
    other.close()
    p.reload()
    expect(brand(p)).to_have_value("Son kayıt")

    # Fail a write, not the initial read. The prior transaction must remain intact.
    p.evaluate("""() => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function(...args) {
            IDBObjectStore.prototype.put = put;
            throw new DOMException('full', 'QuotaExceededError');
        };
    }""")
    brand(p).fill("Kaydedilecek")
    p.wait_for_function("dirty && !saving")
    assert "alanı dolu" in messages[-1]
    assert p.evaluate("(async()=> (await read()).projects[0].brand)()") == "Son kayıt"
    p.locator("#files").click()
    p.get_by_text("Kaydı tekrar dene", exact=True).click()
    expect(p.locator("#save-warning")).to_be_hidden()
    p.reload()
    expect(brand(p)).to_have_value("Kaydedilecek")

    p.evaluate("""() => new Promise((resolve,reject)=>{
        const tx=storage.transaction('workspace','readwrite');
        tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
        tx.objectStore('workspace').put({
            active:0,projects:[{version:999}, current()],meta:[{}, {folder:'Doğru',starred:true}]
        },'v2');
    })""")
    p.reload()
    ready(p)
    assert "1 / 2 proje kurtarıldı" in messages[-1]
    expect(brand(p)).to_have_value("Kaydedilecek")
    brand(p).fill("Geçici")
    p.locator("#files").click()
    with p.expect_download() as original:
        p.get_by_text("Özgün kaydı indir", exact=True).click()
    raw = json.loads(original.value.path().read_text())
    assert raw["projects"][0]["version"] == 999
    assert raw["projects"][1]["brand"] == "Kaydedilecek"
    with p.expect_download() as backup:
        p.get_by_text("Tüm projeleri yedekle", exact=True).click()
    valid = json.loads(backup.value.path().read_text())
    assert len(valid["projects"]) == 1 and valid["projects"][0]["brand"] == "Geçici"
    assert valid["meta"][0]["folder"] == "Doğru" and valid["meta"][0]["starred"]
    assert p.evaluate("(async()=> (await read()).projects.length)()") == 2
    browser.close()
    print("Sekme çakışması, benzetilmiş kota hatası, tekrar deneme ve kurtarma geçti.")
