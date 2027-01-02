"""Çevrimdışı ve sunuculu aramada özel içerik gösterilmemeli."""
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with TemporaryDirectory() as tmp, sync_playwright() as pw,site_root() as studio,site_root(tmp,http=True) as url:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    p=browser.new_page(viewport={'width':390,'height':890})
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(studio+'FormaStudio.html',timeout=30000)
    p.get_by_role('combobox',name='Site genelinde arama').select_option('on')
    p.locator('#panel summary').filter(has_text='Yasal bilgiler').click()
    p.get_by_label('Kişisel verilerin işlenmesi',exact=True).fill('Başvuru <örnek> & iletişim')
    p.get_by_label('Kullanım koşulları',exact=True).fill('Yayın metni')
    p.wait_for_function('!dirty&&!saving')
    p.reload(timeout=30000)
    expect(p.get_by_role('combobox',name='Site genelinde arama')).to_have_value('on')
    files=p.evaluate("""()=>{
        const data=verifyProject(current());
        data.inbox=true;
        data.notes='GİZLİ-MÜŞTERİ';
        data.pages[0].title='Çiçek Atölyesi';
        data.pages=[data.pages[0],newPage('İletişim','features')];
        const b=data.pages[1].blocks[1];
        b.rows[0].title='Kışlık çömlek';
        b.rows[1].title='Taslakxyz';
        b.rows[1].hidden=true;
        return Object.fromEntries([['html',new Map([['index.html',render(data,0,true)]])],
          ['static',siteEntries(data)],['source',sourceEntries(data)],['server',serverEntries(data)]]
          .map(([type,map])=>[type,Object.fromEntries([...map].filter(([k,v])=>typeof v==='string'))]));
    }""")
    for mode,entries in files.items():
        root=Path(tmp)/mode
        for name,body in entries.items():
            path=root/name
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_text(body,encoding='utf-8')
            if name.endswith('.js') or name.endswith('.html'):
                assert 'GİZLİ-MÜŞTERİ' not in body and 'Taslakxyz' not in body
        proc=None
        try:
            base=url+mode+'/'
            if mode=='server':
                env=dict(os.environ,PORT='0',PUBLIC_ORIGIN='',BIND_HOST='127.0.0.1',FORMA_DB=str(root/'temp.sqlite'))
                proc=subprocess.Popen(['node','server.mjs'],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
                base=proc.stdout.readline().strip()+'/'
            p.goto(base+'index.html')
            notice=p.locator('#legal-info')
            notice.locator('summary').first.click()
            expect(notice).to_contain_text('Başvuru <örnek> & iletişim')
            box=p.locator('.site-search')
            box.locator('summary').click()
            search=box.get_by_role('searchbox')
            search.fill('cicek atolyesi')
            search.press('Enter')
            expect(box.locator('li a').first).to_contain_text('Çiçek')
            search.fill('kislik comlek')
            search.press('Enter')
            if mode=='html':
                expect(box.locator('output')).to_contain_text('Sonuç bulunamadı')
            else:
                expect(box.locator('a')).to_have_attribute('href','iletisim.html#part-1')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                box.locator('a').click()
                expect(p.locator('#part-1')).to_contain_text('Kışlık çömlek')
            print(mode,'geçti',flush=True)
        finally:
            if proc:
                proc.terminate()
                proc.wait(timeout=8)
    assert not errors,errors
    browser.close()
