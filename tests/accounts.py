"""End-to-end tests for the optional Studio server using temporary local data."""
import os
from pathlib import Path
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
    page.goto(origin)
    click(page, "Ekip")
    click(page, "Ekip hesabı")


def signup(page, address, code):
    open_account(page)
    click(page, "Davetle kayıt ol")
    page.locator("#modal").get_by_label("Ad soyad").fill("Yerel Kullanıcı")
    page.locator("#modal").get_by_label("Davet kodu", exact=True).fill(code)
    page.locator("#modal").get_by_label("E-posta", exact=True).fill(address)
    page.locator("#modal").get_by_label("Parola", exact=True).fill(password)
    click(page, "Hesap oluştur")
    expect(page.locator("#modal")).to_contain_text("Çalışma alanları")


def signin(page):
    open_account(page)
    page.locator("#modal").get_by_label("E-posta", exact=True).fill("editor@example.test")
    page.locator("#modal").get_by_label("Parola", exact=True).fill(password)
    click(page, "Giriş yap")
    expect(page.locator("#modal")).to_contain_text("Çalışma alanları")


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    origin = f"http://127.0.0.1:{port}"
    env = dict(os.environ, PORT=str(port), PUBLIC_ORIGIN=origin, FORMA_DB=str(Path(tmp)/"team.sqlite"),
               BIND_HOST="127.0.0.1", FORMA_ACCOUNTS="1", FORMA_REGISTRATION="1",
               BETTER_AUTH_SECRET=secrets.token_hex(32))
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
    with serve(env):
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
        click(admin, "Üyeleri yönet")
        expect(admin.locator(".member-row")).to_have_count(2)
        expect(admin.locator(".members-panel")).not_to_contain_text("outsider")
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
        Path("test-output").mkdir(exist_ok=True)
        admin.screenshot(path=f"test-output/uyeler-{browser_type.name}.png")
        assert admin.locator("#dialog").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
        admin.once("dialog",lambda d:d.accept())
        customer.get_by_role("button",name="Editör yap").click()
        expect(customer).to_contain_text("Okuyucu yap")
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
        signin(second)
        click(second, "Diğer oturumları kapat")
        expect(second.locator("#modal")).to_contain_text("Diğer oturumlar kapatıldı.")
        assert writer.request.get(origin+"/team/projects", headers=headers).status == 401
        assert second.request.get(origin+"/team/projects", headers=headers).status == 200
        cli("backup", str(Path(tmp)/"backup.sqlite"))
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
    browser.close()
    print("Davet, hesap, oturum, ekip yetkileri ve geri yükleme doğrulandı.")
