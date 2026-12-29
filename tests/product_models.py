"""Yerel ürün modeli, taşınabilir Studio ve dört çıktı türü."""
from base64 import b64encode
from math import cos, sin, tau
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json
import os
import struct
import subprocess
from playwright.sync_api import sync_playwright, expect
from runtime import engine,site_root

def vessel(binary):
    coords=[]
    sides=16
    profile=[(0,-1),(.6,-1),(.85,-.25),(.76,.3),(.38,.76),(.38,1),(.3,1),(.3,.7),(0,.6)]
    def point(i,j):
        radius,y=profile[i]
        return [radius*cos(tau*j/sides),y,radius*sin(tau*j/sides)]
    for i in range(len(profile)-1):
        for j in range(sides):
            a,b,c,d=point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)
            coords.extend(a+b+c+a+c+d)
    buf=struct.pack('<'+'f'*len(coords),*coords)
    model={"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0}],
        "meshes":[{"primitives":[{"attributes":{"POSITION":0},"material":0}]}],
        "materials":[{"doubleSided":True,"pbrMetallicRoughness":{"baseColorFactor":[.58,.14,.055,1],"metallicFactor":0}}],
        "accessors":[{"bufferView":0,"componentType":5126,"count":len(coords)//3,"type":"VEC3","min":[-.85,-1,-.85],"max":[.85,1,.85]}],
        "bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":len(buf)}],"buffers":[{"byteLength":len(buf)}]}
    if not binary:
        model["buffers"][0]["uri"]="data:application/octet-stream;base64,"+b64encode(buf).decode()
        return json.dumps(model).encode()
    data=json.dumps(model).encode()
    data+=b' '*(-len(data)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(buf),len(data),b'JSON')+data+struct.pack('<I4s',len(buf),b'BIN\0')+buf

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":900})
    output=browser.new_page(viewport={"width":390,"height":840})
    requests=[]
    output.on("request",lambda r:requests.append(r.url) if r.url.endswith("/product-view.js") else None)
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(25000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    click("+ Yeni site oluştur")
    click("Torna · Mağaza")
    page.evaluate("()=>change(p=>{p.orders=true;p.pages[0].blocks.find(b=>b.kind==='shop').rows[0].title='Kiremit vazo'})")
    click("Bölümler")
    click("Atölyeden seçkiler")
    tile=page.locator("#panel .tile").first
    def upload(name,data):
        tile.locator("summary").filter(has_text="3B ürün modeli").click()
        tile.get_by_label("Yerel 3B model").set_input_files({"name":name,"mimeType":"application/octet-stream","buffer":data})
    page.bring_to_front()
    upload("vazo.glb",vessel(True))
    frame=page.frame_locator("#preview")
    expect(frame.locator(".view-model")).to_have_count(1)
    def view(target,index=0):
        target.locator(".view-model").nth(index).evaluate("button=>button.scrollIntoView({behavior:\"instant\",block:\"center\"})")
        page.wait_for_timeout(650)
        target.locator(".view-model").nth(index).click()
        dialog=target.locator(".product-model[open]")
        expect(dialog.locator("input").first).to_be_visible()
        print(dialog.locator("p").inner_text(),flush=True)
        control=dialog.get_by_label("Döndür",exact=True)
        control.press("ArrowRight")
        expect(control).to_have_value("1")
        dialog.get_by_text("Başa dön",exact=True).click()
        expect(control).to_have_value("0")
        return dialog
    view(frame).get_by_text("Kapat",exact=True).click()
    upload("vazo.gltf",vessel(False))
    expect(tile.locator("summary").filter(has_text="3B ürün modeli")).to_contain_text("yüklendi")
    page.wait_for_function("()=>sheet().blocks.find(b=>b.kind==='shop').rows[0].model3d.startsWith('ey')")
    page.wait_for_function("!saving&&!dirty")
    page.reload()
    expect(frame.locator(".view-model")).to_have_count(1)
    click("Projeler")
    with page.expect_download() as backup:
        click("Tüm projeleri yedekle")
    page.keyboard.press("Escape")
    page.evaluate("()=>change(p=>{delete p.pages[0].blocks.find(b=>b.kind==='shop').rows[0].model3d})")
    expect(frame.locator(".view-model")).to_have_count(0)
    click("Projeler")
    page.once("dialog",lambda d:d.accept())
    page.locator(".dash-import input").set_input_files(backup.value.path())
    expect(frame.locator(".view-model")).to_have_count(1)
    page.evaluate("""()=>change(p=>{
        const rows=p.pages[0].blocks.find(b=>b.kind==='shop').rows;
        rows[1].model3d=rows[0].model3d;
        rows[1].title='İkinci vazo';
    })""")
    expect(frame.locator(".view-model")).to_have_count(2)
    click("Dışa aktar ↓")
    root=Path(tmp)
    for action in ["Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir","Sunuculu site · ZIP indir"]:
        with page.expect_download() as download:
            click(action)
        requests.clear()
        proc=None
        try:
            if "HTML" in action:
                download.value.save_as(root/"tek.html")
                output.goto(site+"tek.html")
            else:
                with ZipFile(download.value.path()) as archive:
                    assert any(name.endswith("product-view.js") for name in archive.namelist())
                    archive.extractall(root)
                if action.startswith("Sunuculu"):
                    env=dict(os.environ,PORT="0",PUBLIC_ORIGIN="",BIND_HOST="127.0.0.1",FORMA_DB=str(root/"test.sqlite"))
                    proc=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
                    output.goto(proc.stdout.readline().strip())
                else:
                    output.goto(site+"index.html")
            expect(output.locator(".view-model")).to_have_count(2)
            expect(output.locator('template[id^="model-data-"]')).to_have_count(1)
            assert not requests,requests
            if action.startswith("Tüm site") and site.startswith("http"):
                output.route("**/product-view.js",lambda route:route.abort(),times=1)
                output.locator(".view-model").first.click()
                expect(output.locator(".product-model [role=status]")).to_contain_text("Görüntüleyici yüklenemedi")
                output.keyboard.press("Escape")
                expect(output.locator(".product-model[open]")).to_have_count(0)
                requests.clear()
            dialog=view(output)
            if output.url.startswith("http"):
                assert len(requests)==(0 if "HTML" in action else 1),requests
            expect(dialog.locator("h2")).to_have_text("Kiremit vazo")
            canvas=dialog.locator("canvas")
            bounds=canvas.bounding_box()
            x,y=bounds["x"]+bounds["width"]/2,bounds["y"]+bounds["height"]/2
            output.mouse.move(x,y)
            output.mouse.down()
            output.mouse.move(x+40,y+15,steps=5)
            output.mouse.up()
            expect(dialog.get_by_label("Döndür",exact=True)).not_to_have_value("0")
            for width in (320,360,390,430,768,1024,1280,1440,1920):
                output.set_viewport_size({"width":width,"height":900})
                assert dialog.evaluate("d=>d.scrollWidth<=d.clientWidth+1"),width
                if proc and os.getenv("FORMA_CAPTURE") and width in (390,1024):
                    dialog.screenshot(path=f"/tmp/model-{width}.png")
            output.keyboard.press("Escape")
            expect(dialog).to_have_count(0)
            expect(output.locator(".view-model").first).to_be_focused()
            requests.clear()
            second=view(output,1)
            expect(second.locator("h2")).to_have_text("İkinci vazo")
            second.get_by_text("Kapat",exact=True).click()
            assert not requests,requests
        finally:
            if proc:
                proc.terminate()
                proc.wait(timeout=8)
    assert not errors,errors
    browser.close()
