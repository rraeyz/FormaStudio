"""İsteğe bağlı gerçek yerel model testi. Yalnızca geri döngü adresini kullanır."""
import os
from playwright.sync_api import sync_playwright, expect
from runtime import engine, site_root

port = int(os.getenv('FORMA_MODEL_PORT','18417'))
ollama = os.getenv('FORMA_TEST_OLLAMA')=='1'
endpoint = 'http://localhost:11434/v1/chat/completions' if ollama else f'http://127.0.0.1:{port}/v1/chat/completions'
with sync_playwright() as pw, site_root(http=True) as studio:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    page = browser.new_page()
    page.goto(studio+'FormaStudio.html')
    approvals = []
    def approve(dialog):
        if endpoint in dialog.message:
            approvals.append(dialog.message)
            dialog.accept()
        else:
            dialog.dismiss()
    page.on('dialog',approve)
    page.get_by_role('button',name='Tarifle oluştur veya düzenle').click()
    panel = page.locator('#dialog')
    panel.locator('.assistant-settings summary').click()
    panel.get_by_label('Sağlayıcı').select_option('ollama' if ollama else 'compatible')
    if not ollama:
        panel.get_by_label('Sohbet uç noktası').fill(endpoint)
    panel.get_by_label('Model kimliği').fill(os.getenv('FORMA_MODEL_NAME','forma-test'))
    panel.get_by_label('Model işlemi').select_option('seo')
    panel.get_by_label('Ne yapmak istiyorsun').fill('Gece gözlemi için arama başlığı ve açıklama hazırla.')
    preview = panel.get_by_role('button',name='Önizle',exact=True)
    with page.expect_response(lambda r:r.url==endpoint and r.request.method=='POST', timeout=130000) as event:
        preview.click()
    response = event.value
    assert response.ok, response.status
    data = response.json()
    print(data['usage'],data['choices'][0]['message']['content'],flush=True)
    expect(panel.locator('iframe')).to_be_visible(timeout=4000)
    card=panel.locator('.search-preview')
    expect(card).to_be_visible()
    assert card.locator('div').inner_text() and card.locator('p').inner_text()
    preview.click()
    expect(panel.get_by_text('Bu penceredeki hazır yanıt kullanıldı.')).to_be_visible()
    assert len(approvals)==1
    browser.close()
