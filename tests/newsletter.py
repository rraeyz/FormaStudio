"""Bülten talebi, statik taslak ve sunuculu mesaj kutusu."""
import os
import json
import socket
import sqlite3
import secrets
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from urllib.parse import parse_qs,urlparse
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":960})
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda e:errors.append((str(e),e.stack)))
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    page.evaluate("""()=>change(p=>{p.inbox=true;p.contact='editor@example.test';p.privacy='https://example.test/gizlilik'})""")
    click("Bölümler")
    page.get_by_text("Bileşen kütüphanesi",exact=True).click()
    page.get_by_label("Bileşen ara").fill("Bülten")
    click("Bülten formu önizle")
    expect(page.frame_locator(".section-preview").locator(".newsletter .bulletin")).to_be_visible()
    click("Bu bölümü ekle")
    page.get_by_label("Bülten adı",exact=True).fill("Gökyüzü notları")
    page.wait_for_function("!dirty&&!saving")
    page.reload()
    expect(page.frame_locator("#preview").locator(".bulletin button")).to_be_disabled()
    click("Dışa aktar ↓")
    form=output.locator(".bulletin")
    email=form.locator("[name=email]")
    choice=form.locator("select")
    consent=form.locator("[name=permission]")
    action=form.locator("button")
    result=form.locator("output")
    for label in ("Bu sayfa · HTML indir","Kaynak paketi · ZIP indir","Tüm site · ZIP indir","Sunuculu site · ZIP indir"):
        with page.expect_download() as package:
            click(label)
        root=Path(tmp)/label.split()[0]
        root.mkdir()
        if "HTML" in label:
            package.value.save_as(root/"index.html")
        else:
            with ZipFile(package.value.path()) as archive:
                archive.extractall(root)
        server=None
        try:
            if label.startswith("Sunuculu"):
                key=secrets.token_urlsafe(32)
                env=dict(os.environ,PORT="0",PUBLIC_ORIGIN="",BIND_HOST="127.0.0.1",FORMA_DB=str(root/"test.sqlite"),FORMA_ADMIN_KEY=key)
                server=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
                url=server.stdout.readline().strip()
                output.goto(url)
            else:
                output.goto(site+root.name+"/index.html")
            expect(form).to_be_visible()
            expect(form).to_have_attribute("aria-label","Gökyüzü notları")
            for width in [320,360,390,430,768,1024,1280,1440,1920]:
                output.set_viewport_size({"width":width,"height":900})
                assert form.evaluate("el=>el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1"),width
                if server and os.getenv("FORMA_CAPTURE") and width in (390,1280):
                    output.locator(".newsletter").screenshot(path=f"/tmp/bulten-{width}.png")
            email.fill("okur+test@example.test")
            assert not form.evaluate("f=>f.checkValidity()")
            consent.check()
            assert form.evaluate("f=>f.checkValidity()")
            for option in ("join","leave"):
                choice.select_option(option)
                if option=="leave":
                    expect(consent).to_be_hidden()
                    email.fill("okur+test@example.test")
                if server:
                    with output.expect_response(url+"/api/requests") as response:
                        action.click()
                    assert response.value.status==201
                    expect(result).to_contain_text(response.value.json()["ref"])
                else:
                    action.click()
                    link=form.get_by_role("link",name="E-posta uygulamasında aç")
                    uri=urlparse(link.get_attribute("href"))
                    assert uri.scheme=="mailto" and uri.path=="editor@example.test"
                    data=parse_qs(uri.query)
                    assert "okur+test@example.test" in data["body"][0]
                    assert "Gökyüzü notları" in data["subject"][0]
                    assert ("ayrılma" in data["subject"][0])==(option=="leave")
                    email.fill("diger@example.test")
                    expect(link).to_be_hidden()
            if server:
                output.goto(url+"/panel.html")
                output.get_by_label("Yönetim anahtarı").fill(key)
                output.get_by_text("Giriş yap",exact=True).click()
                expect(output.locator("#requests")).to_contain_text("Bülten kayıt talebi")
                expect(output.locator("#requests")).to_contain_text("Bültenden ayrılma talebi")
        finally:
            if server:
                server.terminate()
                server.wait(timeout=8)
    # Aynı paketi yalnızca yerel deneme postasıyla yeniden başlat.
    mail=Path(tmp)/'posta'
    mail.mkdir(mode=0o700)
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=str(sock.getsockname()[1])
    url='http://127.0.0.1:'+port
    env.update(PORT=port,PUBLIC_ORIGIN=url,FORMA_NEWSLETTER_MODE='local',FORMA_MAIL_DIR=str(mail))
    def start():
        proc=subprocess.Popen(['node','server.mjs'],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
        assert proc.stdout.readline().strip()==url
        return proc
    server=start()
    try:
        def admin(body=None,token=key):
            headers={'Authorization':'Bearer '+token,'Origin':url,'Content-Type':'application/json'}
            return output.request.fetch(url+'/api/admin',method='POST' if body else 'GET',headers=headers,data=body)
        def members():
            return admin().json()['subscribers']
        def request(address,option='join'):
            output.goto(url)
            choice.select_option(option)
            email.fill(address)
            if option=='join':
                consent.check()
            before=set(mail.iterdir())
            with output.expect_response(url+'/api/requests') as response:
                action.click()
            assert response.value.status==202,response.value.text()
            expect(result).to_contain_text('30 dakika')
            path,=set(mail.iterdir())-before
            item=json.loads(path.read_text())
            assert item['to']==address
            return next(line for line in item['text'].splitlines() if line.startswith(url+'/'))
        def confirm(link,button):
            output.goto(link)
            expect(output).to_have_url(link.split("#")[0])
            output.get_by_role('button',name=button).click()
        def panel():
            output.goto(url+'/panel.html')
            output.get_by_label('Yönetim anahtarı').fill(key)
            output.get_by_text('Giriş yap',exact=True).click()
            output.locator('#newsletterPanel summary').click()
        address='okur+test@example.test'
        link=request(address)
        assert not members()
        output.goto(link)
        assert not members()
        output.get_by_role('button',name='Aboneliğimi onayla').click()
        expect(output.locator('p')).to_have_text('Aboneliğiniz onaylandı.')
        confirm(link,'Aboneliğimi onayla')
        expect(output.locator('p')).to_contain_text('geçersiz')
        server.terminate()
        server.wait(timeout=8)
        server=start()
        row,=members()
        assert row['email']==address and row['title']=='Gökyüzü notları'
        operator=admin({'command':'grant','name':'Ekip','role':'operations'}).json()['issued']
        assert 'subscribers' not in admin(token=operator).json()
        assert admin({'command':'unsubscribe','id':row['id']},operator).status==403
        panel()
        listing=output.locator('#subscriberList')
        expect(listing).to_contain_text(address)
        search=output.locator('#subscriberSearch')
        search.fill('bulunmuyor')
        expect(listing).to_contain_text('Eşleşen abonelik yok')
        search.fill('')
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            output.set_viewport_size({'width':width,'height':900})
            box=output.locator('#newsletterPanel')
            assert box.evaluate('e=>e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1'),width
            if os.getenv('FORMA_CAPTURE') and width in (390,1280):
                box.screenshot(path=f'/tmp/aboneler-{width}.png')
        with output.expect_download() as download:
            output.locator('#subscriberExport').click()
        exported,=json.loads(download.value.path().read_text())
        assert exported['email']==address and set(exported)=={'email','title','confirmed'}
        link=request(address,'leave')
        assert members()
        confirm(link,'Bültenden ayrıl')
        expect(output.locator('p')).to_have_text('Bu bültenden ayrıldınız.')
        assert not members()
        confirm(request('ikinci@example.test'),'Aboneliğimi onayla')
        expect(output.locator('p')).to_have_text('Aboneliğiniz onaylandı.')
        panel()
        output.once('dialog',lambda d:d.accept())
        listing.get_by_role('button').click()
        expect(listing).to_contain_text('Henüz onaylanmış abonelik yok')
        assert not members()
        # Yalnız geçici veritabanında, bir sayfadan fazla kayıt ve kapanmış bir konu.
        db=sqlite3.connect(env['FORMA_DB'])
        with db:
            db.executemany('INSERT INTO bulletin_members VALUES(?,?,?,?,?)',
                [(str(i),row['topic'],row['title'] if i else 'Eski konu',f'abone{i}@example.test',i+1) for i in range(52)])
        db.close()
        output.locator('#reload').click()
        expect(listing.locator('li')).to_have_count(50)
        output.locator('#subscriberMore').click()
        expect(listing.locator('li')).to_have_count(52)
        expect(output.locator('#subscriberCount')).to_have_text('51 etkin abonelik')
        search.fill('Eski konu')
        expect(listing.locator('li')).to_have_count(1)
        expect(listing).to_contain_text('Yayında değil')
        with output.expect_download() as download:
            output.locator('#subscriberExport').click()
        entries=json.loads(download.value.path().read_text())
        assert len(entries)==51 and all(entry['title']==row['title'] for entry in entries)
    finally:
        server.terminate()
        server.wait(timeout=8)
    assert not errors,errors
    browser.close()
