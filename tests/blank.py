"""Boş sayfa, tek form, sürükleme ve taşınabilir kayıt."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

with sync_playwright() as pw, site_root() as root:
    kind, opts = engine(pw)
    browser = kind.launch(**opts)
    p = browser.new_page(viewport={"width": 1440, "height": 910})
    p.set_default_timeout(30000)
    errors = []
    p.on("pageerror", lambda err: errors.append(str(err)))
    frame = p.frame_locator("#preview")
    def button(name):
        return p.get_by_role("button", name=name, exact=True)
    def capture(name):
        Path("test-output").mkdir(exist_ok=True)
        p.screenshot(path="test-output/"+name+"-"+kind.name+".png")
    def drag(name, selector, end=False):
        source = p.locator(".section-list").get_by_role("button", name=name, exact=True)
        target = frame.locator(selector)
        source.scroll_into_view_if_needed()
        target.evaluate("(t,end)=>t.scrollIntoView({block:end?'end':'start'})", end)
        if kind.name == "chromium":
            a, b = source.bounding_box(), target.bounding_box()
            p.mouse.move(a["x"]+14, a["y"]+16)
            p.mouse.down()
            p.mouse.move(a["x"]+30, a["y"]+16, steps=5)
            y = b["y"] + (b["height"]-24 if end else 24)
            for dx in [45, 52]:
                p.mouse.move(b["x"]+dx, y, steps=12)
            p.mouse.up()
        else:
            source.evaluate("""(source,[selector,end])=>{
              const frame=document.querySelector('#preview'),doc=frame.contentDocument;
              const node=doc.querySelector(selector),r=node.getBoundingClientRect(),box=frame.getBoundingClientRect();
              const parent=frame.hasAttribute('data-parent-input');
              const clientX=r.left+45+(parent?box.left+frame.clientLeft:0);
              const clientY=(end?r.bottom-24:r.top+24)+(parent?box.top+frame.clientTop:0);
              const dataTransfer=new DataTransfer();
              const send=(el,type)=>el.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer,clientX,clientY}));
              send(source,'dragstart');
              const target=parent?document.elementFromPoint(clientX,clientY):node;
              if(!send(target,'dragover'))send(target,'drop');
              send(source,'dragend');
            }""", [selector, end])
    try:
        p.goto(root+"FormaStudio.html#yeni")
        button("Boş sayfayla başla").click()
        form = p.locator(".quick-info")
        form.get_by_label("Marka veya ad soyad").fill("Kıyı Tasarım")
        form.get_by_label("E-posta adresi").fill("hata")
        button("Boş sayfayı aç").click()
        expect(form.get_by_role("alert")).to_contain_text("kontrol")
        form.get_by_label("E-posta adresi").fill("info@kiyi.test")
        form.get_by_label("Telefon numarası").fill("+90 555 111 2233")
        expect(form.locator("[role=alert]")).to_be_empty()
        capture("bilgiler")
        p.set_viewport_size({"width": 320, "height": 740})
        assert form.evaluate("f=>f.scrollWidth<=f.clientWidth+1")
        p.set_viewport_size({"width": 1440, "height": 910})
        button("Boş sayfayı aç").click()
        expect(frame.locator("main[data-empty]")).to_be_visible()
        capture("bos")
        frame.locator("main[data-empty]>:is(button,a)").click()
        expect(p.get_by_role("searchbox", name="Bileşen ara")).to_be_focused()
        expect(frame.locator("main[data-empty]")).to_be_visible()
        assert p.evaluate("""()=>{
          const p=verifyProject(JSON.parse(JSON.stringify(current()))),html=render(p);
          return p.pages[0].canvas&&!p.pages[0].blocks.length&&!/<header>|<footer |<section |İlk bölümünü/.test(html);
        }""")
        drag("Hizmet kartları", "main")
        expect(frame.locator("main section")).to_have_count(1)
        drag("Sık sorulan sorular", "main section", True)
        expect(frame.locator("main section")).to_have_count(2)
        assert p.evaluate("sheet().blocks.map(b=>b.kind)") == ["features","faq"]
        p.locator("#undo").click()
        expect(frame.locator("main section")).to_have_count(1)
        p.locator("#redo").click()
        expect(frame.locator("main section")).to_have_count(2)
        for name in ["Kapak", "İletişim"]:
            p.locator(".section-list").get_by_role("button", name=name, exact=True).click()
        button("Üst bilgi").click()
        button("Alt bilgi").click()
        expect(frame.locator("header")).to_be_visible()
        expect(frame.locator("footer")).to_be_visible()
        expect(frame.locator("h1")).to_have_text("Kıyı Tasarım")
        expect(frame.locator("#contact")).to_contain_text("info@kiyi.test")
        p.wait_for_function("!dirty&&!saving")
        p.reload()
        expect(frame.locator("main section")).to_have_count(4)
        assert p.evaluate("verifyProject(current()).pages[0].showFooter")
        button("Sayfalar").click()
        button("+ Sayfa ekle").click()
        p.get_by_role("textbox", name="Sayfa adı", exact=True).fill("Atölye")
        p.get_by_role("combobox", name="Başlangıç içeriği").select_option("blank")
        button("Sayfayı oluştur").click()
        expect(frame.locator("main[data-empty]")).to_be_visible()
        assert p.evaluate("""()=>{
          const html=siteEntries(current()).get('atolye.html');
          const store=blankProject();
          store.orders=true;
          store.pages[0].blocks=[block('shop')];
          const hosted=serverEntries(store).get('public/index.html');
          if(!hosted.includes('id="cart-count"')||!hosted.includes('id="requests"'))return false;
          const legacy=fresh(1);
          legacy.pages[0].blocks=[];
          const invalid=blankProject();
          invalid.pages[0].blocks=[block('intro'),block('intro')];
          for(const sample of [legacy,invalid]){
            try{verifyProject(sample);return false;}catch{}
          }
          return html.includes('<main id="content" tabindex="-1"></main>')&&!html.includes('data-empty');
        }""")
        p.locator(".section-list").get_by_role("button", name="Kapak", exact=True).click()
        expect(frame.locator("h1")).to_have_text("Atölye")
        expect(frame.locator('a[href="#contact"]')).to_have_count(0)
        button("Bilgileri düzenle").click()
        form.get_by_label("Sayfa başlığı").fill("Çalışma alanı")
        button("Değişiklikleri kaydet").click()
        expect(frame.locator("h1")).to_have_text("Çalışma alanı")
        p.locator("#undo").click()
        expect(frame.locator("h1")).to_have_text("Atölye")
        p.wait_for_function("!dirty&&!saving")
        p.goto(root+"studio.html#sablon=still")
        button("Bilgilerimle oluştur").click()
        form.get_by_label("Marka veya ad soyad").fill("Kıyı")
        form.get_by_label("Sayfa başlığı").fill("Kıyıda bir gün")
        button("Siteyi oluştur").click()
        expect(frame.locator("h1")).to_have_text("Kıyıda bir gün")
        assert p.evaluate("current().brand==='Kıyı'")
        assert not errors, errors
    except Exception:
        capture("hata")
        print(errors)
        raise
    finally:
        browser.close()
