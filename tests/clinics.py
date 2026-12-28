"""Run real Studio exports on loopback with a disposable appointment database."""
import os
from pathlib import Path
from datetime import date, timedelta
from urllib.parse import unquote
import secrets
import subprocess
import tempfile
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    editor=browser.new_page(viewport={"width":1440,"height":950})
    errors=[]
    editor.on("pageerror",lambda err:errors.append(str(err)))
    def click(name):
        editor.get_by_role("button",name=name,exact=True).click(timeout=6000)

    dining=os.getenv("FORMA_DINING")=="1"
    meals=[("Köz · Ocakbaşı","cinema",90),("Filiz · Kahvaltı","journal",60),("Sahan · Tadım menüsü","studio",120)]
    clinics=[("Ardıç · Diş kliniği","grid",30),("Odak · Göz merkezi","studio",45),("Adım · Fizyoterapi","poster",60)]
    for label,layout,minutes in (meals if dining else clinics):
        editor.goto(origin+"FormaStudio.html")
        click("+ Yeni site oluştur")
        if dining:
            search=editor.get_by_label("Şablon ara")
            search.fill("olmayan örnek")
            expect(editor.locator(".starter-library button:visible")).to_have_count(0)
            search.fill("restoran ve kafe")
            expect(editor.locator(".starter-library button:visible")).to_have_count(3)
        click(label)
        expect(editor.frame_locator("#preview").locator("body."+layout)).to_have_count(1)
        if dining:
            limit=editor.get_by_label("Rezervasyon başına en fazla kişi")
            if not limit.is_visible():
                click("Site")
            capacity=int(editor.get_by_label("Aynı anda en fazla kişi").input_value())
            limit.select_option(str(capacity-2))
            expect(limit).to_have_value(str(capacity-2))
        click("Dışa aktar ↓")
        with editor.expect_download() as download:
            click("Sunuculu site · ZIP indir")
        with tempfile.TemporaryDirectory() as root:
            with ZipFile(download.value.path()) as package:
                package.extractall(root)
            key=secrets.token_urlsafe(32)
            env=dict(os.environ,PORT="0",FORMA_ADMIN_KEY=key,BIND_HOST="127.0.0.1",
                     PUBLIC_ORIGIN="",FORMA_DB=str(Path(root)/"test.sqlite"))
            server=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
            try:
                url=server.stdout.readline().strip()
                page=browser.new_page(locale="tr-TR")
                page.set_default_timeout(6000)
                page.on("pageerror",lambda err:errors.append(str(err)))
                page.goto(url)
                for width in [320,360,390,430,680,681,768,1024,1280,1440,1920]:
                    page.set_viewport_size({"width":width,"height":910})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(layout,width)
                    if os.getenv("FORMA_CAPTURE") and width in (390,1440):
                        page.screenshot(path=f"/tmp/{'meal' if dining else 'clinic'}-{layout}-{width}.png",animations="disabled")
                form=page.locator('form[data-kind="book"]')
                expect(form).to_contain_text(f"{minutes} dk")
                if dining:
                    seats=form.locator("#party-size option").count()
                    assert seats==capacity-2
                    form.get_by_label("Kişi sayısı").select_option(str(seats))
                    if os.getenv("FORMA_CAPTURE") and layout=="cinema":
                        form.screenshot(path="/tmp/masa-siniri.png")
                else:
                    expect(form.locator("textarea")).to_have_count(0)
                    form.locator("#next-slot").click()
                expect(form.locator("#slot-status")).to_contain_text("İlk uygun saat seçildi")
                slot=form.locator("#hour").input_value()
                assert slot and slot.startswith(form.locator("#date").input_value())
                email="test@example.test"
                form.get_by_label("Ad soyad").fill("Örnek Kişi")
                form.get_by_label("E-posta").fill(email)
                with page.expect_response(lambda r:r.url.endswith("/api/requests")) as posted:
                    form.get_by_role("button",name="Rezervasyon talep et" if dining else "Randevu talep et").click()
                assert posted.value.status==201
                ref=posted.value.json()["ref"]
                expect(form.locator("output")).to_contain_text(ref)
                query=url+"/api/slots?day="+slot[:10]
                if dining:
                    assert slot in page.request.get(query+"&guests=2").json()
                    assert slot not in page.request.get(query+"&guests=3").json()
                else:
                    assert slot not in page.request.get(query).json()
                admin=browser.new_page()
                admin.goto(url+"/panel.html")
                admin.get_by_label("Yönetim anahtarı").fill(key)
                admin.get_by_text("Giriş yap",exact=True).click()
                expect(admin.locator("#records")).to_contain_text(slot.replace("T"," "))
                if dining:
                    expect(admin.locator("#records")).to_contain_text(f"Masa rezervasyonu · {seats} kişi")
                admin.on("dialog",lambda d:d.accept())
                admin.get_by_role("button",name="Onayla",exact=True).click()
                expect(admin.locator("#records")).to_contain_text("Onaylandı")
                page.locator(".lookup summary").click()
                lookup=page.locator(".lookup")
                lookup.get_by_label("Takip kodu").fill(ref)
                lookup.get_by_label("E-posta").fill(email)
                lookup.get_by_role("button",name="Durumu sorgula").click()
                expect(lookup.locator("output")).to_contain_text("Onaylandı")
                expect(lookup.locator("output")).to_contain_text(f"{minutes} dk")
                assert lookup.locator("a").get_attribute("href").startswith("data:text/calendar")
                original=unquote(lookup.locator("a").get_attribute("href"))
                admin.get_by_text("Rezervasyonu taşı" if dining else "Randevuyu taşı",exact=True).click()
                target=(date.fromisoformat(slot[:10])+timedelta(days=7)).isoformat()
                admin.get_by_label("Yeni tarih").fill(target)
                times=admin.get_by_label("Yeni saat · Türkiye")
                expect(times.locator("option").nth(1)).to_have_attribute("value",target+({90:"T18:00",60:"T08:00",120:"T17:00"}[minutes] if dining else "T08:00" if minutes==60 else "T09:00"))
                moved=times.select_option(index=1)[0]
                admin.get_by_role("button",name="Saati değiştir",exact=True).click()
                expect(admin.locator("#records")).to_contain_text(moved.replace("T"," "))
                admin.locator("#reload").click()
                admin.get_by_text("Saat geçmişi · 1").click()
                expect(admin.locator("#records li").first).to_contain_text(slot.replace("T"," "))
                assert slot in page.request.get(query+("&guests="+str(seats) if dining else "")).json()
                assert moved not in page.request.get(url+"/api/slots?guests=3&day="+target).json()
                lookup.get_by_role("button",name="Durumu sorgula").click()
                expect(lookup.locator("output")).to_contain_text(moved.replace("T"," "))
                updated=unquote(lookup.locator("a").get_attribute("href"))
                assert "SEQUENCE:1" in updated and "SEQUENCE:0" in original
                assert updated.split("UID:")[1].splitlines()[0]==original.split("UID:")[1].splitlines()[0]
                assert page.request.post(url+"/api/admin",headers={"Authorization":"Bearer "+key,"Origin":url},
                    data=dict(command="reschedule",id=ref,original=slot,slot=moved,previous="confirm",revision=0)).status==409
                admin.get_by_role("button",name="İptal et",exact=True).click()
                expect(admin.locator("#records")).to_contain_text("İptal")
                assert slot in page.request.get(query+("&guests="+str(seats) if dining else "")).json()
                assert moved in page.request.get(url+"/api/slots?guests=3&day="+target).json()
                admin.close()
                page.close()
            finally:
                server.terminate()
                server.wait(timeout=10)
    assert not errors,errors
    browser.close()
