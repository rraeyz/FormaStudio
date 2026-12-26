"""Exercise independent server exports with a disposable database."""
from pathlib import Path
import os
import secrets
import subprocess
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine

from store_fixture import export

with sync_playwright() as pw:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    for mode in ["contact", "shop"]:
        with tempfile.TemporaryDirectory() as root:
            subprocess.run(["node","-e",export,root,mode],check=True)
            key = secrets.token_urlsafe(32)
            env = dict(os.environ, PORT="0", FORMA_ADMIN_KEY=key, BIND_HOST="127.0.0.1",
                       PUBLIC_ORIGIN="", FORMA_DB=str(Path(root)/"test.sqlite"))
            server = subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
            try:
                url = server.stdout.readline().strip()
                page = browser.new_page()
                page.goto(url+"/panel.html")
                for name,msg in [("Seda Kaya","Hafta sonu teslimat yapıyor musunuz?"),
                                 ("Deniz Aydın","Yeni koleksiyon ne zaman gelecek?")]:
                    assert page.request.post(url+"/api/requests",headers={"Origin":url},
                        data=dict(name=name,kind="inbox",message=msg,email="deniz@example.test")).ok
                if mode=="shop":
                    assert page.request.post(url+"/api/requests",headers={"Origin":url},
                        data=dict(name="Ege Aksoy",kind="orders",message="",email="ege@example.test",
                                  items=[dict(id="urun0",qty=2)])).ok
                page.get_by_label("Yönetim anahtarı").fill(key)
                page.get_by_text("Giriş yap",exact=True).click()
                expect(page.locator("#panel")).to_be_visible()
                expect(page.locator("#inventory")).to_have_count(1)
                assert page.locator("#inventory").is_visible() == (mode=="shop")
                assert page.locator('option[value="orders"]').count() == int(mode=="shop")
                for width in [320,360,390,430,768,1024,1280,1440,1920]:
                    page.set_viewport_size({"width":width,"height":900})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
                    if os.getenv("FORMA_CAPTURE") and width in (390,1280) and mode=="shop":
                        page.screenshot(path=f"/tmp/isletme-{width}.png",full_page=True)
                page.locator('#numbers [data-kind="inbox"]').click()
                expect(page.locator("#records article")).to_have_count(2)
                page.locator("#query").fill("seda")
                expect(page.locator("#records article")).to_have_count(1)
                page.on("dialog",lambda d:d.accept())
                page.get_by_role("button",name="Tamamla",exact=True).click()
                expect(page.locator("#records")).to_contain_text("Tamamlandı")
                page.locator("#reload").click()
                page.get_by_text("Durum geçmişi · 2",exact=True).click()
                expect(page.locator("#records li").last).to_contain_text("Yeni → Tamamlandı")
                page.locator("#query").fill("")
                page.locator("#filter").select_option("new")
                expect(page.locator("#records article")).to_have_count(2 if mode=="shop" else 1)
                page.locator("#access summary").click()
                if mode=="shop":
                    page.get_by_label("Görevli adı").fill("Depo görevlisi")
                    page.get_by_label("Görevli rolü").select_option("inventory")
                    page.get_by_role("button",name="Anahtar oluştur").click()
                    issued=page.get_by_label("Yeni görevli anahtarı")
                    expect(issued).to_be_visible()
                    token=issued.input_value()
                    page.locator("#dismissKey").click()
                    expect(issued).to_have_value("")
                    worker=browser.new_page(viewport={"width":390,"height":850})
                    worker.goto(url+"/panel.html")
                    worker.locator("#pass").fill(token)
                    worker.locator("#login button").click()
                    expect(worker.locator("#inventory")).to_be_visible()
                    for selector in ["#requests","#numbers","#access","#activity"]:
                        expect(worker.locator(selector)).to_be_hidden()
                    assert not worker.locator("#records").inner_text()
                    assert worker.request.get(url+"/api/admin?appointment=x",headers={"Authorization":"Bearer "+token}).status==403
                    worker.locator("#stock input[type=number]").first.fill("3")
                    worker.on("dialog",lambda d:d.accept())
                    worker.locator("#stock").get_by_role("button",name="Güncelle").first.click()
                    expect(worker.locator("#stock article").first).to_contain_text("3 adet")
                    page.set_viewport_size({"width":320,"height":880})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                    if os.getenv("FORMA_CAPTURE"):
                        page.locator("#access").screenshot(path="/tmp/staff.png")
                    page.get_by_role("button",name="Erişimi kaldır").click()
                    expect(page.locator("#grants")).to_contain_text("Etkin görevli anahtarı yok")
                    page.locator("#activity summary").click()
                    events=page.locator("#events li")
                    expect(events.first).to_contain_text("Erişimi kaldırdı")
                    expect(events.nth(1)).to_contain_text("Stok miktarını değiştirdi")
                    expect(events.nth(1)).to_contain_text("Depo görevlisi")
                    assert token not in page.locator("#events").inner_text()
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                    worker.locator("#reload").click()
                    expect(worker.locator("#login")).to_be_visible()
                    worker.close()
                if mode=="contact":
                    expect(page.locator("#inventoryRole")).to_have_js_property("disabled",True)
                    expect(page.locator("#staffRole")).to_have_value("operations")
                    for i in range(24):
                        assert page.request.post(url+"/api/requests",headers={"Origin":url},
                            data=dict(name=f"İpek {i}",kind="inbox",message="Bilgi",email="info@example.test")).ok
                    with page.expect_response(lambda r: "/api/admin?" in r.url) as response:
                        page.locator("#reload").click()
                    data = response.value.json()
                    assert data["total"] == 25 and len(data["requests"]) == 24
                    expect(page.locator("#records article")).to_have_count(24)
                    expect(page.locator("#position")).to_have_text("1 / 2")
                    page.locator("#next").click()
                    expect(page.locator("#records article")).to_have_count(1)
                    expect(page.locator("#position")).to_have_text("2 / 2")
                    page.locator("#sort").select_option("oldest")
                    expect(page.locator("#records article").first).to_contain_text("Deniz Aydın")
                    page.locator("#query").fill("ipek 17")
                    expect(page.locator("#records article")).to_have_count(1)
                    expect(page.locator("#records")).to_contain_text("İpek 17")
                    expect(page.locator("#pagination")).to_be_hidden()
                    expect(page.locator('#numbers [data-kind="all"] b')).to_have_text("26")
                page.locator("#logout").click()
                expect(page.locator("#pass")).to_be_visible()
                page.close()
            finally:
                server.terminate()
                server.wait(timeout=10)
    browser.close()
