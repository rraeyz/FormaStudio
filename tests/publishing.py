"""Bağımsız blog paketinde yayın akışını iki düzenleyici ve ziyaretçiyle sına."""
from pathlib import Path
import os
import secrets
import sqlite3
import subprocess
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine
from store_fixture import export

fixture = export.replace("fresh(7)", "fresh(4)").replace("for(const [name,value]", """
const rows=p.pages[0].blocks[1].rows;
Object.assign(rows[0],{title:'İlk yazı',articleBody:'Açılış metni',articleSlug:'ilk'});
Object.assign(rows[1],{title:'İkinci',articleBody:'Diğer yazı',articleSlug:'ikinci'});
for(const [name,value]""")

with tempfile.TemporaryDirectory() as root, sync_playwright() as pw:
    subprocess.run(["node","-e",fixture,root],check=True)
    key = secrets.token_urlsafe(32)
    db = Path(root)/"test.sqlite"
    env = dict(os.environ, PORT="0", FORMA_ADMIN_KEY=key, BIND_HOST="127.0.0.1",
               PUBLIC_ORIGIN="", FORMA_DB=str(db))
    server = subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
    try:
        url = server.stdout.readline().strip()
        driver, options = engine(pw)
        browser = driver.launch(**options)
        page, other, visitor = [browser.new_page() for _ in range(3)]
        path = "yazi-ilk.html"
        api = url+"/api/admin"
        post = api+"?post="+path
        assert visitor.request.get(post).status == 401
        headers = {"Origin":url,"Authorization":"Bearer "+key}
        grant = page.request.post(api,headers=headers,data=dict(command="grant",role="operations",name="Deniz"))
        worker = {**headers,"Authorization":"Bearer "+grant.json()["issued"]}
        assert visitor.request.get(post,headers=worker).status == 403
        assert visitor.request.post(post,headers=worker,data=dict(action="publish",version=1)).status == 403
        assert page.request.post(post,headers=headers,data=dict(action="schedule",version=1,time=1)).status == 422
        for tab in [page,other]:
            tab.on("dialog",lambda d:d.accept())
            tab.goto(url+"/panel.html")
            tab.locator("#pass").fill(key)
            tab.locator("#login button").click()
            tab.locator("#blogPanel summary").click()
            expect(tab.locator("#blogEdit")).to_be_visible()
            expect(tab.locator("#blogPost")).to_have_value(path)
        title = page.locator('#blogForm [name=title]')
        notice = page.locator("#blogNotice")
        save = page.locator("#blogForm button")
        title.fill("Kıyı defteri")
        for name,value in dict(articleAuthor="Ece Deniz",articleTags="Kent, Kıyı",body="Bir pazar sabahı",
                               articleBody="Deniz kıyısında\n\n<mark>Satır</mark>").items():
            page.locator("#blogForm [name="+name+"]").fill(value)
        save.click()
        expect(notice).to_have_text("Taslak kaydedildi.")
        stale = other.locator('#blogForm [name=title]')
        stale.fill("Yerel değişiklik")
        other.locator("#blogForm button").click()
        expect(other.locator("#blogNotice")).to_contain_text("başka bir sekmede")
        expect(stale).to_have_value("Yerel değişiklik")
        for suffix in ["/","/"+path]:
            visitor.goto(url+suffix)
            expect(visitor.locator("body")).to_contain_text("İlk yazı")
            assert "Kıyı defteri" not in visitor.content()
        page.locator("#blogPublish").click()
        expect(notice).to_have_text("Yazı yayımlandı.")
        visitor.reload()
        expect(visitor.locator("h1")).to_have_text("Kıyı defteri")
        expect(visitor.locator("body")).to_contain_text("<mark>Satır</mark>")
        assert not visitor.locator("mark").count()
        expect(visitor.locator(".post-tags")).to_contain_text("Kent")
        visitor.goto(url+"/")
        for text in ["Kıyı defteri","Bir pazar sabahı","Ece Deniz"]:
            expect(visitor.locator("body")).to_contain_text(text)
        page.locator("#blogVersion").select_option("1")
        expect(title).to_have_value("İlk yazı")
        save.click()
        expect(notice).to_have_text("Taslak kaydedildi.")

        def schedule():
            when = page.evaluate("() => new Date(Date.now()+3*86400000).toISOString().slice(0,16)")
            page.locator("#blogTime").fill(when)
            page.locator("#blogSchedule").click()
            expect(notice).to_have_text("Yayın planlandı.")

        schedule()
        page.locator("#blogCancel").click()
        expect(notice).to_have_text("Plan kaldırıldı.")
        schedule()
        title.fill("Sonraki taslak")
        save.click()
        expect(notice).to_have_text("Taslak kaydedildi.")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            page.set_viewport_size({"width":width,"height":920})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        if os.getenv("FORMA_CAPTURE"):
            page.set_viewport_size({"width":1024,"height":1300})
            page.locator("#blogPanel").screenshot(path="docs/yazi-yonetimi.png")
        visitor.reload()
        expect(visitor.locator("body")).to_contain_text("Kıyı defteri")
        with sqlite3.connect(db) as conn:
            conn.execute("UPDATE blog_entries SET publish_at=1 WHERE path=?",(path,))
        for suffix in ["/","/"+path]:
            visitor.goto(url+suffix)
            expect(visitor.locator("body")).to_contain_text("İlk yazı")
            assert "Sonraki taslak" not in visitor.content()
        page.locator("#blogReload").click()
        expect(notice).to_have_text("Yazı yüklendi.")
        expect(title).to_have_value("Sonraki taslak")
        expect(page.locator("#blogCancel")).to_be_hidden()
        page.locator("#blogPost").select_option("yazi-ikinci.html")
        expect(title).to_have_value("İkinci")
        browser.close()
    finally:
        server.terminate()
        server.wait()
