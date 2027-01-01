"""Telefonda hızlı kurulum, ayraç ve sayfaya özel renkler. ZIP'i editörden ayrı açar."""
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import expect,sync_playwright
from runtime import engine,site_root

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root() as origin,site_root(tmp) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    # Firefox dokunma benzetiminde fare sürüklemesi pointer olaylarını üretmiyor.
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=driver.name!='firefox')
    page.set_default_timeout(15000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'FormaStudio.html#yeni')
    modal=page.locator('#modal')
    modal.get_by_role('combobox',name='Sektör',exact=True).select_option('8')
    modal.get_by_label('Marka adı',exact=True).fill('Defne Avlusu')
    modal.get_by_role('button',name='Önerilen siteyi hazırla').click()
    divider=page.get_by_role('separator',name='Önizleme yüksekliği')
    divider.press('ArrowDown')
    expect(divider).to_have_attribute('aria-valuenow','46')
    box=divider.bounding_box()
    page.mouse.move(190,box['y']+12)
    page.mouse.down()
    page.mouse.move(190,box['y']-72,steps=8)
    page.mouse.up()
    assert int(divider.get_attribute('aria-valuenow'))<41
    divider.press('Enter')
    expect(divider).to_have_attribute('aria-valuenow','41')
    if driver.name=='chromium':
        session=page.context.new_cdp_session(page)
        y=divider.bounding_box()['y']+12
        for event,dy in [('touchStart',0),('touchMove',40),('touchMove',80),('touchEnd',80)]:
            points=[] if event=='touchEnd' else [{'x':190,'y':y+dy}]
            session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
        page.wait_for_function("Number(document.getElementById('preview-divider').getAttribute('aria-valuenow'))>46")
        session.detach()
        divider.press('Enter')
    page.get_by_role('button',name='Tasarım',exact=True).click()
    page.get_by_label('Gündüz / gece düğmesi').select_option('true')
    page.locator('#jump').select_option('1')
    expect(page.get_by_label('Sayfa kapak düzeni')).to_have_value('band')
    page.get_by_label('Üst çubuk tercihi').select_option('page')
    page.get_by_label('Sayfanın üst çubuk rengi').fill('#261f15')
    page.get_by_label('Sayfa teması').select_option('page')
    page.get_by_label('Sayfanın ilk görünümü').select_option('night')
    page.get_by_label('Sayfanın gece zemini').fill('#102416')
    page.wait_for_function('!dirty && !saving')
    page.reload()
    page.locator('#jump').select_option('1')
    expect(page.get_by_label('Sayfanın gece zemini')).to_have_value('#102416')
    page.get_by_text('Dışa aktar ↓',exact=True).click()
    with page.expect_download() as package:
        page.get_by_text('Tüm site · ZIP indir',exact=True).click()
    with ZipFile(package.value.path()) as archive:
        archive.extractall(tmp)
    output=browser.new_page(viewport={'width':390,'height':844})
    output.on('pageerror',lambda e:errors.append(str(e)))
    output.goto(site+'index.html')
    expect(output.locator('header>a')).to_have_text('Defne Avlusu')
    expect(output.locator('header')).not_to_have_css('background-color','rgb(38, 31, 21)')
    output.locator('#intro a.action').click()
    expect(output.locator('h1')).to_have_text('Odalar')
    expect(output.locator('header')).to_have_css('background-color','rgb(38, 31, 21)')
    expect(output.locator('body')).to_have_css('background-color','rgb(16, 36, 22)')
    expect(output.locator('#intro .visual')).to_be_hidden()
    page.reload()
    page.get_by_role('button',name='Kontrol',exact=True).click()
    page.evaluate("""()=>{
      const canvas=document.createElement('canvas');
      canvas.width=100;canvas.height=70;
      const q=current().pages[0];
      q.image=canvas.toDataURL();
      canvas.width=50;
      q.mobileImage=canvas.toDataURL();
      Object.assign(current().pages[1],{image:q.image,mobileImage:q.mobileImage});
    }""")
    page.get_by_role('button',name='Sayfaları tara').click()
    expect(page.get_by_text('Kapak çözünürlüğü',exact=True)).to_be_visible()
    tips=page.locator('li').filter(has_text='bulanık görünebilir')
    expect(tips).to_have_count(4)
    expect(tips.nth(1)).to_contain_text('Ana sayfa · Mobil kapak')
    expect(tips.nth(2)).to_contain_text('Odalar · Ana kapak')
    expect(tips.first).to_contain_text('Ana kapak (100 × 70 px)')
    expect(tips.last).to_contain_text('Mobil kapak (50 × 70 px)')
    assert not errors,errors
    browser.close()
