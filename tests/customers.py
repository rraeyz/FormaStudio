"""Exercise customer and guest orders in a standalone, disposable shop."""
from contextlib import contextmanager
from pathlib import Path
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


def order(page,email,guest=False):
    page.goto(url)
    page.locator("[data-buy]").first.click()
    form = page.locator('form[data-kind="orders"]')
    if guest:
        expect(form).to_contain_text("Misafir olarak")
        form.locator('[name="name"]').fill("Misafir")
        form.locator('[name="email"]').fill(email)
    else:
        expect(form.locator('[name="email"]')).to_have_value(email)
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
    env = dict(os.environ,PORT=str(port),PUBLIC_ORIGIN=url,BIND_HOST="127.0.0.1",
               FORMA_DB=str(root/"store.sqlite"),FORMA_CUSTOMER_SECRET=secrets.token_hex(32))
    password = secrets.token_urlsafe(20)
    driver,options = engine(pw)
    browser = driver.launch(**options)
    a,b = [browser.new_page(viewport={"width":390,"height":844}) for _ in range(2)]
    a.set_default_timeout(6000)
    b.set_default_timeout(6000)
    first,second = "deniz@example.test","ege@example.test"
    with serve():
        guest_ref = order(a,first,True)
        account(a,first,True)
        expect(a.locator("#orders")).to_contain_text("henüz")
        a.locator("summary").click()
        a.locator("#display").fill("Deniz Aydın")
        a.locator("#save").click()
        expect(a.locator("#notice")).to_have_text("Profil kaydedildi.")
        ref_a = order(a,first)
        account(b,second,True)
        ref_b = order(b,second)
        for page,own,other in [(a,ref_a,ref_b),(b,ref_b,ref_a)]:
            page.goto(url+"/hesabim.html")
            expect(page.locator("#orders")).to_contain_text(own)
            data = page.request.get(url+"/api/customer?page=1").json()
            assert [r["id"] for r in data["orders"]] == [own]
            assert guest_ref not in str(data) and other not in str(data)
            for width in (320,360,390,430,768,1024,1280,1440,1920):
                page.set_viewport_size({"width":width,"height":844})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                if os.getenv("FORMA_CAPTURE") and width==390 and page==a:
                    page.screenshot(path="/tmp/customer-mobile.png",full_page=True)
        a.locator("summary").click()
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
        subprocess.run(["node","server.mjs","backup","saved.sqlite"],cwd=root,env=env,check=True)
    env["FORMA_DB"]=str(root/"restored.sqlite")
    subprocess.run(["node","server.mjs","restore","saved.sqlite"],cwd=root,env=env,check=True)
    with serve():
        assert b.request.get(url+"/api/customer?page=1").json()=={"customer":None}
        account(a,first,False)
        expect(a.locator("#orders")).to_contain_text(ref_a)
        expect(a.locator("#orders")).not_to_contain_text(ref_b)
    browser.close()
    print("Müşteri, misafir, sipariş ayrımı ve yedek dönüşü geçti.")
