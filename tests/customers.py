"""Exercise customer and guest orders in a standalone, disposable shop."""
from contextlib import contextmanager
from pathlib import Path
import json
import os
import secrets
import socket
import subprocess
import tempfile
from playwright.sync_api import sync_playwright, expect
from runtime import engine
from store_fixture import export


@contextmanager
def serve():
    proc = subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
    try:
        assert proc.stdout.readline().strip() == url
        yield
    finally:
        proc.terminate()
        proc.wait(timeout=10)


def account(page,email,register):
    page.goto(url+"/hesabim.html")
    if register:
        page.locator("#toggle").click()
        page.locator("#name input").fill("Deniz Kaya")
    page.locator('#login input[type="email"]').fill(email)
    page.locator("#password").fill(password)
    page.locator("#submit").click()
    expect(page.locator("#identity")).to_have_text(email)


def order(page,email,guest=False,deliver=False):
    page.goto(url)
    page.locator("[data-buy]").first.click()
    if email==second and not guest:
        page.locator("[data-buy]").first.click()
        page.locator("[data-buy]").nth(1).click()
        expect(page.locator("#cart-count")).to_have_text("Sepet (3)")
    form = page.locator('form[data-kind="orders"]')
    if guest:
        expect(form).to_contain_text("Misafir olarak")
        form.locator('[name="name"]').fill("Misafir")
        form.locator('[name="email"]').fill(email)
    else:
        expect(form.locator('[name="email"]')).to_have_value(email)
    if deliver:
        form.locator("#coupon").fill("KUPA10")
        form.locator("#applyCoupon").click()
        expect(form.locator("#couponStatus")).to_contain_text("KUPA10 uygulandı")
        form.get_by_label("Kayıtlı teslimat adresi").select_option(index=1)
    with page.expect_response(url+"/api/requests") as response:
        page.locator("#place").click()
    assert response.value.status == 201
    return response.value.json()["ref"]


with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    root = Path(folder)
    subprocess.run(["node","-e",export,folder,"customers"],check=True)
    (root/"node_modules").symlink_to(Path(os.getenv("FORMA_TEST_MODULES","accounts/node_modules")).resolve(),target_is_directory=True)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port = sock.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    env = dict(os.environ,FORMA_MAIL_MODE="off",FORMA_VERIFY_EMAIL="0",PORT=str(port),PUBLIC_ORIGIN=url,BIND_HOST="127.0.0.1",
               FORMA_ADMIN_KEY=secrets.token_urlsafe(32),FORMA_DB=str(root/"store.sqlite"),FORMA_CUSTOMER_SECRET=secrets.token_hex(32))
    password = secrets.token_urlsafe(20)
    driver,options = engine(pw)
    browser = driver.launch(**options)
    a,b = [browser.new_context(viewport={"width":390,"height":844}).new_page() for _ in range(2)]
    a.set_default_timeout(6000)
    b.set_default_timeout(6000)
    first,second = "deniz@example.test","ege@example.test"
    with serve():
        guest_ref = order(a,first,True)
        account(a,first,True)
        expect(a.locator("#orders")).to_contain_text("henüz")
        a.get_by_text("Profil ve parola",exact=True).click()
        a.locator("#display").fill("Deniz Aydın")
        a.locator("#save").click()
        expect(a.locator("#notice")).to_have_text("Profil kaydedildi.")
        a.get_by_text("Adres defteri",exact=True).click()
        a.get_by_label("Adres başlığı").fill("Ev")
        a.get_by_label("Teslimat adresi").fill("Örnek Sokak 1")
        a.get_by_label("Telefon").fill("5555555555")
        a.locator("#saveAddress").click()
        expect(a.locator("#addresses")).to_contain_text("Örnek Sokak 1")
        old = a.context.new_page()
        old.goto(url)
        favorite = old.locator("[data-favorite]").first
        favorite.click()
        expect(favorite).to_have_attribute("aria-pressed","true")
        old.locator("[data-buy]").first.click()
        old.get_by_label("Kayıtlı teslimat adresi").select_option(index=1)
        a.get_by_role("button",name="Ev adresini düzenle").click()
        a.get_by_label("Teslimat adresi").fill("Örnek Sokak 2")
        a.locator("#saveAddress").click()
        expect(a.locator("#addresses")).to_contain_text("Örnek Sokak 2")
        stock = a.request.get(url+"/api/catalog").json()
        with old.expect_response(url+"/api/requests") as result:
            old.locator("#place").click()
        assert result.value.status == 409
        expect(old.locator('form[data-kind="orders"] output')).to_contain_text("adres")
        assert a.request.get(url+"/api/catalog").json() == stock
        assert a.request.get(url+"/api/customer?page=1").json()["orders"] == []
        old.get_by_label("Kayıtlı teslimat adresi").select_option(index=0)
        old.close()
        def basket(tab):
            return tab.request.get(url+"/api/customer?cart=1").json()["cart"]
        assert basket(a)["items"][0]["qty"]==1
        assert a.request.post(url+"/api/admin",headers={"Origin":url,"Authorization":"Bearer "+env["FORMA_ADMIN_KEY"]},
                              data={"command":"coupon","id":"KUPA10","percent":10}).ok
        def shipping(revision,fee):
            assert a.request.post(url+"/api/admin",headers={"Origin":url,"Authorization":"Bearer "+env["FORMA_ADMIN_KEY"]},
                                data={"command":"shipping","id":"Kargo","revision":revision,"fee":fee,"threshold":0}).ok
        def vat(revision,rate):
            assert a.request.post(url+"/api/admin",headers={"Origin":url,"Authorization":"Bearer "+env["FORMA_ADMIN_KEY"]},
                                data={"command":"vat","id":"KDV","revision":revision,"goodsRate":rate,"shippingRate":rate}).ok
        vat(0,20)
        shipping(0,2990)
        ref_a = order(a,first,deliver=True)
        shipping(1,0)
        vat(1,None)
        assert not basket(a)["items"]
        account(b,second,True)
        ref_b = order(b,second)
        for page,own,other in [(a,ref_a,ref_b),(b,ref_b,ref_a)]:
            page.goto(url+"/hesabim.html")
            expect(page.locator("#orders")).to_contain_text(own)
            data = page.request.get(url+"/api/customer?page=1").json()
            assert [r["id"] for r in data["orders"]] == [own]
            assert [r["ref"] for r in data["alerts"]["items"]] == [own]
            expect(page.locator("#alertTitle")).to_contain_text("1 yeni")
            page.locator("#alertTitle").click()
            assert guest_ref not in str(data) and other not in str(data)
            assert len(data["customer"]["addresses"]) == int(page==a)
            assert len(data["customer"]["favorites"]) == int(page==a)
            assert data["orders"][0]["address"] == ("Örnek Sokak 2" if page==a else None)
            for width in (320,360,390,430,768,1024,1280,1440,1920):
                page.set_viewport_size({"width":width,"height":844})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                if os.getenv("FORMA_CAPTURE") and width==390 and page==a:
                    page.screenshot(path="/tmp/customer-mobile.png",full_page=True)
        def alerts(tab):
            return tab.request.get(url+"/api/customer?page=1").json()
        initial=alerts(a)
        def mark(tab,data):
            return tab.request.post(url+"/api/customer/alerts",headers={"Origin":url},data={
                "customer":data["customer"]["id"],"version":data["alerts"]["version"],
                "latest":data["alerts"]["latest"],"action":"read"})
        assert mark(b,initial).status==401
        a.locator("#alertRead").click()
        expect(a.locator("#alertTitle")).to_contain_text("0 yeni")
        assert mark(a,initial).status==409
        old=alerts(a)
        b.locator("#alertToggle").click()
        expect(b.locator("#alertTitle")).to_contain_text("Kapalı")
        admin=browser.new_page(viewport={"width":390,"height":900})
        admin.set_default_timeout(6500)
        headers={"Origin":url,"Authorization":"Bearer "+env["FORMA_ADMIN_KEY"]}
        def manage(ref,command,**fields):
            return admin.request.post(url+"/api/admin",headers=headers,data={"id":ref,"command":command,**fields})
        def request_return(tab,ref,reason="Kırık geldi",**extra):
            key=tab.request.get(url+"/api/customer").json()["customer"]["id"]
            return tab.request.post(url+"/api/customer/return",headers={"Origin":url},
                                    data={"id":ref,"reason":reason,"customer":key,**extra})
        def rate(ref,sku="urun0",stars=5):
            return a.request.post(url+"/api/customer/rating",headers={"Origin":url},data={
                "customer":initial["customer"]["id"],"id":ref,"sku":sku,"stars":stars,"comment":"Deneme"})
        def published():
            return admin.request.get(url+"/api/ratings?sku=urun0").json()
        assert rate(ref_a).status==409
        assert request_return(a,ref_a).status==409
        for ref in (ref_a,ref_b,guest_ref):
            assert manage(ref,"complete",previous="new").ok
        assert rate(ref_b).status==409
        assert rate(guest_ref).status==409
        assert rate(ref_a,"urun1").status==409
        assert rate(ref_a,stars=6).status==422
        assert mark(a,old).status==409
        assert [e["unread"] for e in alerts(a)["alerts"]["items"]]==[True,False]
        assert alerts(b)["alerts"]["items"]==[]
        b.reload()
        expect(b.locator("#alertTitle")).to_contain_text("Kapalı")
        b.locator("#alertTitle").click()
        b.locator("#alertToggle").click()
        expect(b.locator("#alertTitle")).to_contain_text("0 yeni")
        a.set_viewport_size({"width":390,"height":900})
        a.reload()
        a.locator("#alertTitle").click()
        expect(a.locator("#alertList")).to_contain_text("Yeni · Tamamlandı")
        if os.getenv("FORMA_CAPTURE"):
            a.locator("#alerts").screenshot(path="/tmp/siparis-bildirimleri.png")
        a.locator("#alertToggle").click()
        expect(a.locator("#alertTitle")).to_contain_text("Kapalı")
        assert request_return(a,ref_b).status==409
        assert request_return(a,guest_ref).status==409
        assert request_return(a,ref_a,"  ").status==422
        assert request_return(a,ref_a,"a"*501).status==422
        earlier=admin.request.get(url+"/api/admin",headers=headers).json()["stock"]
        a.set_viewport_size({"width":390,"height":900})
        a.reload()
        a.locator("#orders summary").filter(has_text="için yorum yaz").first.click()
        review=a.locator("#orders details[open] form").first
        review.get_by_label("Puan").select_option("5")
        comment="Kupanın kulpu rahat, sır dokusu çok güzel."
        review.get_by_label("Yorum").fill(comment)
        review.get_by_role("button",name="Yorumu gönder").click()
        expect(a.locator("#orders")).to_contain_text("Yorum · Onay bekliyor")
        assert rate(ref_a).status==409
        assert published()==[]
        issued=manage(ref_a,"grant",name="Destek",role="operations").json()["issued"]
        limited={"Origin":url,"Authorization":"Bearer "+issued}
        assert comment not in admin.request.get(url+"/api/admin",headers=limited).text()
        assert admin.request.post(url+"/api/admin",headers=limited,data={"command":"rating","id":ref_a,
            "sku":"urun0","state":"published","version":1}).status==403
        a.get_by_text("İade talebi oluştur",exact=True).click()
        a.get_by_label("İade nedeni").fill("Kupa çatlak geldi")
        a.get_by_role("button",name="İade talebini gönder").click()
        expect(a.locator("#orders")).to_contain_text("İade inceleniyor")
        assert request_return(a,ref_a).status==409
        assert manage(ref_a,"return",step="receive").status==409
        for invalid in [[],[1],[0,0],[1,1,1],[-1,1],[3,0],[0,2],[0.5,0],["1",0],None]:
            assert request_return(b,ref_b,quantities=invalid).status==422
        b.set_viewport_size({"width":390,"height":900})
        b.reload()
        b.get_by_text("İade talebi oluştur",exact=True).click()
        quantities=b.locator("#orders input[type=number]")
        expect(quantities).to_have_count(2)
        expect(quantities.first).to_have_value("2")
        quantities.first.fill("0")
        quantities.last.fill("0")
        b.get_by_role("button",name="İade talebini gönder").click()
        assert quantities.first.evaluate("el=>!el.validity.valid")
        quantities.first.fill("1")
        b.get_by_label("İade nedeni").fill("Bir kupanın kulpu kırıldı")
        if os.getenv("FORMA_CAPTURE"):
            b.locator("#orders details").filter(has_text="İade talebi oluştur").screenshot(path="/tmp/urun-iadesi.png")
        b.get_by_role("button",name="İade talebini gönder").click()
        expect(b.locator("#orders")).to_contain_text("İade talebindeki ürünler")
        selection=b.request.get(url+"/api/customer?page=1").json()["orders"][0]["selection"]
        assert selection=={"items":[{"name":"Kum kupa","qty":1}],"limit":65000}
        assert request_return(b,ref_b).status==409
        assert manage(ref_b,"return",step="decline",note="Sipariş için ek bilgi gerekiyor").ok
        assert manage(ref_b,"return",step="accept",note="Geç gelen karar").status==409
        b.reload()
        expect(b.locator("#orders")).to_contain_text("İade reddedildi")
        expect(b.locator("#orders")).not_to_contain_text("Kupa çatlak geldi")
        admin.goto(url+"/panel.html")
        admin.get_by_label("Yönetim anahtarı").fill(env["FORMA_ADMIN_KEY"])
        admin.get_by_role("button",name="Giriş yap").click()
        admin.locator('[data-kind="ratings"]').click()
        expect(admin.locator("#records")).to_contain_text(comment)
        admin.get_by_role("button",name="Yorumu yayımla").click()
        expect(admin.locator("#count")).to_have_text("Talepler · 0")
        assert published()==[{"stars":5,"comment":comment}]
        assert manage(ref_a,"rating",version=1,sku="urun0",state="hidden").status==409
        shop=browser.new_page(viewport={"width":390,"height":844})
        shop.goto(url)
        ratings=shop.locator('[data-product-key="urun0"] details').filter(has_text="Ürün yorumları")
        ratings.locator("summary").click()
        expect(ratings).to_contain_text(comment)
        if os.getenv("FORMA_CAPTURE"):
            shop.locator('[data-product-key="urun0"]').screenshot(path="/tmp/urun-yorumu.png")
        shop.close()
        admin.locator('[data-kind="returns"]').click()
        expect(admin.locator("#count")).to_have_text("Talepler · 2")
        admin.get_by_role("button",name="Yorumu gizle").click()
        expect(admin.get_by_role("button",name="Yorumu yayımla")).to_be_visible()
        assert published()==[]
        partial=admin.locator("#records article").filter(has_text=ref_b).locator(".return-panel")
        expect(partial).to_contain_text("Kısmi iade · ₺650,00")
        expect(partial).to_contain_text("1 × Kum kupa")
        card=admin.locator("#records article").filter(has_text=ref_a)
        card.get_by_role("button",name="İadeyi kabul et").click()
        assert card.get_by_label("Müşteriye yanıt").evaluate("el=>!el.validity.valid")
        card.get_by_label("Müşteriye yanıt").fill("Mağazaya teslim edebilirsiniz.")
        def decide(label):
            admin.once("dialog",lambda dialog:dialog.accept())
            card.get_by_role("button",name=label,exact=True).click()
        decide("İadeyi kabul et")
        expect(card).to_contain_text("Kabul edildi")
        assert manage(ref_a,"return",step="record",note="TEST").status==409
        decide("İade ürününü teslim al")
        expect(card).to_contain_text("Ürün teslim alındı")
        def refund(amount,remaining=119990,note="YEREL-DENEME-001"):
            return manage(ref_a,"return",step="record",note=note,amount=amount,remaining=remaining)
        for value in [0,-1,119991,0.5,"10"]:
            assert refund(value).status==409
        card.get_by_label("Geri ödeme tutarı (TL)").fill("200,25")
        card.get_by_label("Harici işlem referansı").fill("YEREL-DENEME-001")
        decide("Geri ödeme kaydı ekle")
        expect(card).to_contain_text("Harici geri ödeme kaydı")
        expect(card).to_contain_text("999,65")
        assert card.locator(".return-panel label").first.bounding_box()["y"]>=card.locator(".return-panel strong").last.bounding_box()["y"]+20
        assert refund(100,99965).status==409
        assert refund(100,note="YEREL-DENEME-002").status==409
        a.reload()
        expect(a.locator("#orders")).to_contain_text("Kısmi geri ödeme kaydı eklendi")
        expect(a.locator("#orders")).to_contain_text("200,25")
        if os.getenv("FORMA_CAPTURE"):
            card.locator(".return-panel").screenshot(path="/tmp/kismi-iade.png")
        card.get_by_label("Harici işlem referansı").fill("YEREL-DENEME-002")
        card.get_by_label("Geri ödeme tutarı (TL)").fill("999.65")
        decide("Geri ödeme kaydı ekle")
        expect(card).to_contain_text("Sipariş tutarının tamamı kaydedildi")
        assert refund(1,0,"YEREL-DENEME-003").status==409
        assert manage(ref_a,"return",step="record",note="İkinci kayıt").status==409
        after=admin.request.get(url+"/api/admin",headers=headers).json()
        assert after["stock"]==earlier
        assert all(r["status"]=="complete" for r in after["requests"])
        assert "YEREL-DENEME" not in a.request.get(url+"/api/customer?page=1").text()
        a.reload()
        expect(a.locator("#orders")).to_contain_text("Mağaza geri ödeme kaydı ekledi")
        admin.locator("#stockTitle").click()
        admin.locator("#stockSearch").fill("URUN0")
        product=admin.locator("#stock article:visible")
        expect(product).to_have_count(1)
        limit=product.get_by_label("Kum kupa uyarı sınırı")
        current_units=next(r["units"] for r in earlier if r["sku"]=="urun0")
        limit.fill(str(current_units))
        product.get_by_role("button",name="Sınırı kaydet").click()
        expect(product).to_contain_text("Azaldı")
        admin.locator("#stockSearch").fill("")
        admin.locator("#stockFilter").select_option("low")
        expect(product).to_have_count(1)
        admin.locator("#stockFilter").select_option("empty")
        expect(admin.locator("#stockCount")).to_have_text("Eşleşen ürün yok.")
        admin.locator("#stockFilter").select_option("low")
        if os.getenv("FORMA_CAPTURE"):
            admin.locator("#inventory").screenshot(path="/tmp/stock-panel.png")
        for tab in [a,admin]:
            for width in (320,390,768,1440):
                tab.set_viewport_size({"width":width,"height":900})
                assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        if os.getenv("FORMA_CAPTURE"):
            card.screenshot(path="/tmp/return-panel.png")
        a.get_by_text("Profil ve parola",exact=True).click()
        a.get_by_text("Adres defteri",exact=True).click()
        a.once("dialog",lambda dialog:dialog.accept())
        a.get_by_role("button",name="Ev adresini sil").click()
        expect(a.locator("#notice")).to_have_text("Adres silindi.")
        expect(a.locator("#orders")).to_contain_text("Örnek Sokak 2")
        a.locator('[name="currentPassword"]').fill(password)
        password = secrets.token_urlsafe(20)
        a.locator('[name="newPassword"]').fill(password)
        a.locator("#change button").click()
        expect(a.locator("#notice")).to_contain_text("Parolan değişti.")
        a.locator("#logout").click()
        expect(a.locator("#login")).to_be_visible()
        assert a.request.get(url+"/api/customer?page=1").json()=={"customer":None}
        account(a,first,False)
        expect(a.locator("#orders")).to_contain_text(ref_a)
        # İki ayrı tarayıcı profili, aynı müşteri. Misafir sepeti birleşmemeli.
        device=browser.new_page(viewport={"width":360,"height":850})
        device.goto(url)
        device.locator("[data-buy]").nth(1).click()
        expect(device.locator("#cart-count")).to_have_text("Sepet (1)")
        account(device,first,False)
        device.goto(url)
        expect(device.locator("#cart-status")).to_contain_text("Hesap sepeti")
        expect(device.locator("#basket")).to_contain_text("Sepet boş")
        device.locator("[data-buy]").first.click()
        expect(device.locator("#cart-status")).to_contain_text("kaydedildi")
        assert len(basket(a)["items"])==1 and not basket(b)["items"]
        a.goto(url)
        expect(a.locator("#cart-count")).to_have_text("Sepet (1)")
        stored=basket(a)
        key=a.request.get(url+"/api/customer").json()["customer"]["id"]
        payload=dict(customer=key,version=stored["version"],items=stored["items"])
        api=url+"/api/customer/cart"
        origin={"Origin":url}
        assert b.request.post(api,headers=origin,data=payload).status==401
        assert a.request.post(api,headers={"Origin":"https://other.example"},data=payload).status==403
        for items in [stored["items"]*2,[dict(id="urun0",qty=100)],[dict(id="yok",qty=1)]]:
            assert a.request.post(api,headers=origin,data={**payload,"items":items}).status==422
        assert basket(a)==stored
        stale_page=a.context.new_page()
        stale_page.goto(url)
        expect(stale_page.locator("#cart-count")).to_have_text("Sepet (1)")
        device.locator("[data-buy]").first.click()
        expect(device.locator("#cart-status")).to_contain_text("kaydedildi")
        expect(device.locator("#cart-count")).to_have_text("Sepet (2)")
        stock=a.request.get(url+"/api/catalog").json()
        with a.expect_response(url+"/api/requests") as stale:
            a.locator("#place").click()
        assert stale.value.status==409
        assert a.request.get(url+"/api/catalog").json()==stock
        expect(a.locator("#cart-status")).to_contain_text("Güncel sepeti kontrol")
        expect(a.locator("#basket")).to_contain_text("× 2")
        stale_page.locator("[data-buy]").nth(1).click()
        expect(stale_page.locator("#cart-status")).to_contain_text("başka bir yerde")
        expect(stale_page.locator("#basket")).to_contain_text("× 2")
        stale_page.close()
        assert len(basket(a)["items"])==1
        if os.getenv("FORMA_CAPTURE"):
            a.locator('form[data-kind="orders"]').screenshot(path="/tmp/hesap-sepeti.png")
        a.route("**/api/customer/cart",lambda route:route.abort())
        a.locator("[data-buy]").first.click()
        expect(a.locator("#cart-status")).to_contain_text("doğrulanamadı")
        expect(a.locator("#place")).to_be_disabled()
        a.unroute("**/api/customer/cart")
        a.get_by_role("button",name="Sepeti yeniden yükle").click()
        expect(a.locator("#cart-count")).to_have_text("Sepet (2)")
        expect(a.locator("#place")).to_be_enabled()
        device.goto(url+"/hesabim.html")
        device.locator("#logout").click()
        expect(device.locator("#login")).to_be_visible()
        device.goto(url)
        expect(device.locator("#cart-count")).to_have_text("Sepet (1)")
        expect(device.locator("#basket")).not_to_contain_text("Kum kupa")
        device.close()
        assert admin.request.post(url+"/api/admin",headers=headers,data={
            "command":"product-create","id":"Ek-1","host":"urun1","name":"Kahve seti","minor":159900,"body":"İki kişilik","units":3}).ok
        a.goto(url)
        extra=a.locator('[data-favorite="Ek-1"]')
        extra.click()
        expect(extra).to_have_attribute("aria-pressed","true")
        assert admin.request.post(url+"/api/admin",headers=headers,data={
            "command":"product-archive","id":"Ek-1","revision":0}).ok
        profile=a.request.get(url+"/api/customer").json()["customer"]
        assert {"id":"Ek-1"} in profile["favorites"]
        assert a.request.post(url+"/api/customer/favorite",headers={"Origin":url},data={
            "action":"add","id":"Ek-1","customer":profile["id"]}).status==404
        assert a.request.post(url+"/api/customer/cart",headers={"Origin":url},data={
            "customer":profile["id"],"version":basket(a)["version"],"items":[{"id":"Ek-1","qty":1}]}).status==422
        subprocess.run(["node","server.mjs","backup","saved.sqlite"],cwd=root,env=env,check=True)
    env["FORMA_DB"]=str(root/"restored.sqlite")
    subprocess.run(["node","server.mjs","restore","saved.sqlite"],cwd=root,env=env,check=True)
    with serve():
        assert b.request.get(url+"/api/customer?page=1").json()=={"customer":None}
        restored=admin.request.get(url+"/api/admin",headers=headers).json()["stock"]
        assert next(r["units"] for r in restored if r["sku"]=="Ek-1")==3
        assert 'data-buy="Ek-1"' not in admin.request.get(url+"/").text()
        assert admin.request.post(url+"/api/admin",headers=headers,data={
            "command":"product-restore","id":"Ek-1","revision":1}).ok
        html=admin.request.get(url+"/").text()
        assert html.index('data-buy="urun1"')<html.index('data-buy="Ek-1"')<html.index('data-buy="urun2"')
        admin.close()
        assert next(r["threshold"] for r in restored if r["sku"]=="urun0")==current_units
        account(a,first,False)
        expect(a.locator("#orders")).to_contain_text(ref_a)
        expect(a.locator("#orders")).to_contain_text("Mağaza geri ödeme kaydı ekledi")
        assert basket(a)["items"][0]["qty"]==2
        assert any(f["id"]=="Ek-1" for f in a.request.get(url+"/api/customer").json()["customer"]["favorites"])
        expect(a.locator("#orders")).to_contain_text("KUPA10")
        expect(a.locator("#alertTitle")).to_contain_text("Kapalı")
        restored_order=a.request.get(url+"/api/customer?page=1").json()["orders"][0]
        assert restored_order["refunded"]==119990 and "YEREL-DENEME" not in str(restored_order)
        price=restored_order["pricing"]
        assert price["total"]==119990 and price["shipping"]==2990
        expect(a.locator("#orders")).to_contain_text("29,90")
        assert price["vat"]==dict(goodsRate=20,shippingRate=20,goodsVat=19500,shippingVat=498)
        expect(a.locator("#orders")).to_contain_text("195,00")
        expect(a.locator("#orders")).not_to_contain_text(ref_b)
        expect(a.locator("#orders")).to_contain_text("Örnek Sokak 2")
        assert a.request.get(url+"/api/customer").json()["customer"]["addresses"]==[]
        a.locator("#savedTitle").click()
        a.locator("#favorites article").filter(has_text="Kahve seti").locator("button").click()
        expect(a.locator("#favorites a")).to_have_count(1)
        items=a.request.get(url+"/api/admin",headers=headers).json()["descriptions"]
        item=next(row for row in items if row["id"]=="urun0")
        update={**item,"command":"description","minor":79995}
        assert a.request.post(url+"/api/admin",headers=headers,data=update).status==200
        before=a.request.get(url+"/api/customer?page=1").json()
        assert before["customer"]["favorites"][0]["price"]=="799,95 ₺"
        assert before["orders"][0]["pricing"]["total"]==119990
        a.locator("#favorites a").click()
        expect(a.locator('[data-favorite="urun0"]')).to_have_attribute("aria-pressed","true")
        a.get_by_text("Hesabım ve siparişlerim",exact=True).click()
        a.locator("#savedTitle").click()
        expect(a.locator("#favorites a")).to_contain_text("799,95 ₺")
        a.locator("#favorites button").click()
        expect(a.locator("#notice")).to_have_text("Ürün favorilerden çıkarıldı.")
        assert a.request.get(url+"/api/customer").json()["customer"]["favorites"]==[]
    # Never contact a remote mail server. This mailbox is private to the fixture.
    outbox=root/"mail"
    outbox.mkdir(mode=0o700)
    env.update(FORMA_DB=str(root/"mail.sqlite"),FORMA_MAIL_MODE="local",
               FORMA_MAIL_DIR=str(outbox),FORMA_VERIFY_EMAIL="1")

    def open_message(page,kind):
        messages=[json.loads(f.read_text()) for f in outbox.glob("*.json")]
        links=[line for item in messages for line in item["text"].splitlines()
               if line.startswith(url+"/hesabim.html#"+kind+"=")]
        assert len(links)==1
        page.goto(links[0])
        expect(page.locator("#linkForm")).to_be_visible()
        assert page.url==url+"/hesabim.html"

    with serve():
        client=browser.new_page()
        client.goto(url+"/hesabim.html")
        client.locator("#toggle").click()
        client.locator("#name input").fill("Yerel Deneme")
        client.locator("#login input[type=email]").fill(first)
        client.locator("#password").fill(password)
        client.locator("#submit").click()
        expect(client.locator("#notice")).to_contain_text("E-posta kutuna gelen")
        assert not client.request.get(url+"/api/customer").json()["customer"]
        open_message(client,"verify")
        client.locator("#applyLink").click()
        expect(client.locator("#notice")).to_contain_text("adresin doğrulandı")
        account(client,first,False)
        recover=browser.new_page()
        recover.goto(url+"/hesabim.html")
        recover.locator("#login input[type=email]").fill(first)
        recover.locator("#forgot").click()
        expect(recover.locator("#notice")).to_contain_text("Uygun bir hesap varsa")
        open_message(recover,"reset")
        password=secrets.token_urlsafe(24)
        recover.locator("#newPass").fill(password)
        recover.locator("#applyLink").click()
        expect(recover.locator("#notice")).to_contain_text("Parolan yenilendi.")
        assert not client.request.get(url+"/api/customer").json()["customer"]
        account(recover,first,False)
    browser.close()
    print("Müşteri, misafir, sipariş ayrımı ve yedek dönüşü geçti.")
