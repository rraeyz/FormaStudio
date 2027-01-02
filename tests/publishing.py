"""Bağımsız blog paketinde yayın akışını iki düzenleyici ve ziyaretçiyle sına."""
from pathlib import Path
import os
import hmac
import secrets
import sqlite3
import subprocess
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine
from store_fixture import export

fixture = export.replace("fresh(7)", "fresh(4)").replace("for(const [name,value]", """
p.url="https://example.org/";
const rows=p.pages[0].blocks[1].rows;
p.pages[0].blocks[1].recordFields=[{id:'f1',type:'text',label:'Rota',visible:true},
  {id:'f2',type:'text',label:'Harcama',visible:false}];
rows[0].recordValues={f1:'Bostanlı',f2:'İç bütçe'};
const route={kind:'features',title:'Rotalar',rows:[{title:'Kordon',body:'Sahil',tag:'İzmir',image:'',alt:'',recordBody:'Bisiklet rotası'}]};
p.pages[0].blocks.splice(2,0,route);
Object.assign(rows[0],{title:'İlk yazı',tag:'Eski kategori',articleBody:'Açılış metni',articleSlug:'ilk'});
Object.assign(rows[1],{title:'İkinci',articleBody:'Diğer yazı',articleSlug:'ikinci'});
for(const [name,value]""")

with tempfile.TemporaryDirectory() as root, sync_playwright() as pw:
    subprocess.run(["node","-e",fixture,root],check=True)
    key = secrets.token_urlsafe(32)
    db = Path(root)/"test.sqlite"
    legacy = "staff-"+secrets.token_hex(30)
    with sqlite3.connect(db) as old:
        old.execute("""CREATE TABLE staff_keys (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('operations','inventory')),
            digest TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL)""")
        digest = hmac.digest(key.encode(), ("staff:"+legacy).encode(), "sha256").hex()
        old.execute("INSERT INTO staff_keys VALUES ('old','Ege','operations',?,4102444800000)",(digest,))
    env = dict(os.environ, PORT="0", FORMA_ADMIN_KEY=key, BIND_HOST="127.0.0.1",
               PUBLIC_ORIGIN="", FORMA_DB=str(db))
    server = subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
    try:
        url = server.stdout.readline().strip()
        driver, options = engine(pw)
        browser = driver.launch(**options)
        page, other, visitor = [browser.new_page() for _ in range(3)]
        visitor.goto(url+"/kayit-kordon.html")
        expect(visitor.locator("h1")).to_have_text("Kordon")
        expect(visitor.locator("main")).to_contain_text("Bisiklet rotası")
        assert "İç bütçe" not in (Path(root)/"config.json").read_text()
        path = "yazi-ilk.html"
        api = url+"/api/admin"
        post = api+"?post="+path
        assert visitor.request.get(post).status == 401
        headers = {"Origin":url,"Authorization":"Bearer "+key}
        previous = visitor.request.get(api,headers={"Authorization":"Bearer "+legacy})
        assert previous.ok and previous.json()["user"]["name"] == "Ege"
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
            tab.locator("#blogPanel > summary").click()
            expect(tab.locator("#blogEdit")).to_be_visible()
            expect(tab.locator("#blogPost")).to_have_value(path)
        title = page.locator('#blogForm [name=title]')
        notice = page.locator("#blogNotice")
        save = page.locator("#blogForm button")
        category=page.locator('#blogForm [name=tag]')
        expect(category).to_have_value("Eski kategori")
        category.fill("Gezi ve kültür")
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
            assert "Gezi ve kültür" not in visitor.content()
        page.locator("#blogPublish").click()
        expect(notice).to_have_text("Yazı yayımlandı.")
        visitor.reload()
        expect(visitor.locator("h1")).to_have_text("Kıyı defteri")
        expect(visitor.locator(".category")).to_have_text("Gezi ve kültür")
        assert visitor.locator('script[type="application/ld+json"]').evaluate("e=>JSON.parse(e.textContent).articleSection")=="Gezi ve kültür"
        expect(visitor.locator("body")).to_contain_text("<mark>Satır</mark>")
        assert not visitor.locator("mark").count()
        expect(visitor.locator(".post-tags")).to_contain_text("Kent")
        expect(visitor.locator(".record-fields dd")).to_have_text("Bostanlı")
        assert "İç bütçe" not in visitor.content()
        visitor.goto(url+"/")
        for text in ["Kıyı defteri","Bir pazar sabahı","Ece Deniz","Gezi ve kültür"]:
            expect(visitor.locator("body")).to_contain_text(text)
        page.locator("#blogVersion").select_option("1")
        expect(title).to_have_value("İlk yazı")
        expect(category).to_have_value("Eski kategori")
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
        page.locator("#access summary").click()
        page.locator("#staffName").fill("Selin")
        page.locator("#staffRole").select_option("content")
        page.locator("#grantForm button").click()
        expect(page.locator("#issuedKey")).to_be_visible()
        token = page.locator("#issuedKey").input_value()
        page.locator("#dismissKey").click()
        limited = {**headers,"Authorization":"Bearer "+token}
        dashboard = visitor.request.get(api,headers=limited).json()
        assert set(dashboard) == {"brand","posts","user","reviews"}
        assert visitor.request.get(api+"?appointment=1",headers=limited).status == 403
        assert visitor.request.post(api,headers=limited,data=dict(command="grant",name="Ata",role="operations")).status == 403
        for action in ["publish","cancel","schedule","revise","unpublish"]:
            assert visitor.request.post(post,headers=limited,data=dict(action=action,version=8)).status == 403
        writer = browser.new_page(viewport={"width":360,"height":800})
        writer.goto(url+"/panel.html")
        writer.locator("#pass").fill(token)
        writer.locator("#login button").click()
        writer.locator("#blogPanel > summary").click()
        expect(writer.locator("#blogEdit")).to_be_visible()
        for selector in ["#blogPublish","#blogTime","#access","#activity","#inventory","#requests","#numbers"]:
            expect(writer.locator(selector)).to_be_hidden()
        writer.locator('#blogForm [name=title]').fill("Görevlinin yazısı")
        writer.locator("#blogForm button").click()
        expect(writer.locator("#blogNotice")).to_have_text("Taslak kaydedildi.")
        visitor.reload()
        expect(visitor.locator("h1")).to_have_text("İlk yazı")
        page.locator("#blogPost").select_option(path)
        expect(title).to_have_value("Görevlinin yazısı")
        activity = page.request.get(api,headers=headers).json()["activity"][0]
        assert activity["actor"] == "Selin" and activity["role"] == "content" and activity["action"] == "blog-draft"
        expect(page.locator("#blogCounts")).to_contain_text("1 inceleme")
        expect(writer.locator("#blogReview")).to_be_hidden()
        feedback = "Başlığa yer ekleyelim. <em>Kıyı</em>"
        page.locator("#blogNote").fill(feedback)
        expect(page.locator("#blogPublish")).to_be_disabled()
        expect(title).not_to_be_editable()
        page.locator("#blogReview button").click()
        expect(notice).to_have_text("Düzeltme istendi.")
        expect(page.locator("#blogCounts")).to_contain_text("1 düzeltme")
        writer.locator("#blogReload").click()
        expect(writer.locator("#blogFeedback")).to_contain_text(feedback)
        assert not writer.locator("#blogFeedback em").count()
        if os.getenv("FORMA_CAPTURE"):
            writer.locator("#blogPanel").screenshot(path="docs/yazi-duzeltme.png")
        snapshot = Path(root)/"snapshot.sqlite"
        restored = Path(root)/"restored.sqlite"
        for cmd in ["backup","verify","restore"]:
            subprocess.run(["node","server.mjs",cmd,str(snapshot)],cwd=root,
                           env=dict(env,FORMA_DB=str(restored if cmd=="restore" else db)),check=True,
                           stdout=subprocess.PIPE)
        with sqlite3.connect(restored) as copy:
            assert copy.execute("SELECT count(*) FROM staff_keys").fetchone()[0] == 0
            current, live = copy.execute("SELECT version,live FROM blog_entries WHERE path=?",(path,)).fetchone()
            assert copy.execute("SELECT note FROM blog_reviews WHERE path=? AND version=?",(path,current)).fetchone()[0] == feedback
            for ver, expected in [(current,"Görevlinin yazısı"), (live,"İlk yazı")]:
                row = copy.execute("SELECT content FROM blog_revisions WHERE path=? AND version=?",(path,ver)).fetchone()
                assert expected in row[0]
        visitor.reload()
        assert "Başlığa yer" not in visitor.content()
        expect(visitor.locator("h1")).to_have_text("İlk yazı")
        writer.locator('#blogForm [name=title]').fill("Görevlinin yazısı · Kıyı")
        writer.locator("#blogForm button").click()
        expect(writer.locator("#blogFeedback")).to_have_text("İnceleme bekliyor")
        page.locator("#blogReload").click()
        expect(title).to_have_value("Görevlinin yazısı · Kıyı")
        page.locator("#blogPublish").click()
        expect(notice).to_have_text("Yazı yayımlandı.")
        visitor.reload()
        expect(visitor.locator("h1")).to_have_text("Görevlinin yazısı · Kıyı")
        expect(page.locator("#blogCounts")).to_be_empty()
        assert "Başlığa yer" not in visitor.content()
        title.fill("Yeni yayın planı")
        save.click()
        expect(notice).to_have_text("Taslak kaydedildi.")
        schedule()
        page.locator("#blogUnpublish").click()
        expect(notice).to_have_text("Yazı yayından kaldırıldı.")
        expect(page.locator("#blogCancel")).to_be_hidden()
        expect(page.locator("#blogView")).to_be_hidden()
        assert visitor.request.get(url+"/"+path).status == 404
        listing = visitor.request.get(url+"/").text()
        assert path not in listing and "Görevlinin yazısı" not in listing
        assert "yazi-ikinci.html" in listing
        assert path not in visitor.request.get(url+"/sitemap.xml").text()
        page.locator("#blogPublish").click()
        expect(notice).to_have_text("Yazı yayımlandı.")
        visitor.reload()
        expect(visitor.locator("h1")).to_have_text("Yeni yayın planı")
        assert path in visitor.request.get(url+"/sitemap.xml").text()
        writer.locator("#blogNew summary").click()
        writer.locator("#blogCreate [name=title]").fill("İlk")
        writer.locator("#blogCreate [name=tag]").fill("Deniz ulaşımı")
        writer.locator("#blogCreate [name=articleBody]").fill("Ada vapurunda yaz akşamları")
        writer.locator("#blogCreate button").click()
        expect(writer.locator("#blogNotice")).to_have_text("Yeni taslak oluşturuldu.")
        new_path = "yazi-ilk-2.html"
        expect(writer.locator("#blogPost")).to_have_value(new_path)
        expect(writer.locator("#blogView")).to_be_hidden()
        assert visitor.request.get(url+"/"+new_path).status == 404
        for suffix in ["/","/sitemap.xml"]:
            result = visitor.request.get(url+suffix)
            assert result.ok and new_path not in result.text()
        page.locator("#reload").click()
        expect(page.locator("#blogPost")).to_contain_text(new_path)
        page.locator("#blogPost").select_option(new_path)
        expect(title).to_have_value("İlk")
        expect(page.locator("#blogFeedback")).to_have_text("İnceleme bekliyor")
        page.locator("#blogPublish").click()
        expect(notice).to_have_text("Yazı yayımlandı.")
        visitor.goto(url+"/")
        visitor.locator('#part-1 a[href="'+new_path+'"]').click()
        expect(visitor.locator("h1")).to_have_text("İlk")
        expect(visitor.locator("body")).to_contain_text("Ada vapurunda yaz akşamları")
        expect(visitor.locator(".category")).to_have_text("Deniz ulaşımı")
        assert "https://example.org/"+new_path in visitor.request.get(url+"/sitemap.xml").text()
        page.locator("#blogUnpublish").click()
        expect(notice).to_have_text("Yazı yayından kaldırıldı.")
        assert visitor.request.get(url+"/"+new_path).status == 404
        for suffix in ["/","/sitemap.xml"]:
            assert new_path not in visitor.request.get(url+suffix).text()
        page.locator("#blogPublish").click()
        expect(notice).to_have_text("Yazı yayımlandı.")
        page.locator("#blogNew summary").click()
        page.locator("#blogCreate [name=title]").fill("İlk")
        page.locator("#blogCreate [name=articleBody]").fill("Bekleyen yeni yazı")
        page.locator("#blogCreate button").click()
        expect(notice).to_have_text("Yeni taslak oluşturuldu.")
        expect(page.locator("#blogPost")).to_have_value("yazi-ilk-3.html")
        page.locator("#grants article").filter(has_text="Selin").locator("button").click()
        expect(page.locator("#grants")).not_to_contain_text("Selin")
        assert visitor.request.get(post,headers=limited).status == 401
        server.terminate()
        server.wait()
        # Aynı veri tabanını, yazı bölümünün önüne yeni bir bölüm ekleyen paketle aç.
        moved = fixture.replace("for(const [name,value]", """
const added=structuredClone(p.pages[0].blocks[1]);
added.title="Etkinlikler";
added.rows=[{...added.rows[0],title:"Yürüyüş",articleSlug:"yuruyus"}];
p.pages[0].blocks.splice(1,0,added);
for(const [name,value]""")
        subprocess.run(["node","-e",moved,root],check=True)
        server = subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
        url = server.stdout.readline().strip()
        visitor.goto(url+"/")
        assert visitor.locator('#part-1 a[href="'+new_path+'"]').count() == 0
        visitor.locator('#part-2 a[href="'+new_path+'"]').click()
        expect(visitor.locator("body")).to_contain_text("Ada vapurunda yaz akşamları")
        expect(visitor.locator(".category")).to_have_text("Deniz ulaşımı")
        assert visitor.locator('a[href="index.html#part-2"]').count() > 0
        assert visitor.request.get(url+"/yazi-ilk-3.html").status == 404
        assert "yazi-ilk-3.html" not in visitor.request.get(url+"/sitemap.xml").text()
        assert visitor.request.get(url+"/api/admin?post=yazi-ilk-3.html",headers=headers).json()["row"]["articleBody"] == "Bekleyen yeni yazı"
        browser.close()
    finally:
        server.terminate()
        server.wait()
