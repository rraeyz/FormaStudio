"""Eski sahip verisini yükselt ve yalıtılmış yönetici oturumlarını sına."""
import json
import os
from pathlib import Path
import secrets
import socket
import sqlite3
import subprocess
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine
from store_fixture import export

fixture = export.replace("fresh(7)", "fresh(4)").replace("for(const [name,value]", """
Object.assign(p.pages[0].blocks[1].rows[0],{articleBody:'İlk metin',articleSlug:'ilk'});
for(const [name,value]""")
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    root=Path(tmp)
    subprocess.run(["node","-e",fixture,tmp],check=True)
    (root/"node_modules").symlink_to(Path(os.getenv("FORMA_TEST_MODULES","accounts/node_modules")).resolve(),target_is_directory=True)
    with socket.socket() as listener:
        listener.bind(("127.0.0.1",0))
        port=listener.getsockname()[1]
    site="http://127.0.0.1:"+str(port)
    panel=site+"/panel.html"
    endpoint=site+"/api/owner/administrators"
    api=site+"/api/admin"
    origin={"Origin":site}
    env=dict(os.environ,PORT=str(port),BIND_HOST="127.0.0.1",PUBLIC_ORIGIN=site,FORMA_DB=str(root/"site.sqlite"),
             FORMA_OWNER_SECRET=secrets.token_urlsafe(48),FORMA_ADMIN_KEY=secrets.token_urlsafe(48))
    password=secrets.token_urlsafe(20)
    owner_email="owner@example.test"
    admin_email="admin@example.test"
    subprocess.run(["node","server.mjs","init"],cwd=tmp,env=env,check=True,text=True,
                   input=json.dumps(dict(email=owner_email,password=password)))
    with sqlite3.connect(root/"site.sqlite.owner.sqlite") as old:
        old.execute("DROP TABLE panel_accounts")
    driver, options=engine(pw)
    browser=driver.launch(**options)
    owner, admin, other=[browser.new_page(viewport={"width":390,"height":900}) for _ in range(3)]
    errors=[]
    for page in (owner,admin,other):
        page.set_default_timeout(8000)
        page.on("pageerror", lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
    def start():
        proc=subprocess.Popen(["node","server.mjs"],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
        assert proc.stdout.readline().strip()==site
        return proc
    def login(page,email,pw):
        page.goto(panel)
        page.locator("#ownerEmail").fill(email)
        page.locator("#ownerPassword").fill(pw)
        page.locator("#ownerLogin button").click()
        expect(page.locator("#panel")).to_be_visible()
    def accept(page,link,pw,ok=True):
        page.goto("about:blank")
        page.goto(link)
        expect(page.locator("#resetOwner")).to_be_visible()
        assert "#" not in page.url
        page.locator("#resetPassword").fill(pw)
        page.locator("#resetConfirm").fill(pw)
        page.locator("#resetOwner button").click()
        expect(page.locator("#status")).to_contain_text("kaydedildi" if ok else "yenilenemedi")
    server=start()
    try:
        assert admin.request.get(endpoint).status==403
        login(owner,owner_email,password)
        owner.locator("#administrators summary").click()
        assert owner.locator("#inviteRole option[value=inventory]").count()==0
        assert owner.request.post(endpoint,headers=origin,data=dict(action="invite",name="Ali",email="inv@example.test",role="inventory")).status==422
        owner.locator("#inviteRole").select_option("admin")
        owner.locator("#adminName").fill("Ece Demir")
        owner.locator("#adminEmail").fill(admin_email)
        owner.locator("#inviteAdmin button").click()
        expect(owner.locator("#inviteLink")).to_be_visible()
        first=owner.locator("#inviteLink").input_value()
        assert first.startswith(panel+"#davet=")
        owner.locator("#inviteHide").click()
        expect(owner.locator("#inviteLink")).to_have_value("")
        listed=owner.request.get(endpoint).json()
        assert len(listed["members"])==1 and "invitation" not in listed
        member=listed["members"][0]
        assert member["state"]=="pending"
        assert owner.request.post(endpoint,headers=origin,data=dict(action="invite",email=admin_email,name="Ece")).status==409
        assert owner.request.post(endpoint,headers={"Origin":"https://example.test"},data=dict(action="disable",id=member["id"])).status==403
        owner.get_by_role("button",name="Yeni bağlantı oluştur").click()
        expect(owner.locator("#inviteLink")).to_be_visible()
        invite=owner.locator("#inviteLink").input_value()
        owner.locator("#inviteHide").click()
        pw1=secrets.token_urlsafe(20)
        accept(other,first,pw1,False)
        # Yerel sahip kurtarma bağlantısı diğer hesapların davetlerini iptal etmemeli.
        subprocess.run(["node","server.mjs","owner-reset"],cwd=tmp,env=env,check=True,stdout=subprocess.PIPE)
        accept(admin,invite,pw1)
        accept(other,invite,pw1,False)
        login(admin,admin_email,pw1)
        expect(admin.locator("#identity")).to_contain_text("Ece Demir · Yönetici")
        for selector in ["#administrators","#activity","#access"]:
            expect(admin.locator(selector)).to_be_hidden()
        assert admin.request.get(endpoint).status==403
        assert admin.request.post(endpoint,headers=origin,data=dict(action="invite",name="Can",email="c@example.test")).status==403
        assert admin.request.post(api,headers=origin,data=dict(command="grant",role="operations",name="Can")).status==403
        assert admin.request.post(site+"/api/owner/sign-up/email",headers=origin,data={}).status==404
        my_sessions=admin.request.get(site+"/api/owner/sessions").json()
        assert len(my_sessions)==1 and my_sessions[0]["current"]
        assert owner.request.post(site+"/api/owner/sessions",headers=origin,data={"id":my_sessions[0]["id"]}).status==409
        admin.locator("#blogPanel > summary").click()
        expect(admin.locator("#blogEdit")).to_be_visible()
        admin.locator("#blogForm [name=title]").fill("Yeni başlık")
        admin.locator("#blogForm button").click()
        expect(admin.locator("#blogNotice")).to_have_text("Taslak kaydedildi.")
        admin.locator("#blogPublish").click()
        expect(admin.locator("#blogNotice")).to_have_text("Yazı yayımlandı.")
        action=owner.request.get(api).json()["activity"][0]
        assert action["actor"]=="Ece Demir" and action["role"]=="admin"
        owner.locator("#adminRefresh").click()
        expect(owner.locator("#adminList")).to_contain_text("Etkin")
        assert owner.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if os.getenv("FORMA_CAPTURE"):
            owner.locator("#administrators").screenshot(path="/tmp/admin-members.png")
        server.terminate()
        server.wait(timeout=8)
        # Önceki sürümde iki role izin veren kısıt ve mevcut oturumlar.
        with sqlite3.connect(root/"site.sqlite.owner.sqlite") as old:
            old.executescript("""
                ALTER TABLE panel_accounts RENAME TO previous;
                CREATE TABLE panel_accounts(id TEXT PRIMARY KEY, role TEXT CHECK(role IN ('owner','admin')),state TEXT);
                INSERT INTO panel_accounts SELECT * FROM previous;
                DROP TABLE previous;
            """)
        server=start()
        assert admin.request.get(api).json()["user"]["role"]=="admin"
        assert owner.request.get(api).json()["user"]["role"]=="owner"
        owner.get_by_role("button",name="Erişimi kapat",exact=True).click()
        expect(owner.locator("#adminList")).to_contain_text("Erişim kapalı")
        assert admin.request.get(api).status==401
        assert not admin.request.post(site+"/api/owner/sign-in/email",headers=origin,data=dict(email=admin_email,password=pw1)).ok
        assert admin.request.get(api).status==401
        owner.get_by_role("button",name="Yeniden davet et").click()
        expect(owner.locator("#inviteLink")).to_be_visible()
        pw2=secrets.token_urlsafe(20)
        accept(other,owner.locator("#inviteLink").input_value(),pw2)
        login(other,admin_email,pw2)
        assert admin.request.get(api).status==401
        events=owner.request.get(api).json()["activity"]
        changes=[e for e in events if e["action"].startswith("admin-")]
        assert [e["action"] for e in changes]==["admin-activate","admin-pending","admin-disable","admin-activate","admin-pending","admin-pending"]
        assert all(e["target"]=="Ece Demir · "+member["id"][:8] for e in changes)
        assert admin_email not in str(events) and invite not in str(events)
        assert "activity" not in other.request.get(api).json()
        owner.reload()
        expect(owner.locator("#events")).to_contain_text("Yönetici erişimini kapattı")
        writer_email="writer@example.test"
        assert owner.request.post(endpoint,headers=origin,data=dict(action="invite",name="Ada",email=writer_email,role="owner")).status==422
        if not owner.locator("#administrators").evaluate("el=>el.open"):
            owner.locator("#administrators summary").click()
        owner.locator("#inviteRole").select_option("content")
        owner.locator("#adminName").fill("Ada")
        owner.locator("#adminEmail").fill(writer_email)
        owner.locator("#inviteAdmin button").click()
        expect(owner.locator("#inviteLink")).to_be_visible()
        secret=secrets.token_urlsafe(20)
        accept(admin,owner.locator("#inviteLink").input_value(),secret)
        owner.locator("#inviteHide").click()
        login(admin,writer_email,secret)
        expect(admin.locator("#identity")).to_contain_text("Ada · İçerik görevlisi")
        limited=admin.request.get(api).json()
        assert set(limited)=={"brand","user","posts","reviews"}
        assert admin.request.get(endpoint).status==403
        assert admin.request.post(api,headers=origin,data=dict(command="grant",role="operations",name="Ada")).status==403
        post=api+"?post="+limited["posts"][0]
        for action in ["publish","cancel","schedule","revise","unpublish"]:
            assert admin.request.post(post,headers=origin,data=dict(action=action,version=2)).status==403
        admin.locator("#blogPanel > summary").click()
        for selector in ["#blogPublish","#blogTime","#access","#activity","#inventory","#requests","#numbers","#administrators"]:
            expect(admin.locator(selector)).to_be_hidden()
        admin.locator("#blogForm [name=title]").fill("İkinci taslak")
        admin.locator("#blogForm button").click()
        expect(admin.locator("#blogNotice")).to_have_text("Taslak kaydedildi.")
        latest=owner.request.get(api).json()["activity"][0]
        assert latest["actor"]=="Ada" and latest["role"]=="content" and latest["action"]=="blog-draft"
        owner.locator("#adminList li").filter(has_text=writer_email).get_by_role("button",name="Erişimi kapat").click()
        expect(owner.locator("#adminList")).to_contain_text("Erişim kapalı")
        assert admin.request.get(api).status==401
        server.terminate()
        server.wait(timeout=8)
        server=start()
        assert other.request.get(api).json()["user"]["role"]=="admin"
        change=dict(action="reassign",id=member["id"],previous="admin",state="active",role="content")
        assert other.request.post(endpoint,headers=origin,data=change).status==403
        for role in ["admin","owner","inventory"]:
            assert owner.request.post(endpoint,headers=origin,data={**change,"role":role}).status==422
        added=owner.request.post(post,headers=origin,data=dict(action="create",title="Yeni kayıt",articleBody="Kapsam denemesi"))
        assert added.status==201
        path=added.json()["path"]
        scoped=api+"?post="+path
        assert owner.request.post(endpoint,headers=origin,data={**change,"path":"yok.html"}).status==422
        owner.locator("#adminRefresh").click()
        expect(owner.locator("#inviteScope option")).to_have_count(3)
        entry=owner.locator("#adminList li").filter(has_text=admin_email)
        entry.locator("summary").click()
        apply=entry.get_by_role("button",name="Rolü değiştir ve davet et")
        expect(apply).to_be_disabled()
        entry.locator("select").first.select_option("content")
        entry.locator("select").last.select_option(path)
        apply.click()
        expect(owner.locator("#inviteLink")).to_be_visible()
        assert other.request.get(api).status==401
        assert owner.request.post(endpoint,headers=origin,data={**change,"role":"operations"}).status==409
        new_secret=secrets.token_urlsafe(20)
        accept(other,owner.locator("#inviteLink").input_value(),new_secret)
        login(other,admin_email,new_secret)
        expect(other.locator("#identity")).to_contain_text("Ece Demir · İçerik görevlisi")
        assert other.request.post(post,headers=origin,data=dict(action="publish",version=3)).status==403
        dashboard=other.request.get(api).json()
        assert set(dashboard)=={"brand","posts","reviews","user"}
        assert dashboard["posts"]==[path] and not dashboard["reviews"]
        assert other.request.get(post+"&version=1").status==403
        assert other.request.get(scoped).json()["reviews"]==[]
        assert other.request.post(scoped,headers=origin,data=dict(action="create",title="Yeni",articleBody="Deneme")).status==403
        other.locator("#blogPanel > summary").click()
        expect(other.locator("#blogNew")).to_be_hidden()
        expect(other.locator("#blogPost option")).to_have_count(1)
        other.locator("#blogForm [name=title]").fill("Kapsamlı taslak")
        with other.expect_response(lambda r: r.request.method=="POST" and "?post=" in r.url) as response:
            other.locator("#blogForm button").click()
        assert [item["path"] for item in response.value.json()["reviews"]]==[path]
        assert len(owner.request.get(api).json()["reviews"])==2
        server.terminate()
        server.wait(timeout=8)
        server=start()
        assert other.request.get(api).json()["posts"]==[path]
        owner.reload()
        expect(owner.locator("#events")).to_contain_text("Yönetici → İçerik görevlisi")
        owner.locator("#administrators > summary").click()
        owner.locator("#inviteRole").select_option("content")
        expect(owner.locator("#inviteScope")).to_be_visible()
        owner.locator("#inviteScope select").select_option(path)
        owner.locator("#adminName").fill("Sena")
        owner.locator("#adminEmail").fill("sena@example.test")
        owner.locator("#inviteAdmin button").click()
        expect(owner.locator("#inviteLink")).to_be_visible()
        guest=next(m for m in owner.request.get(endpoint).json()["members"] if m["name"]=="Sena")
        assert guest["path"]==path and guest["role"]=="content"
        owner.locator("#inviteHide").click()
        owner.locator("#inviteRole").select_option("publisher")
        owner.locator("#inviteScope select").select_option(path)
        owner.locator("#adminName").fill("Aslı")
        publisher_email="publisher@example.test"
        owner.locator("#adminEmail").fill(publisher_email)
        owner.locator("#inviteAdmin button").click()
        expect(owner.locator("#inviteLink")).to_be_visible()
        publisher=browser.new_page(viewport={"width":390,"height":880})
        publisher.set_default_timeout(8000)
        publisher.on("pageerror",lambda e:errors.append(str(e)))
        publisher.on("dialog",lambda d:d.accept())
        secret=secrets.token_urlsafe(20)
        accept(publisher,owner.locator("#inviteLink").input_value(),secret)
        login(publisher,publisher_email,secret)
        expect(publisher.locator("#identity")).to_contain_text("Aslı · Yayıncı")
        dashboard=publisher.request.get(api).json()
        assert set(dashboard)=={"brand","posts","reviews","user"} and dashboard["posts"]==[path]
        for selector in ["#requests","#numbers","#inventory","#activity","#administrators","#access","#blogNew"]:
            expect(publisher.locator(selector)).to_be_hidden()
        assert publisher.request.get(endpoint).status==403
        assert publisher.request.get(post).status==403
        assert publisher.request.post(post,headers=origin,data=dict(action="publish",version=1)).status==403
        assert publisher.request.post(scoped,headers=origin,data=dict(action="create",title="Yeni",articleBody="Metin")).status==403
        for command in ["grant","stock","complete","rating","vat"]:
            assert publisher.request.post(api,headers=origin,data=dict(command=command,id="deneme")).status==403
        publisher.locator("#blogPanel > summary").click()
        expect(publisher.locator("#blogForm [name=title]")).to_have_value("Kapsamlı taslak")
        publisher.locator("#blogPublish").click()
        expect(publisher.locator("#blogNotice")).to_have_text("Yazı yayımlandı.")
        assert "Kapsamlı taslak" in publisher.request.get(site+"/"+path).text()
        latest=owner.request.get(api).json()["activity"][0]
        assert latest["action"]=="blog-publish" and latest["role"]=="publisher"
        if os.getenv("FORMA_CAPTURE"):
            publisher.screenshot(path="/tmp/yayinci.png",full_page=True)
        publisher.locator("#blogUnpublish").click()
        expect(publisher.locator("#blogNotice")).to_contain_text("yayından kaldırıldı")
        assert publisher.request.get(site+"/"+path).status==404
        assert not errors,errors
    finally:
        server.terminate()
        server.wait(timeout=8)
        browser.close()
