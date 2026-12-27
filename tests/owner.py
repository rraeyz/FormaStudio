"""Yerel site sahibinin mağaza ve görevli oturumlarından ayrılması."""
import os
from pathlib import Path
import secrets
import socket
import subprocess
import tempfile
from playwright.sync_api import sync_playwright,expect
from runtime import engine
from store_fixture import export

with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    root=Path(tmp)
    customers=not os.getenv("FORMA_OWNER_ONLY")
    subprocess.run(["node","-e",export,tmp,"customers" if customers else "shop"],check=True)
    modules=Path(os.getenv("FORMA_TEST_MODULES","accounts/node_modules")).resolve()
    (root/"node_modules").symlink_to(modules,target_is_directory=True)
    with socket.socket() as s:
        s.bind(("127.0.0.1",0))
        port=s.getsockname()[1]
    email="owner@example.test"
    password=secrets.token_urlsafe(24)
    def new_tab():
        tab=browser.new_page(viewport={"width":390,"height":860})
        tab.set_default_timeout(8000)
        return tab
    p=new_tab()
    wizard=subprocess.Popen(["node","kur.mjs"],cwd=root,stdout=subprocess.PIPE,text=True)
    try:
        p.goto(wizard.stdout.readline().strip())
        p.locator("#port").fill(str(port))
        p.locator("#useOwner").check()
        p.locator("#email").fill(email)
        p.locator("#password").fill(password)
        p.locator("#confirm").fill(password+"1")
        p.locator("#save").click()
        expect(p.locator("#notice")).to_contain_text("uyuşmuyor")
        p.locator("#confirm").fill(password)
        p.locator("#save").click()
        expect(p.locator("#ownerDone")).to_be_visible(timeout=16000)
        expect(p.locator("#key")).to_have_value("")
        assert wizard.wait(timeout=8)==0
    finally:
        if wizard.poll() is None:
            wizard.terminate()
            wizard.wait()
    settings=(root/"yerel-veri/ayarlar.env").read_text()
    assert password not in settings
    master=dict(line.split("=",1) for line in settings.splitlines())["FORMA_ADMIN_KEY"]
    assert (root/"yerel-veri/site.sqlite.owner.sqlite").is_file()
    def check_panel(ok,expected,**overrides):
        result=subprocess.run(["node","--env-file=yerel-veri/ayarlar.env","denetle.mjs"],cwd=root,
            env={**os.environ,"PUBLIC_ORIGIN":"https://site.example",**overrides},text=True,capture_output=True)
        output=result.stdout+result.stderr
        assert master not in output and password not in output
        assert (result.returncode==0)==ok and expected in output, output
    check_panel(True,"yerel ayarlar uygun")
    check_panel(False,"PUBLIC_ORIGIN",PUBLIC_ORIGIN="http://site.example")
    check_panel(False,"BIND_HOST",BIND_HOST="0.0.0.0")
    check_panel(False,"bağımsız",FORMA_OWNER_SECRET=master)
    check_panel(False,"public dışında",FORMA_DB="public/kayip.sqlite")
    assert not (root/"public/kayip.sqlite").exists()
    server=subprocess.Popen(["node","baslat.mjs"],cwd=root,stdout=subprocess.PIPE,text=True)
    try:
        site=server.stdout.readline().strip()
        api=site+"/api/admin"
        panel=site+"/panel.html"
        headers={"Origin":site}
        def login(tab,pw):
            tab.goto(panel)
            tab.locator("#ownerEmail").fill(email)
            tab.locator("#ownerPassword").fill(pw)
            tab.locator("#ownerLogin button").click()
        assert p.request.get(api,headers={"Authorization":"Bearer "+master}).status==401
        assert p.request.post(site+"/api/owner/sign-up/email",headers=headers,data={}).status==404
        if customers:
            client=new_tab()
            assert client.request.post(site+"/api/auth/sign-up/email",headers=headers,
                data=dict(name="Deneme",email=email,password=secrets.token_urlsafe(20))).ok
            assert client.request.get(site+"/api/customer").json()["customer"]["email"]==email
            assert client.request.get(api).status==401
        login(p,password)
        expect(p.locator("#panel")).to_be_visible()
        assert p.locator("#inviteRole option[value=content]").count()==0
        assert p.request.post(site+"/api/owner/administrators",headers=headers,
            data=dict(action="invite",name="Ada",email="editor@example.test",role="content")).status==422
        if customers:
            assert p.request.get(site+"/api/customer").json()=={"customer":None}
        cookie=next(c for c in p.context.cookies() if c["name"].startswith("forma-owner-") and "session_token" in c["name"])
        assert cookie["httpOnly"] and cookie["sameSite"]=="Strict" and cookie["path"]=="/api"
        assert p.request.post(site+"/api/owner/sign-out",headers={"Origin":"https://other.example"},data={}).status==403
        assert p.request.get(api).json()["user"]["role"]=="owner"
        p.reload()
        expect(p.locator("#panel")).to_be_visible()
        grant=p.request.post(api,headers=headers,data=dict(command="grant",role="inventory",name="Depo"))
        assert grant.ok
        worker={"Authorization":"Bearer "+grant.json()["issued"]}
        assert p.request.get(api,headers=worker).json()["user"]["role"]=="inventory"
        second=new_tab()
        login(second,password)
        expect(second.locator("#panel")).to_be_visible()
        sessions=site+"/api/owner/sessions"
        assert p.request.get(sessions,headers=worker).status==403
        if customers:
            assert client.request.get(sessions).status==401
        rows=p.request.get(sessions).json()
        assert len(rows)==2 and all(set(r)=={"current","id","browser","created","expires"} for r in rows)
        current=next(r["id"] for r in rows if r["current"])
        other=next(r["id"] for r in rows if not r["current"])
        assert p.request.post(sessions,headers=headers,data={"id":current}).status==409
        p.locator("#sessions summary").click()
        expect(p.locator("#sessionList li")).to_have_count(2)
        p.once("dialog",lambda d:d.accept())
        p.locator("#sessionList button").click()
        expect(p.locator("#sessionList li")).to_have_count(1)
        assert second.request.get(api).status==401
        assert p.request.post(sessions,headers=headers,data={"id":other}).status==409
        assert p.request.get(api).ok
        login(second,password)
        expect(second.locator("#panel")).to_be_visible()
        p.locator("#sessionRefresh").click()
        expect(p.locator("#sessionList li")).to_have_count(2)
        p.locator("#security summary").click()
        p.locator("#oldPassword").fill(password)
        password=secrets.token_urlsafe(24)
        p.locator("#newPassword").fill(password)
        p.locator("#ownerChange button").click()
        expect(p.locator("#status")).to_contain_text("Parola değiştirildi")
        assert second.request.get(api).status==401
        expect(p.locator("#sessionList li")).to_have_count(1)
        assert p.request.get(api).ok
        p.locator("#logout").click()
        expect(p.locator("#ownerLogin")).to_be_visible()
        assert p.request.get(api).status==401
        if os.getenv("FORMA_CAPTURE"):
            p.screenshot(path="/tmp/owner-login.png")
        login(p,password)
        expect(p.locator("#panel")).to_be_visible()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert p.request.post(site+"/api/owner/request-password-reset",headers=headers,data={"email":email}).status==404
        def request_link():
            link=subprocess.check_output(["node","baslat.mjs","--parola-yenile"],cwd=root,text=True,timeout=15).strip()
            assert link.startswith(panel+"#yenile=")
            return link
        first=request_link()
        latest=request_link()
        reset=new_tab()
        password=secrets.token_urlsafe(24)
        def submit_reset(link):
            reset.goto(link)
            expect(reset.locator("#resetOwner")).to_be_visible()
            assert "#" not in reset.url
            reset.locator("#resetPassword").fill(password)
            reset.locator("#resetConfirm").fill(password)
            reset.locator("#resetOwner button").click()
        submit_reset(first)
        expect(reset.locator("#status")).to_contain_text("yenilenemedi")
        assert p.request.get(api).ok
        reset.goto("about:blank")
        submit_reset(latest)
        expect(reset.locator("#status")).to_contain_text("Parola yenilendi")
        assert p.request.get(api).status==401
        reset.goto("about:blank")
        submit_reset(latest)
        expect(reset.locator("#status")).to_contain_text("yenilenemedi")
        login(p,password)
        expect(p.locator("#panel")).to_be_visible()
        if customers:
            assert client.request.get(site+"/api/customer").json()["customer"]["email"]==email
        # Önceki beş sahip girişi aynı IP sınırını doldurdu. Yeni süreçte
        # kalıcı sahip oturumunu ve davetli rolleri ayrıca kontrol et.
        server.terminate()
        server.wait(timeout=8)
        server=subprocess.Popen(["node","baslat.mjs"],cwd=root,stdout=subprocess.PIPE,text=True)
        assert server.stdout.readline().strip()==site
        p.reload()
        expect(p.locator("#identity")).to_contain_text("Site sahibi")
        p.locator("#administrators summary").click()
        for role,label in [("inventory","Stok görevlisi"),("operations","İşletme görevlisi")]:
            mailbox=role+"@example.test"
            p.locator("#inviteRole").select_option(role)
            p.locator("#adminName").fill("Deniz")
            p.locator("#adminEmail").fill(mailbox)
            p.locator("#inviteAdmin button").click()
            expect(p.locator("#inviteLink")).to_be_visible()
            account=new_tab()
            account.goto(p.locator("#inviteLink").input_value())
            p.locator("#inviteHide").click()
            account_password=secrets.token_urlsafe(24)
            account.locator("#resetPassword").fill(account_password)
            account.locator("#resetConfirm").fill(account_password)
            account.locator("#resetOwner button").click()
            expect(account.locator("#status")).to_contain_text("kaydedildi")
            account.locator("#ownerEmail").fill(mailbox)
            account.locator("#ownerPassword").fill(account_password)
            account.locator("#ownerLogin button").click()
            expect(account.locator("#identity")).to_contain_text("Deniz · "+label)
            data=account.request.get(api).json()
            assert data["user"]["role"]==role
            assert "staff" not in data and "activity" not in data
            assert account.request.post(api,headers=headers,data=dict(command="grant",role="operations",name="Can")).status==403
            assert account.request.get(site+"/api/owner/administrators").status==403
            if role=="inventory":
                assert set(data)=={"brand","user","stock"}
                assert account.request.get(api+"?appointment=1").status==403
                assert account.request.post(api,headers=headers,data=dict(command="confirm",id="1")).status==403
                expect(account.locator("#requests")).to_be_hidden()
                product=data["stock"][0]
                card=account.locator("#stock article").first
                card.locator("input").first.fill("1")
                account.once("dialog",lambda dialog:dialog.accept())
                card.get_by_role("button",name="Güncelle",exact=True).click()
                expect(card.locator("strong")).to_contain_text(str(product["units"]+1)+" adet")
                assert account.request.get(api).json()["stock"][0]["units"]==product["units"]+1
            else:
                assert data["modules"]["orders"] and data["modules"]["book"]
                expect(account.locator("#requests")).to_be_visible()
            p.once("dialog",lambda dialog:dialog.accept())
            entry=p.locator("#adminList li").filter(has_text=mailbox)
            entry.get_by_role("button",name="Erişimi kapat").click()
            expect(entry).to_contain_text("Erişim kapalı")
            assert account.request.get(api).status==401
            account.close()
    finally:
        server.terminate()
        server.wait(timeout=8)
    env=dict(os.environ,FORMA_DB=str(root/"yerel-veri/site.sqlite"),FORMA_ADMIN_KEY=master,FORMA_OWNER_SECRET="")
    result=subprocess.run(["node","server.mjs"],cwd=root,env=env,capture_output=True,timeout=8)
    assert result.returncode!=0 and "oturum sırrı eksik" in result.stderr.decode()
    browser.close()
