"""Cetvel, kaydırma ve yayın çıktısının ayrılması."""
import os,base64
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as origin:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    page=browser.new_page(viewport={"width":1440,"height":940})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(origin+"FormaStudio.html")
    def click(text):
        page.get_by_role("button",name=text,exact=True).click()

    def show_layers():
        click("Bölümler")
        click("Katmanları aç")

    show_layers()
    frame=page.frame_locator("#preview")
    canvas=frame.locator("body")
    stage=page.locator(".stage")
    before=page.evaluate("JSON.stringify(current())")
    click("Cetveller")
    expect(frame.locator("[data-ruler]")).to_have_count(2)
    page.get_by_label("Dikey kılavuz · X (px)").fill("170")
    page.get_by_label("Yatay kılavuz · Y (px)").fill("500")
    expect(frame.locator("[data-guide=x]")).to_have_css("left","170px")
    for name,value in [("Dikey","320"),("Yatay","700")]:
        click(name+" kılavuz ekle")
        entry=page.get_by_label(name+" kılavuz 2 (px)")
        expect(entry).to_be_focused()
        entry.fill(value)
    expect(frame.locator("[data-guide=x]").nth(1)).to_have_css("left","320px")
    expect(frame.locator("[data-guide=y]").nth(1)).to_have_css("top","700px")
    click("Cetveller")
    expect(frame.locator("[data-guide]")).to_have_count(0)
    click("Cetveller")
    expect(frame.locator("[data-guide]")).to_have_count(4)
    click("El aracı")
    expect(stage).to_have_class("stage pan-ready")
    view=page.locator("#preview").bounding_box()
    x,y=view["x"]+195,view["y"]+450
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x,y-190,steps=6)
    page.mouse.up()
    def offset():
        return canvas.evaluate("n=>n.ownerDocument.defaultView.scrollY")
    assert abs(offset()-190)<3,offset()
    page.keyboard.press("ArrowDown")
    assert abs(offset()-254)<3,offset()
    page.keyboard.press("Escape")
    expect(stage).to_have_class("stage")
    click("Telefon")
    expect(frame.locator("[data-ruler=x]")).to_have_css("width",frame.locator("html").evaluate("e=>e.clientWidth+'px'"))
    expect(frame.locator("[data-guide=y]").first).to_have_css("top","246px")
    expect(frame.locator("[data-guide=y]").nth(1)).to_have_css("top","446px")
    png=page.locator("#preview").screenshot()
    # Ekrana gerçekten boyanan cetvel rengini kontrol et.
    pixels=page.evaluate("""async src=>{
      const image=new Image();
      image.src=src;await image.decode();
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0);
      return [[76,6],[7,66]].map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data));
    }""","data:image/png;base64,"+base64.b64encode(png).decode())
    assert all(all(abs(v-t)<4 for v,t in zip(color,[32,38,53,255])) for color in pixels),pixels
    if os.getenv("FORMA_CAPTURE"):
        open("/tmp/cetveller.png","wb").write(png)
    if os.getenv("FORMA_CAPTURE"):
        page.screenshot(path="/tmp/coklu-kilavuz.png")
    click("Dikey kılavuz 1 sil")
    expect(frame.locator("[data-guide=x]")).to_have_count(1)
    expect(frame.locator("[data-guide=x]")).to_have_css("left","320px")
    click("Kılavuzları temizle")
    expect(frame.locator("[data-guide]:visible")).to_have_count(0)
    expect(page.get_by_label("Dikey kılavuz · X (px)")).to_be_focused()
    assert page.evaluate("JSON.stringify(current())") == before
    assert page.evaluate("!render(current(),0,true).includes('data-ruler')")
    click("← Tüm bölümler")
    expect(frame.locator("[data-ruler]")).to_have_count(0)
    assert not errors,errors
    browser.close()
