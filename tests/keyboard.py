"""Klavye ile panel atlama, görünüm bilgisi ve tam ekranda odak dönüşü."""
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root
from hosted_fixture import hosted_site,samples

with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    press=page.keyboard.press
    for width in (390,1440):
        page.set_viewport_size({'width':width,'height':900})
        page.goto(origin+'FormaStudio.html')
        expect(page.locator('#tabs button').first).to_be_visible()
        press('Tab')
        expect(page.locator('#toSettings')).to_be_focused()
        expect(page.locator('#toSettings')).to_be_in_viewport()
        if os.getenv('FORMA_CAPTURE'):
            page.screenshot(path=f'/tmp/klavye-{width}.png')
        press('Enter')
        expect(page.locator('#panel')).to_be_focused()
        press('Tab')
        assert page.evaluate("document.activeElement.closest('#panel')!==null")
        page.locator('#toSettings').focus()
        press('Tab')
        expect(page.locator('#toPreview')).to_be_focused()
        press('Enter')
        expect(page.locator('#jump')).to_be_focused()
        page.get_by_role('button',name='Telefon',exact=True).focus()
        press('Enter')
        expect(page.locator('.devices [aria-pressed=true]')).to_have_text('Telefon')
        press('f')
        expect(page.locator('#expand')).to_be_focused()
        expect(page.locator('header[inert],aside[inert],#tabs[inert]')).to_have_count(3)
        press('Escape')
        expect(page.get_by_role('button',name='Telefon',exact=True)).to_be_focused()
        expect(page.locator('header[inert],aside[inert],#tabs[inert]')).to_have_count(0)
        files=page.locator('#files')
        files.focus()
        press('Enter')
        page.get_by_role('button',name='Etkinlik geçmişi',exact=True).focus()
        press('Enter')
        heading=page.locator('#dialog-title')
        expect(heading).to_have_text('Etkinlik geçmişi')
        expect(heading).to_be_focused()
        expect(heading).to_be_in_viewport()
        press('Tab')
        expect(page.get_by_role('button',name='Projelere dön',exact=True)).to_be_focused()
        press('Enter')
        expect(heading).to_have_text('Proje merkezi')
        expect(heading).to_be_focused()
        press('Escape')
        expect(files).to_be_focused()
    expand=page.locator('#expand')
    expect(expand).to_have_attribute('aria-keyshortcuts','F')
    page.locator('#workspace').click()
    shortcut=page.get_by_label('F ile tam ekran')
    shortcut.select_option(label='Kapalı')
    if os.getenv('FORMA_CAPTURE'):
        page.screenshot(path='/tmp/kisayol.png')
    page.get_by_role('button',name='Bitti',exact=True).click()
    page.wait_for_function('!dirty && !saving')
    page.reload()
    expect(page.locator('#tabs button').first).to_be_visible()
    assert expand.get_attribute('aria-keyshortcuts') is None
    expand.focus()
    press('f')
    expect(page.locator('section.full')).to_have_count(0)
    press('Enter')
    expect(page.locator('section.full')).to_have_count(1)
    press('Escape')
    expect(expand).to_be_focused()
    page.locator('#workspace').click()
    expect(shortcut).to_have_value('0')
    shortcut.select_option(label='Açık')
    press('Escape')
    expand.focus()
    page.keyboard.down('f')
    page.keyboard.down('f')
    page.keyboard.up('f')
    expect(page.locator('section.full')).to_have_count(1)
    press('Escape')
    for name in samples:
        with hosted_site(name) as (url,_):
            page.goto(url)
            press('Tab')
            expect(page.locator('.skip')).to_be_focused()
            expect(page.locator('.skip')).to_be_in_viewport()
            if name=='listings':
                links=page.locator('header a:visible')
                expect(links).to_have_count(5)
                for link in links.all():
                    press('Tab')
                    expect(link).to_be_focused()
                    expect(link).to_be_in_viewport()
                    assert link.evaluate('''a=>{
                      const s=getComputedStyle(a),r=a.getBoundingClientRect()
                      const gap=parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)
                      return s.outlineStyle!=='none' && gap>0 && r.left>=gap &&
                        r.right+gap<=innerWidth && r.top>=gap && r.bottom+gap<=innerHeight
                    }''')
                for _ in range(5):
                    press('Shift+Tab')
                expect(page.locator('.skip')).to_be_focused()
            press('Enter')
            expect(page.locator('#content')).to_be_focused()
    assert not errors,errors
    browser.close()
