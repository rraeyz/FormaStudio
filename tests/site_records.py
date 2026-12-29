"""Sunucu paketindeki koleksiyon alanlarını ve bağımsız kartları denetle."""
import os
import secrets
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with TemporaryDirectory() as root,sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":960})
    public=browser.new_page()
    errors=[]
    for tab in (page,public):
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+"FormaStudio.html")
    page.evaluate("""()=>change(p=>{
      p.brand='İskele Atölyeleri';p.inbox=p.orders=p.book=false;
      p.pages[0].image=photoSets.torna[0];
      const b=block('features');
      b.title='Kiralık atölyeler';
      b.recordFields=[{id:'f1',label:'Mahalle',type:'text',visible:true},
        {id:'f2',label:'Alan (m²)',type:'number',visible:true},
        {id:'f3',label:'Teslim tarihi',type:'date',visible:true},
        {id:'f4',label:'Özel',type:'text',visible:false}];
      b.recordSearch=true;
      b.rows=[{...row(['Ofis','Teras katı','İskeleye beş dakika.']),recordBody:'Güney cephe.',recordSlug:'teras',
        recordValues:{f1:'Caferağa',f2:'75',f4:'Yayın dışı'}},
        {...row(['Ofis','Bahçe katı','Müstakil giriş.']),recordValues:{f1:'Koşuyolu'}}];
      p.pages[0].blocks.splice(1,0,b);
    })""")
    page.get_by_role("button",name="Dışa aktar ↓",exact=True).click()
    with page.expect_download() as package:
        page.get_by_role("button",name="Sunuculu site · ZIP indir",exact=True).click()
    with ZipFile(package.value.path()) as archive:
        archive.extractall(root)
    key=secrets.token_urlsafe(32)
    env=dict(os.environ,PORT="0",BIND_HOST="127.0.0.1",PUBLIC_ORIGIN="",FORMA_DB=str(Path(root)/"test.sqlite"),FORMA_ADMIN_KEY=key)
    proc=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
    try:
        url=proc.stdout.readline().strip()
        page.goto(url+"/panel.html")
        page.get_by_label("Yönetim anahtarı").fill(key)
        page.get_by_text("Giriş yap",exact=True).click()
        panel=page.locator("#collectionPanel")
        panel.get_by_text("Koleksiyon kayıtları",exact=True).click()
        expect(panel.get_by_label("Mahalle",exact=True)).to_have_value("Caferağa")
        expect(panel).not_to_contain_text("Yayın dışı")
        panel.get_by_label("Mahalle",exact=True).fill("Rasimpaşa")
        panel.get_by_label("Alan (m²)",exact=True).fill("82.5")
        panel.get_by_label("Teslim tarihi",exact=True).fill("2028-02-29")
        panel.get_by_role("button",name="Alanları yayımla").click()
        expect(panel.get_by_role("status")).to_have_text("Koleksiyon alanları yayımlandı.")
        public.goto(url)
        public.get_by_label("Mahalle filtresi").select_option(label="Rasimpaşa")
        expect(public.locator("#part-1 article:visible")).to_have_count(1)
        expect(public.locator("#part-1")).to_contain_text("82,5")
        public.goto(url+"/kayit-teras.html")
        expect(public.locator(".record-fields")).to_contain_text("Rasimpaşa")
        expect(public.locator(".record-fields")).to_contain_text("29.02.2028")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            for tab in (page,public):
                tab.set_viewport_size({"width":width,"height":900})
                assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1024):
                panel.screenshot(path=f"/tmp/koleksiyon-{width}.png")
        page.once("dialog",lambda d:d.accept())
        panel.get_by_role("button",name="Paket değerlerine dön").click()
        expect(panel.get_by_role("status")).to_have_text("Paket değerlerine dönüldü.")
        public.reload()
        expect(public.locator(".record-fields")).to_contain_text("Caferağa")
        panel.locator("#recordSchema summary").click()
        panel.locator("#schemaName").fill("Oda sayısı")
        panel.locator("#schemaType").select_option("number")
        panel.locator("#schemaSubmit").click()
        expect(panel.get_by_label("Oda sayısı",exact=True)).to_have_value("")
        panel.get_by_label("Oda sayısı",exact=True).fill("4")
        panel.locator("#editRecord button").first.click()
        expect(panel.get_by_role("status")).to_have_text("Koleksiyon alanları yayımlandı.")
        public.reload()
        expect(public.locator(".record-fields")).to_contain_text("Oda sayısı")
        panel.locator("#schemaField").select_option(label="Oda sayısı")
        panel.locator("#schemaName").fill("Toplantı odası")
        panel.locator("#schemaSubmit").click()
        expect(panel.get_by_label("Toplantı odası",exact=True)).to_have_value("4")
        for hidden in (True,False):
            panel.locator("#schemaField").select_option(label="Toplantı odası")
            page.once("dialog",lambda d:d.accept())
            panel.locator("#schemaToggle").click()
            expect(panel.get_by_label("Toplantı odası"+(" (gizli)" if hidden else ""),exact=True)).to_have_value("4")
            public.reload()
            expect(public.locator("dt").filter(has_text="Toplantı odası")).to_have_count(0 if hidden else 1)
        panel.locator("#recordPicker").select_option(index=1)
        expect(panel.get_by_label("Toplantı odası",exact=True)).to_have_value("")
        panel.locator("#schemaField").select_option(label="Toplantı odası")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            page.set_viewport_size({"width":width,"height":900})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1024):
                panel.locator("#recordSchema").screenshot(path=f"/tmp/sema-{width}.png")
        panel.locator("#addCard summary").click()
        panel.locator("#newCardTitle").fill("Seramik atölyesi")
        panel.get_by_role("button",name="Taslak oluştur").click()
        expect(panel.locator("#cardTitle")).to_have_value("Seramik atölyesi")
        panel.locator("#cardImage").select_option(index=1)
        expect(panel.locator("#cardPreview")).to_be_visible()
        assert not panel.locator("#editRecord").evaluate('f=>f.checkValidity()')
        panel.locator("#cardAlt").fill("Toprak vazo ve seramik kaseler")
        panel.locator("#cardTag").fill("Yeni")
        panel.locator("#cardBody").fill("Teraslı atölyede iki çömlekçi çarkı ve bir fırın var.")
        detail="Vapur iskelesine yürüyerek altı dakika.\n\nTeras yalnızca bu kata ait."
        panel.locator("#cardDetail").fill(detail)
        panel.get_by_label("Mahalle",exact=True).fill("Osmanağa")
        panel.get_by_label("Toplantı odası",exact=True).fill("3")
        panel.locator("#recordDraft").click()
        expect(panel.get_by_role("status")).to_have_text("Taslak kaydedildi.")
        public.goto(url)
        expect(public.locator("#part-1")).not_to_contain_text("Seramik atölyesi")
        panel.locator("#recordSubmit").click()
        expect(panel.get_by_role("status")).to_have_text("Kart yayımlandı.")
        public.reload()
        expect(public.locator('#part-1 img[alt="Toprak vazo ve seramik kaseler"]')).to_have_count(1)
        public.get_by_label("Mahalle filtresi").select_option(label="Osmanağa")
        expect(public.locator("#part-1 article:visible")).to_have_count(1)
        expect(public.locator("#part-1 article:visible")).to_contain_text("Seramik atölyesi")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            for tab in (page,public):
                tab.set_viewport_size({"width":width,"height":900})
                assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1024):
                public.locator("#part-1").screenshot(path=f"/tmp/kart-{width}.png")
        expect(panel.locator("#cardLink")).to_be_visible()
        public.get_by_role("link",name="Ayrıntıları incele · Seramik atölyesi").click()
        target=public.url
        expect(public.locator("h1")).to_have_text("Seramik atölyesi")
        expect(public.locator("article")).to_contain_text("Vapur iskelesine")
        expect(public.get_by_alt_text("Toprak vazo ve seramik kaseler")).to_be_visible()
        expect(public.locator("dl")).to_contain_text("Osmanağa")
        for width in (320,360,390,430,768,1024,1280,1440,1920):
            public.set_viewport_size({"width":width,"height":900})
            assert public.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            if os.getenv("FORMA_CAPTURE") and width in (390,1024):
                public.screenshot(path=f"/tmp/ayrinti-{width}.png",full_page=True)
        public.get_by_text("Listeye dön",exact=True).click()
        expect(public.locator("#part-1")).to_be_visible()
        assert public.url.endswith("index.html#part-1")
        page.once("dialog",lambda d:d.accept())
        panel.locator("#recordDraft").click()
        expect(panel.get_by_role("status")).to_have_text("Taslak kaydedildi.")
        public.reload()
        expect(public.locator("#part-1")).not_to_contain_text("Seramik atölyesi")
        expect(panel.locator("#cardLink")).to_be_hidden()
        assert public.request.get(target).status==404
        proc.terminate()
        proc.wait(timeout=8)
        proc=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
        url=proc.stdout.readline().strip()
        public.goto(url)
        expect(public.locator("#part-1")).not_to_contain_text("Seramik atölyesi")
        page.goto(url+"/panel.html")
        page.get_by_label("Yönetim anahtarı").fill(key)
        page.get_by_text("Giriş yap",exact=True).click()
        panel.get_by_text("Koleksiyon kayıtları",exact=True).click()
        panel.locator("#recordPicker").select_option(index=2)
        expect(panel.locator("#cardTitle")).to_have_value("Seramik atölyesi")
        expect(panel.get_by_label("Toplantı odası",exact=True)).to_have_value("3")
        expect(panel.locator("#cardAlt")).to_have_value("Toprak vazo ve seramik kaseler")
        expect(panel.locator("#cardPreview")).to_be_visible()
        expect(panel.locator("#cardDetail")).to_have_value(detail)
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
