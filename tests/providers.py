"""Dış ağ ve ücret kullanmadan sağlayıcı isteklerini doğrula."""
import os
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    d,opts=engine(pw)
    browser=d.launch(**opts)
    p=browser.new_page(viewport={"width":1440,"height":940})
    p.set_default_timeout(8000)
    p.goto(origin+'FormaStudio.html')
    p.locator('#tabs button').first.wait_for()
    p.evaluate("""()=>{
        window.calls=[];
        current().notes='GİZLİ_NOT';
        window.fetch=async (url,o)=>{
            if(url.endsWith('/endpoints')){
                if(o.headers) throw new Error('Fiyat sorgusunda anahtar olmamalı');
                return Response.json({id:'test/model',endpoints:[{pricing:[{billable:'output_image',unit:'image',cost_usd:.02}]}]});
            }
            const b=JSON.parse(o.body);
            calls.push({url,body:o.body,key:!!o.headers.Authorization});
            if(url.endsWith('/images')){
                const c=document.createElement('canvas');c.width=100;c.height=100;
                c.getContext('2d').fillRect(0,0,90,90);
                return Response.json({data:[{b64_json:c.toDataURL().split(',')[1]}]});
            }
            return Response.json({usage:{total_tokens:87},choices:[{message:{content:JSON.stringify({
              title:'Sessiz kıyılar',description:'Au bord de la mer',color:'#115588',symbol:4,notes:'Sahte veri',cta:'<script>bad</script>',seoTitle:'Kıyı rehberi'
            })}}]});
        }
    }""")
    approvals=[]
    p.on('dialog',lambda e:(approvals.append(e.message),e.accept()))
    def click(label):
        p.get_by_role('button',name=label,exact=True).click()
    click('Tarifle oluştur veya düzenle')
    dlg=p.locator('#dialog')
    dlg.locator('.assistant-settings summary').click()
    def fill(key,val):
        dlg.get_by_label(key).fill(val)
    def pick(key,val):
        dlg.get_by_label(key).select_option(value=val)
    def preview():
        click('Önizle')
        expect(dlg.locator('iframe')).to_be_visible()
    fill('Ne yapmak istiyorsun','Kısa bir kapak öner')
    expect(dlg.locator('.brief-help')).to_contain_text('Yerel mod')
    pick('Sağlayıcı','router')
    expect(dlg.locator('.brief-help')).to_contain_text('OpenRouter')
    expect(dlg.locator('.brief-help')).not_to_contain_text('Yerel mod')
    budget=dlg.locator('.brief-budget')
    expect(budget).to_contain_text('Kalan 5000')
    fill('Model kimliği','test/model')
    fill('API anahtarı','DEMO-ONLY-KEY')
    fill('Günlük token sınırı','1')
    click('Önizle')
    expect(dlg.locator('.brief-form > [role=status]')).to_contain_text('Günlük')
    assert p.evaluate('calls.length')==0
    fill('Ne yapmak istiyorsun','WhatsApp ekle')
    fill('WhatsApp numarası','0555xxx1112233')
    click('Önizle')
    expect(dlg.get_by_label('WhatsApp numarası')).to_be_focused()
    expect(dlg.get_by_label('WhatsApp numarası')).to_have_attribute('aria-invalid','true')
    assert not approvals and p.evaluate('calls.length')==0
    fill('WhatsApp numarası','')
    fill('Günlük token sınırı','9000')
    for action in ['logo','symbol','cover','write','translate']:
        pick('Model işlemi',action)
        fill('Ne yapmak istiyorsun','Logoyu koru, kapağı değiştirme, SEO hazırla')
        click('Önizle')
        expect(dlg.locator('.brief-form > [role=status]')).to_contain_text('korumalı')
        assert not approvals and p.evaluate('calls.length')==0
    pick('Model işlemi','write')
    fill('Ne yapmak istiyorsun','Kısa bir kapak öner')
    preview()
    assert 'Sessiz kıyılar' in dlg.locator('iframe').get_attribute('srcdoc')
    used=p.evaluate("JSON.parse(localStorage.getItem('forma.assistant.usage.v1')).used")
    expect(budget).to_contain_text('Kalan '+str(9000-used))
    assert 'İstek sonrası kalan '+str(9000-used) in approvals[-1]
    preview()
    assert p.evaluate('calls.length')==1
    assert p.evaluate("JSON.parse(localStorage.getItem('forma.assistant.usage.v1')).used")==used
    fill('Günlük token sınırı',str(used))
    expect(budget).to_contain_text('Kalan 0')
    preview()
    expect(dlg.get_by_text('Bu penceredeki hazır yanıt kullanıldı.')).to_be_visible()
    fill('Ne yapmak istiyorsun','Yeni bir kapak metni hazırla')
    click('Önizle')
    expect(dlg.locator('.brief-form > [role=status]')).to_contain_text('Günlük')
    assert len(approvals)==1 and p.evaluate('calls.length')==1
    fill('Günlük token sınırı','9000')
    click('Token sınırlarını bu tarayıcıda sakla')
    assert p.evaluate("JSON.parse(localStorage.getItem('forma.assistant.limits.v1'))")==dict(max=240,limit=9000)
    assert p.evaluate("JSON.parse(localStorage.getItem('forma.assistant.usage.v1')).used")==used
    pick('Model işlemi','translate')
    fill('Hedef dil','Fransızca')
    fill('Ne yapmak istiyorsun','Başlık: Les vagues; Düğme: Voir; Açıklama: Sur la plage')
    preview()
    assert dlg.locator('iframe').get_attribute('srcdoc').count('lang="fr" dir="auto"')==3
    expect(dlg.get_by_text('Tüm metinler hazır. Modele istek gönderilmedi.')).to_be_visible()
    assert len(approvals)==1 and p.evaluate('calls.length')==1
    assert p.evaluate("JSON.parse(localStorage.getItem('forma.assistant.usage.v1')).used")==used
    fill('Ne yapmak istiyorsun','Fransızcaya çevir; Başlık: Les vagues')
    preview()
    assert 'Fransızca' in p.evaluate('calls.at(-1).body')
    assert 'Les vagues' not in p.evaluate('calls.at(-1).body')
    assert 'JSON: description,cta.' in p.evaluate('calls.at(-1).body')
    html=dlg.locator('iframe').get_attribute('srcdoc')
    assert '<h1 lang="fr" dir="auto">Les vagues</h1>' in html
    assert '<p lang="fr" dir="auto">Au bord de la mer</p>' in html
    assert html.count('lang="fr" dir="auto"')==2
    fill('Ne yapmak istiyorsun','Yeni bir kapak metni hazırla')
    pick('Model işlemi','seo')
    preview()
    assert 'Kıyı rehberi' in dlg.locator('iframe').get_attribute('srcdoc')
    expect(dlg.locator('.search-preview')).to_contain_text('Kıyı rehberi')
    pick('Model işlemi','symbol')
    preview()
    pick('Model işlemi','logo')
    expect(budget).not_to_be_visible()
    click('OpenRouter fiyatını kontrol et')
    expect(dlg.get_by_label('Tahmini görsel bedeli')).to_have_value('0.02')
    preview()
    assert p.evaluate("calls.at(-1).url.endsWith('/images')")
    assert '0.02 USD' in approvals[-1]
    pick('Model işlemi','cover')
    preview()
    assert 'Yatay web' in p.evaluate('calls.at(-1).body')
    for provider in ['ollama','openai','gemini','compatible']:
        pick('Sağlayıcı',provider)
        if provider=='compatible':
            fill('Sohbet uç noktası','http://example.org/api')
            click('Önizle')
            expect(dlg.locator('.brief-form > [role=status]')).to_contain_text('HTTPS')
            fill('Sohbet uç noktası','https://example.org/chat')
        if provider!='ollama':
            fill('Model kimliği','test/text')
            fill('API anahtarı','DEMO-ONLY-KEY')
        preview()
    calls=p.evaluate('calls')
    assert len(calls)==10 and not calls[6]['key']
    assert all('GİZLİ_NOT' not in c['body'] and 'DEMO-ONLY-KEY' not in c['body'] for c in calls)
    assert all('GİZLİ_NOT' not in v and 'DEMO-ONLY-KEY' not in v for v in approvals)
    if os.getenv('FORMA_CAPTURE'):
        dlg.screenshot(path='/tmp/providers.png')
    dlg.get_by_text('Arama metnini düzenle',exact=True).click()
    fill('Arama başlığı','İzmir kıyıları')
    fill('Arama açıklaması','Kıyı boyunca yürüyüş.')
    expect(dlg.locator('.search-preview div')).to_have_text('İzmir kıyıları')
    assert p.evaluate("sheet().seoTitle!=='İzmir kıyıları' && calls.length===10")
    click('Değişiklikleri uygula')
    assert p.evaluate("sheet().seoTitle==='İzmir kıyıları' && sheet().seoDescription==='Kıyı boyunca yürüyüş.'")
    p.wait_for_function('!saving&&!dirty')
    assert p.evaluate("current().notes==='GİZLİ_NOT' && sheet().title==='Sessiz kıyılar' && !sheet().cta.includes('script')")
    assert not p.evaluate("JSON.stringify([state,localStorage]).includes('DEMO-ONLY-KEY')")
    expect(p.locator('input[type=password]')).to_have_count(0)
    click('Tarifle oluştur veya düzenle')
    dlg.locator('.assistant-settings summary').click()
    expect(dlg.get_by_label('Sağlayıcı')).to_have_value('local')
    pick('Sağlayıcı','router')
    expect(dlg.get_by_label('Günlük token sınırı')).to_have_value('9000')
    expect(dlg.get_by_label('API anahtarı')).to_have_value('')
    pick('Model işlemi','translate')
    fill('Hedef dil','ar')
    fill('Ne yapmak istiyorsun','Başlık: مرحبا; Düğme: ابدأ; Açıklama: أهلا بكم')
    preview()
    click('Değişiklikleri uygula')
    assert p.evaluate("calls.length===10 && sheet().copyLanguages.title==='ar'")
    p.locator('#undo').click()
    assert p.evaluate("!sheet().copyLanguages")
    p.locator('#redo').click()
    p.wait_for_function('!saving&&!dirty')
    p.reload()
    p.get_by_text('Kapak metinlerinin dili',exact=True).click()
    expect(p.get_by_label('Başlığın dili')).to_have_value('ar')
    p.get_by_label('Düğmenin dili').select_option('tr')
    assert p.evaluate("sheet().copyLanguages.title==='ar' && !sheet().copyLanguages.cta")
    assert p.evaluate("render(current()).includes('<h1 lang=\"ar\" dir=\"auto\">مرحبا</h1>')")
    # Küçük bir modelin gerçek yanıtını taklit et. İkinci istek gönderilmemeli.
    p.goto(origin+'FormaStudio.html#tarif')
    p.reload()
    dlg.locator('.assistant-settings summary').click()
    p.evaluate("""()=>{
        window.sent=0;
        window.fetch=async()=>{
            sent++;
            const content=JSON.stringify({seoTitle:"Üzgünüm, bu isteği yapamam."});
            return Response.json({choices:[{message:{content}}]});
        };
    }""")
    fill('Ne yapmak istiyorsun','Marka: Kıyı Kahve\nİzmir’de kafe sitesi için arama başlığı öner.')
    pick('Sağlayıcı','compatible')
    fill('Sohbet uç noktası','http://127.0.0.1:9988/v1/chat/completions')
    fill('Model kimliği','deneme')
    pick('Model işlemi','seo')
    preview()
    expect(dlg.locator('.brief-form > [role=status]')).to_contain_text('Yerel tasarımlar gösteriliyor')
    expect(dlg.locator('.search-preview')).to_contain_text('Kıyı Kahve')
    assert 'Üzgünüm' not in dlg.locator('iframe').get_attribute('srcdoc')
    preview()
    expect(dlg.get_by_text('Önceki yanıt uygun değildi. Tekrar istek gönderilmedi.')).to_be_visible()
    assert p.evaluate('sent')==1
    before=p.evaluate("sheet().seoTitle")
    dlg.locator(".brief-form select").first.select_option("edit")
    fill("Ne yapmak istiyorsun","Arama başlığı öner.")
    click("Önizle")
    expect(dlg.locator(".brief-form > [role=status]")).to_contain_text("sohbet yanıtı")
    expect(dlg.locator("iframe")).to_have_count(0)
    assert p.evaluate("sheet().seoTitle")==before
    browser.close()
