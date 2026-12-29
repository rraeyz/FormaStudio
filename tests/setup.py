"""Yerel kurulum, yeni yönetim anahtarı ve yedekten dönüş."""
from pathlib import Path
import os
import socket
import tempfile
import subprocess
from playwright.sync_api import sync_playwright,expect
from runtime import engine
from store_fixture import export

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    backup=Path(tmp)/"copy.sqlite"
    previous=None
    cases=[("shop",False),("shop",True),("shop","upload")]
    if os.getenv("FORMA_SETUP_CUSTOMERS"):
        cases.extend([("customers",False),("customers","upload")])
    for mode,restore in cases:
        root=Path(tmp)/(mode+str(restore))
        subprocess.run(["node","-e",export,root,mode],check=True)
        assert "yerel-veri/" in (root/".gitignore").read_text()
        if mode=="customers":
            modules=Path(os.getenv("FORMA_TEST_MODULES","accounts/node_modules")).resolve()
            (root/"node_modules").symlink_to(modules,target_is_directory=True)
        if restore is True:
            (root/"yedek.sqlite").write_bytes(backup.read_bytes())
        page=browser.new_page(viewport={"width":390,"height":880})
        page.set_default_timeout(6500)
        with socket.socket() as s:
            s.bind(("127.0.0.1",0))
            port=s.getsockname()[1]
        wizard=subprocess.Popen(["node","kur.mjs"],cwd=root,stdout=subprocess.PIPE,text=True)
        try:
            link=wizard.stdout.readline().strip()
            base,token=link.split("/#")
            assert base.startswith("http://127.0.0.1:")
            assert page.request.post(base+"/kur",headers={"Origin":base},data={}).status==403
            assert page.request.post(base+"/kur",headers={"Origin":base,"Authorization":"Bearer "+token},
                                     data={"port":80,"restore":False}).status==422
            page.goto(link)
            expect(page.locator("#restore")).to_be_visible(visible=restore is True)
            assert "#" not in page.url
            page.locator("#port").fill(base.split(":")[-1])
            page.locator("#save").click()
            expect(page.locator("#notice")).to_contain_text("kullanımda")
            assert not (root/"yerel-veri").exists()
            page.locator("#port").fill(str(port))
            if restore=="upload":
                before=backup.read_bytes()
                picker=page.locator("#backupFile")
                picker.set_input_files(backup)
                page.locator("#clearBackup").click()
                expect(picker).to_have_value("")
                picker.set_input_files({"name":"bozuk.sqlite","mimeType":"application/octet-stream","buffer":b"bad file"})
                page.locator("#save").click()
                expect(page.locator("#notice")).to_contain_text("Yedek doğrulanamadı")
                assert not (root/"yerel-veri").exists()
                picker.set_input_files(backup)
                for width in [320,360,390,430,768,1024,1280,1440,1920]:
                    page.set_viewport_size({"width":width,"height":940})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
                if os.getenv("FORMA_CAPTURE"):
                    page.set_viewport_size({"width":768,"height":1050})
                    page.screenshot(path="/tmp/yedek-sec.png",full_page=True)
            elif restore:
                page.locator("#restore").check()
            if os.getenv("FORMA_CAPTURE") and restore:
                page.screenshot(path="/tmp/kurulum.png")
            page.locator("#save").click()
            expect(page.locator("#result")).to_be_visible(timeout=15000)
            secret=page.locator("#key").input_value()
            assert len(secret)==64 and secret!=previous
            page.locator("#hide").click()
            expect(page.locator("#key")).to_have_value("")
            assert wizard.wait(timeout=8)==0
            if restore=="upload":
                assert backup.read_bytes()==before and not (root/"yedek.sqlite").exists()
        finally:
            if wizard.poll() is None:
                wizard.terminate()
                wizard.wait(timeout=5)
        settings=root/"yerel-veri/ayarlar.env"
        assert settings.stat().st_mode&0o077==0
        original=settings.read_bytes()
        assert subprocess.run(["node","kur.mjs"],cwd=root,capture_output=True,timeout=6).returncode!=0
        assert original==settings.read_bytes()
        server=subprocess.Popen(["node","baslat.mjs"],cwd=root,stdout=subprocess.PIPE,text=True)
        try:
            url=server.stdout.readline().strip()
            assert url=="http://127.0.0.1:"+str(port)
            for name in ["/kur.mjs","/kur","/yerel-veri/ayarlar.env","/yerel-veri/site.sqlite"]:
                assert page.request.get(url+name).status==404
            if mode=="customers":
                assert page.request.get(url+"/api/customer").json()=={"customer":None}
            if previous:
                assert page.request.get(url+"/api/admin",headers={"Authorization":"Bearer "+previous}).status==401
            page.goto(url+"/panel.html")
            page.locator("#pass").fill(secret)
            page.locator("#login button").click()
            expect(page.locator("#identity")).to_have_text("Site sahibi")
            if restore:
                assert page.request.get(url+"/api/admin",headers={"Authorization":"Bearer "+staff["issued"]}).status==401
                expect(page.locator("#records")).to_contain_text("Yerel deneme")
            else:
                assert page.request.post(url+"/api/requests",headers={"Origin":url},
                    data=dict(kind="inbox",name="Örnek",message="Yerel deneme",email="test@example.test")).ok
                auth={"Origin":url,"Authorization":"Bearer "+secret}
                endpoint=url+"/api/admin"
                staff=page.request.post(endpoint,headers=auth,data={"command":"grant","name":"Depo","role":"inventory"}).json()
                denied={"Origin":url,"Authorization":"Bearer "+staff["issued"]}
                assert page.request.post(endpoint,headers=denied,data={"command":"local-backup"}).status==403
                assert "localBackup" not in page.request.get(endpoint,headers=denied).json()
                panel=page.locator("#backupPanel")
                panel.locator("summary").click()
                panel.locator("#createBackup").click()
                expect(panel.locator("#backupStatus")).to_contain_text("Doğrulandı")
                location=root/"yerel-veri/yedekler"
                snapshots=list(location.glob("site-*.sqlite"))
                assert len(snapshots)==1
                backup=snapshots[0]
                assert backup.stat().st_mode&0o077==0
                assert page.request.get(url+"/yerel-veri/yedekler/"+backup.name).status==404
                expect(page.locator("#events")).to_contain_text(backup.name)
                panel.locator('#listBackups').click()
                expect(panel.locator('#backupFiles')).to_contain_text(backup.name)
                panel.locator('#backupFiles button').click()
                expect(panel.locator('#backupStatus')).to_contain_text('Bütünlük doğrulandı')
                for width in [320,360,390,430,768,1024,1280,1440,1920]:
                    page.set_viewport_size({'width':width,'height':900})
                    assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),width
                    if os.getenv('FORMA_CAPTURE') and width in (390,1280):
                        panel.screenshot(path=f'/tmp/backup-{width}.png')
                page.set_viewport_size({'width':390,'height':880})
                if os.getenv("FORMA_CAPTURE"):
                    panel.screenshot(path="/tmp/panel-yedek.png")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                first=backup.read_bytes()
                with page.expect_response(lambda r:r.url==endpoint and r.request.method=="POST") as result:
                    panel.locator("#createBackup").click()
                assert result.value.status==201
                assert len(list(location.glob("site-*.sqlite")))==2 and backup.read_bytes()==first
                subprocess.run(["node","--env-file=yerel-veri/ayarlar.env","server.mjs","verify",backup],cwd=root,check=True)
            previous=secret
        finally:
            server.terminate()
            server.wait(timeout=6)
            page.close()
    browser.close()
