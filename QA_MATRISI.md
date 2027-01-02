# Tarayıcı doğrulama kaydı

Bu tablo, geliştirme boyunca yerel ortamda tamamlanan testleri bir araya getirir. Satırlar aynı Git sürümüne ait değildir. GitHub Actions sonucu veya fiziksel cihaz sertifikası değildir.

Genel taramada Chromium 69, Firefox 68 ve WebKit 68 senaryoyu tamamladı. Depolama izni, yerel kayıt çakışması, dokunmatik kurtarma, satır içi metin ve ürün modeli ayrı denemelerle eklendi. Toplam 220 motor ve senaryo eşleşmesi geçti. Chromium kota testi DevTools protokolünü kullanır.

Her motorda 792 tasarım ve 648 katalog yerleşimi denetlendi. Toplam 4.320 kontrolde yatay taşma bulunmadı. Tarihî iki sürümden 16 proje her motorda taşınıp yeniden açıldı. Bu sayılar görsel kaliteyi veya tam WCAG uyumunu ölçmez.

## Son paket

`eff36dc` içindeki kaynaklarla Chromium, Firefox ve WebKit üzerinde inline, layers, touch_recovery, local_conflict ve product_models yeniden geçti. Firefox ayrıca `FORMA_TEST_FILES=1` ile browser, layouts ve inline testlerini yerel HTML dosyasından geçti. Bu ek 792 yerleşim kontrolü yukarıdaki toplama dahil edilmedi. Chromium ortamında doğrudan dosya açma yönetici politikasıyla engellendi. WebKit için bu son dosya denemesi yapılmadı.

`node avif/build.mjs` ve `python3 avif/package.py` ardından standart HTML ve AVIF ZIP dosyaları Git'teki sürümle birebir eşleşti. ZIP bütünlük testi geçti.

Gerçek mobil depolama, ekran okuyucu ve elle WCAG denetimi için [cihaz kontrolü](CIHAZ_KONTROLU.md) açık. Otomasyon bu kontrollerin yerine geçmez.

## Yeniden denenenler

- Firefox ve WebKit katalog taramaları ilk denemedeki 360 saniyelik sınırı aştı. Süre sınırı olmadan ikisi de geçti.
- Firefox yoğun model önizlemesi sadeleştirme sonrası geçti. WebKit genel editör akışı önizleme düzeltmesinden sonra tekrar geçti.
- WebKit metin düzenlemesi ilk denemede çalışmadı. Katmanlar görünümünde üst belge üzerinden düzenleme eklendikten sonra geçti.

## Tekrarlama

KURULUM.md ve .github/workflows/test.yml içindeki bağımlılık ve hazırlık adımlarını uygula. Yerel taramada Chromium ve Firefox için Playwright 1.52, WebKit için 1.62 kullanıldı. FORMA_BROWSER değişkenini chromium, firefox veya webkit olarak ayarlayıp ilgili Python dosyasını çalıştır. Özel ortam değişkenleri tabloda ve iş akışında belirtilmiştir. Erişilebilirlik denetimi için FORMA_AXE ile axe-core dosyasının yolunu belirt.

| Depo kökünde komut | Chromium | Firefox | WebKit |
|---|---|---|---|
| `python tests/browser.py` | Geçti | Geçti | Tekrar geçti |
| `python tests/keyboard.py` | Geçti | Geçti | Geçti |
| `python tests/accessibility.py` | Geçti | Geçti | Geçti |
| `python tests/directions.py` | Geçti | Geçti | Geçti |
| `python tests/dashboard.py` | Geçti | Geçti | Geçti |
| `python tests/compact.py` | Geçti | Geçti | Geçti |
| `python tests/team_center.py` | Geçti | Geçti | Geçti |
| `python tests/layers.py` | Geçti | Geçti | Geçti |
| `python tests/context.py` | Geçti | Geçti | Geçti |
| `python tests/measures.py` | Geçti | Geçti | Geçti |
| `python tests/inspector.py` | Geçti | Geçti | Geçti |
| `python tests/section_styles.py` | Geçti | Geçti | Geçti |
| `python tests/control_styles.py` | Geçti | Geçti | Geçti |
| `python tests/linked_styles.py` | Geçti | Geçti | Geçti |
| `python tests/groups.py` | Geçti | Geçti | Geçti |
| `python tests/grid.py` | Geçti | Geçti | Geçti |
| `python tests/snap.py` | Geçti | Geçti | Geçti |
| `python tests/canvas.py` | Geçti | Geçti | Geçti |
| `python tests/rotation.py` | Geçti | Geçti | Geçti |
| `python tests/photography.py` | Geçti | Geçti | Geçti |
| `python tests/motion.py` | Geçti | Geçti | Geçti |
| `python tests/stays.py` | Geçti | Geçti | Geçti |
| `python tests/lodging.py` | Geçti | Geçti | Geçti |
| `python tests/clinics.py` | Geçti | Geçti | Geçti |
| `FORMA_DINING=1 python tests/clinics.py` | Geçti | Geçti | Geçti |
| `python tests/catalog.py` | Geçti | Tekrar geçti | Tekrar geçti |
| `python tests/starters.py` | Geçti | Geçti | Geçti |
| `python tests/blog.py` | Geçti | Geçti | Geçti |
| `python tests/records.py` | Geçti | Geçti | Geçti |
| `python tests/record_pages.py` | Geçti | Geçti | Geçti |
| `python tests/shared_records.py` | Geçti | Geçti | Geçti |
| `python tests/site_records.py` | Geçti | Geçti | Geçti |
| `python tests/publishing.py` | Geçti | Geçti | Geçti |
| `python tests/products.py` | Geçti | Geçti | Geçti |
| `python tests/related.py` | Geçti | Geçti | Geçti |
| `python tests/variants.py` | Geçti | Geçti | Geçti |
| `python tests/model_volume.py` | Geçti | Tekrar geçti | Geçti |
| `python tests/coupons.py` | Geçti | Geçti | Geçti |
| `python tests/regions.py` | Geçti | Geçti | Geçti |
| `python tests/vat.py` | Geçti | Geçti | Geçti |
| `python tests/page_settings.py` | Geçti | Geçti | Geçti |
| `python tests/site_media.py` | Geçti | Geçti | Geçti |
| `python tests/descriptions.py` | Geçti | Geçti | Geçti |
| `python tests/library.py` | Geçti | Geçti | Geçti |
| `python tests/tabs.py` | Geçti | Geçti | Geçti |
| `python tests/panels.py` | Geçti | Geçti | Geçti |
| `python tests/newsletter.py` | Geçti | Geçti | Geçti |
| `python tests/design_locks.py` | Geçti | Geçti | Geçti |
| `python tests/navigation.py` | Geçti | Geçti | Geçti |
| `python tests/sections.py` | Geçti | Geçti | Geçti |
| `python tests/marquee.py` | Geçti | Geçti | Geçti |
| `python tests/recovery.py` | Geçti | Geçti | Geçti |
| `python tests/quota.py` | Geçti | Uygulanmaz | Uygulanmaz |
| `python tests/media.py` | Geçti | Geçti | Geçti |
| `python tests/avif.py` | Geçti | Geçti | Geçti |
| `python tests/crop.py` | Geçti | Geçti | Geçti |
| `python tests/accounts.py` | Geçti | Geçti | Geçti |
| `python tests/business.py` | Geçti | Geçti | Geçti |
| `python tests/customers.py` | Geçti | Geçti | Geçti |
| `python tests/cart_payment.py` | Geçti | Geçti | Geçti |
| `python tests/return_limit.py` | Geçti | Geçti | Geçti |
| `FORMA_SETUP_CUSTOMERS=1 python tests/setup.py` | Geçti | Geçti | Geçti |
| `python tests/server_backup.py` | Geçti | Geçti | Geçti |
| `python tests/owner.py` | Geçti | Geçti | Geçti |
| `python tests/administrators.py` | Geçti | Geçti | Geçti |
| `FORMA_OWNER_ONLY=1 python tests/owner.py` | Geçti | Geçti | Geçti |
| `python tests/layouts.py` | Geçti | Geçti | Geçti |
| `python tests/catalog_layouts.py` | Geçti | Geçti | Geçti |
| `python tests/legacy.py` | Geçti | Geçti | Geçti |
| `python tests/storage.py` | Geçti | Geçti | Geçti |
| `python tests/local_conflict.py` | Geçti | Geçti | Geçti |
| `python tests/touch_recovery.py` | Geçti | Geçti | Geçti |
| `python tests/inline.py` | Geçti | Geçti | Geçti |
| `python tests/product_models.py` | Geçti | Geçti | Geçti |

## Klavye tercihleri ve koyu tema

Klavye ve proje merkezi testleri üç motorda tekrarlandı. Erişilebilirlik testi koyu temayı ve çalışma alanı ayarlarını içererek 26 görünüme genişletildi. 78 görünüm ve motor eşleşmesi mevcut accessibility.py satırına dahildir. Ayrıntılar TEST_REPORT.md içinde.

## Kategori ve teslim denetimi

Chromium, Firefox ve WebKit üzerinde aşağıdaki kontroller geçti. Esas alınan uygulama sürümü b0bbbe2, önceki aşamalarda değişmeyen hesap ve ürün akışları da bu tabloda yer alıyor.

| Denetim | Üç tarayıcıdaki sonuç |
| --- | --- |
| accessibility.py | Her motorda 390 ve 1440 pikselde toplam 34 görünüm. 102 taramada axe-core otomatik ihlal bulmadı. Bazı metinlerin kontrastı elle incelenmeli. |
| accounts.py | Ekip daveti ve oturumu, yetki sınırları, onaylı teslimde özel iş bilgilerinin ayıklanması, sunucu kaydında korunması ve geri yükleme geçti. |
| media_volume.py | Her tarayıcıda iki ayrı profil arasında 32 görsel ve adlandırılmış sürüm geri yüklendi. Yedekler yaklaşık 14–15 MB. |
| layers.py, site_media.py | Katman düzenleme ve sunucu medya işlemleri geçti. |
| publishing.py | Kategori, taslak, yayın, eski sürüm ve rol kontrolleri geçti. |
| variants.py | Aynı sayfada ürün bağlantısı, varyant, sepet ve stok denetimi geçti. |

Bu denetim fiziksel cihaz, ekran okuyucu testi veya tam WCAG uygunluk beyanı içermez.
