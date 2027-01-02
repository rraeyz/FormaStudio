"""End-to-end tests for the optional Studio server using temporary local data."""
import os
import re
from pathlib import Path
from zipfile import ZipFile
import secrets
import socket
import subprocess
import tempfile
from contextlib import contextmanager
from playwright.sync_api import sync_playwright, expect
from runtime import engine


@contextmanager
def serve(env):
    proc = subprocess.Popen(["node", "team.mjs"], env=env, stdout=subprocess.PIPE, text=True)
    try:
        assert proc.stdout.readline().strip() == env["PUBLIC_ORIGIN"]
        yield
    finally:
        proc.terminate()
        proc.wait(timeout=10)


def click(page, name):
    page.get_by_role("button", name=name, exact=True).click()


def open_account(page):
    page.goto(origin+"/")
    page.get_by_role("link",name="Giriş yap",exact=True).click()


def signup(page, address, code, verify=False):
    open_account(page)
    click(page, "Davetle kayıt ol")
    page.locator("#modal").get_by_label("Ad soyad").fill("Yerel Kullanıcı")
    page.locator("#modal").get_by_label("Davet kodu", exact=True).fill(code)
    page.locator("#modal").get_by_label("E-posta", exact=True).fill(address)
    page.locator("#modal").get_by_label("Parola", exact=True).fill(password)
    click(page, "Hesap oluştur")
    if verify:
        expect(page.locator("#modal")).to_contain_text("E-posta kutunu kontrol et.")
        return
    expect(page.locator("#modal")).to_contain_text("Çalışma alanları")


def signin(page, challenge=False):
    open_account(page)
    page.locator("#modal").get_by_label("E-posta", exact=True).fill("editor@example.test")
    page.locator("#modal").get_by_label("Parola", exact=True).fill(password)
    click(page, "Giriş yap")
    if challenge:
        expect(page.get_by_label("6 haneli kod")).to_be_visible()
        return
    expect(page.locator("#modal")).to_contain_text("Çalışma alanları")


def shared_assistant(admin, writer, headers):
    secret = "demo-shared-key-not-real"
    url = origin + "/team/assistant"
    assert writer.request.post(url, headers=headers, data={"action":"remove"}).status == 403
    assert admin.request.post(url, headers={**headers,"Origin":"https://example.org"}, data={"action":"remove"}).status == 403
    click(admin, "Ortak asistan ayarları")
    admin.get_by_label("Metin modeli", exact=True).fill("demo/text")
    admin.get_by_label("Ortak API anahtarı").fill(secret)
    admin.get_by_label("Günlük ekip token sınırı").fill("5000")
    admin.get_by_label("Tahmini harcama sınırı").select_option("on")
    admin.get_by_label("Günlük bütçe (USD)").fill("1,25")
    admin.get_by_label("Bir milyon giriş tokenı (USD)").fill("0.50")
    admin.get_by_label("Bir milyon çıkış tokenı (USD)").fill("1.25")
    expect(admin.get_by_label("Görsel modeli",exact=True)).not_to_be_visible()
    admin.get_by_label("Günlük ekip görsel sınırı").fill("1")
    expect(admin.get_by_label("Görsel modeli",exact=True)).to_be_visible()
    admin.get_by_label("Günlük ekip görsel sınırı").fill("0")
    assert admin.locator("#dialog").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    if os.getenv("FORMA_CAPTURE"):
        admin.locator("#dialog").screenshot(path="/tmp/team-model.png")
    click(admin, "Ortak ayarları kaydet")
    expect(admin.locator("#modal")).to_contain_text("Ayarlar kaydedildi")
    click(admin, "Ekip alanına dön")
    public = writer.request.get(origin+"/team/projects",headers=headers).json()
    assert public["assistant"]["model"]=="demo/text" and secret not in str(public)
    click(writer, "Ortak projeleri yenile")
    writer.wait_for_function("teamAssistantSettings?.model==='demo/text'")
    writer.keyboard.press("Escape")
    click(writer,"Tarifle oluştur veya düzenle")
    dialog=writer.locator("#dialog")
    dialog.get_by_label("Sağlayıcı").select_option("shared")
    expect(dialog.locator("input[type=password]")).to_have_count(0)
    dialog.get_by_label("Ne yapmak istiyorsun?").fill("Bir kapak öner")
    confirmations=[]
    def approve(d):
        confirmations.append(d.message)
        d.accept()
    writer.on("dialog",approve)
    click(writer,"Önizle")
    expect(dialog.locator("iframe")).to_be_visible()
    click(writer,"Değişiklikleri uygula")
    writer.remove_listener("dialog",approve)
    assert len(confirmations)==1 and secret not in str(confirmations)
    assert writer.evaluate("sheet().title")== "Ortak modelden deneme"
    assert secret not in writer.evaluate("JSON.stringify([state,localStorage,sessionStorage])")
    assert writer.request.get(origin+"/team/projects",headers=headers).json()["assistant"]["tokens"]>0
    click(admin,"Ortak asistan ayarları")
    expect(admin.get_by_label("Günlük bütçe (USD)")).to_have_value("1,25")
    expect(admin.get_by_label("Ortak API anahtarı")).to_have_value("")
    admin.once("dialog",lambda d:d.accept())
    click(admin,"Ortak anahtarı sil")
    expect(admin.locator("#modal")).to_contain_text("Ortak erişim kapatıldı")
    click(admin,"Ekip alanına dön")
    request={"action":"run","task":"write","prompt":"Deneme","revision":public["assistant"]["revision"]}
    assert writer.request.post(url,headers=headers,data=request).status==409
    click(writer,"Ekip")
    expect(writer.locator("#modal")).to_contain_text("Ortak projeleri yenile")


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    origin = f"http://127.0.0.1:{port}"
    env = dict(os.environ, PORT=str(port), PUBLIC_ORIGIN=origin, FORMA_DB=str(Path(tmp)/"team.sqlite"),
               BIND_HOST="127.0.0.1", FORMA_ACCOUNTS="1", FORMA_REGISTRATION="1",
               FORMA_MAIL_MODE="off", FORMA_VERIFY_EMAIL="0", BETTER_AUTH_SECRET=secrets.token_hex(32))
    password = secrets.token_urlsafe(20)

    def cli(*args):
        return subprocess.check_output(["node", "team.mjs", *args], env=env, text=True).strip()

    invitation = cli("invite", "studio", "designer", "editor")
    manager = cli("invite", "studio", "lead", "admin")
    cli("invite", "other", "outsider", "viewer")
    browser_type, options = engine(pw)
    browser = browser_type.launch(**options)
    writer, reader, second = [browser.new_page() for _ in range(3)]
    admin = browser.new_page(viewport={"width":390,"height":900})
    for tab in [writer, reader, second]:
        tab.set_default_timeout(6000)
    headers = {"Origin": origin, "X-Forma-Space": "studio"}
    mock = Path(tmp)/"fixture.mjs"
    mock.write_text("""globalThis.fetch=async (url,options)=>{
      if(url!=='https://openrouter.ai/api/v1/chat/completions' ||
        options.headers.Authorization!=='Bearer demo-shared-key-not-real' ||
        JSON.parse(options.body).model!=='demo/text')throw Error('Beklenmeyen istek');
      return Response.json({choices:[{message:{content:JSON.stringify({title:'Ortak modelden deneme'})}}]});
    };""", encoding="utf8")
    with serve(dict(env,NODE_OPTIONS="--import="+mock.as_uri())):
        signup(writer, "editor@example.test", invitation)
        writer.locator("#modal summary").click()
        writer.get_by_label("Görünen ad", exact=True).fill("Yeni Ad")
        click(writer, "Adı güncelle")
        expect(writer.locator("#modal h3").first).to_have_text("Yeni Ad")
        writer.locator("#modal summary").click()
        writer.get_by_label("Mevcut parola", exact=True).fill(password)
        password = secrets.token_urlsafe(20)
        writer.get_by_label("Yeni parola", exact=True).fill(password)
        click(writer, "Parolayı değiştir")
        expect(writer.locator("#modal")).to_contain_text("Parola güncellendi.")
        click(writer, "studio · Editör")
        click(writer, "Aktif projeyi ekibe kaydet")
        expect(writer.locator("#modal")).to_contain_text("v1 · designer")
        assert writer.request.get(origin+"/team/members", headers=headers).status == 403
        assert writer.request.post(origin+"/team/members", headers=headers, data={"action":"invite","role":"viewer","name":"sample"}).status == 403
        signup(admin, "admin@example.test", manager)
        click(admin, "studio · Yönetici")
        shared_assistant(admin,writer,headers)
        click(admin, "Üyeleri yönet")
        expect(admin.locator(".member-row")).to_have_count(2)
        expect(admin.locator(".members-panel")).not_to_contain_text("outsider")
        scope_id=writer.request.get(origin+"/team/projects",headers=headers).json()["projects"][0]["id"]
        admin.get_by_label("Proje erişimi",exact=True).select_option(scope_id)
        admin.get_by_label("Üye adı", exact=True).fill("customer")
        click(admin, "Davet oluştur")
        code = admin.get_by_label("Tek kullanımlık davet kodu",exact=True)
        viewer = code.input_value()
        assert viewer
        click(admin,"Kodu gizle")
        expect(code).to_have_count(0)
        signup(reader, "viewer@example.test", viewer)
        click(reader, "studio · Okuyucu")
        expect(reader.locator("#modal")).to_contain_text("v1 · designer")
        expect(reader.get_by_text("Aktif projeyi ekibe kaydet")).to_have_count(0)
        assert reader.request.post(origin+"/team/projects", headers=headers, data={}).status == 403
        assert reader.request.get(origin+"/team/projects", headers={"X-Forma-Space": "other"}).status == 401
        assert reader.request.post(origin+"/team/accept", headers={"Origin": origin, "X-Forma-Invite": invitation}, data={}).status == 409
        click(reader, "Aç")
        expect(reader.locator("#dialog")).not_to_be_visible()
        click(admin, "Listeyi yenile")
        customer = admin.locator(".member-row").filter(has_text="customer")
        expect(customer).to_contain_text("Hesap")
        assert reader.request.get(origin+"/team/projects",headers=headers).json()["scope"]==scope_id
        expect(customer.get_by_label("Proje erişimi · customer")).to_have_value(scope_id)
        if os.getenv("FORMA_CAPTURE"):
            customer.screenshot(path="/tmp/proje-erisim.png")
        Path("test-output").mkdir(exist_ok=True)
        admin.screenshot(path=f"test-output/uyeler-{browser_type.name}.png")
        assert admin.locator("#dialog").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
        admin.once("dialog",lambda d:d.accept())
        customer.get_by_role("button",name="Editör yap").click()
        expect(customer).to_contain_text("Okuyucu yap")
        assert reader.request.get(origin+"/team/projects", headers=headers).json()["role"] == "editor"
        assert reader.request.post(origin+"/team/projects",headers=headers,data={}).status==403
        current=next(m for m in admin.request.get(origin+"/team/members",headers=headers).json()["members"] if m["name"]=="customer")
        change={"action":"scope","name":"customer","previous":"editor","expires":current["expires"],"previousScope":scope_id,"scope":None}
        assert admin.request.post(origin+"/team/members",headers=headers,data={**change,"scope":"missing"}).status==422
        customer.get_by_label("Proje erişimi · customer").select_option("")
        admin.once("dialog",lambda d:d.accept())
        customer.get_by_role("button",name="Erişimi güncelle").click()
        expect(admin.locator(".members-panel")).to_contain_text("Proje erişimi güncellendi.")
        assert reader.request.get(origin+"/team/projects",headers=headers).json()["scope"] is None
        assert admin.request.post(origin+"/team/members",headers=headers,data=change).status==409
        admin.once("dialog",lambda d:d.accept())
        customer.get_by_role("button",name="Duraklat").click()
        expect(customer).to_contain_text("Duraklatıldı")
        assert reader.request.get(origin+"/team/projects", headers=headers).status == 401
        assert reader.request.post(origin+"/team/projects", headers=headers, data={}).status == 401
        assert reader.request.get(origin+"/team/account").json()["spaces"] == []
        click(admin, "Listeyi yenile")
        expect(customer).to_contain_text("Duraklatıldı")
        admin.once("dialog",lambda d:d.accept())
        customer.get_by_role("button",name="Yeniden aç").click()
        expect(customer).to_contain_text("Hesap")
        assert reader.request.get(origin+"/team/projects", headers=headers).json()["role"] == "editor"
        assert cli("role", "studio", "customer", "viewer") == "1"
        assert reader.request.post(origin+"/team/projects", headers=headers, data={}).status == 403
        admin.once("dialog",lambda d:d.accept())
        customer.get_by_role("button",name="Erişimi kaldır").click()
        expect(admin.locator(".members-panel")).to_contain_text("Üyelik değişti.")
        click(admin, "Listeyi yenile")
        expect(customer).to_contain_text("Editör yap")
        admin.once("dialog",lambda d:d.accept())
        customer.get_by_role("button",name="Erişimi kaldır").click()
        expect(customer).to_have_count(0)
        admin.get_by_label("Üye adı", exact=True).fill("iptal")
        click(admin,"Davet oluştur")
        expect(code).to_be_visible()
        admin.once("dialog",lambda d:d.accept())
        click(admin, "Daveti iptal et")
        expect(admin.locator(".member-row")).to_have_count(2)
        assert admin.request.post(origin+"/team/members",headers=headers,data={"name":"lead","action":"revoke"}).status == 403
        assert admin.request.post(origin+"/team/members",headers=headers,data={"name":"owner","action":"invite","role":"admin"}).status == 422
        assert admin.request.get(origin+"/team/members",headers={"X-Forma-Space":"other"}).status == 403
        assert reader.request.get(origin+"/team/projects", headers=headers).status == 401
        # A previously revoked reader can accept a new text-only membership.
        admin.get_by_label("Üye adı",exact=True).fill("copydesk")
        admin.get_by_label("Davet rolü").select_option("author")
        click(admin,"Davet oluştur")
        expect(code).to_be_visible()
        assert reader.request.post(origin+"/team/accept",headers={"Origin":origin,"X-Forma-Invite":code.input_value()},data={}).ok
        reader.set_viewport_size({"width":390,"height":844})
        open_account(reader)
        click(reader,"studio · Taslak yazarı")
        expect(reader.get_by_role("button",name="Aç",exact=True)).to_have_count(0)
        click(reader,"Metinleri düzenle")
        texts=reader.locator(".team-texts")
        search=texts.get_by_label("Metinlerde ara")
        search.fill("ANA BAŞLIK")
        title=texts.get_by_label("Ana başlık",exact=True)
        title.fill("Açık havada gözlem gecesi")
        reader.once("dialog",lambda d:d.dismiss())
        reader.keyboard.press("Escape")
        expect(title).to_have_value("Açık havada gözlem gecesi")
        click(reader,"Taslağı kaydet")
        expect(texts.get_by_role("status")).to_contain_text("Kişisel taslak kaydedildi")
        click(reader,"Değişiklikleri incele")
        expect(texts).to_contain_text("Yalnızca kişisel taslak")
        expect(texts.get_by_role("button",name="Yeni sürümü kaydet")).to_have_count(0)
        if os.getenv("FORMA_CAPTURE"):
            reader.locator("#dialog").screenshot(path="/tmp/taslak-yazari.png")
        click(admin,"Listeyi yenile")
        member=admin.locator(".member-row").filter(has_text="copydesk")
        expect(member).to_contain_text("Taslak yazarı")
        admin.once("dialog",lambda d:d.accept())
        member.get_by_role("button",name="İçerik yöneticisi yap").click()
        expect(member.get_by_role("button",name="Taslak yazarı yap")).to_be_visible()
        click(reader,"Ekip alanına dön")
        expect(reader.locator("#modal")).to_contain_text("v1")
        click(reader,"Metinleri düzenle")
        expect(title).to_have_value("Açık havada gözlem gecesi")
        expect(texts.get_by_role("button",name="Taslağı kaydet")).to_be_disabled()
        click(reader,"Değişiklikleri incele")
        expect(texts.locator("article.text-review")).to_contain_text("Geceyi keşfet.")
        for width in (320,390,768,1440):
            reader.set_viewport_size({"width":width,"height":900})
            assert reader.locator("#dialog").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        if os.getenv("FORMA_CAPTURE"):
            reader.locator("#dialog").screenshot(path="/tmp/team-texts.png")
        click(reader,"Yeni sürümü kaydet")
        expect(texts.get_by_role("status")).to_contain_text("v2 ekipte kaydedildi")
        click(reader,"Ekip alanına dön")
        click(reader,"Metinleri düzenle")
        expect(title).to_have_value("Açık havada gözlem gecesi")
        expect(texts.get_by_role("button",name="Taslağı kaldır")).to_have_count(0)
        title.fill("Gece yürüyüşü taslağı")
        click(reader,"Taslağı kaydet")
        expect(texts.get_by_role("status")).to_contain_text("Kişisel taslak kaydedildi")
        endpoint=origin+"/team/projects"
        key=writer.request.get(endpoint,headers=headers).json()["projects"][0]["id"]
        assert writer.request.post(endpoint+"/"+key+"/texts",headers=headers,
                                   data={"rev":2,"changes":{"0.title":"Yeni ekip başlığı"}}).status==201
        click(reader,"Ekip alanına dön")
        click(reader,"Metinleri düzenle")
        expect(texts).to_contain_text("Taslak v2 sürümüne ait")
        expect(texts).to_contain_text("Gece yürüyüşü taslağı")
        reader.once("dialog",lambda d:d.accept())
        click(reader,"Taslağı kaldır")
        expect(title).to_have_value("Yeni ekip başlığı")
        click(reader,"Ekip alanına dön")
        click(admin,"Listeyi yenile")
        copydesk=admin.locator(".member-row").filter(has_text="copydesk")
        expect(copydesk).to_contain_text("İçerik yöneticisi")
        admin.once("dialog",lambda d:d.accept())
        copydesk.get_by_role("button",name="Erişimi kaldır").click()
        expect(copydesk).to_have_count(0)
        reader.set_viewport_size({"width":1280,"height":720})
        # Share one fixed revision without the workspace's internal fields.
        projects_url=origin+"/team/projects"
        original=writer.request.get(projects_url,headers=headers).json()["projects"][0]["id"]
        sample=writer.request.get(projects_url+"/"+original,headers=headers).json()["project"]
        business=dict(quote="özel teklif",maintenance="İç bakım süresi",plan="Yıllık iç abonelik",handover="2041-11-26")
        sample.update(**business)
        sample.update(projectName="iç başlık",notes="özel not",client="özel ad")
        sample["pages"][0]["blocks"][1]["rows"][0].update(hidden=True,title="gizli taslak")
        section=sample["pages"][0]["blocks"][1]
        section["recordFields"]=[dict(id="f1",type="text",label="Gizli etiket",visible=False),
                                 dict(id="f2",type="text",label="Süre",visible=True)]
        section["rows"][1]["recordValues"]={"f1":"Özel değer","f2":"İki hafta"}
        shared=writer.request.post(projects_url,headers=headers,data={"project":sample,"rev":0}).json()["id"]
        click(admin,"Listeyi yenile")
        admin.get_by_label("Üye adı",exact=True).fill("reviewer")
        admin.get_by_label("Davet rolü").select_option("client")
        admin.get_by_label("Paylaşılacak sürüm").select_option(shared+"@1")
        click(admin,"Davet oluştur")
        expect(admin.locator(".members-panel [role=status]")).to_have_text("Davet oluşturuldu.")
        invite=code.input_value()
        sample["brand"]="sonraki sürüm"
        assert writer.request.post(projects_url+"/"+shared,headers=headers,data={"project":sample,"rev":1}).status==201
        guest=reader
        assert guest.request.post(origin+"/team/accept",headers={"Origin":origin,"X-Forma-Invite":invite},data={}).status==200
        open_account(guest)
        click(guest,"studio · Müşteri")
        expect(guest.get_by_role("button",name="Geçmiş",exact=True)).to_have_count(0)
        listing=guest.request.get(projects_url,headers=headers).json()["projects"]
        assert len(listing)==1 and listing[0]["id"]==shared and listing[0]["rev"]==1
        assert listing[0]["title"]!="iç başlık" and "author" not in listing[0]
        assert guest.request.get(projects_url+"/"+original,headers=headers).status==404
        assert guest.request.get(projects_url+"/"+shared+"/history",headers=headers).status==403
        assert guest.request.get(projects_url+"/"+shared+"/2",headers=headers).status==403
        assert guest.request.post(projects_url,headers=headers,data={}).status==403
        view=guest.request.get(projects_url+"/"+shared,headers=headers).json()
        assert view["rev"]==1 and not any(x in str(view) for x in ["özel not",*business.values(),"özel ad","iç başlık","gizli taslak","sonraki sürüm","Gizli etiket","Özel değer"])
        assert "İki hafta" in str(view)
        delivery=projects_url+"/"+shared+"/delivery?rev="
        expect(guest.get_by_text("Onaylı sürümü indir · ZIP")).to_have_count(0)
        assert guest.request.get(delivery+"1",headers=headers).status==409
        assert writer.request.get(delivery+"1",headers=headers).status==403
        click(guest,"Düzeltme iste")
        expect(guest.locator("#modal")).to_contain_text("İstediğin düzeltmeyi yaz.")
        guest.get_by_label("Değerlendirme notu").fill("Kapak başlığını kısaltalım.")
        guest.once("dialog",lambda d:d.accept())
        click(guest,"Düzeltme iste")
        expect(guest.locator(".client-review")).to_contain_text("v1 · Düzeltme istendi")
        assert guest.request.get(delivery+"1",headers=headers).status==409
        decision={"projectId":shared,"rev":1,"decision":"approve","note":""}
        assert guest.request.post(origin+"/team/review",headers=headers,data=decision).status==409
        assert writer.request.post(origin+"/team/review",headers=headers,data=decision).status==403
        click(guest,"Kopyayı aç")
        expect(guest.locator("#dialog")).not_to_be_visible()
        click(admin,"Listeyi yenile")
        reviewer=admin.locator(".member-row").filter(has_text="reviewer")
        expect(reviewer).to_contain_text("iç başlık · v1")
        expect(reviewer).to_contain_text("Kapak başlığını kısaltalım.")
        admin.once("dialog",lambda d:d.accept())
        reviewer.get_by_role("button",name="v2 paylaş").click()
        expect(reviewer).to_contain_text("iç başlık · v2")
        assert guest.request.get(projects_url+"/"+shared,headers=headers).json()["project"]["brand"]=="sonraki sürüm"
        assert guest.request.post(origin+"/team/review",headers=headers,data=decision).status==409
        open_account(guest)
        click(guest,"studio · Müşteri")
        guest.once("dialog",lambda d:d.accept())
        click(guest,"Sürümü onayla")
        expect(guest.locator(".client-review")).to_contain_text("v2 · Onaylandı")
        click(admin,"Listeyi yenile")
        expect(reviewer).to_contain_text("v2 · Onaylandı")
        expect(reviewer.locator(".client-review")).to_have_count(2)
        assert guest.request.get(delivery+"1",headers=headers).status==409
        with guest.expect_download() as ready:
            click(guest,"Onaylı sürümü indir · ZIP")
        assert ready.value.suggested_filename=="forma-site-v2.zip"
        with ZipFile(ready.value.path()) as archive:
            assert archive.testzip() is None
            assert "sonraki sürüm" in archive.read("index.html").decode()
            payload=b"".join(archive.read(name) for name in archive.namelist())
            for secret in ["özel not",*business.values(),"özel ad","iç başlık","gizli taslak","Özel değer","Kapak başlığını kısaltalım."]:
                assert secret.encode() not in payload
        guest.close()
        design_key=cli("add","studio","visual","designer",shared)
        design=browser.new_page(viewport={"width":1440,"height":950})
        design.set_default_timeout(7000)
        design.goto(origin+"/studio")
        click(design,"Ekip")
        design.get_by_placeholder("Kişisel ekip anahtarı").fill(design_key)
        click(design,"Bağlan")
        click(design,"Görünümü düzenle")
        visual=design.request.get(projects_url+"/"+shared+"/design",headers={"Authorization":"Bearer "+design_key})
        assert visual.ok and not any(value in visual.text() for value in business.values())
        settings=design.locator(".team-design")
        expect(settings.locator("iframe")).to_be_visible()
        expect(settings.get_by_role("button",name="Görünümü kaydet")).to_be_disabled()
        settings.get_by_label("Vurgu rengi").fill("#156849")
        settings.get_by_label("Başlık yazı tipi").select_option("serif")
        expect(settings.locator("iframe")).to_have_attribute("srcdoc",re.compile("#156849"))
        click(design,"Görünümü kaydet")
        expect(settings.get_by_role("status")).to_contain_text("Görünüm kaydedildi · v3")
        saved=writer.request.get(projects_url+"/"+shared,headers=headers).json()["project"]
        assert all(saved[key]==value for key,value in business.items())
        assert saved["color"]=="#156849" and saved["font"]=="serif" and saved["notes"]=="özel not"
        assert saved["pages"][0]["blocks"][1]["rows"][0]["hidden"]
        if os.getenv("FORMA_CAPTURE"):
            design.locator("#dialog").screenshot(path="/tmp/tasarimci.png")
        for width in [320,360,390,430,768,1024,1280,1440,1920]:
            design.set_viewport_size({"width":width,"height":844})
            assert design.locator("#dialog").evaluate("d=>d.scrollWidth<=d.clientWidth+1"),width
        design.close()
        sample["projectName"]="İç çalışma"
        third=writer.request.post(projects_url,headers=headers,data={"project":sample,"rev":0}).json()["id"]
        click(admin,"Listeyi yenile")
        designer=admin.locator(".member-row").filter(has_text="designer")
        picker=designer.get_by_label("Proje erişimi · designer",exact=True)
        expect(picker.locator("option")).to_have_count(5)
        picker.select_option("multiple")
        apply=designer.get_by_role("button",name="Erişimi güncelle")
        for project_id in (original,shared):
            expect(apply).to_be_disabled()
            designer.locator('input[value="'+project_id+'"]').check()
        admin.once("dialog",lambda d:d.accept())
        apply.click()
        expect(admin.locator(".members-panel [role=status]")).to_have_text("Proje erişimi güncellendi.")
        expect(designer.locator("input:checked")).to_have_count(2)
        if os.getenv("FORMA_CAPTURE"):
            designer.screenshot(path="/tmp/coklu-proje.png")
        mine=writer.request.get(projects_url,headers=headers).json()
        assert mine["scope"]==sorted([original,shared]) and len(mine["projects"])==2
        assert writer.request.get(projects_url+"/"+third+"/history",headers=headers).status==403
        assert writer.request.post(projects_url,headers=headers,data={"project":sample,"rev":0}).status==403
        assert writer.request.post(projects_url+"/"+shared,headers=headers,data={"project":sample,"rev":3}).status==201
        roles=designer.locator(".project-roles")
        roles.locator("summary").click()
        line=roles.locator("div").filter(has_text=shared[:8])
        line.locator("select").select_option("author")
        admin.once("dialog",lambda d:d.accept())
        line.get_by_role("button",name="Rolü kaydet").click()
        expect(roles.locator("summary")).to_contain_text("1 özel rol")
        roles.locator("summary").click()
        expect(line.locator("select")).to_have_value("author")
        if os.getenv("FORMA_CAPTURE"):
            roles.screenshot(path="/tmp/proje-rolleri.png")
        mine=writer.request.get(projects_url,headers=headers).json()
        restricted=next(p for p in mine["projects"] if p["id"]==shared)
        assert restricted["role"]=="author" and "author" not in restricted and "iç başlık" not in str(restricted)
        assert writer.request.get(projects_url+"/"+original,headers=headers).ok
        for path in ["","/1","/history"]:
            assert writer.request.get(projects_url+"/"+shared+path,headers=headers).status==403
        assert writer.request.post(projects_url+"/"+shared,headers=headers,data={"project":sample,"rev":4}).status==403
        texts=projects_url+"/"+shared+"/texts"
        assert not writer.request.get(texts,headers=headers).json()["canCommit"]
        assert writer.request.post(texts,headers=headers,data={"action":"commit","rev":4,"changes":{"0.title":"Metin"}}).status==403
        member=next(m for m in admin.request.get(origin+"/team/members",headers=headers).json()["members"] if m["name"]=="designer")
        command={"name":"designer","previous":"editor","expires":member["expires"],"action":"projectRole",
                 "previousScope":mine["scope"],"projectId":shared,"role":"editor"}
        assert admin.request.post(origin+"/team/members",headers=headers,data=command).status==409
        command["previousRoles"]=member["projectRoles"]
        for invalid in [{"role":"admin"},{"role":"client"},{"projectId":third}]:
            assert admin.request.post(origin+"/team/members",headers=headers,data={**command,**invalid}).status==422
        picker.select_option(original)
        admin.once("dialog",lambda d:d.accept())
        apply.click()
        expect(designer.locator("fieldset")).to_be_hidden()
        expect(apply).to_be_disabled()
        assert writer.request.get(projects_url+"/"+shared,headers=headers).status==403
        signin(second)
        click(second, "Diğer oturumları kapat")
        expect(second.locator("#modal")).to_contain_text("Diğer oturumlar kapatıldı.")
        assert writer.request.get(origin+"/team/projects", headers=headers).status == 401
        assert second.request.get(origin+"/team/projects", headers=headers).status == 200
        def set_account(action):
            return subprocess.check_output(["node","team.mjs",action+"-account"],env=env,
                                           input="EDITOR@example.test\n",text=True).strip()
        extra=cli("invite","remote","guest","viewer")
        assert second.request.post(origin+"/team/accept",headers={"Origin":origin,"X-Forma-Invite":extra},data={}).ok
        remote={"X-Forma-Space":"remote"}
        assert second.request.get(origin+"/team/projects",headers=remote).ok
        signin(writer)
        assert set_account("disable")=="1"
        assert set_account("disable")=="0"
        for tab in [writer,second]:
            for target in [headers,remote]:
                assert tab.request.get(origin+"/team/projects",headers=target).status==401
        assert admin.request.get(origin+"/team/members",headers=headers).ok
    # Disablement must also survive a server restart.
    with serve(env):
        denied=second.request.post(origin+"/api/auth/sign-in/email",headers={"Origin":origin},
                                   data={"email":"editor@example.test","password":password})
        assert denied.status==403 and denied.json()["code"]=="ACCOUNT_DISABLED",denied.status
        assert set_account("enable")=="1"
        assert set_account("enable")=="0"
        assert second.request.get(origin+"/team/projects",headers=headers).status==401
        signin(second)
        assert second.request.get(origin+"/team/projects",headers=remote).ok
        settings={"action":"save","provider":"router","model":"demo/text","token":"demo-only-credential","limit":1000,"images":0}
        assert admin.request.post(origin+"/team/assistant",headers=headers,data=settings).ok
        cli("backup", str(Path(tmp)/"backup.sqlite"))
        import sqlite3
        with sqlite3.connect(Path(tmp)/"backup.sqlite") as saved:
            assert saved.execute("SELECT count(*) FROM assistant_settings").fetchone()==(0,)
        saved.close()
        assert second.request.get(origin+"/team/projects",headers=headers).json()["assistant"]["limit"]==1000
        click(second, "Hesaptan çık")
        expect(second.locator("#dialog")).not_to_be_visible()
        assert second.request.get(origin+"/team/projects", headers=headers).status == 401
    env["FORMA_REGISTRATION"] = "0"
    with serve(env):
        signin(second)
        expect(second.locator("#modal")).to_contain_text("studio · Editör")
        assert second.request.post(origin+"/api/auth/sign-up/email", headers=headers, data={}).status == 404
    env["FORMA_DB"] = str(Path(tmp)/"restore.sqlite")
    cli("restore", str(Path(tmp)/"backup.sqlite"))
    with serve(env):
        assert second.request.get(origin+"/team/projects", headers=headers).status == 401
        signin(second)
        expect(second.locator("#modal")).to_contain_text("Bir çalışma alanına katılmak")
    # Simulated mailbox is never exposed by the HTTP server.
    import json
    outbox = Path(tmp)/"mail"
    outbox.mkdir(mode=0o700)
    env.update(FORMA_MAIL_MODE="local", FORMA_MAIL_DIR=str(outbox), FORMA_VERIFY_EMAIL="1",
               FORMA_DB=str(Path(tmp)/"mail.sqlite"), FORMA_REGISTRATION="1")
    code = cli("invite","studio","mailtest","editor")

    def open_message(page,kind):
        messages = [json.loads(path.read_text()) for path in outbox.glob("*.json")]
        links = [line for msg in messages for line in msg["text"].splitlines() if line.startswith(origin+"/#"+kind+"=")]
        assert len(links) == 1
        page.goto(links[0])
        page.wait_for_url("**/studio")

    with serve(env):
        client = browser.new_page()
        signup(client,"editor@example.test",code,verify=True)
        client.locator("#modal").get_by_label("E-posta",exact=True).fill("editor@example.test")
        client.locator("#modal").get_by_label("Parola",exact=True).fill(password)
        click(client,"Giriş yap")
        expect(client.locator("#modal")).to_contain_text("Önce e-posta adresini doğrula.")
        open_message(client,"verify")
        click(client,"Adresi doğrula")
        expect(client.locator("#modal")).to_contain_text("E-posta adresin doğrulandı.")
        signin(client)
        client.get_by_label("Yeni davet kodu").fill(code)
        click(client,"Daveti kabul et")
        expect(client.locator("#modal")).to_contain_text("studio · Editör")
        recover = browser.new_page()
        open_account(recover)
        recover.locator("#modal").get_by_label("E-posta",exact=True).fill("editor@example.test")
        click(recover,"Parolamı unuttum")
        expect(recover.locator("#modal")).to_contain_text("uygun bir hesap varsa")
        open_message(recover,"reset")
        password = secrets.token_urlsafe(20)
        recover.get_by_label("Yeni parola · en az 12 karakter").fill(password)
        click(recover,"Yeni parolayı kaydet")
        expect(recover.locator("#modal")).to_contain_text("Parolan yenilendi.")
        assert client.request.get(origin+"/team/projects",headers=headers).status == 401
        signin(recover)
        expect(recover.locator("#modal")).to_contain_text("studio · Editör")
        # Use the library's authenticator with this disposable fixture only.
        import base64
        click(recover, "İki aşamalı giriş · Kapalı")
        recover.get_by_label("Hesap parolası").fill(password)
        click(recover, "Kurulumu başlat")
        key = recover.get_by_label("Kurulum anahtarı").input_value()
        codes = recover.locator("#modal pre").inner_text().splitlines()
        assert len(set(codes)) == 10

        def current_code():
            return subprocess.run([
                "node", "--input-type=module", "-e",
                "import {createOTP} from '@better-auth/utils/otp';"
                "import {readFileSync} from 'node:fs';"
                "process.stdout.write(await createOTP(readFileSync(0)).totp())"
            ], cwd="accounts", input=base64.b32decode(key + "=" * (-len(key) % 8)),
                check=True, capture_output=True).stdout.decode()

        recover.get_by_role("checkbox",name="Kurtarma kodlarını").check()
        recover.get_by_label("6 haneli kod").fill(current_code())
        click(recover, "Kodu doğrula")
        expect(recover.locator("#modal")).to_contain_text("İki aşamalı giriş · Açık")
    # Verify persistence across a server restart with the same database and secret.
    with serve(env):
        for backup in [False,True]:
            device = browser.new_page(viewport={"width":360,"height":740})
            signin(device, challenge=True)
            assert device.request.get(origin+"/team/projects",headers=headers).status == 401
            if backup:
                click(device,"Kurtarma kodu kullan")
                device.get_by_label("Kurtarma kodu",exact=True).fill(codes[0])
            else:
                device.get_by_label("6 haneli kod").fill(current_code())
            click(device,"Kodu doğrula")
            expect(device.locator("#modal")).to_contain_text("studio · Editör")
        click(device, "İki aşamalı giriş · Açık")
        device.get_by_label("Hesap parolası").fill(password)
        click(device, "İki aşamalı girişi kapat")
        expect(device.locator("#modal")).to_contain_text("İki aşamalı giriş · Kapalı")
        signin(browser.new_page())
    browser.close()
    print("Davet, hesap, oturum, ekip yetkileri ve geri yükleme doğrulandı.")
