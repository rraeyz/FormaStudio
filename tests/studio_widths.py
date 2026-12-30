"""Editör, proje merkezi ve SEO düzenleyicisinde yatay taşma denetimi."""
from runtime import site_root,engine
from playwright.sync_api import sync_playwright
with site_root(http=True) as studio,sync_playwright() as pw:
    driver,options=engine(pw)
    browser=driver.launch(**options)
    p=browser.new_page(reduced_motion='reduce')
    p.goto(studio+'FormaStudio.html')
    p.locator('.site-heading').wait_for()
    # Ayraçlar panelin iç boşluğuna uzanır. Kaydırma alanı dıştaki aside öğesidir.
    failures=[]
    def check(step):
        for w in (320,360,390,430,768,820,851,1024,1280,1440,1920):
            p.set_viewport_size(dict(width=w,height=860))
            diff=p.evaluate('''()=>[document.documentElement,...document.querySelectorAll('dialog[open],aside,.dashboard,.dash-content,.brief-room,.brief-desk,.brief-form,.project-card,.site-heading')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className||e.id||e.tagName,e.clientWidth,e.scrollWidth])''')
            if diff:failures.append((step,w,diff))
    for theme in ('light','dark'):
        if theme=='dark':
            p.locator('#workspace').click()
            p.get_by_label('Editör teması').select_option(label='Koyu')
            p.keyboard.press('Escape')
        check('editor'+theme)
        p.locator('#files').click()
        check('dash'+theme)
        p.keyboard.press('Escape')
        p.locator('.brief-open').first.click()
        p.get_by_label('Ne yapmak istiyorsun?').fill('SEO hazırla')
        p.get_by_role('button',name='Önizle',exact=True).click()
        p.get_by_text('Arama metnini düzenle',exact=True).click()
        check('seo'+theme)
        p.keyboard.press('Escape')
    assert not failures,failures
    print('Editör, tek proje ve arama önizlemesi iki temada 11 genişlikte geçti.')
    browser.close()
