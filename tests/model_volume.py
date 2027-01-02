"""Büyük kapak ve iki üründe paylaşılan GLB ile yerel paket açılışını ölç."""
import os
from base64 import b64encode
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from model_fixture import vessel
from playwright.sync_api import sync_playwright, expect
from runtime import engine,site_root

with TemporaryDirectory() as tmp,sync_playwright() as pw,site_root(os.getenv('FORMA_BUILD_DIR','.')) as editor,site_root(tmp,http=True) as site:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page()
    page.goto(editor+'FormaStudio.html')
    def click(label):
        page.get_by_role('button',name=label,exact=True).click()
    click('+ Yeni site oluştur')
    click('Torna · Mağaza')
    data=vessel(True,2400,textured=True)
    assert 2*1024**2<len(data)<8*1024**2
    page.evaluate("""source=>change(p=>{
        const q=p.pages[0],rows=q.blocks.find(b=>b.kind==='shop').rows;
        rows[0].model3d=rows[1].model3d=source;
        rows[0].title='Kiremit vazo';
        const c=document.createElement('canvas');
        c.width=1920;c.height=1200;
        const ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);
        let seed=413;
        for(let i=0;i<pixels.data.length;i+=4){
          seed=(Math.imul(1664525,seed)+1013904223)>>>0;
          pixels.data[i]=seed&255;pixels.data[i+1]=(seed>>8)&255;
          pixels.data[i+2]=(seed>>16)&255;pixels.data[i+3]=255;
        }
        ctx.putImageData(pixels,0,0);
        q.image=c.toDataURL('image/jpeg',.82);
        q.mobileImage='';
    })""",b64encode(data).decode())
    click('Dışa aktar ↓')
    with page.expect_download() as output:
        click('Tüm site · ZIP indir')
    with ZipFile(output.value.path()) as archive:
        archive.extractall(tmp)
    root=Path(tmp)
    print('GLB',len(data),'en büyük görsel',max(p.stat().st_size for p in root.glob('assets/image-*')),'HTML',(root/'index.html').stat().st_size,flush=True)
    for width in (390,1440):
        tab=browser.new_page(viewport={'width':width,'height':900})
        if os.getenv('FORMA_SOFTWARE_VIEW'):
            tab.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(kind,...args){
                  if(kind==='webgl2')return null;
                  return original.call(this,kind,...args);
                }""")
        files=[]
        tab.on('request',lambda req:files.append(req.url[len(site):]) if req.url.startswith(site) else None)
        tab.goto(site+'index.html',wait_until='networkidle')
        expect(tab.locator('.view-model')).to_have_count(2)
        def size():
            return sum((root/path).stat().st_size for path in files if (root/path).is_file())
        first=size()
        print(width,'açılış',first,'bayt, yükleme',tab.evaluate("Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd)"),'ms',flush=True)
        assert not any(f.startswith('assets/model-') or f.endswith('product-view.js') for f in files)
        tab.locator('.view-model').first.click()
        dialog=tab.locator('.product-model[open]')
        expect(dialog.locator('input').first).to_be_visible(timeout=30000)
        mode=dialog.locator('[role=status]').inner_text()
        print(width,'inceleme dahil',size(),'bayt',mode,flush=True)
        if 'Basit görünüm' in mode:
            assert 'sadeleştirilmiş yüzey' in mode
            tab.wait_for_function("""()=>{
                const canvas=document.querySelector('.product-model[open] canvas');
                const pixels=canvas.getContext('2d').getImageData(0,0,840,840).data;
                let filled=0;
                for(let i=3;i<pixels.length;i+=4)if(pixels[i]>128)filled++;
                return filled>100000 && filled<500000;
            }""")
            if os.getenv('FORMA_CAPTURE') and width==390:
                dialog.screenshot(path='/tmp/large-software.png')
        elif os.getenv('FORMA_SOFTWARE_VIEW'):
            raise AssertionError(mode)
        if not os.getenv('FORMA_BUILD_DIR'):
            assert len([f for f in files if f.startswith('assets/model-')])==1
            assert (root/'index.html').stat().st_size<len(data)//4
        tab.close()
    browser.close()
