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
      p.inbox=p.orders=p.book=false;
      const b=block('features');
      b.title='Kiralık ofisler';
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
        panel.locator("summary").click()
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
        assert not errors,errors
    finally:
        proc.terminate()
        proc.wait(timeout=8)
        browser.close()
