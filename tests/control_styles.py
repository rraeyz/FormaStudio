"""Etkileşimli alt öğeler, biçim aralıkları, varyant ve dört çıktı."""
import os
from pathlib import Path
import tempfile, subprocess
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":970})
    output=browser.new_page()
    errors=[]
    for tab in (page,output):
        tab.set_default_timeout(6500)
        tab.on("pageerror",lambda e:errors.append(str(e)))
    def click(label):
        page.get_by_role("button",name=label,exact=True).click()
    page.goto(origin+"FormaStudio.html")
    page.evaluate("""()=>change(p=>{
      p.contact='atolye@example.test';p.inbox=true;p.privacy='https://example.test/bilgi';
      const q=p.pages[0];q.blocks=[q.blocks[0],...['tabs','modal','drawer','newsletter'].map(kind=>block(kind)),q.blocks.at(-1)];
      p.siteBreaks={phone:560,tablet:960};
      const group=block('features');
      group.rows=block('tabs').rows;
      q.blocks.splice(5,0,group);
      assignLayers(p);
      const items=group.rows.map(r=>r.layerId);
      group.groups=[{items,mode:'flex',gap:16},{items:items.slice(0,2),mode:'grid',columns:2,gap:12}];
      for(const r of group.rows)r.cardStyle={base:{title:24},tablet:{title:20},phone:{title:17}};
      group.rows[1].cardBreaks={phone:680,tablet:1024};
      q.blocks[1].title='Dersler';q.blocks[4].title='Haberler';
      for(const b of q.blocks.slice(2,4))b.controlStyle={base:{radius:17}};
    })""")
    click('Bölümler')
    click('Dersler')
    def inspector(kind):
        panel=page.locator('.'+kind+'-inspector')
        panel.locator('summary').click()
        return panel
    def color(panel,fill,text):
        panel.get_by_label('Zemin rengi',exact=True).fill(fill)
        panel.get_by_label('Yazı rengi',exact=True).fill(text)
    color(inspector('control'),'#e4eeeb','#183c36')
    chosen=inspector('activeTab')
    color(chosen,'#183c36','#ffffff')
    chosen.get_by_label('Köşe yarıçapı',exact=True).fill('11')
    first=page.frame_locator('#preview').locator('.tab-strip>*').first
    expect(first).to_have_css('border-radius','11px')
    click('Geri al')
    expect(first).not_to_have_css('border-radius','11px')
    click('Yinele')
    expect(first).to_have_css('border-radius','11px')
    click('Bölüm varyantları')
    page.get_by_label('Varyant adı').fill('Çam yeşili')
    click('Mevcut görünümü kaydet')
    page.evaluate("()=>change((p,q)=>delete q.blocks[1].activeTabStyle)")
    click('Bölüm varyantları')
    page.get_by_role('combobox',name='Varyant önizlemesi').select_option(label='Çam yeşili')
    click('Varyantı uygula')
    expect(first).to_have_css('border-radius','11px')
    click('← Tüm bölümler')
    click('Haberler')
    button=inspector('control')
    color(button,'#183c36','#ffffff')
    button.get_by_label('Köşe yarıçapı',exact=True).fill('9')
    entry=inspector('entry')
    color(entry,'#ffffff','#183c36')
    for scope,size in [('base',19),('tablet',18),('phone',16)]:
        entry.locator('select').first.select_option(scope)
        entry.get_by_label('Yazı boyutu',exact=True).fill(str(size))
        expect(page.frame_locator('#preview').locator('.bulletin input[type=email]')).to_have_css('font-size',str(size)+'px')
        expect(page.frame_locator("#preview").locator(".bulletin input[type=email]")).to_be_in_viewport()
    if os.getenv('FORMA_CAPTURE'):
        page.screenshot(path='/tmp/control-editor.png',animations='disabled')
    click('Projeler')
    with page.expect_download() as backup:
        click('Aktif projenin JSON yedeğini indir')
    page=browser.new_page(viewport={'width':1440,'height':970})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'FormaStudio.html')
    click('Projeler')
    page.locator('dialog input[type=file]').set_input_files(backup.value.path())
    expect(page.locator('dialog')).not_to_be_visible()
    page.wait_for_function('!dirty&&!saving')
    page.reload()
    page.wait_for_selector('#tabs button')
    assert page.evaluate('current().sectionVariants[0].look.activeTabStyle.base.radius')==11
    click('Dışa aktar ↓')
    def check_output():
        assert 'Çam yeşili' not in output.content()
        tabs=output.get_by_role('tab')
        expect(tabs.first).to_have_css('background-color','rgb(24, 60, 54)')
        tabs.first.focus()
        output.keyboard.press('ArrowRight')
        expect(tabs.nth(1)).to_have_css('border-radius','11px')
        expect(tabs.first).to_have_css('background-color','rgb(228, 238, 235)')
        for cls in ['modal','drawer']:
            expect(output.locator('.'+cls+' .read-more').first).to_have_css('border-radius','17px')
        expect(output.locator('.bulletin button')).to_have_css('border-radius','9px')
        for width in [320,360,390,430,560,561,680,681,768,960,961,1024,1025,1280,1440,1920]:
            output.set_viewport_size({'width':width,'height':900})
            size=16 if width<=560 else 18 if width<=960 else 19
            grid=output.locator('#part-5 .group-flex>.group-grid')
            columns=grid.evaluate('e=>getComputedStyle(e).gridTemplateColumns.split(" ").length')
            assert columns==(1 if width<=560 else 2),(width,columns)
            for idx,(phone,tablet) in enumerate([(560,960),(680,1024)]):
                title=17 if width<=phone else 20 if width<=tablet else 24
                expect(grid.locator('h3').nth(idx)).to_have_css('font-size',str(title)+'px')
            for selector in ['input[type=email]','select']:
                expect(output.locator('.bulletin '+selector)).to_have_css('font-size',str(size)+'px')
            assert output.locator('html').evaluate('e=>e.scrollWidth<=innerWidth+1'),width
            if os.getenv('FORMA_CAPTURE') and width in (390,1280):
                output.locator('.newsletter').screenshot(path=f'/tmp/control-{width}.png',animations='disabled')
    for label in ["Bu sayfa · HTML indir","Tüm site · ZIP indir","Kaynak paketi · ZIP indir","Sunuculu site · ZIP indir"]:
        with page.expect_download() as download:
            click(label)
        folder=Path(tmp)/label.split()[0]
        folder.mkdir()
        if "HTML" in label:
            download.value.save_as(folder/"index.html")
        else:
            with ZipFile(download.value.path()) as archive:
                archive.extractall(folder)
        if label.startswith("Sunuculu"):
            env=dict(os.environ,PORT="0",PUBLIC_ORIGIN="",BIND_HOST="127.0.0.1",FORMA_DB=str(folder/"test.sqlite"))
            proc=subprocess.Popen(["node","server.mjs"],cwd=folder,env=env,stdout=subprocess.PIPE,text=True)
            try:
                output.goto(proc.stdout.readline().strip())
                check_output()
            finally:
                proc.terminate()
                proc.wait(timeout=8)
        else:
            output.goto(site+folder.name+"/index.html")
            check_output()
    assert not errors,errors
    browser.close()
