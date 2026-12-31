"""Açık bir sitede hareket tercihini değiştir ve efektlerin geri alınmasını denetle."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    editor=browser.new_page()
    page=browser.new_page(viewport={"width":1280,"height":820},reduced_motion="reduce")
    errors=[]
    for tab in (editor,page):
        tab.set_default_timeout(10000)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    editor.goto(origin+"FormaStudio.html")
    editor.evaluate("""()=>change(p=>{
      p.density='classic';
      p.brand='Kıyı Atölye';
      const canvas=document.createElement('canvas');
      canvas.getContext('2d').fillText(p.brand,5,20);
      p.logo=canvas.toDataURL();
      const paint=canvas.getContext('2d');
      paint.fillStyle='#ee9900';paint.fillRect(0,0,300,150);
      paint.fillStyle='#080808';paint.fillRect(0,0,300,30);
      p.pages[0].image=canvas.toDataURL();
      p.effects={theme:true,motion:true,depth:true,tilt:true,gradient:true};
      const cards=block('features');
      cards.rows[0].cardStyle={base:{background:'#fff0aa',color:'#240c10'}};
      p.pages[0].blocks.splice(1,0,cards);
    })""")
    editor.get_by_label("Başlıkta marka").select_option("logo")
    editor.get_by_role("combobox",name="Logo zemini").select_option("light")
    editor.get_by_label("Logo boyutu").select_option("wide")
    editor.get_by_role("button",name="Tasarım",exact=True).click()
    editor.get_by_role("button",name="Kapaktan üst çubuk rengi seç").click()
    editor.get_by_role("button",name="#080808 rengini üst çubuğa uygula").press("Enter")
    expect(editor.get_by_label("Üst çubuk rengi")).to_have_value("#080808")
    expect(editor.get_by_label("Üst çubuk zemini")).to_have_value("custom")
    editor.get_by_label("Üst çubuk rengi").fill("#141b32")
    editor.get_by_label("İlk ziyaret görünümü").select_option("system")
    page.emulate_media(color_scheme="light")
    editor.get_by_label("Gündüz zemini").fill("#f9f1ed")
    editor.get_by_label("Gece zemini").fill("#18102b")
    editor.wait_for_function("!dirty && !saving")
    editor.reload()
    editor.get_by_role("button",name="Tasarım",exact=True).click()
    expect(editor.get_by_label("Gece zemini")).to_have_value("#18102b")
    editor.get_by_text("Dışa aktar ↓",exact=True).click()
    with editor.expect_download() as file:
        editor.get_by_text("Tüm site · ZIP indir",exact=True).click()
    with ZipFile(file.value.path()) as archive:
        archive.extractall(tmp)
    page.goto(site+"index.html")
    card=page.locator("#part-1 [data-row]").first
    image=page.locator("#intro .visual > *").first
    def no_motion():
        page.wait_for_function("""()=>!document.querySelector('.arrive') &&
          !document.querySelector('#intro .visual > *').style.transform &&
          !document.querySelector('#part-1 [data-row]').style.transform &&
          getComputedStyle(document.querySelector('#intro'),'::before').animationName==='none'""")
    brand=page.locator("header>a")
    expect(brand).to_have_accessible_name("Kıyı Atölye")
    expect(brand.locator(".brand-label")).to_have_css("width","1px")
    expect(brand.locator("img")).to_have_css("background-color","rgb(255, 255, 255)")
    expect(brand.locator("img")).to_have_css("height","48px")
    expect(page.locator("body")).to_have_css("background-color","rgb(249, 241, 237)")
    card.hover()
    no_motion()
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("()=>document.querySelector('#part-1 .arrive')")
    page.evaluate("scrollBy(0,24)")
    page.wait_for_function("()=>document.querySelector('#intro .visual > *').style.transform.includes('translateY')")
    if page.evaluate("matchMedia('(pointer:fine)').matches"):
        card.hover(position={"x":15,"y":10})
        page.wait_for_function("()=>document.querySelector('#part-1 [data-row]').style.transform.includes('perspective')")
    page.emulate_media(reduced_motion="reduce")
    no_motion()
    expect(page.locator("header")).to_have_css("background-color","rgb(20, 27, 50)")
    expect(page.locator("header")).to_have_css("color","rgb(255, 255, 255)")
    night=page.get_by_role("button",name="Gece modu")
    expect(night).to_have_attribute("aria-pressed","false")
    page.emulate_media(color_scheme="dark")
    expect(night).to_have_attribute("aria-pressed","true")
    page.emulate_media(color_scheme="light")
    expect(night).to_have_attribute("aria-pressed","false")
    night.press("Enter")
    expect(page.locator("body")).to_have_attribute("data-scheme","night")
    expect(card).to_have_css("background-color","rgb(255, 240, 170)")
    expect(card).to_have_css("color","rgb(36, 12, 16)")
    expect(page.locator("body")).to_have_css("background-color","rgb(24, 16, 43)")
    page.reload()
    expect(page.locator(".switch-mode")).to_have_attribute("aria-pressed","true")
    if os.getenv("FORMA_CAPTURE"):
        page.evaluate("scrollTo(0,0)")
        page.screenshot(path="/tmp/azaltilmis-hareket.png",animations="disabled")
    assert not errors,errors
    browser.close()
