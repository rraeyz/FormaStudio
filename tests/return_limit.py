"""Eski iade tablosunu açar ve indirimli satırın kayıt sınırını denetler."""
import os
from pathlib import Path
import secrets
import socket
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from store_fixture import export

with TemporaryDirectory() as tmp,sync_playwright() as pw:
    root=Path(tmp)
    subprocess.run(["node","-e",export,tmp,"customers"],check=True)
    (root/"node_modules").symlink_to(Path(os.getenv("FORMA_TEST_MODULES","accounts/node_modules")).resolve(),target_is_directory=True)
    db=root/"site.sqlite"
    legacy=sqlite3.connect(db)
    legacy.execute("""CREATE TABLE order_returns (ref TEXT PRIMARY KEY,reason TEXT,requested TEXT,
                    decision TEXT,response TEXT,decided TEXT,received TEXT,receipt TEXT,recorded TEXT)""")
    legacy.close()
    key=secrets.token_urlsafe(32)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=sock.getsockname()[1]
    env=dict(os.environ,PORT=str(port),BIND_HOST="127.0.0.1",PUBLIC_ORIGIN=f"http://127.0.0.1:{port}",FORMA_DB=str(db),FORMA_ADMIN_KEY=key,
             FORMA_CUSTOMER_SECRET=secrets.token_hex(32),FORMA_MAIL_MODE="off",FORMA_VERIFY_EMAIL="0")
    proc=subprocess.Popen(["node","server.mjs"],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
    try:
        url=proc.stdout.readline().strip()
        assert url==env["PUBLIC_ORIGIN"]
        client=pw.request.new_context(base_url=url,extra_http_headers={"Origin":url})
        def manage(command,id,status=200,**fields):
            result=client.post("/api/admin",headers={"Authorization":"Bearer "+key},data=dict(command=command,id=id,**fields))
            assert result.status==status,(command,result.status)
            return result.json()
        profile=dict(name="Deneme",email="ornek@example.test")
        assert client.post("/api/auth/sign-up/email",data=dict(**profile,password=secrets.token_urlsafe(24))).ok
        customer=client.get("/api/customer").json()["customer"]["id"]
        manage("coupon","TEST10",percent=10)
        items=[dict(id="urun0",qty=2)]
        order=client.post("/api/requests",data=dict(**profile,items=items,kind="orders",customer=customer,
                          coupon="TEST10",expectedDiscount=13000,expectedTotal=117000))
        assert order.status==201,order.status
        ref=order.json()["ref"]
        manage("complete",ref,previous="new")
        assert client.post("/api/customer/return",data=dict(customer=customer,id=ref,reason="Bir ürün",quantities=[1])).status==201
        manage("return",ref,step="accept",note="Kabul")
        manage("return",ref,step="receive")
        for amount in [65000,58501]:
            manage("return",ref,409,step="record",amount=amount,remaining=58500,note="deneme")
        manage("return",ref,step="record",amount=58500,remaining=58500,note="deneme")
        record=client.get("/api/customer?page=1").json()["orders"][0]
        assert record["recorded"] and record["refunded"]==58500
        assert record["selection"]["limit"]==58500
        client.dispose()
    finally:
        proc.terminate()
        proc.wait(timeout=8)
