"""Hesap sepeti ve ödeme başlangıcını dış bağlantı kurmadan sınar."""
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic, sleep
from urllib.parse import urlsplit
import json
import os
import secrets
import subprocess
from store_fixture import export

provider = """
import {writeFileSync,existsSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
let attempts=0;
globalThis.fetch=async(url,{body})=>{
  if(url!=='https://www.paytr.com/odeme/api/get-token'||body.get('test_mode')!=='1')
    throw Error('Beklenmeyen istek');
  attempts++;
  if(attempts===2){
    writeFileSync('waiting','');
    for(let i=0;i<500&&!existsSync('release');i++)await wait(10);
  }
  if(attempts<3)throw Error('Benzetilmiş kesinti');
  return {ok:true,json:async()=>({status:'success',token:'test-token'})};
};
"""

with TemporaryDirectory() as tmp:
    root=Path(tmp)
    subprocess.run(["node","-e",export.replace("paytr:false","paytr:true"),tmp,"customers"],check=True)
    (root/"node_modules").symlink_to(Path(os.getenv("FORMA_TEST_MODULES","accounts/node_modules")).resolve(),target_is_directory=True)
    (root/"provider.mjs").write_text(provider)
    origin="https://test.example"
    env=dict(os.environ,PORT="0",BIND_HOST="127.0.0.1",PUBLIC_ORIGIN=origin,FORMA_DB=str(root/"shop.sqlite"),
             FORMA_CUSTOMER_SECRET=secrets.token_urlsafe(40),FORMA_MAIL_MODE="off",FORMA_VERIFY_EMAIL="0",
             PAYTR_ID="test",PAYTR_SALT="test",PAYTR_KEY="test",PAYTR_MODE="test")
    server=subprocess.Popen(["node","--import","./provider.mjs","server.mjs"],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
    try:
        port=urlsplit(server.stdout.readline().strip()).port
        assert port
        headers={"Origin":origin,"Content-Type":"application/json"}
        def request(path,data=None,status=200):
            client=HTTPConnection("127.0.0.1",port,timeout=12)
            try:
                client.request("POST" if data else "GET",path,json.dumps(data) if data else None,headers)
                response=client.getresponse()
                assert response.status==status,(path,response.status)
                if path.endswith("sign-up/email"):
                    headers["Cookie"]="; ".join(v.split(";",1)[0] for k,v in response.getheaders() if k.lower()=="set-cookie")
                return json.loads(response.read())
            finally:
                client.close()
        profile=dict(name="Deniz",email="deniz@example.test")
        request("/api/auth/sign-up/email",dict(**profile,password=secrets.token_urlsafe(18)))
        user=request("/api/customer")["customer"]["id"]
        def save(version,qty):
            return request("/api/customer/cart",dict(customer=user,version=version,items=[dict(id="urun0",qty=qty)]))["cart"]
        def order(cart,status):
            return request("/api/requests",dict(**profile,kind="orders",message="",phone="5555555555",address="Örnek",
                           customer=user,cartVersion=cart["version"],items=cart["items"]),status)
        def stock():
            return next(i["units"] for i in request("/api/catalog") if i["id"]=="urun0")
        cart=save(0,1)
        restored=order(cart,502)["cart"]
        assert restored["items"]==cart["items"] and restored["version"]>cart["version"] and stock()==10
        with ThreadPoolExecutor(max_workers=1) as executor:
            pending=executor.submit(order,restored,502)
            deadline=monotonic()+7
            while not (root/"waiting").exists() and monotonic()<deadline:
                sleep(.02)
            assert (root/"waiting").exists()
            try:
                assert stock()==9
                reserved=request("/api/customer?cart=1")["cart"]
                assert not reserved["items"]
                assert order(restored,409)["cart"]==reserved
                updated=save(reserved["version"],2)
            finally:
                (root/"release").touch()
            assert pending.result()["cart"]==updated and stock()==10
        result=order(updated,201)
        assert result["test"] and result["token"]=="test-token"
        assert not request("/api/customer?cart=1")["cart"]["items"] and stock()==8
        print("Ödeme kesintisi, stok dönüşü, çakışma ve bekleyen test siparişi doğrulandı.")
    finally:
        server.terminate()
        server.wait(timeout=8)
