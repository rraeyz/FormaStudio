# Geliştirme günlüğü

## 1 · Geri yükleme ve tarayıcı testleri

- Başlangıç `e432e13`. Aktif yedek tarihinin değiştiğini doğrulayan test önce başarısız oldu. `fbe0865` ile olay düzeltildi.
- Tarayıcı araçları tests/runtime.py içinde. tests/browser.py geçici profili yayımlanan test dosyalarından ayırır. tests/layouts.py artık 11 genişlik kullanır. CI içinde doğrudan dosya senaryoları da korunur.
- Node 24 ile `node --test tests/editor.mjs` geçti. Playwright 1.52 ile `.venv/bin/python tests/browser.py` Chromium ve Firefox HTTP akışında geçti. Firefox sürükleme olayları sentetik. Chromium ve WebKit yerleşim taramalarında 792 kontrol geçti.
- Açık konu WebKit düzenleyici sürüklemesi. Korumalı önizlemede olay dinleyicilerini incele. Ardından proje merkezini geliştir.
