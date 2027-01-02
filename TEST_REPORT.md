# Test raporu · 22 Aralık 2026

Başlangıç sürümü 01bdbf2 üzerinde 260 Node testi ve mevcut Chromium akışı geçti. Aşağıdaki sonuçlar geliştirme sonrasındaki kod içindir.

| Denetim | Sonuç |
| --- | --- |
| Node.js 24.21.0 | 374 geçti, 0 başarısız, 0 atlandı |
| Yerel Chromium ve Playwright 1.66.1 | Düzenleme, bölüm sürükleme, kütüphane, silme, geri alma, yineleme, fotoğraf yükleme, proje filtreleri ve tema kaydı geçti |
| Kalıcılık | Geçici profilde tarayıcı tamamen kapanıp yeniden açıldı. Marka korundu. Adlandırılmış sürüm kurtarma ve geri alma Node editör testinde doğrulandı |
| Teslim | HTML indirildi. ZIP bütünlük kontrolü, ayrı klasöre çıkarma, dosyadan bağımsız açılış ve Gök Atlası kaynak paketindeki CSS doğrulandı |
| Yerel sunuculu paket | Alt kategori, renk ve beden filtresi, sepette seçenek adı, ödeme almayan sipariş talebi ve iletişim mesajı geçti. Harici ödeme yapılmadı |
| Genişlik taraması | 24 sektör × 3 alternatif × 9 genişlik, 648 kontrolde yatay taşma veya sayfa istisnası yok |
| Taşınabilir editör | Yeniden derleme sonunda FormaStudio.html değişmedi |
| Docker | Yerelde Compose yapılandırması geçti. Docker soketi bulunamadı. GitHub Actions üzerinde derleme, başlatma ve ekip sayfası kontrolü geçti |

[GitHub Actions çalışması](https://github.com/rraeyz/FormaStudio/actions/runs/51120639200) 6a3dd6c sürümünde başarılı. Önceki çalışmalardaki sekme simgesi 404 hatası ve başlangıçta bağlantı sıfırlanması giderildi.

## Kapsam ve sınırlar

Genişlikler 320, 360, 390, 412, 768, 1024, 1366, 1440 ve 1920 pikseldir. Tarama tek sayfa, Modern yoğunluk, 42 kodu ve azaltılmış hareketle yapılır. Taşma olmaması tüm görsel kombinasyonların okunaklı olduğunu garanti etmez. Projeler, telefon görünümü ve Gök Atlası ekranları ayrıca görsel olarak incelendi.

Lighthouse 13.9.1 ile Torna statik paketinin ana sayfası yerel HTTP üzerinden mobil profilde üç kez ölçüldü. Performans 96, 98 ve 100, erişilebilirlik ve SEO her ölçümde 100 çıktı. Son ölçümde LCP 1,2 saniye ve CLS 0,004 oldu. Sonuçlar geliştirme sırasında alındı. Canlı sunucuyu, diğer sayfaları ve gerçek ziyaretçi koşullarını kapsamaz.

Gerçek cihaz, Firefox, WebKit, dış PayTR altyapısı, üretim yükü, kapsamlı güvenlik denetimi ve gerçek müşteri verileri denenmedi. Detaylı kurulum KURULUM.md içinde.

## Linux kısayolu

Geçici XDG dizininde ayrı pencere ve varsayılan uygulama seçenekleri desktop-file-validate kontrolünü geçti. Kısayol kaldırma denendi. Brave 158 ile geçici bir profilde yerel HTML açıldı, marka değiştirildi, tarayıcı yeniden başlatıldı ve kayıt doğrulandı. Gök Atlası örneğinin önizleme başlığı doğrulandı.

## Sayfa oluşturma

375 Node testi geçti. Chromium’da boş adın engellenmesi, Türkçe adın dosya adına dönüşmesi, Enter ile oluşturma, hazır içerik ekleme ve menü etiketini değiştirme sınandı. Brave’de 360 piksel genişlikte taşınabilir editörden eklenen sayfa yenilemeden sonra tekrar açıldı.

## Proje merkezi ve taşınabilir çıktı

- Node 24.22.3 ile 375 test geçti. Çalışma alanı kopyalanırken aktif projenin tarihinin korunması regresyon testine eklendi.
- Chromium ve Firefox ile HTTP üzerinden editör, dışa aktarım, bağımsız ZIP, yeniden açılış ve sunuculu örnek geçti. Firefox sürükleme adımı sentetik olaylar kullanır.
- Chromium, Firefox ve WebKit ile tests/layouts.py her motorda 792 kontrolü geçti. 24 sektör, 3 tasarım ve 320, 360, 390, 412, 430, 768, 1024, 1280, 1366, 1440, 1920 piksel kullanıldı.
- tests/dashboard.py üç motorda arşiv, geri alma, kopyalama, adlandırma, görünüm, kalıcı kayıt ve çalışma alanı yedeğini doğruladı. Örnekler test-output altında.
- WebKit tam editör senaryosu önizlemeye sürüklemede durdu. WebKit 26.5 için sistem Playwright 1.62 ve yerel Debian kitaplıkları kullanıldı. Kitaplıklar kullanıcı dizininde olduğundan otomatik sistem bağımlılığı denetimi yerine eksik kitaplıklar elle denetlendi. Chromium ve Firefox testleri Playwright 1.52 ile çalıştırıldı.
- Doğrudan dosya testi yönetilen Chromium'da erişim engeli aldı. HTTP sonucu bu testi kapsamıyor.

## Kayıt güvenilirliği

- `node --test test.mjs tests/*.mjs` 378 test geçti. Üç yeni test bozuk proje, arşiv ve eksik üst veri durumlarını kapsıyor.
- `tests/recovery.py` ve `tests/dashboard.py` Chromium, Firefox ve WebKit ile geçti. İki sekme aynı başlangıç sürümünü okuduğunda ikinci sekme ilk kaydı ezmedi. Mobil genişlikte JSON kopyası indirildi. Bozuk ve sağlam projenin birlikte olduğu kayıttan sağlam proje ve klasörü ayrıldı.
- Kota denemesinde tarayıcıya QuotaExceededError enjekte edildi. Önceki kayıt korundu ve tekrar deneme sonrası yeni değer açıldı. Gerçek disk doluluğu ve fiziksel telefon ölçülmedi.

## Şablon ve müşteri akışı

- 379 Node testi geçti. Şablon doğrulaması özel alanları, kapalı satırları ve etkin servis ayarlarını temizledi. Özgün proje değişmeden kaldı.
- Chromium, Firefox ve WebKit üzerinde tests/dashboard.py ile müşteri araması, şablon kaydetme, yeniden adlandırma, kalıcı saklama, JSON içeriği, bağımsız kopya ve silme doğrulandı.
- Kayıt koruması sürümünde `FORMA_BROWSER=firefox FORMA_TEST_FILES=1 .venv/bin/python tests/browser.py` doğrudan dosya akışı geçti. WebKit tam editör sürükleme sorunu açık.

## Yerel medya

- tests/media.py Chromium, Firefox ve WebKit üzerinde 390 pikselde geçti. İki özdeş PNG ve bir bozuk PNG ile bir görsel, bir tekrar, bir okuma hatası görüldü. Açıklama, klasör araması, yeniden açma, kütüphaneden kaldırınca kapak kopyasının korunması, HTML ve JSON geri yükleme doğrulandı.
- Chromium HTTP ile tests/browser.py, tests/dashboard.py, tests/recovery.py ve tests/layouts.py geçti. Firefox dosya modunda tests/browser.py geçti. 379 Node testi geçti.

## Konteyner başlangıcı

Dosyaların izinleri 0600 olduğunda ilk Studio imajı /app/team.mjs okuma hatası verdi. İki Dockerfile için kopyalama sırasında node kullanıcısına sahiplik verildi. Studio ve örnek mağaza için ayrı Compose projeleri oluşturuldu. Yeni birimlerle başlatılan hizmetler 3100 ve 3000 numaralı yerel portlarda sırasıyla ekip işareti ve ziyaretçi betiği içeren sayfalar döndürdü. İki konteyner de uid 1000 ile çalıştı. Canlı sunucu veya ödeme bağlantısı kurulmadı. Node testlerinin 380'i geçti.

## Büyük çalışma alanı

`.venv/bin/python tests/media_volume.py` Chromium üzerinde 390 piksel genişliğinde çalıştırıldı. 32 farklı JPEG içeren 13.598.332 baytlık JSON, ikinci bir tarayıcı profiline aktarıldı. Yeniden açma sonrası dışa aktarılan 32 medya kaydı kaynakla birebir eşleşti. Liste 12, 24 ve 32 kayıt olarak genişletildi. Son görsel ekrana kaydırıldıktan sonra yüklendi. Bu deneme gerçek depolama kotasını doldurmaz.

## Etkinlik geçmişi

381 Node testi geçti. tests/dashboard.py Chromium, Firefox ve WebKit'te kopyalama, yeniden adlandırma, favori, arşiv, arşivden çıkarma, yedeği geri okuma ve işlem filtresini doğruladı. 320 pikselde iletişim kutusu taşmadı. tests/workspace.mjs geçersiz olaylar, sınırlı geçmiş, eski üst veriler ve özel alanların ayrımını sınadı.

## Davetli Studio hesapları

- Node 24 ile 381 test geçti. Chromium, Firefox ve WebKit üzerinde tests/accounts.py davet, kayıt, giriş, profil, parola değişikliği, yetki kontrolü, rol güncelleme, üyelik iptali, diğer oturumları kapatma, kayıt kapalıyken giriş ve yedekten dönüşü doğruladı.
- Yerel deneme veritabanındaki yedekten dönünce eski oturum ve üyelikler çalışmadı. Yeniden giriş yapan hesap davetsiz proje görmedi.
- İsteğe bağlı Docker hedefinde npm sertifika zinciri ilk kurulumda tanınmadı. Güvenilir sistem sertifikaları npm_ca derleme sırrıyla verildi. İmaj derlendi, uid 1000 ile çalıştı ve /team/account kayıt ayarını döndürdü. Gerçek e-posta veya üretim sunucusu kullanılmadı.

## Üyeleri yönetme

Node 24 ile 381 test ve tests/accounts.py üç tarayıcı motorunda geçti. Yönetici arayüzünde davet üretildi ve ayrı hesapla kabul edildi. Çalışma alanı ayrımı, eski listedeki rolün değişmesi, okuyucuya indirme, erişim iptali ve yönetici kayıtlarını koruma doğrulandı. 390 piksel genişliğinde yatay taşma görülmedi. Chromium ekranı docs/uyeler-mobil.png içinde.

## Hesap kurtarma

`node --test test.mjs tests/*.mjs` 381/381 geçti. `tests/accounts.py` Chromium, Firefox ve WebKit ile yerel ileti kutusu, doğrulama, parola sıfırlama ve eski oturumun kapanmasını doğruladı. Compose hesap imajı oluşturuldu ve node kullanıcısıyla hesap bilgisi uç noktası yanıt verdi. SMTP denenmedi.

## İki aşamalı giriş

tests/accounts.py Chromium, Firefox ve WebKit ile geçti. Kurulum, aynı SQLite veritabanıyla sunucuyu yeniden başlatma, kod öncesi proje erişiminin kapalı olması, uygulama ve kurtarma koduyla ayrı girişler, kapatma ve yeniden parola ile giriş sınandı. Fiziksel telefon denenmedi.

## Sunuculu site işletme paneli

- `node build.mjs` ve `node --test test.mjs tests/*.mjs` başarılı, 381 test geçti. Eski durumla iptal reddedildi. Reddedilen işlem geçmişe girmedi.
- `.venv/bin/python tests/business.py` ile Chromium, Firefox ve WebKit sürümleri geçti. Editörden bağımsız iki geçici çıktı, giriş, koşullu modüller, özet filtresi, arama, tamamlama, yeniden yüklenen geçmiş ve çıkış sınandı. 320, 360, 390, 430, 768, 1024, 1280, 1440 ve 1920 pikselde yatay taşma görülmedi.
- Chromium'da tests/browser.py editör ve dışa aktarma akışı geçti. tests/layouts.py 792 denetimde sıfır hata bildirdi.
- Test verileriyle [masaüstü](docs/isletme-1280.png) ve [mobil](docs/isletme-390.png) görüntüleri. Gerçek ödeme, telefon ve canlı sunucu denenmedi.

## Talep sayfalaması

node --test test.mjs tests/*.mjs 381/381 geçti. tests/business.py Chromium, Firefox ve WebKit üzerinde 26 kayıtta filtrelenmiş toplam 25, ilk yanıt 24 kayıt, sonraki sayfa 1 kayıt, tarih sırası, Türkçe İ araması ve değişmeyen genel sayaç doğrulandı. Bu örnek bir yük testi değildir.

## Mağaza hesapları

node build.mjs ve node --test test.mjs tests/*.mjs başarılı (382/382). tests/customers.py Chromium, Firefox ve WebKit ile ayrı sunuculu çıktı üzerinde geçti. Üretilen package.json ile geçici dizinde npm install --omit=dev --ignore-scripts çalıştırıldı. Testte FORMA_TEST_MODULES o dizindeki node_modules yoluna ayarlandı. Varsayılan yol accounts/node_modules. Profil, parola değişimi, misafir ve iki üye, sipariş ayrımı, çıkış, yeniden giriş, yedekten dönüş ve dokuz genişlik doğrulandı. [Mobil örnek](docs/musteri-mobil.png). Chromium tests/business.py geçti. Müşteri hesaplı Docker imajı henüz sınanmadı.

## Adres defteri

Node 382/382 başarılı. tests/customers.py Chromium, Firefox ve WebKit ile adres oluşturma, değiştirme, ayrı hesaptan görünmeme, silme ve yedekten sonra sipariş adresinin korunmasını doğruladı. Ödemesiz siparişte eski adresle ikinci sekmeden gönderim 409 döndü, stok ve sipariş listesi değişmedi. PayTR adres doldurma akışı henüz sınanmadı. Önceki hesap diliminde Chromium tests/browser.py ve tests/layouts.py geçti (792 yerleşim).

## Favoriler

node build.mjs ve node --test test.mjs tests/*.mjs 383/383 geçti. Kalıcı kodu olmayan kartların dışlanması ve yeniden sıralama sınandı. tests/customers.py üç tarayıcıda ekleme, diğer hesabın listesinde görünmeme, yedek dönüşü, ürüne atlama ve kaldırma işlemlerini doğruladı.

## Mağaza iletileri

node --test test.mjs tests/*.mjs 383/383 geçti. tests/customers.py Chromium, Firefox ve WebKit ile yerel posta klasöründe adres doğrulama, aynı sekmede bağlantı açma, parola yenileme, eski oturumun kapanması ve yeni giriş sınandı. tests/accounts.py ve tests/browser.py Chromium ile geçti. Hesaplı mağaza ve Studio için docker compose up --build -d ile iki ayrı geçici birimde derleme, node kullanıcısı ve hesap uç noktaları doğrulandı. Ortamın sertifika paketi BuildKit npm_ca ile iletildi. Harici SMTP ve canlı ödeme denenmedi.

## Katmanlar

node build.mjs ve node --test test.mjs tests/*.mjs 384/384 başarılı. tests/layers.py dokuz genişlikte üç tarayıcıda çalıştı. Chromium ve Firefox tuvalde Shift ile çoklu seçim, WebKit panelde klavyeyle seçim kullandı. WebKit çerçevesindeki tıklama olayı iletilmedi. Üçünde de toplu sıra, görünürlük, geri alma, yineleme, yeniden açılış ve çıktı denetlendi. Firefox FORMA_TEST_FILES=1 ile doğrudan dosya testi geçti. Chromium tests/browser.py ve tests/layouts.py (792 denetim) geçti. [Masaüstü](docs/katmanlar.png) ve [mobil](docs/katmanlar-mobil.png).

## Katman panosu

node build.mjs ve node --test test.mjs tests/*.mjs 385/385 geçti. tests/layers.py üç motorda klavye kopyası, hedef seçimi, kesmeden vazgeçme, yapıştırma, kimlik koruması ve geri alma denetimlerini geçti. Firefox doğrudan dosya testi de geçti. tests/workspace.mjs mağaza kodu ve stok değerlerinin yeni kopyaya aktarılmadığını doğruladı.

## Kart biçimlendirme

node build.mjs ve node --test test.mjs tests/*.mjs 387/387 geçti. tests/inspector.py Chromium, Firefox ve WebKit ile iki seçili karta biçim uyguladı, sıfırlamayı geri aldı, editörü yeniden açtı ve indirilen HTML üzerinde 320, 360, 390, 430, 680, 681, 768, 1024, 1025, 1280, 1440 ve 1920 px genişliklerinde hesaplanan CSS değerlerini doğruladı. Panelde formun katman listesini örtmediği kontrol edildi. Firefox doğrudan dosya testi ve Chromium tests/browser.py geçti. [Editör](docs/bicim.png) ve [mobil çıktı](docs/bicim-mobil.png).

### İç içe gruplar ve seçim

Node 24 ile 389 test geçti. tests/groups.py Chromium, Firefox ve WebKit üzerinde kaydetme, tekrar açma, grup çözme, kopyalama, geri alma ve indirilen HTML'yi 11 genişlikte doğruladı. Firefox doğrudan dosya testi de geçti. tests/marquee.py Chromium ve Firefox üzerinde iki yönde sürükleme, Shift ve Esc işlemlerini doğruladı. WebKit seçim kutusunu göstermedi. Chromium'da browser.py, layers.py, inspector.py ve layouts.py (792 kontrol) geçti.

[Gruplar](docs/gruplar.png) · [Tuvalde seçim](docs/secim.png)

### Serbest ızgara
390 Node testi geçti. tests/grid.py Chromium, Firefox ve WebKit ile hizalama, geri alma, yeniden açma ve bağımsız HTML içinde 11 genişlikte kart konumlarını doğruladı. [Kılavuzlar](docs/izgara.png)

### Ekip erişimi
390 Node testi geçti. tests/team.mjs anahtarla duraklatmayı ve yedek geri dönüşünü doğruladı. tests/accounts.py Chromium, Firefox ve WebKit ile açık hesapta erişim kesme, alan listesi, yazma engeli ve önceki rolü geri açma adımlarını geçti.

### Sınırlı müşteri paylaşımı
390 Node testi ve üç motorda tests/accounts.py geçti. Ayrı projeye, geçmişe ve yazmaya erişim engellendi. Özel not, müşteri adı, teklif, proje iç adı ve taslak kart ilk sürümün yanıtında bulunmadı. Yönetici paylaşana kadar ikinci sürüm görünmedi.

### Sürüm değerlendirmesi
390 Node testi geçti. tests/accounts.py Chromium, Firefox ve WebKit üzerinde ilk sürüm için düzeltme isteğini, sonraki sürümde onayı ve yönetici geçmişini doğruladı. Boş düzeltme, eski sürüm, tekrar gönderim ve editör rolünden karar kabul edilmedi.

### Kart efektleri
391 Node testi geçti. tests/inspector.py üç motorda indirilen HTML içinde 12 genişlikte yazı tipi, harf aralığı ve opaklığı doğruladı. Hareket tercihi açık ve kapalıyken yükselme test edildi. Filtreler için CSS üretimi doğrulandı. [Telefon çıktısı](docs/kart-telefon.png)

### Özel ekran sınırları
392 Node testi geçti. Chromium, Firefox ve WebKit ile tests/inspector.py sırasız sınırların engellenmesini, sıfırlamayı, geri almayı, yeniden açmayı ve ikinci HTML çıktısında 390, 820, 821, 1120, 1121, 1440 pikselde iki kartın ölçümünü doğruladı.

### Kayıtlı kart biçimleri
393 Node testi geçti. tests/inspector.py Chromium, Firefox ve WebKit ile kaydetme, yeniden açma, çoklu uygulama, silme, geri alma ve bağımsız HTML ölçümlerini geçti. Firefox doğrudan dosya akışı da geçti. Chromium ile tests/browser.py, tests/layouts.py (792 kontrol), tests/groups.py, tests/grid.py, tests/layers.py ve tests/marquee.py geçti.

### Kenar yakalama
394 Node testi geçti. tests/snap.py Chromium, Firefox ve WebKit üzerinde gerçek fare sürüklemesiyle hizalama çizgisini, hareketi, Alt tuşunu, geri almayı ve sağ kenardan genişlik ayarını doğruladı.

### Fotoğrafçılık
395 Node testi geçti. tests/photography.py üç motorda üç farklı projeyi tek HTML olarak indirdi. Her dosyada 11 genişlikte yatay taşma, bölüm sırası, Enter, sağ ok, Esc ve odağın dönüşü denetlendi. ZIP içerik haritası Node ile doğrulandı.

[Gece günlüğü](docs/cinema-390.png) · [Ürün kataloğu](docs/catalog-1440.png) · [Yemek hikâyesi](docs/studio-390.png)

### Konaklama
396 Node testi geçti. tests/stays.py üç motorda üç HTML çıktısını 11 genişlikte doğruladı. Aynı gün çıkışı reddedildi, artık yılda iki gecelik taslak üretildi, konuk sayısı değişince eski bağlantı kaldırıldı. E-posta gönderilmedi. tests/photography.py üç motorda yeniden geçti.

[Avlu](docs/stay-journal-390.png) · [Konaklama talebi](docs/stay-request.png)

### Klinik randevuları
397 Node testi geçti. tests/clinics.py Chromium, Firefox ve WebKit ile her başlangıcı editörden sunuculu ZIP olarak indirdi. Geçici SQLite ile yerel sunucuda 11 genişlikte taşma kontrolü, ilk uygun saat, kayıt, kapasite, yönetici onayı, takip, takvim bağlantısı ve iptal doğrulandı. Chromium ile tests/business.py, tests/browser.py ve tests/layouts.py (792 kontrol) geçti.

[Ardıç](docs/clinic-grid-390.png) · [Odak](docs/clinic-studio-390.png) · [Adım](docs/clinic-poster-390.png)

### Randevu taşıma
397 Node testi geçti. tests/service.mjs iki farklı kaydın aynı saate eşzamanlı taşınmasında yalnız birinin kabul edildiğini doğruladı. tests/clinics.py üç tarayıcıda taşıma, eski isteği reddetme, geçmiş, takvim kimliği ve sıra numarasını doğruladı.

### Restoran ve şablon arama
Node 398/398. FORMA_DINING=1 ile tests/clinics.py Chromium, Firefox ve WebKit üzerinde geçti. Üç tasarım, 11 genişlik, sunuculu dışa aktarım, onay, taşıma, takvim ve iptal sınandı. Chromium browser.py, clinics.py ve layouts.py geçti (792 yerleşim kontrolü). Mobil görseller [Köz](docs/meal-cinema-390.png), [Filiz](docs/meal-journal-390.png) ve [Sahan](docs/meal-studio-390.png).

### Sektör kataloğu
node --test test.mjs tests/*.mjs ile 399 test geçti. tests/catalog.py Chromium, Firefox ve WebKit üzerinde 18 HTML indirmesini, her birinde 11 ekran genişliğini kontrol etti. Üç motorda toplam 594 yatay taşma kontrolü geçti. Chromium tests/browser.py geçti. Mobil örnekler [Sır](docs/catalog-0-0-390.png), [Saçak](docs/catalog-1-0-390.png), [Koy](docs/catalog-2-1-390.png), [Baskı](docs/catalog-3-0-390.png), [Hat](docs/catalog-4-0-390.png), [Ece Bal](docs/catalog-5-0-390.png).

### Bileşen kütüphanesi
tests/library.py Chromium, Firefox ve WebKit üzerinde 36 seçenek, mimarlık filtresi, Türkçe büyük harf, önizleme, vazgeçme, ekleme ve geri alma kontrollerini geçti. Node 399/399. Katalog sonrasında Chromium tests/layouts.py 792/792 geçti.

### Tasarım kilitleri
400/400 Node testi geçti. tests/site.mjs dört tercihin 16 kombinasyonunu denedi. tests/design_locks.py Chromium, Firefox ve WebKit üzerinde hazır stil, kodla üretim, yeniden açma, kilit kaldırma ve geri alma adımlarını geçti. Chromium tests/browser.py geçti.

### Tek bölüm önerileri
Node 401/401. tests/sections.py Chromium, Firefox ve WebKit üzerinde iptal, diğer proje alanlarını karşılaştırma, geri alma, yineleme, kilitleme, yeniden açma ve HTML indirme adımlarını geçti. Bağımsız sayfa 320, 390, 768 ve 1440 pikselde kontrol edildi. [Karşılaştırma ekranı](docs/section-options.png).

### Medya kırpma
Node 401/401. tests/crop.py Chromium, Firefox ve WebKit üzerinde özgün kaydın korunması, klavye, sürükleme, 320–390 pikselde diyalog, iptal, açıklama, geri alma, yineleme, kayıt ve HTML içeriğini kontrol etti. Chromium tests/media.py geçti. [Kapak kırpma](docs/crop-cover.png). Önceki bölüm değişikliklerinde Chromium tests/browser.py, tests/library.py ve tests/layouts.py (792) geçti.

### Studio hesabını durdurma
401 Node testi geçti. tests/accounts.py Chromium, Firefox ve WebKit üzerinde geçici SQLite verisiyle geçti. İki farklı çalışma alanı, eşzamanlı iki oturum, başka bir yöneticinin erişiminin korunması, yeniden başlatma sonrası girişin reddi, işlemi tekrarlama, yeniden açma ve taze oturum doğrulandı. Üretim hesabında işlem yapılmadı.

### Ekip metinleri
401 Node testi geçti. tests/team.mjs rol kapsamı, karma değişikliklerin bütünlüğü ve çakışan sürümleri denetledi. tests/accounts.py Chromium, Firefox ve WebKit üzerinde içerik daveti, arama, değişiklik inceleme, kayıt ve tekrar açmayı doğruladı. Chromium tests/browser.py geçti. Docker studio hedefi ağsız derlendi ve content.mjs içe aktarıldı. [Karşılaştırma](docs/team-texts.png).

### Kişisel taslaklar
401 Node testi geçti. tests/team.mjs iki eşzamanlı taslak kaydının yalnız birini kabul etti. tests/accounts.py üç motorda taslağı kaydetme, yeniden açma, ekip sürümüne aktarma ve başka sürümden kalan taslağı kaldırmayı doğruladı.

### Blog çıktıları
402 Node testi geçti. tests/service.mjs çakışan adresler, taslak gizliliği, şema, tarih, görsel ve sunucu paketini doğruladı. tests/blog.py üç motorda klavye ile tek HTML, iki ZIP türü, yazı bağlantısı, listeye dönüş ve 9 genişlikte taşma kontrolünü geçti. [Mobil yazı](docs/post-390.png).

### 24 sektör
402 Node testi ve Chromium üzerinde 792 yerleşim kontrolü geçti. tests/catalog.py Chromium, Firefox ve WebKit kayıtlarında 60 seçimin tamamı yer aldı. Ortam yenilendiği için son grubun Firefox ve WebKit testi ayrıca tekrarlandı. tests/library.py ve tests/starters.py üç motorda geçti. [Katalog](docs/catalogue-ui.png), [Yol Ağzı](docs/catalog-7-0-390.png), [Pist](docs/catalog-11-0-390.png), [Patika](docs/catalog-17-0-390.png).

### İade talepleri
402 Node testi geçti. tests/customers.py Chromium, Firefox ve WebKit ile oturum ayrımı, yanlış sıra, yinelenen karar, boş yanıt, kabul ve ret, özel referans, stok, yedek dönüşü ve 320/390/768/1440 genişliklerini doğruladı. Chromium tests/business.py ve tests/browser.py geçti. [Örnek ekran](docs/return-panel.png) yerel deneme verisi içerir.

### Stok uyarısı
403 Node testi geçti. tests/commerce.mjs geçersiz değer, eski sınırla yazma ve siparişten sonra sınırın korunmasını doğruladı. tests/customers.py Chromium, Firefox ve WebKit ile arama, eşik, filtre ve yedek dönüşünü doğruladı. [Dar ekran](docs/stock-panel.png).

### Ürün kartı
404 Node testi geçti. tests/products.py Chromium, Firefox ve WebKit üzerinde kayıt, yeniden açma, HTML, ZIP, kaynak paketi, Enter ile açma, hızlı görünüm ve Escape ile kapatma adımlarını doğruladı. 320, 390, 768 ve 1440 pikselde yatay taşma görülmedi. [390 pikselde ürün](docs/product-card.png). Sunucu paketindeki içerik ve taslak ayrımı tests/commerce.mjs ile kontrol edildi.

### Kapak ve alt bilgi
405 Node testi geçti. tests/design_locks.py Chromium, Firefox ve WebKit üzerinde altı kilidi, beş alt bilgi biçimini 320/390/768/1024/1440 pikselde ve klavye ile [dizin bağlantısını](docs/directory-footer.png) doğruladı. Chromium tests/browser.py ve tests/layouts.py (792 kontrol) geçti.

### Site sınırları
406 Node testi geçti. tests/inspector.py Chromium, Firefox ve WebKit üzerinde sınırları uygulama, sıfırlama, geri alma, yeniden açma ve HTML çıktısında ortak değerlerle özel değerleri yan yana 540/541, 890/891 ve 1121 pikselde doğruladı.

### WebKit seçim düzeltmesi
406 Node testi geçti. tests/layers.py ve tests/marquee.py Chromium, Firefox ve WebKit üzerinde fare ile Shift seçimini, ileri ve ters sürüklemeyi ve Esc ile iptali doğruladı. WebKit ek olarak tekerlekle kaydırma, tam ekran ve sekme değişiminde olay hedeflerini denetledi. Bu sonuç fiziksel dokunmatik girdi veya bölüm sıralama testini kapsamaz.

### Tuvalde serbest kart
406 Node testi geçti. tests/canvas.py Chromium, Firefox ve WebKit üzerinde fareyle taşıma, kenara yakalama, Alt ile serbest hareket, Esc ile iptal, klavye odağı, geri alma, genişlik, yeniden açma ve mobil HTML çıktısını doğruladı. Chromium tests/grid.py geçti. [Hizalama anı](docs/tuval-hizalama.png).

### Lighthouse mobil ölçümü
Lighthouse 13.9.1, Chromium 156.0.8078.79 ve varsayılan mobil benzetim kullanıldı. Her örneğin statik ana sayfası ayrı yerel HTTP sunucusunda bir kez ölçüldü. Altı ölçümde de erişilebilirlik, iyi uygulamalar ve SEO 100, CLS 0 çıktı. Çalıştırma uyarısı yoktu.

| Site | Performans | LCP | Ana iş parçacığını engelleme süresi |
|---|---:|---:|---:|
| Torna | 100 | 1,3 sn | 70 ms |
| Suma | 93 | 1,8 sn | 310 ms |
| Uzun Poz | 99 | 1,9 sn | 70 ms |
| Ardıç | 100 | 0,8 sn | 10 ms |
| Avlu | 100 | 0,8 sn | 60 ms |
| Hat | 100 | 0,8 sn | 20 ms |

Tek ölçüm sunucu gecikmesi veya gerçek kullanıcı performansı hakkında garanti vermez. WCAG uygunluğu için ayrıca elle inceleme gerekir. Suma için görsel boyutları ve ana iş parçacığı yükü izlenmeli.

### AVIF ve mobil kapak
406 Node testi geçti. tests/media.py Chromium, Firefox ve WebKit ile 1920 × 1080 AVIF deneme görselinin içe aktarılmasını, tekrarlı ve bozuk dosyaları, mobil kopyayı geri alıp yinelemeyi, yeniden açmayı ve bağımsız HTML'de 1800/960 piksel kaynak seçimini doğruladı. tests/fixtures/teal.avif tek renkli yerel test verisidir.

### Görevli erişimi
407 Node testi geçti. tests/commerce.mjs yalnızca yetkili veri, iptal, süre sonu ve yedekten dönünce görevli erişimlerinin silinmesini doğruladı. tests/business.py ve tests/customers.py Chromium, Firefox ve WebKit üzerinde geçti. Stok görevlisi randevu sorgusuna 403 alır. İptal edilen anahtarla yenileme giriş ekranına döner. [320 pikselde görevli paneli](docs/staff-panel.png).

### Panel geçmişi
408 Node testi geçti. tests/commerce.mjs geçmiş tablosunda yazma hatası oluşturup stok işleminin geri alındığını, eski stokla tekrar denemenin geçmişe eklenmediğini ve görevlinin kayıtlara erişemediğini doğruladı. tests/business.py üç motorda işlem sırası, görevli bilgisi, iptal ve görünürlüğü doğruladı. Chromium tests/customers.py ve tests/clinics.py geçti.

### Yerel kurulum
408 Node testi geçti. FORMA_SETUP_CUSTOMERS=1 python tests/setup.py Chromium, Firefox ve WebKit üzerinden [sihirbazı](docs/kurulum.png), dolu bağlantı noktasını, temiz kurulumu, yedekten dönüşü ve ikinci kuruluma karşı mevcut dosyaların korunmasını doğruladı. Yeni site sahibinin girişi, eski anahtarın reddi, özel dosyaların web üzerinden sunulmaması ve müşteri hesapları açık paketin yerel başlatılması denetlendi. Linux ve Node.js 24 kullanıldı. Windows, macOS ve canlı dağıtım denenmedi.

### Site sahibi hesabı
408 Node testi geçti. tests/owner.py Chromium, Firefox ve WebKit'te [giriş ekranı](docs/owner-login.png), parola tekrarı, müşteriyle aynı e-posta, görevli rolü, çerez kapsamı, diğer oturumun kapanması, eksik sırla başlatmanın reddi ve çıkışı doğruladı. Chromium'da FORMA_OWNER_ONLY=1 ile müşteri modülü kapalı paket, tests/business.py ve FORMA_SETUP_CUSTOMERS=1 ile tests/setup.py geçti.

### Etkin oturumlar
408 Node testi geçti. tests/owner.py üç motorda iki oturumu listeleme, görevli ve müşteri ayrımı, tek oturum iptali, eski isteğin reddi ve mevcut oturumun korunmasını doğruladı. Ağ yanıtındaki alanlar kimlik, güncel oturum işareti, başlangıç, bitiş ve tarayıcı etiketiyle sınırlı.

### Sahip parolasını yenileme
408 Node testi geçti. tests/owner.py üç tarayıcıda HTTP üzerinden bağlantı oluşturulamadığını, yeni bağlantının öncekini geçersiz kıldığını, başarılı yenileme sonrasında bağlantı tekrarının reddedildiğini, yeni parolayla girişi ve mağaza müşterisinin oturumunun korunduğunu doğruladı.

### Kurulu site yazıları
409 Node testi geçti. tests/publishing.py Chromium, Firefox ve WebKit'te bağımsız paketle taslak gizliliği, yetki reddi, eşzamanlı kayıt, metin kaçışları, yayın, geri alma, plan iptali ve sonradan eklenen taslağın ayrımını doğruladı. Vade geçişi geçici SQLite kaydının zamanı geriye alınarak sınandı. 320, 360, 390, 430, 768, 1024, 1280, 1440 ve 1920 pikselde sayfa genişliğini aşmadı. Chromium görüntüsü docs/yazi-yonetimi.png incelendi. tests/blog.py ve tests/business.py Chromium'da geçti.

tests/publishing.py üç motorda eski anahtarın taşınmasını, yeni görevlinin taslağını, yetki sınırlarını, günlük kaydını, site sahibinin yayınını ve erişim iptalini doğruladı. tests/business.py Chromium ve 409 Node testi geçti.

İnceleme döngüsü ve yedekler için 409 Node testi ve tests/publishing.py Chromium, Firefox ve WebKit akışları geçti. Geçici veritabanında backup, verify, restore sonrası yayın, taslak ve not okundu. Geri yüklenen dosyada görevli sayısı sıfırdı. Mobil Chromium görüntüsü docs/yazi-duzeltme.png incelendi. Notta görülen HTML etiketi düz metin denemesidir.

Panelden yazı oluşturma için 409 Node testi geçti. tests/publishing.py Chromium, Firefox ve WebKit ile görevlinin eklediği taslağı, aynı başlığa iki ayrı adres atanmasını, görünür kartı, site haritasını, yayımlanmamış adreste 404 yanıtını ve yeniden başlatma sonrası iki sürümü doğruladı.

Yayından kaldırma için 409 Node testi ve tests/publishing.py üç motorda geçti. Studio yazısında planın iptali, 404, diğer kartın korunması, site haritasından çıkma ve son taslağın tekrar yayını sınandı. Panelden oluşturulan yazıda da kaldırma ve yeniden yayın doğrulandı.

410 Node testi geçti. tests/service.mjs eski tablo geçişi, eksik kaynak ve kaynağın dönüşünü sınadı. tests/publishing.py Chromium, Firefox ve WebKit ile yeni bölüm eklenmiş ikinci sunucu paketini eski SQLite veritabanında açtı ve panel yazısı kartının ve geri dönüş bağlantısının ikinci bölüme geçtiğini doğruladı.

411 Node testi geçti. tests/records.py üç motorda kayıt, JSON yedeğinden açma, silme ve geri alma, dokuz genişlikte HTML kartı ve gizli değerleri doğruladı. Node testi statik, kaynak ve sunucu paketlerinde gizli değerleri taradı. Chromium paneli, 390 ve 1440 piksel kartları incelendi.

412 Node testi geçti. tests/records.py Chromium, Firefox, WebKit ile tek HTML üzerinde arama, alan filtresi, boş sonuç, temizleme ve odak kontrolünü doğruladı. Aynı üç motorda statik ve kaynak ZIP açılarak arama sınandı. Firefox doğrudan yerel dosya modunda da geçti. Chromium mobil ve geniş ekran arama görselleri incelendi. tests/blog.py Chromium, tests/publishing.py Firefox geçti.

413 Node testi geçti. tests/record_pages.py ve tests/publishing.py Chromium, Firefox ve WebKit ile geçti. Tek HTML klavye erişimi, iki ZIP biçiminde bağlantı ve dönüş, 9 genişlik, kurulu sunucuda kayıt sayfası ve blog alanları sınandı. Chromium 390 ve 1440 piksel görselleri incelendi. Adres çakışması, taslak ve gizli değerler Node testinde denetlendi.

414 Node testi geçti. tests/shared_records.py Chromium, Firefox ve WebKit ile sayfalar arasında kaynak güncelleme, yeniden açma, ayırma, geri alma ve kaynağı kaldırma akışlarını doğruladı. Chromium ayar paneli incelendi. Firefox FORMA_TEST_FILES=1 ile record_pages.py ve shared_records.py geçti. Chromium tests/browser.py düzenleme, geri yükleme, denetim ve dışa aktarma akışları geçti.

415 Node testi geçti. tests/navigation.py Chromium, Firefox ve WebKit ile editör önizlemesi, geri alma ve yineleme, kaydetme, 11 genişlik, yedi menü biçimi, klavye, Escape ve odak dönüşü, tek HTML, iki ZIP, JavaScript kapalı erişim ve bağımsız sunucuda Sepet bağlantısını sınadı. Chromium 390 piksel ekran görüntüsü incelendi. WebKit önizlemesinde boyut ve tıklama sorunu giderilerek test tekrarlandı.

### Ek site yöneticileri

Node.js 24 ile 415/415 test geçti. Chromium, Firefox ve WebKit üzerinde tests/administrators.py eski tek sahipten geçişi, yanlış kaynağın ve yinelenen davetin reddini, bağlantı yenilemesini, tek kullanımı, yönetici yayını ve yetki sınırlarını, yeniden başlatmayı, erişim iptalini, yeniden daveti ve geçmişi doğruladı. Kapalı hesapla giriş denemesinde Better Auth beklenen oturum oluşturma hatasını kaydetti. 390 pikselde taşma denetlendi. tests/owner.py ve tests/customers.py üç motorda, FORMA_OWNER_ONLY=1 ile sahip testi ayrıca Chromium'da geçti. Gerçek posta ve genel ağ kullanılmadı.

### Parolalı panelin yayın ayarları

415 Node testi geçti. tests/owner.py ile sihirbazın ürettiği kurulumda HTTPS kök adresi, HTTP adresinin reddi, dışarı açık dinleme adresinin reddi, yinelenen sır, public içindeki eksik dosya ve çıktı gizliliği sınandı. Chromium'da müşteri hesaplı ve hesapsız, Firefox ve WebKit'te müşteri hesaplı akış geçti. Canlı TLS ve dış ağ bu denetime dahil değil.

### İçerik görevlisinin kişisel hesabı

Node testleri 415/415. tests/administrators.py Chromium, Firefox ve WebKit'te rol seçimi, eski iki rollü tablo geçişi, açık oturumların kalıcılığı, yazı taslağı, işletme ve yayın işlemlerinin reddi, geçmiş ve oturum iptaliyle geçti. Son biçim düzeltmesinden sonra Chromium tekrarı ve telefon görüntüsü kontrol edildi. tests/owner.py blog olmayan sitede rolün sunulmadığını ve API reddini, tests/publishing.py süreli anahtarla blog akışını Chromium'da doğruladı.

### Stok ve işletme hesapları

Node 415/415 geçti. tests/owner.py Chromium, Firefox ve WebKit'te yeniden başlatma sonrası sahip oturumunu, iki kişisel daveti, stok artırmayı, stok görevlisinin müşteri verilerini alamamasını, işletme görevlisinin talep ekranını ve her iki erişimin iptalini doğruladı. İlk birleşik test aynı IP üzerinden dakikada beş giriş sınırına ulaştı. Davetli girişleri için hizmet yeniden başlatıldı. Hız sınırı değiştirilmedi. tests/administrators.py Chromium'da stok takibi olmayan sitede rol seçeneğinin bulunmadığını ve sunucunun daveti reddettiğini doğruladı.

### Davetli hesabın rolünü değiştirme

415 Node testi geçti. tests/administrators.py Chromium, Firefox ve WebKit ile yönetici hesabını içerik görevlisine dönüştürdü. Yetkisiz çağrı, site sahibi atama, etkin olmayan rol, aynı rol ve eski durumla değişiklik reddedildi. Oturum iptali, yeni parolayla giriş, yayın kısıtı ve iki rolün günlükte görünmesi doğrulandı.

### Tek yazı erişimi

415 Node testi geçti. tests/administrators.py üç motorda iki yazı ve iki ayrı inceleme kaydıyla doğrudan daveti, rol değişikliğini, başka yazının geçmişine erişim reddini, yeni yazı yasağını ve taslak yanıtının filtrelenmesini doğruladı. Sunucu yeniden başlatılınca kapsam korundu. tests/publishing.py Chromium'da eski içerik anahtarlarıyla geçti.

### Kart boyutları

416 Node testi geçti. tests/site.mjs ile JSON dönüşü, geçersiz ölçülerin elenmesi, tek HTML, statik site, kaynak CSS ve sunuculu paketteki HTML doğrulandı. tests/inspector.py Chromium, Firefox ve WebKit ile çoklu seçim, geri alma, yineleme, yeniden açma, kayıtlı biçim ve 320–1920 arası 12 genişlikte dışa aktarılan HTML'i denetledi. İlk görüntüde eşit sınırı olan ortalanmış kartlar içerik genişliğine göre daraldı. Düzeltmeden sonra mobil kartların eşit genişliğini test ettik. Görüntüler docs/bicim.png ve docs/bicim-mobil.png.

### Kart önizlemesi

Node 416/416 geçti. tests/inspector.py Chromium, Firefox ve WebKit'te iki kartın uygulanmadan 333 piksele geçtiğini, üçüncünün etkilenmediğini, 1300 pikselin reddini ve iptalde eski ölçünün geri geldiğini doğruladı. Proje JSON'u ve geri alma sayısı değişmedi. İndirilen HTML içinde geçici biçim işaretleri bulunmadı.

### Kart kenarlığı ve klavye odağı

417 Node testi geçti. tests/inspector.py Chromium, Firefox ve WebKit üzerinde kayıt, geri alma, yeniden açma, kenarlık biçimi ve kalınlığını doğruladı. İndirilen HTML'de 390, 768 ve 1440 pikselde Tab ile ikinci bağlantıya geçildi. Telefon için kesikli, diğer ekranlar için iki renkli halka ve hareket azaltıldığında kartın sabit kaldığı doğrulandı. Chromium görüntüsü docs/kart-odagi.png içinde. Bu kontrol tam WCAG denetimi değildir.

### Bağlı kart biçimleri

418 Node testi geçti. tests/site.mjs iki sayfa, geçersiz bağlantı, yinelenen kimlik ve yayında özel bilgilerin olmamasını doğruladı. tests/linked_styles.py Chromium, Firefox ve WebKit'te çoklu bağlantı, yenileme, toplu güncelleme, geri alma, yineleme, ayırma, silme, 320 piksel genişlik ve indirilen JSON yedeğini yeniden içe aktarma akışlarını doğruladı. tests/inspector.py Chromium'da geçti. Görüntü docs/bagli-bicimler.png içinde.

### Mobil kart fotoğrafları

419 Node testi geçti. tests/media.py Chromium, Firefox ve WebKit ile AVIF girişi, kart kopyası, geri alma, yineleme, yeniden açma, ana fotoğrafı değiştirme ve kopyayı kaldırmayı doğruladı. İndirilen HTML 320, 390, 680, 681 ve 1440 pikselde beklendiği gibi kaynak değiştirdi. Taze tarayıcı bağlamında statik ZIP ve kaynak ZIP ayrı sunuldu. Her iki pakette 390 pikselde yalnız küçük kart dosyası istendi. 1280 piksele geçişte büyük dosya yüklendi.

### Hesap sepeti

419 Node testi geçti. tests/customers.py Chromium, Firefox ve WebKit'te iki ayrı profilde aynı hesabı, farklı müşterilerin ayrımını, misafir sepetine dönüşü, miktar sınırını, eski sürümle yazma ve sipariş reddini, bağlantı kesintisi sonrası yüklemeyi ve SQLite yedeğinden dönüşü doğruladı. Çakışma görüntüsü docs/hesap-sepeti.png içinde.

tests/cart_payment.py yerel HTTP üzerinden üretilen sunucuyu çalıştırdı. Ödeme sağlayıcısına giden çağrı test sürecinde değiştirildi. Başlangıç kesintisinde stok ve sepet geri döndü. İkinci kesintide eşzamanlı sepet değişikliği korundu. Yeni sipariş test belirteciyle beklemeye geçti. Gerçek ödeme veya dış ağ çağrısı yapılmadı.

### Mağaza varyantları

420 Node testi geçti. tests/products.py ve tests/variants.py Chromium, Firefox ve WebKit ile geçti. Editörde kopya, taslaktan yayın, yeniden açma ve katman seçimi denendi. HTML, statik ZIP ve kaynak ZIP çıktılarında odak, fiyat, hızlı bakış, arama ve renk filtresi ile 320, 390, 768 ve 1440 pikselde yatay taşma kontrol edildi. Yerel sunucu paketinde tek stoklu seçenek siparişten sonra tükendi. Diğer seçenekte 3 adet kaldı. [Mobil görünüm](docs/urun-varyanti.png)

### İndirim kodları

421 Node testi geçti. Geçersiz oran, yetkisiz rol, değiştirilmiş toplam, kapanmış kod, kuruş yuvarlama ve yerel sahte ödeme sepeti sınandı. tests/cart_payment.py ödeme başlangıç kesintisi ve eşzamanlı sepet değişikliğini doğruladı. Gerçek ödeme yapılmadı.

tests/coupons.py ve tests/customers.py Chromium, Firefox ve WebKit ile geçti. Misafir sepetinde kod girme, miktar değişimi, kod kaldırma, yönetimden kapatma, yeni kodla sipariş ve panel toplamı doğrulandı. 320, 390, 768 ve 1440 pikselde taşma görülmedi. Hesapta iki kupanın %10 indirimli 1.170 TL tutarı SQLite yedeğinden dönünce korundu. [Mobil sepet](docs/indirim-kodu.png)

### Kargo bedeli

422 Node testi geçti. tests/commerce.mjs yetkisiz işlem, geçersiz tutar, sürüm çakışması, işlem öncesi stok koruması ve yerel ödeme benzetiminde 634,90 TL sepet toplamını kontrol etti. tests/cart_payment.py geçti. Gerçek işlem yapılmadı.

tests/coupons.py Chromium, Firefox ve WebKit ile 320, 390, 768 ve 1440 pikselde geçti. Eşiğe eşit sepet, indirimle eşik altına düşme ve açık sepet sırasında tarife değişikliği sınandı. [Mobil görünüm](docs/kargo.png). tests/customers.py üç motorda yedek geri yüklemesi sonrası 29,90 TL kargo ve 1.199,90 TL toplamı doğruladı.

### KDV dahil fiyat dökümü

423 Node testi geçti. Yönetici yetkisi, geçersiz oranlar, eski ayar sürümü ve yerel ödeme benzetimi denendi. %20 dahil 650 TL'lik üründe 108,33 TL KDV hesaplandı ve ödeme sepeti 650 TL kaldı. tests/cart_payment.py geçti.

tests/coupons.py Chromium, Firefox ve WebKit ile geçti. İndirim sonrası 1.105 TL ürün tutarında %10 dahil vergi 100,45 TL, 49,90 TL kargoda %20 dahil vergi 8,32 TL oldu. Toplam 1.154,90 TL kaldı. [Mobil döküm](docs/kdv.png)

tests/customers.py üç motorda oranların kapatılması ve yedek dönüşünden sonra kayıtlı KDV tutarlarını (195 TL ürün, 4,98 TL kargo) doğruladı.

### Kısmi geri ödeme kaydı

423 Node testi geçti. tests/customers.py Chromium, Firefox ve WebKit ile 1.199,90 TL'lik sipariş için 200,25 TL ve 999,65 TL tutarında iki yerel deneme kaydını doğruladı. Teslim öncesi, geçersiz tutarlı, tekrarlanan referanslı, eski bakiye kullanan ve kapanış sonrası gönderilen kayıtlar reddedildi. Stok aynı kaldı. Hesap geçmişi ve yedek dönüşünde toplam korundu, harici referanslar müşteri yanıtında görünmedi. Gerçek para gönderilmedi. [Mobil yönetim görünümü](docs/kismi-iade.png)

### Ürün bazında iade

423 Node testi ve tests/customers.py Chromium, Firefox ve WebKit senaryoları geçti. İki kupa ve bir tabağın bulunduğu siparişten tek kupa seçildi. Hatalı diziler, negatif veya fazla adetler, tümü sıfır seçim, başka kullanıcı ve ikinci başvuru reddedildi. Müşteri hesabındaki adet ve yönetim panelindeki tutar doğrulandı. [Mobil başvuru](docs/urun-iadesi.png)

tests/return_limit.py önceki selection sütunu bulunmayan tabloyla yerel sunucuyu başlattı. %10 indirimli iki adet 650 TL üründen birinin iadesinde 650 TL ve 585,01 TL kayıtları reddedildi, 585 TL kaydı kabul edildi. Gerçek ödeme veya iade yapılmadı.

### Kampanya sınırları

424 Node testi geçti. Kontrollü sunucu saati ile başlangıç öncesi, tam başlangıç, bitiş öncesi ve bitiş anı sınandı. Eski sepetin siparişi reddedildi, stok değişmedi. Alt sınıra eşit ve bir kuruş eksik sepetler denendi. tests/coupons.py Chromium, Firefox ve WebKit ile 320, 390, 768 ve 1440 pikselde geçti. [Mobil panel](docs/kampanya.png)

### Tarayıcı kotası

.venv/bin/python tests/quota.py ve .venv/bin/python tests/recovery.py Chromium ile geçti. Ayrı profilde ilk kayıt yapıldıktan sonra tarayıcı yeniden açıldı ve test adresi için 131.072 bayt kota tanımlandı. Bu sınırı aşan JPEG nedeniyle IndexedDB yazmayı reddetti. Önceki marka korundu. Yeni marka ve JPEG kaydedilmeden JSON olarak indirildi. Sınır kaldırılınca kayıt tekrarı ve yenileme sonrası görselin tam eşleşmesi doğrulandı. Fiziksel disk ve telefon denenmedi.

### AVIF kodlama

425 Node testi geçti. tests/avif.py ve tests/media.py Chromium, Firefox ve WebKit ile geçti. 320 × 240 görüntü dönüştürüldü, yinelenen kopya engellendi. Standart editörde JSON aktarımı, tek HTML, statik ve kaynak ZIP dosyaları doğrulandı. Sunucuda ayrıca AVIF MIME türü ve içerik eşitliği sınandı.

Playwright çevrimdışı ayarında Chromium ve Firefox geçti. WebKit bu ayarda dönüşümü tamamlayamadı. HTTP ve HTTPS isteklerinin engellendiği WebKit testinde dış istek olmadan dönüştürme geçti. Firefox ve WebKit doğrudan dosya açılışında da geçti. Gerçek Safari ve telefon denenmedi. [Medya görünümü](docs/avif.png)

### Kart denetçisi

425 Node testi geçti. tests/inspector.py Chromium, Firefox ve WebKit üzerinde çoklu seçim, iptal, geri alma, yeniden açma, telefon için düz renk, 320–1920 pikselde bağımsız çıktı ve azaltılmış hareketi doğruladı. Node tarafında HTML, statik, kaynak ve sunuculu paketlerin CSS kuralları karşılaştırıldı. [Editör görünümü](docs/kart-denetcisi.png)

### Sekmeler ve zaman çizelgesi

Node 24 ile 427 test geçti. tests/tabs.py üç motorda ekleme, düzenleme, geri alma, yineleme, yeniden açma, önizleme, klavye, betiksiz okuma ve dokuz genişlikte tek HTML, kaynak ve statik ZIP çıktılarını doğruladı. WebKit ilk denemede çerçeve olaylarını engelledi. Yerleşik radyo düğmeleriyle tekrar geçti. tests/library.py üç motorda ve tests/browser.py Chromium üzerinde geliştirme sırasında geçti. Sunucu paketinde betik ve içerik HTTP ile doğrulandı. Mobil örnekler [sekmeler](docs/sekmeler.png) ve [çizelge](docs/zaman-cizelgesi.png).

### Katman işlem menüsü

Node 24 ile 427 test geçti. tests/context.py ve tests/layers.py Chromium, Firefox ve WebKit üzerinde geçti. Shift+F10, oklarla gezinme, Esc sonrası odak, çoklu seçim, hedef bölüme yapıştırma, geri alma, taslak, yayımlama ve çoğaltma doğrulandı. WebKit ilk denemede sağ tıklamayı aktarmadı. Üst sahnede sağ düğme algılandıktan sonra test geçti. [Menü görüntüsü](docs/katman-islemleri.png)

### Taslak yazarı

427 Node testi geçti. tests/team.mjs içinde tam proje, geçmiş, yeni proje ve sürüm kaydı reddedildi. Sürüm kaydında hem varsayılan eylem hem açık commit denendi. Yetki düşürülünce önceki ekranın sürüm kaydı reddedildi. tests/accounts.py Chromium, Firefox ve WebKit üzerinde davet, 390 pikselde kişisel taslak kaydı ve karşılaştırma, rol yükseltme, aynı taslağı ortak sürüme kaydetme ve hesap kurtarma adımlarını geçti. [Mobil karşılaştırma](docs/taslak-yazari.png)

### Proje kapsamı

Node 24 ile 427 test geçti. tests/team.mjs iki projede kapsam dışı liste, açma, sürüm geçmişi, metin ve yazma işlemlerini sınadı. tests/accounts.py Chromium, Firefox ve WebKit üzerinde tek projeye davet, kabul, rol değişikliği, kapsam genişletme, geçersiz proje ve eski güncelleme reddini doğruladı. İlk denemede kapsam listesi bulunamadı. Açık erişilebilir adlar eklendi. WebKit müşteri davetinde bir kez zaman aşımına uğradı. Davet durumunu ayrıca kontrol eden tekrar geçti. [Üyelik görünümü](docs/proje-erisim.png)

### Tuval ölçümü ve kaydırma

427 Node testi geçti. İlk çizimde cetveller DOM içinde göründüğü halde ekran görüntüsünde eksikti. CSS çizimine geçildi. tests/measures.py gerçek görüntüden iki cetvelin piksellerini okuyor. Sürükleme, klavye, Esc, kaydırılan kılavuzlar ve proje verisinin değişmediği kontrol edildi. tests/measures.py ve tests/marquee.py Chromium, Firefox ve WebKit üzerinde geçti. [390 pikselde cetveller](docs/cetveller.png)

### Kart dönüşü

Node 24 ile 428 test geçti. tests/rotation.py Chromium, Firefox ve WebKit üzerinde Esc, Shift ile açı yakalama, tek adımda geçmiş, geri alma, yineleme, yeniden açma ve bağımsız HTML'de 320, 390, 1280 piksel için açıyı doğruladı. İlk denemede kart ayarları tuvalin etkin tablet aralığını göstermedi. Aralık eşleştirildi ve geniş masaüstü görünümünde ortak değer sınandı. tests/canvas.py ve tests/inspector.py ayrıca Chromium üzerinde geçti. [Tuvalde döndürme](docs/kart-dondurme.png)

### Tasarım favorileri

429 Node testi geçti. tests/directions.py Chromium, Firefox ve WebKit üzerinde kodla tasarım üretimi, beşli karşılaştırma, yeniden yükleme, sayfalama, kilitli renk ve bölüm, uygulama, geri alma, 320 pikselde genişlik ve silmeyi doğruladı. Ekran görüntüsünden sonra önizleme yükleme kontrolü eklendi. [Favoriler](docs/tasarim-favorileri.png)

Son paketle tests/browser.py Chromium üzerinde editör, yedek dönüşü, denetim ve dışa aktarma akışlarını da geçti.

### Seçili ürün kampanyası

431 Node testi geçti. Yeni iki test kapsam desteğinden önce başarısız oldu. Karma sepette 650 TL uygun, 100 TL uygun olmayan ürünle %10 indirim uygulandı ve 685 TL yerel ödeme benzetimi doğrulandı. Test bildirimi stokları geri yükledi. Kapatılan kodun yeni kullanımı reddedildi, eski siparişin tutarı korundu. Geçici kodlar, tekrarlı seçim ve sınır altı sepet reddedildi. tests/coupons.py Chromium, Firefox ve WebKit üzerinde ürün araması, seçimin korunması, yönetici dökümü, sepet, vergi ve kargo akışlarını geçti. [Mobil panel](docs/urun-kampanya.png)

### İl tarifeleri

432 Node testi geçti. tests/commerce.mjs il seçimi zorunluluğu, hatalı veya tekrarlı il, ücretsiz teslimat, genel tarife, kupon sonrası eşik, eski tarife ve stok korumasını sınadı. tests/regions.py Chromium, Firefox ve WebKit üzerinde panelde tarife ekleme, İstanbul ve İzmir arasında seçim, indirim, sipariş, tarife kaldırma ve eski sipariş ilini doğruladı. Panel ve sepet 320, 390, 768 ve 1440 pikselde taşmadı. [İl tarifesi](docs/il-tarifesi.png)

### Ürün bazlı KDV

434 Node testi geçti. tests/commerce.mjs karma sepette %0, %10 ve %20 oranlarını ürün bazlı kuponla sınadı. 755 TL içinde 73,18 TL ürün KDV’si hesaplandı. Eski oranlarla gönderilen istek stok düşmeden reddedildi. Ayarlar değiştikten sonra sipariş tutarları korundu. 81 ilin birlikte kaydı ve yetki dışı büyük gövdelerin sınırı test edildi. tests/vat.py ve tests/coupons.py üç tarayıcı motorunda geçti. tests/customers.py Chromium üzerinde müşteri ve misafir siparişleri, adresler, hesap kurtarma ve yedek dönüşünü doğruladı. [Ürün oranları](docs/urun-kdv.png)

## P4 · İlgili ürünler

436 Node testi geçti. tests/related.py Chromium, Firefox ve WebKit üzerinde tek HTML, site ve kaynak ZIP dosyalarında kayıt, yeniden açma, sıralama, filtre temizliği, aynı hedefe tekrar geçiş, klavye odağı ve varyant seçimini geçti. Sunuculu vitrindeki sepet hedefi Node ile doğrulandı. Görsel docs/ilgili-urunler.png.

## P4 · Hesap içi bildirimler

436 Node testi geçti. tests/customers.py Chromium, Firefox ve WebKit üzerinde geçti. İki bağımsız hesap, misafir siparişi, başka kullanıcıya ait işlem reddi, eski sürüm ve yeni durum çakışması, açma, kapatma, okundu kaydı, 320–1920 piksel aralığında dokuz genişlik ve yedekten tercih dönüşü sınandı. Görsel docs/siparis-bildirimleri.png.

## P4 · Ürün yorumları

436 Node testi geçti. tests/customers.py Chromium, Firefox ve WebKit üzerinde geçti. Tamamlanmamış sipariş, misafir kaydı, başka hesap, sepette olmayan ürün, geçersiz puan, tekrarlı yorum, operasyon görevlisinin yetki sınırı ve eski karar reddedildi. Yönetici onayı sonrasında genel API yalnızca metin ve puanı döndürdü. Gizleme sonrasında liste boşaldı. Görsel docs/urun-yorumu.png.

## P1 · Birden çok proje

437 Node testi geçti. Eski tek proje tablosu, birden çok proje kimliği, üyelik anahtarı değişimi ve silme SQLite üzerinde doğrulandı. tests/accounts.py Chromium, Firefox ve WebKit üzerinde geçti. Üç projeden iki tanesine erişim, üçüncünün geçmişine ve yeni proje oluşturmaya engel, yetki daraltma ve yedek dönüşü sınandı. Görsel docs/coklu-proje.png.

## P1 · Proje bazlı rol

437 Node testi geçti. tests/accounts.py Chromium, Firefox ve WebKit üzerinde geçti. Editör bir projede güncel sürümü kaydederken ikinci projede yalnızca taslak yazarı yetkisiyle metinleri görebildi. Geçmiş, tam proje, özel başlık, yazar ve ekip sürümüne kaydetme kısıtlandı. Atanmamış proje, geçersiz rol ve eski işlem reddedildi. Node testinde özel editör rolüyle kayıt ve genel rol değişiminde izin sıfırlama doğrulandı.

## P0 · SQLite kapasitesi

tests/fixtures/limited-db.mjs yalnızca test sürecinde geçici veritabanının max_page_count sınırını düşürür. Ekip sürümü ve sipariş testleri düzeltmeden önce 500 döndürdü. Düzeltmeden sonra üç testte 507, önceki sürümün korunması, sipariş ve stok tutarlılığı, panel işlem geçmişinin atomikliği ve alan açılınca başarılı tekrar doğrulandı. 440 Node testi ile Chromium tests/quota.py ve tests/recovery.py geçti. Fiziksel dosya sistemi doldurulmadı.

## P1 · Site yayıncısı

440 Node testi ve tests/administrators.py Chromium, Firefox, WebKit üzerinde geçti. Eski şemadan geçiş, tek yazı daveti, başka yazıya ve işletme komutlarına erişim reddi, kayıt geçmişi, bağımsız sitede yayın ve kaldırma doğrulandı. Better Auth kapatılan hesapla olumsuz giriş testinde beklenen oturum hatasını yazdı. Görsel docs/yayinci.png.

## P1 · Studio tasarımcısı

441 Node testi geçti. Eski rol tablosunun dönüşümü, görünüm dışı veri reddi, kilitler, eski sürüm çakışması ve asıl içeriğin korunması doğrulandı. tests/accounts.py Chromium, Firefox ve WebKit üzerinde geçti. Tasarım ekranında kaydetme, önizleme ve 320–1920 px aralığında dokuz genişlikte yatay taşma sınandı. Görsel docs/tasarimci.png.

## P2 · Çoklu kılavuzlar

441 Node testi geçti. tests/measures.py Chromium, Firefox ve WebKit üzerinde dört çizgi ekleme, sürükleme, klavye, ölçülerin telefon görünümünde korunması, silme, temizleme ve proje verisinin değişmediği kontrollerini geçti. Görsel docs/coklu-kilavuz.png.

## P2 · Cihaza göre bölüm biçimi

443 Node testi geçti. tests/section_styles.py Chromium, Firefox ve WebKit üzerinde önizleme, aralık sıfırlama, geri alma, yineleme, yeniden açma, tek HTML, site ve kaynak ZIP için 12 genişlikte geçti. Node testinde sunuculu mağaza, JSON dönüşü ve özel ekran sınırları denetlendi. tests/inspector.py Chromium üzerinde geçti. Görsel docs/bolum-bicimi.png.

### Bölüm varyantı ve JSON aktarımı

444 Node testi geçti. Chromium, Firefox ve WebKit üzerinde tests/sections.py ile ekleme, aynı adın reddi, geri alma, güncelleme, silme ve 320, 390, 768, 1440 pikselde pencere genişliği denetlendi. tests/section_styles.py sipariş özelliği açık mağaza yedeğini boş tarayıcı profiline aktardı. Yeniden yüklemeden sonra varyantı uygulayıp tek HTML, statik ZIP, kaynak ZIP ve yerel Node sunucusunda sunuculu ZIP için 12 genişlikte başlık, köşe, boşluk ve yatay taşma kontrolleri geçti. Varyant adı ziyaretçi HTML metninde bulunmadı.

### Kapak ve iletişim biçimleri

445 Node testi geçti. tests/section_styles.py üç tarayıcıda kapak ve iletişim varyantlarının aynı adla saklanmasını, tek bölüm önizlemesini, yedek aktarımını, dört çıktıda 12 genişlikte başlık boyutlarını ve öğeler arası boşluğu doğruladı. Chromium üzerinde tests/browser.py geçti, tests/layouts.py 792 kontrolde taşma bulmadı.

### Kapak düğmesi

446 Node testi geçti. tests/section_styles.py Chromium, Firefox ve WebKit üzerinde ortak ve mobil yazı boyutunu, köşeleri, zemin rengini, klavye odağını, azaltılmış hareketi ve normal yükselme efektini JSON aktarımından sonra dört çıktı türünde doğruladı.

### P0 · Dosya sistemi doluluğu

bash tests/capacity.sh yerel Docker içinde üç testi geçti. Her işlemden önce 8 MiB tmpfs üzerinde kullanılabilir blok sayısı sıfırdı. HTTP 507 sonrasında proje sürümü, sipariş sayısı, stok ve panel geçmişi korundu. Yer açıldıktan sonra integrity_check ve foreign_key_check geçti, aynı işlem başarıyla tekrarlandı. Bu koşuda SQLite sayfa sınırı kullanılmadı. Normal Node takımı ayrıca 446 testi geçti. Fiziksel telefon denenmedi.

### Sayfalar ve menü

447 Node testi geçti. tests/commerce.mjs yetki, geçersiz girişler, sürüm çakışması, menü sıralaması, görünürlük, özel karakterler, JSON-LD ve geçmişi sınadı. tests/page_settings.py Chromium, Firefox ve WebKit üzerinde 320–1920 piksel arası dokuz genişlikte panel ve ziyaretçi sayfasını kontrol etti. Farklı menü adına sahip ikinci paket aynı SQLite ile yeniden başlatıldı. Önce kayıtlı menü adı, sıfırlamadan sonra yeni paketteki ad görüldü.

### Panelde kapak seçimi

448 Node testi geçti. tests/page_settings.py Chromium, Firefox ve WebKit ile 390 ve 1280 pikselde farklı görsellerin yüklendiğini currentSrc, complete ve naturalWidth ile doğruladı. Ayarlar yeniden paketleme ve sunucu yeniden başlatılmasından sonra korundu. Paket dışı yollar, görsel meta etiketleri ve alternatif metin tests/commerce.mjs ile denetlendi.

### Panelde medya yükleme

449 Node testi geçti. tests/commerce.mjs ile yetki, sınırlar, yinelenen veri, PNG yanıtı ve yeni SQLite dosyasına geri yüklenen görsel baytları ve sayfa bağı doğrulandı. tests/site_media.py üç motorda dokuz genişlikte çalıştı. WebP yükleme, Türkçe arama, yinelenen yüklemenin reddi, kullanılan kapağın korunması, yeni sunucu sürecinde görselin yüklenmesi, varsayılana dönüp silme ve 404 sonucu geçti. Her dosya biçimi için ayrı yükleme testi yapılmadı.

### Ürün metinleri

451 Node testi geçti. Yetki, SKU eşlemesi, değişiklik çakışması, kaçış, stok korunumu ve modülün gerekmeyen sitelerde çıkarılması doğrulandı. tests/descriptions.py Chromium, Firefox ve WebKit üzerinde dokuz genişlikte panelden düzenleme, mağazadaki ayrıntılar, ürün değiştirme ve sıfırlamayı kontrol etti. Chromium üzerinde tests/variants.py, tests/page_settings.py ve tests/site_media.py tekrar geçti. bash tests/capacity.sh içinde üç doluluk kontrolü geçti.

### Panel fiyatları

452 Node testi geçti. tests/commerce.mjs fiyatın kuruş hassasiyetini, eski sepetin 409 ile reddedilmesini, stok ve geçmiş tutar korunmasını yerel sahte ödeme yanıtı ile doğruladı. tests/descriptions.py üç tarayıcıda açık sepet, fiyat güncelleme, ret, tekrar gönderip 201 alma ve sıfırlama senaryosunu geçti. tests/customers.py Chromium ile geri yüklenmiş hesapta favorinin güncel tutarını ve önceki siparişin geçmiş tutarını doğruladı. Gerçek ödeme yapılmadı.

### Ürün görselleri

452 Node testi geçti. tests/commerce.mjs izinli görsel yolları, özel karakterler, kullanılan ürün görselinin silinememesi ve sıfırlamadan sonra silinmesini doğruladı. tests/descriptions.py Chromium, Firefox ve WebKit üzerinde dokuz genişlikte ürünün etkin görselini, açıklamasını ve paket görünümüne dönüşünü kontrol etti.

### Kurulumda dosyadan dönüş

452 Node testi geçti. tests/setup.py üç motorda temiz kurulum, klasör yedeği ve seçilen dosyadan geri yükleme ile eski anahtar reddi, kayıtların görünmesi, bozuk yedek sonrası tekrar deneme, kaynak baytlarının korunması ve dokuz ekran genişliğini doğruladı. Chromium ayrıca FORMA_SETUP_CUSTOMERS=1 ile geçti. 256 MiB sınırında yük testi yapılmadı.

### Yerel panelden yedek alma

452 Node testi geçti. tests/setup.py Chromium, Firefox ve WebKit ile geçici mağazada iki farklı yedek oluşturdu. Dosya izinleri, önceki kopyanın korunması, web erişiminin reddi, stok görevlisi yetki reddi, dosya doğrulama, kayıtların yeni kurulumda açılması ve eski anahtarların reddi geçti. FORMA_SETUP_CUSTOMERS=1 ile Chromium ayrıca hesap modülü açık mağazada aynı panelden yedek alma ve dosyadan geri yükleme döngüsünü geçti.

## Panelde bağımsız sayfa yayını

- `node --test test.mjs tests/*.mjs` ile 453 test geçti. Yetki, adres çakışması, eski revizyon, düz metin, alt bilgi, canonical adres ve site haritası denetlendi.
- `tests/page_settings.py` ve `tests/site_media.py` Chromium, Firefox ve WebKit üzerinde geçti. Taslak ve yayından kaldırılmış sayfa 404 döndü. Yayımlanmış sayfa dokuz genişlikte kontrol edildi. 390 ve 1280 piksel Chromium görüntüleri incelendi. Fiziksel telefon kullanılmadı.

## Panelde yeni ürün

- `node --test test.mjs tests/*.mjs` ile 454 test geçti. Yetki, yinelenen kod, geçersiz fiyat ve stok, fiyat güncelleme, metin kaçışları, satış ve stok sınırı kontrol edildi.
- `tests/descriptions.py` Chromium, Firefox ve WebKit üzerinde geçti. Form ve vitrin 320–1920 piksel aralığında dokuz genişlikte kontrol edildi. İlk görüntüdeki fiyat tipi farkı giderildi. Ekleme, görsel düzenleme, sayfa yenilendiğinde sepet ve son stoktan sonra satışın kapanması doğrulandı.
- `tests/customers.py` Chromium üzerinde geçti. İkinci favori eklenince ilk sıranın sabit olduğunu varsayan test güncellendi. SQLite yedeğinden ürün kartı, stok ve müşteri favorisi geri geldi. Gerçek ödeme yapılmadı.

## Hedef vitrin

`node --test test.mjs tests/*.mjs` ile 456 test geçti. İkinci mağaza sayfasına yerleştirme, hatalı hedef ve eski tablonun iki açılışta korunması doğrulandı. tests/descriptions.py Chromium, Firefox ve WebKit üzerinde, tests/customers.py Chromium üzerinde geçti. Yedekten dönüşte seçilen iki kart arasındaki konum korundu. Chromium ekran görüntüleri incelendi.

## Ürün arşivi

`node --test test.mjs tests/*.mjs` ile 457 test geçti. tests/descriptions.py üç tarayıcıda açık sepetten satışın reddini, ürünün sepetten çıkarılmasını ve tekrar yayından sonra siparişi doğruladı. İlk testte eski sepet temizlenmeden aynı ürün ikinci kez eklenmek istenmişti. Test artık müşterinin kaldırma işlemini de yapıyor. tests/customers.py Chromium üzerinde arşivdeki ürünün favorilerini, sepet kısıtını ve yedekten yeniden yayımlamayı doğruladı.

## Kapak ve iletişim alt öğeleri

`node --test test.mjs tests/*.mjs` ile 459 test geçti. tests/section_styles.py Chromium, Firefox ve WebKit üzerinde varyant, otomatik kayıt, yedek içe aktarma ve dört çıktı türünde 12 genişliği doğruladı. Kapak önizlemesi ve biçim paneli Chromium görüntüleri incelendi. Üst yazı ve görsel alanları eklenmeden önceki ara sürümde Chromium tests/browser.py ile tests/layouts.py geçti (792 genişlik kontrolü).

## Ayrıntı penceresi ve yan çekmece

`node --test test.mjs tests/*.mjs` ile 461 test geçti. tests/panels.py Chromium, Firefox ve WebKit üzerinde geçti. Kütüphane, önizleme, geri alma, yineleme, kaydetme, yenileme, Enter, Esc, kapat düğmesi, odak dönüşü, dokuz genişlik ve JavaScript kapalıyken içeriğin okunması denetlendi. WebKit korumalı tuvalinde yerleşik açma ve kapatma komutlarıyla sorun giderildi. 1280 ve 390 piksel görüntüleri incelendi.

## Geniş menü

`node --test test.mjs tests/*.mjs` ile 463 test geçti. tests/navigation.py Chromium, Firefox ve WebKit üzerinde geçti. İlk örnek yalnız kapak ve iletişim içerdiği için testte hedef bölüm yoktu. Hizmetler bölümü eklenen örnekte ZIP ve kaynak paketinden ikinci sayfanın bölümüne geçiş doğrulandı. Tek HTML, JavaScript kapalı ana bağlantılar, klavye, dokuz genişlik ve 390 ile 1280 piksel görüntüleri kontrol edildi. Sunucu testinde sayfa etiketi ve görünürlüğü güncellenirken sepet bağlantısı korundu.

## Bülten talepleri

`node --test test.mjs tests/*.mjs` ile 465 test geçti. tests/newsletter.py Chromium, Firefox ve WebKit üzerinde dört çıktı türünde dokuz genişliği doğruladı. E-posta taslağının konu ve içerik alanları, adres değişiminde eski taslağın temizlenmesi, açık onay, ayrılma ve iki talebin işletme paneline ulaşması sınandı. 390 ve 1280 piksel görüntüleri incelendi. Gerçek e-posta gönderilmedi.

## P4 · Sunuculu koleksiyon kayıtları

node --test test.mjs tests/*.mjs ile 466 test geçti. tests/site_records.py Chromium, Firefox ve WebKit ile 320–1920 piksel arasında dokuz genişlikte geçti. Rol sınırı, özel alanların paket dışında kalması, sürüm çakışması, bağlı sayfa ve sıfırlama denetlendi. Chromium ile browser.py, layouts.py (792 kontrol), records.py, shared_records.py ve record_pages.py geçti. [Mobil](docs/koleksiyon-390.png) ve [masaüstü](docs/koleksiyon-1024.png) görüntüleri incelendi.

## P4 · Panelden alan yönetimi

467 Node testi geçti. tests/site_records.py Chromium, Firefox ve WebKit ile dokuz genişlikte geçti. Alan ekleme, başlık değiştirme, gizleme ve geri açma, diğer kartın boş başlaması, yetki ve sürüm denetlendi. [390 piksel](docs/sema-390.png) ve [1024 piksel](docs/sema-1024.png) görüntüleri incelendi.

## P4 · Koleksiyon kartı oluşturma

468 Node testi geçti. tests/site_records.py Chromium, Firefox ve WebKit ile taslak, yayın, filtreleme, yayından kaldırma ve SQLite ile yeniden başlatmayı doğruladı. [390 piksel](docs/kart-390.png) ve [1024 piksel](docs/kart-1024.png) görüntüleri incelendi.

## P4 · Rezervasyon başına kişi sınırı

468 Node testi geçti. FORMA_DINING=1 ile tests/clinics.py üç tarayıcıda, üç restoran şablonunda geçti. Beş kişilik salonda üst sınır üçken eşzamanlı iki üç kişilik talebin yalnız biri alındı. Kalan iki koltuk ayrıca doldu. [Form görüntüsü](docs/masa-siniri.png) incelendi.

## P4 · Gecelik oda rezervasyonu

469 Node testi geçti. Eşzamanlı son oda talebi, art arda konaklama, geçersiz tarih ve kişi, CLI listeleme, onay ve iptal sınandı. tests/lodging.py üç tarayıcıda dokuz genişlikte geçti. Statik tests/stays.py Chromium’da geçti. [390 piksel](docs/oda-390.png) ve [1024 piksel](docs/oda-1024.png) görüntüleri incelendi.

## P5 · 3B ürün modeli

- node --test test.mjs tests/*.mjs ile 471 test geçti. Geçersiz kaynak, döngü, boyut, gizli kart ve betik ayrımı denetlendi.
- tests/product_models.py ile GLB önizlemesi ve glTF yedekten dönüşü, tek HTML, statik ZIP, kaynak ZIP ve bağımsız Node sitesi üç tarayıcıda geçti. Chromium ve WebKit WebGL 2, Firefox dokusuz görünüm kullandı. Klavye, sürükleme, odak dönüşü ve 320–1920 piksel arasında dokuz genişlik kontrol edildi. [390 piksel](docs/model-390.png) ve [1024 piksel](docs/model-1024.png) görüntüleri incelendi.
- Chromium tests/browser.py geçti. Doğrudan dosya açma Chromium’da ERR_BLOCKED_BY_ADMINISTRATOR ile engellendi. FORMA_TEST_FILES=1 FORMA_BROWSER=firefox .venv/bin/python tests/product_models.py geçti.

## P5 · Betik boyutu ve hareket

472 Node testi geçti. tests/motion.py Chromium, Firefox ve WebKit ile açık sayfada azaltılmış hareket, normal hareket ve tekrar azaltılmış hareket geçişini, ardından tema değişimini doğruladı. [Chromium görüntüsü](docs/azaltilmis-hareket.png) incelendi. Modül ayrımı sonrasında Chromium ile catalog.py (60 başlangıç, 11 genişlik), photography.py, stays.py, variants.py ve navigation.py geçti. Son CSS ayrımından sonra hareket testi üç tarayıcıda tekrar geçti.

Sıkıştırılmamış experience.js baytları, fresh(0) ve hızlı görünüm için fresh(7) projesinde yalnız ilgili seçenek açıkken Buffer.byteLength ile ölçüldü.

| Seçenek | Önce | Sonra |
|---|---:|---:|
| Tema | 15423 | 328 |
| Menü | 18823 | 3526 |
| Giriş hareketi | 15423 | 2214 |
| Renk geçişi | 15423 | 0 |
| Hızlı görünüm | 15423 | 12467 |

## P3 · Emlak ve kapaklar

473 Node testi geçti. tests/catalog.py, FORMA_CATALOG_SECTOR=Emlak ile üç tarayıcıda üç şablon ve 11 genişlikte geçti. İlan filtreleri, temizleme ve ayrıntılar denetlendi. tests/commerce.mjs ile alan ve fiyat değişiklikleri iki sunuculu şablonda ana liste ve ayrıntı adresinde doğrulandı. SaaS ve portföy grupları Chromium’da geçti. [Yaka](docs/emlak-yaka.png), [Kat](docs/emlak-kat.png), İzlek ve Can Ural kapakları incelendi.

## P0 · Özel koleksiyon alanları

474 Node testi geçti. tests/team.mjs tasarımcı görünümünü ve tam sürümdeki özgün değeri, tests/workspace.mjs şablon temizliğini denetledi. Chromium tests/accounts.py müşteri paylaşımı, davet, rol değişikliği, oturum ve geri yükleme testlerini geçti.

## P1 · Ekip proje merkezi

`node --test test.mjs tests/*.mjs` 474/474 geçti. `tests/team_center.py` dokuz genişlikte ve `tests/accounts.py` Chromium, Firefox ve WebKit’te geçti. `tests/dashboard.py` ve `tests/browser.py` Chromium’da geçti. [Telefon](docs/ekip-390.png) ve [masaüstü](docs/ekip-1440.png) görünümleri incelendi.

## P4 · Panelden ayrıntı sayfası

`node --test test.mjs tests/*.mjs` 476/476 geçti. Eski tablo üzerinde iki açılış, alan doğrulama, HTML kaçışı, 404 ve site haritası sınandı. `tests/site_records.py` Chromium, Firefox ve WebKit’te dokuz genişlikte geçti. [390 piksel](docs/ayrinti-390.png) ve [1024 piksel](docs/ayrinti-1024.png) incelendi. Önceki ekip merkezi sürümünde Chromium `tests/layouts.py` 792 kontrolde sıfır hata verdi.

## P4 · Oda bakım takvimi

`node --test test.mjs tests/*.mjs` 477/477 geçti. Eşzamanlı bakım ve rezervasyon, yetki, hatalı tarih, çıkış gecesi ve eski sürüm sınandı. `tests/lodging.py` Chromium, Firefox ve WebKit’te dokuz genişlikte geçti. [390 piksel](docs/bakim-390.png) ve [1024 piksel](docs/bakim-1024.png) incelendi.

## P4 · Oda tipleri

`node --test test.mjs tests/*.mjs` 478/478 geçti. Eski konaklama ve bakım tabloları iki kez açıldı. `tests/lodging.py` Chromium, Firefox ve WebKit’te geçti. Süit doluyken standart odada müsaitlik sürdü. [Ziyaretçi](docs/oda-tipi-390.png) ve [yönetim](docs/oda-bakim-390.png) görünümleri incelendi.

## P2 · İşaretçi ve klavye renkleri

`node --test test.mjs tests/*.mjs` 479/479 geçti. `tests/section_styles.py` Chromium, Firefox ve WebKit’te yedek dönüşü, HTML, statik ZIP, kaynak ZIP ve sunuculu ZIP ile geçti. [Klavye odağı](docs/odak-renk.png) ve [işaretçi](docs/isaretci-renk.png) görselleri incelendi.

## P3 · Hazır şablonların kapakları ve alt bilgileri

`node --test test.mjs tests/*.mjs` 480/480 geçti. `tests/catalog_layouts.py` Chromium, Firefox ve WebKit’te ayrı ayrı 648 kontrolde sıfır hata verdi. Chromium’da 390 ve 1440 piksel kapakları küçük görsellerle incelendi. [Düzeltilen dört başlık](docs/kapak-kontrol.jpg) ve [marka imzası](docs/marka-imzasi.png). Gerçek cihaz ve tüm sayfaların ayrıntılı görsel incelemesi ayrı işlerdir.

## P5 · Düzene göre stil çıktısı

481 Node testi geçti. Chromium üzerinde tests/layouts.py 792 ve tests/catalog_layouts.py 648 kontrolde hata vermedi. 1d1b604 ile aynı fresh(7) projesinin on düzeninde sıkıştırılmamış style içeriği 17.031 bayttan 11.297–12.644 bayta indi. Chromium’da 390, 768 ve 1440 pikselde 30 karşılaştırmada öğe dikdörtgenleri ve seçilen hesaplanmış stiller eşleşti. 0,5 ölçekli PNG görüntülerinin 19’u birebir eşleşti. Diğer 11 görüntüde farklı piksel oranı en fazla %0,0862 oldu. [Önce, sonra ve fark](docs/duzen-karsilastirma.jpg).

## P5 · 3B görüntüleyicinin açılış maliyeti

`node --test test.mjs tests/*.mjs` 481/481 geçti. `tests/product_models.py` HTTP üzerinden Chromium, Firefox ve WebKit’te dört çıktı türünde geçti. Statik ZIP isteği kesilip tekrar açıldı. Firefox yerel dosya denemesi de geçti. Chromium ve WebKit WebGL 2, Firefox basit görünüm kullandı. Chromium 390 ve 1024 piksel görüntüleri docs/model-390.png ve docs/model-1024.png ile birebir eşleşti. Klasörlü pakette ilk 3B betiği 5.428 bayt, ilk açılışa bırakılan betik 640.734 bayt. Boyutlar sıkıştırılmamış UTF-8 değerleridir.

## P5 · Aynı sayfadaki ortak 3B veri

`node --test test.mjs tests/*.mjs` 482/482 geçti. `tests/product_models.py` üç tarayıcıda dört çıktı türüyle ve ayrıca Firefox yerel dosya denemesinde geçti. İki ürün için tek veri düğümü ve farklı pencere başlıkları doğrulandı. [Mobil görünüm](docs/ortak-model.png). 4265ac7 ile karşılaştırmada fresh(7) projesinin üç ürününe aynı glTF örneği verildi. JSON sonuna boşluk eklenerek 1 MiB yapıldı. Sıkıştırılmamış tek HTML 4.866.667 → 2.070.606 bayt, statik index.html 4.221.119 → 1.424.995 bayt. Bu deney indirme süresini ölçmez.

## P0 · Kompakt çalışma alanı yedeği

`node --test test.mjs tests/*.mjs` tekrarında 485/485 geçti. İlk paralel koşuda yerel ödeme benzetiminde bağlantı kapandı, ayrı tekrar geçti. `tests/compact.py` Chromium, Firefox ve WebKit üzerinde dokuz genişlikte geçti. Aynı örnekte 488.419 → 46.972 bayt ölçüldü. [390 px](docs/compact-390.png) ve [1280 px](docs/compact-1280.png) incelendi. Chromium üzerinde `tests/browser.py`, `tests/layouts.py` (792 kontrol), `tests/dashboard.py`, `tests/recovery.py`, `tests/media_volume.py` (13.598.578 bayt) geçti.

## P4 · E-posta onaylı bülten

`node --test test.mjs tests/*.mjs` 486/486 geçti. `tests/newsletter.py` Chromium, Firefox ve WebKit üzerinde geçti. 52 kayıtla sayfalama ve kapalı konuyu dışarıda bırakma, işletme görevlisi için 403, onaydan sonra sunucuyu yeniden başlatma ve tek kullanımlık bağlantı kontrol edildi. Firefox için testte URL bekleme yöntemi düzeltildi. [390 px](docs/aboneler-390.png) ve [1280 px](docs/aboneler-1280.png) incelendi. Yalnız yerel posta kullanıldı.

## P4 · Görselli koleksiyonlar ve sektör testleri

`node --test test.mjs tests/*.mjs` 492/492 geçti. `tests/commerce.mjs` dört sektörde eşzamanlı yayın ve rezervasyon, portfolyoda yükleme, taslak, silme ve paylaşım görselini kapsıyor. `tests/site_records.py` Chromium, Firefox ve WebKit üzerinde dokuz genişlikte geçti. [Kart](docs/koleksiyon-gorsel.png) ve [ayrıntı](docs/koleksiyon-ayrinti.png) incelendi.

## P2 · Etkileşimli bileşenlerin biçimleri

`node --test test.mjs tests/*.mjs` 493/493 geçti. `tests/control_styles.py` Chromium, Firefox ve WebKit üzerinde dört çıktı türünü 16 genişlikte kontrol etti. Flex içindeki ızgara 560/561 pikselde, kartlar 560/960 ve 680/1024 sınırlarında doğrulandı. Chromium `tests/section_styles.py` geçti. [Editör](docs/control-editor.png), [390 px](docs/control-390.png) ve [1280 px](docs/control-1280.png) incelendi.

## P5 · İlk incelemede model verisi

`node --test test.mjs tests/*.mjs` 493/493 geçti. `tests/product_models.py` Chromium, Firefox, WebKit ve `FORMA_TEST_FILES=1 FORMA_BROWSER=firefox` ile geçti. Yükleyici ve model dosyası için ayrı kesinti ve tekrar deneme kontrol edildi. Chromium ve WebKit WebGL 2, Firefox basit görünüm kullandı. 390 ve 1024 pikseldeki model penceresi incelendi.

`tests/model_volume.py` yerel HTTP üzerinde Torna mağazası, 1.382.980 baytlık parametrik GLB ve 1.487.448 baytlık üretilmiş JPEG ile çalıştı. Önceki sürüm için `FORMA_BUILD_DIR` değişkeni 4030016 sürümündeki FormaStudio.html dosyasının klasörüne ayarlandı. HTML 1.879.182 → 35.243 bayt. İlk istenen dosyaların sıkıştırılmamış toplamı 3.431.803 → 1.588.697 bayt. Model açıldıktan sonra 4.072.537 → 4.073.443 bayt. Tek Chromium ölçümünde loadEventEnd 390 pikselde 259 → 218 ms, 1440 pikselde 166 → 242 ms. Süreler genellenemez. Müşteri dosyası veya gerçek mobil ağ kullanılmadı.

## Site paneli · Sunucuda yedek yönetimi

494/494 Node testi geçti. `tests/server_backup.py` geçici yerel HTTPS ters vekilinde, `tests/setup.py` yerel kurulumda Chromium, Firefox ve WebKit ile geçti. `FORMA_SETUP_CUSTOMERS=1` ile kurulum ve kurtarma Chromium üzerinde de geçti. `tests/commerce.mjs` içinde bozuk kopya, görevli erişimi, HTTP üzerinden dosyaya erişilememe, farklı hedefe geri açma ve bekleyen belirteçlerin iptali sınandı. [Sunucu paneli](docs/sunucu-yedek.png).

## P5 · Klavye erişimi ve sunuculu ölçümler

`node --test test.mjs tests/*.mjs` 494/494 geçti. Chromium `browser.py`, `dashboard.py`, `team_center.py`, `site_records.py` geçti. `tests/keyboard.py` üç motorda geçti. [Telefon genişliğinde klavye geçişi](docs/klavye-390.png). axe-core 4.14.1 ilk koşuda proje filtrelerinde, panel hedef boyutlarında ve ilan bağlantılarında ihlal bildirdi. Düzeltmelerden sonra 390 ve 1440 pikselde Studio, proje merkezi, beş sunucu ana sayfası, panel girişi ve açık panelde otomatik ihlal bildirmedi. Elle doğrulama gerektiren bulgular sürüyor.

Lighthouse 13.9.1, yerel Node sitelerinde birer mobil benzetim. Erişilebilirlik, iyi uygulamalar ve SEO beş örnekte de 100. Canlı site ve fiziksel cihaz performansı ölçülmedi.

| Örnek | Performans | LCP (sn) | TBT (ms) | CLS |
|---|---:|---:|---:|---:|
| Torna | 96 | 1,5 | 240 | 0,004 |
| Diş kliniği | 100 | 1,2 | 40 | 0 |
| Konaklama | 100 | 1,1 | 40 | 0 |
| Restoran | 99 | 1,3 | 90 | 0 |
| Emlak | 98 | 1,1 | 170 | 0,025 |

## Onaylı sürüm teslimi ve eski projeler

`node --test test.mjs tests/*.mjs` 494/494 geçti. Chromium, Firefox ve WebKit üzerinde `tests/accounts.py` onay, düzeltme, yanlış sürüm, farklı rol, ZIP bütünlüğü ve gizlilik kontrollerini geçti. `tests/legacy.py` üçünde de `c941632` ve `1f3772b` sürümlerinden sekizer yerleşik projeyi eski yerel kayıttan taşıdı. Özgün kayıt korundu, düzenlenen çalışma alanı IndexedDB üzerinden yeniden açıldı.

`tests/catalog_layouts.py` üç motorda 72 × 9 × 3 kontrolü geçti. `FORMA_FULL_CATALOG=1 FORMA_CAPTURE=1` ile Chromium üzerinde 390 ve 1440 pikselde alınan 144 tam sayfa küçük görseller üzerinden incelendi. Chromium üzerinde browser, accounts, administrators, owner (iki yapılandırma), business, customers, cart_payment, return_limit, products, related, variants, coupons, regions ve vat çalıştırmaları geçti. Gerçek ödeme yapılmadı.

## WebGL 2 olmadan ürün desenleri

`tests/product_models.py` Chromium, Firefox ve WebKit üzerinde geçti. Gömülü PNG ile üretilen GLB ve glTF için 320 × 320 çizim alanında iki renk ayrı ayrı sayıldı. Chromium WebGL 2 ile 7.738 mavi ve 11.094 turuncu, Firefox basit görünümde 10.601 mavi ve 9.341 turuncu piksel verdi. WebKit ve Chromium için ayrıca WebGL kapalı yol sınandı. Dört çıktı türünde indirme ve model açma geçti. [Chromium ekranı](docs/dokulu-vazo.png). `node --test test.mjs tests/*.mjs` 494/494, `bash tests/capacity.sh` 3/3, `docker compose config --quiet` ve Chromium `tests/layouts.py` 792/792 geçti.

## Korumalı WebKit önizlemesi

WebKit `tests/browser.py` ilk denemede hizmet kartlarını hedef bölüme bırakamadı. Düzeltmeden sonra düzenleme, kayıt, yedek, sayfa geçişi ve çıktı senaryosu geçti. `tests/browser.py` WebKit için yalnızca korumalı alt belgede dinleyici yürütülmesinin engellendiğini bildiren tam konsol iletisini ayırır. Çerçevede betik çalıştırma izni açılmadı. `node --test test.mjs tests/*.mjs` 494/494 geçti.

## Kayıt uyarısı ve dokunma ile kurtarma

- `tests/local_conflict.py` üç motorda IndexedDB devre dışı bırakılarak çalıştırıldı. İki sekme aynı Web Locks kuyruğunda ve kilit API’si olmadan ayrı ayrı sınandı. Güncel kayıt korundu. Eski sekmeden bekleyen çalışma indirildi. Kilitsiz senaryo sıralı yazmadır.
- `tests/storage.py` üç motorda tarayıcı bilgisini ve benzetilmiş izin, ret, hata, API yokluğu ve %95 kullanım durumlarını sınadı. Arayüz 320, 390, 768 ve 1440 pikselde taşmadı. [Örnek uyarı](docs/depolama-uyarisi.png) test verisiyle oluşturuldu.
- `tests/touch_recovery.py` dokunma olayları ve benzetilmiş kota hatasıyla 390 pikselden 320 piksellik ayrı bir profile geri yüklemeyi sınar. [Kurtarma ekranı](docs/dokunmatik-kurtarma.png). Chromium ve Firefox çevrimdışı tarayıcı modunda geçti. WebKit’in çevrimdışı modu yerel Blob okumalarını da engelledi. HTTP ve HTTPS istekleri engellenerek tekrarlandığında WebKit’te de geçti. Ayrı telefonda doğrulama yapılmadı.
- `tests/browser.py` son sürükleme düzeltmesinden sonra üç motorda geçti. WebKit ve Firefox için sürükleme olayları programla gönderildi. Fiziksel cihaz kabul ölçütleri [CIHAZ_KONTROLU.md](CIHAZ_KONTROLU.md) içinde.

## Seçili kartları birlikte taşıma

`tests/canvas.py` Chromium, Firefox ve WebKit üzerinde iki kartı birlikte taşıma, sınır, kenar yakalama, Esc, klavye odağı, geri alma, kalıcı kayıt ve HTML dışa aktarımını geçti. [Önizleme](docs/kart-secimi.png). Chromium dokunma olayı benzetimi de geçti. `node --test test.mjs tests/*.mjs` 494/494 geçti. Ardından 63 hareketi sınayan ek birim testiyle `node --test tests/editor.mjs` 7/7 geçti.

## Proje ve vitrin simgeleri

Chromium `tests/accessibility.py` ile 18 görünümde axe-core otomatik ihlali bulunmadı. Proje merkezi ve mağazadaki simgeler için ek inceleme uyarısı kalmadı. Emlak menüsünde 1440 pikselde renk karşıtlığının elle ölçülmesi gerekiyor. Proje yıldızı Enter, ürün kalbi Boşluk, galeri ve filtre Enter ile sınandı.

## Yoğun 3B yüzeylerin basit görünümü

Firefox `tests/model_volume.py` ilk denemede 38.400 üçgenli modeli açamadı. `node viewer/build.mjs` sonrasında 390 ve 1440 genişlikte geçti. `FORMA_SOFTWARE_VIEW=1` ile Chromium ve Firefox yeniden sınandı. Çizim alanında dolu piksel sayısı doğrulandı. 1.382.980 bayt GLB içeren son Firefox örneğinde başlangıç 390 pikselde 1.654.769, inceleme açıldıktan sonra toplam 4.150.147 bayt oldu. Değerler sıkıştırılmamış dosya boyutlarıdır.

Simge testleri üç motorda geçti. Emlak örneğinde Chromium ekran görüntüsünün 1440 × 88 başlık bölgesinin beyaz zemini ile #181921 metin rengi arasındaki oran 17,50’ye 1. Bu ölçüm tüm durumları kapsamaz. Genel Node testinde bir ekip senaryosu eşzamanlı yük altında 20 saniyeyi aştı. Seri tekrar başlatıldı.

## Mobil kayıt durumu ve yatay düzen

`node --test --test-concurrency=1 test.mjs tests/*.mjs` önceki sürümde ve bu değişiklikle 495/495 geçti. Chromium, Firefox ve WebKit üzerinde `tests/touch_recovery.py`, `tests/local_conflict.py`, `tests/team_center.py` ve `tests/recovery.py` geçti. Chromium `tests/accessibility.py` 18 görünümde ihlal bildirmedi. Emlak masaüstünde kontrast için elle inceleme uyarısı sürüyor. 320–768 aralığında yedi genişlik, 568×320, 768×250 ve 844×390 yatay görünüm, tam ekran ve geri dönüş sınandı. Chromium ekran görüntüleri [kayıt hatası](docs/mobil-kayit.png) ve [yatay düzen](docs/yatay-editor.png). Fiziksel telefon kullanılmadı.

## Korumalı önizlemede metin düzenleme

WebKit ilk denemede başlığa çift tıklanınca düzenleme açmadı. Düzeltmenin ardından Chromium, Firefox ve WebKit üzerinde tests/inline.py, tests/layers.py, tests/touch_recovery.py ve tests/local_conflict.py geçti. Esc geçmişi değiştirmedi. Enter tek adım ekledi. HTML etiketi düz metin kaldı. Geri alma, yineleme ve yeniden açma doğrulandı. Üç ekran görüntüsü incelendi. [WebKit metin düzenleme](docs/webkit-metin.png). node --test --test-concurrency=1 test.mjs tests/*.mjs sonucunda 495 test geçti. İş akışı yerel olarak YAML ayrıştırıcısından geçti. Uzak çalıştırma sonucu doğrulanmadı.

## Üç motorlu tarama sonuçları

[74 test komutunun motor bazında sonuçları](QA_MATRISI.md) ve düzeltme sonrası tekrarlar kaydedildi. 220 geçerli eşleşme ve 4.320 yerleşim kontrolü farklı geliştirme sürümlerini kapsıyor. Firefox doğrudan dosya kipinde browser, layouts ve inline testleri de geçti. Chromium dosya kipi bu ortamda yönetici politikasıyla engellendi.

## Klavye tercihleri ve koyu tema

Node testinde önce sanal DOM başlığa odaklanmayı desteklemedi. Odak durumunu izleyen test nesnesi ve sürüm geçmişi doğrulaması eklendi. `node --test --test-concurrency=1 test.mjs tests/*.mjs` 495/495 geçti. Chromium, Firefox ve WebKit’te `tests/keyboard.py`, `tests/dashboard.py` ve `tests/accessibility.py` geçti. Şablonlar aramaya odaklandığından başlık geçişi Etkinlik geçmişi üzerinden sınandı.

axe-core 4.14.1 ile ilk koyu tema taramasında 17 etikette kontrast düşüktü. #1d1f2e üzerinde #42455b yerine #d8daeb kullanıldığında oran 1,73’ten 11,76’ya yükseldi. Tekrarda 26 görünüm × 3 motorda otomatik ihlal yok. Aracın kararsız kaldığı Firefox önizlemesinde 390 pikselde bölüm başlığı 16,62:1, 1440 pikselde menü bağlantısı 19.36:1 ölçüldü. İki metin ekran görüntülerinde incelendi. Emlak örneğinin 1440 piksel üst menüsü üç motorda da elle inceleme uyarısı veriyor. Bu sonuç tam WCAG uygunluğu göstermiyor.

[Klavye tercihi](docs/kisayol.png) · [Koyu tema](docs/koyu-studio.png)

## Emlak üst menüsünde elle inceleme

1440 × 900 görünümde Yaka, Satılık daireler, Yerinde görme, İletişim ve Talep oluştur bağlantıları üç motorda incelendi. Ekran görüntülerinde arka plan beyaz, metin ve odak çizgisi #181921. Kontrast 17,50:1. Hesaplanan odak çizgisi 3 piksel, dış boşluğu 4 piksel. [Chromium, Firefox ve WebKit sırasıyla son bağlantıdaki odak](docs/emlak-odak.png).

`tests/keyboard.py` beş bağlantıda Tab sırasını, görünürlüğü, odak çizgisi için ekran sınırlarını ve Shift+Tab ile içeriğe atlama bağlantısına dönüşü denetliyor. Üç motor geçti. axe-core aracının örtüşen yüzey uyarısı bastırılmadı. Bu kontrol yalnızca belirtilen şablona ve görünüm boyutuna ait.

## GitHub Actions tarayıcı kurulumu

[52690132189](https://github.com/rraeyz/FormaStudio/actions/runs/52690132189) günlüklerinde Playwright 1.52, ubuntu26.04-x64 üzerinde Firefox ve WebKit bağımlılıklarını kuramadı. Ubuntu 24.04 desteği paketin nativeDeps ve registry tanımlarında kontrol edildi. İş akışı YAML olarak ayrıştırıldı. Bu kontroller uzak test sonucunu içermez.

## Logo ve favicon stüdyosu

tests/brand.py üç motorda dokuz genişlik, bağlantısız düzenleme, ZIP ve simge boyutları, çizim, kaydetme, geri alma ve yeniden açma testlerinden geçti. pdfinfo tek sayfa bildirdi ve PDF çizimi incelendi. [Masaüstü](docs/marka-studyosu.png) · [Telefon](docs/marka-mobil.png). tests/site.mjs 108/108. Önceki 3727f4c çalışmasında dört GitHub Actions işi geçti.
Seri Node taraması 496/496 geçti.

## Tarifle site oluşturma

node --test tests/brief.mjs iki test geçti. tests/brief.py ve tests/brand.py üç motorda geçti. Tarif değişince eski önizleme geçersiz oluyor. Dokuz genişlikte taşma görülmedi. [Tarif önizlemesi](docs/forma-asistan.png).

## İsteğe bağlı model sağlayıcıları

tests/providers.py Chromium, Firefox ve WebKit’te on benzetilmiş çağrı, günlük sınır, önbellek, girdi gizliliği, çeviri, SEO, görsel fiyatı ve iki görüntü türüyle geçti. tests/brief.py üç motorda geçti. OpenRouter belgeleri ve herkese açık model fiyat kaydı okundu. Gerçek görsel veya dil modeli çağrısı yapılmadı. Ücret ve sağlayıcı uyumluluğu canlı olarak sınanmadı.

## Düğün fotoğrafçılığı için üç tasarım

18 masaüstü görünümü karşılaştırıldı. Düğün örneğinde tekrarlanan kapak ve mobil kadraj düzeltildi. tests/brief.py üç tarayıcıda her üç tasarımın dokuz genişlikte bağımsız HTML görünümünü sınadı. 81 kontrolde başlık görünür ve yatay taşma yok. Seri Node 499/499. [Masaüstü](docs/dugun-tasarimlari.jpg) · [Mobil](docs/dugun-mobil.jpg).

## Bağımsız sayfalar için zamanlı yayın

`node --test --test-concurrency=1 test.mjs tests/*.mjs` 500/500 geçti. Kontrollü saatte yayın sınırı, geçersiz tarihler ve çakışma sınandı. `tests/page_settings.py` Chromium, Firefox ve WebKit ile geçti. [Zamanlama alanı](docs/sayfa-zamanlama.png).

## Asistan ve editör teması

- `node --test --test-concurrency=1 test.mjs tests/*.mjs` 502/502 geçti. Fiyat ve soru sırası, kısa JSON etiketi, fazladan komut ve tehlikeli alanlar dahil.
- Chromium ile `tests/local_model.py` gerçek 127.0.0.1 sunucusunda çalıştı. Qwen2.5 0.5B ilk yanıtta nesnenin üstüne bir etiket eklediği için önizleme açılamadı. Düzeltmeden sonra 119 giriş ve 131 çıkış tokenı ölçüldü. İkinci önizleme önbellekten geldi. Model Türkçe yazım hatası yaptı ve talimatı tekrarladı. Bu ölçüm metin kalitesi veya diğer modeller için garanti vermez.
- `tests/brief.py`, `tests/brand.py` ve `tests/providers.py` Chromium, Firefox ve WebKit ile geçti. Son testte sağlayıcı yanıtları benzetildi. SEO metnini değiştirme, uygulamadan önce projenin korunması, ek çağrı olmaması ve uygulanan alanlar doğrulandı.
- [Masaüstü](docs/studio-yerlesim.jpg) ve [telefon genişliği](docs/studio-telefon.jpg) Chromium ekran görüntüleridir.
- `tests/accessibility.py` ve axe-core ile 390 ve 1440 pikselde üç motorun her birinde 34 görünüm tarandı. 102 taramada otomatik ihlal bulunmadı. Renk karşıtlığı için elle inceleme gerektiren öğeler var. Tüm WCAG ölçütleri onaylanmadı.

## Gerçek Ollama bağlantısı ve koruma ifadeleri

- `node --test test.mjs tests/*.mjs` 503/503 geçti. Kapağın korunması, tasarım kilidi ile içerik farkı ve Türkçe talimatlar sınandı.
- `FORMA_TEST_OLLAMA=1 python3 tests/local_model.py` Chromium, Firefox ve WebKit üzerinde Ollama 0.40.26 ve Qwen2.5 0.5B ile geçti. Sunucu 119 giriş tokenı, sırasıyla 127, 131 ve 131 çıkış tokenı bildirdi. Her motor iki önizlemede toplam bir HTTP POST yaptı. Test gerçek bir SEO bağlantısını ölçer. Diğer model işlemleri ve ücretli sağlayıcılar için aynı iddiada bulunulamaz.
- `tests/providers.py` üç motorda beş çelişkili işlemi onay ve istek olmadan durdurdu. Kalan çağrılar benzetildi. `tests/dashboard.py` üç motorda tek sonuç, çoklu proje, liste, arşiv ve geri yükleme için geçti. [Tek proje görünümü](docs/proje-merkezi-tek.jpg).

## Tema karşıtlığı ve 11 genişlik

Chromium’da son yapı açılarak iki temada ayar panelinin 25 başlık, etiket ve paragrafı için hesaplanan ön plan ve düz zemin renkleri incelendi. En düşük karşıtlık açık temada 6,11:1 ve koyu temada 9,55:1 oldu. Emlak örneğinin 1440 piksel genişliğindeki beş üst menü bağlantısında oran 17,50:1 çıktı. axe-core bu alanlarda örtüşen öğeler bildirmişti. Ölçümler tüm sayfalarda, tüm etkileşim durumlarında veya fiziksel cihazda uygunluk belgesi sayılmaz.

`tests/studio_widths.py` iki temada editör, tek sonuçlu proje merkezi ve açık SEO düzenleyicisini ölçer. Genişlikler 320, 360, 390, 430, 768, 820, 851, 1024, 1280, 1440 ve 1920 piksel. Chromium, Firefox ve WebKit ile 198 durumda bir pikselden fazla yatay taşma görülmedi. İç ayraçlar kenar boşluğuna uzandığı için ayarlarda dış kaydırma alanı ölçüldü.

## WebKit 18.4 sürüm farkı

İlk yerel tarama daha yeni WebKit kullanıyordu. GitHub denetimi WebKit 18.4 (Playwright 1.52.0, derleme 2158) üzerinde açık ve koyu temada 320, 360, 390 ve 430 pikselde taşma buldu. Aynı Ubuntu 24.04 tarayıcı derlemesiyle yerelde hata tekrarlandı. Menü ve sütun seçimini pencere genişliğine bağladıktan sonra aynı tests/studio_widths.py testi geçti. Genişlikler, eşik ve ölçülen öğeler değiştirilmedi.

## Marka çizimi ve bütçe

- `node --test --test-concurrency=1 test.mjs tests/*.mjs` 504/504 geçti. Bekleyen istek iptali, gün değişimi, kilit sırası ve bozuk bütçe kaydı dahil.
- `tests/brand.py`, `tests/brief.py`, `tests/providers.py` Chromium, Firefox ve WebKit üzerinde geçti. Playwright 1.52.0 WebKit 2158 ile marka ve sağlayıcı senaryoları ayrıca tekrarlandı. İlk bütçe senaryosu hazır yanıtı yeni istek olarak değerlendirdi. Düzeltilen test, pay bitince hazır yanıtın kullanılabildiğini ve değişen tarifin gönderilmediğini ayrı ayrı doğrular. Dış hizmetler benzetildi.
- `tests/accessibility.py` çizim seçiliyken üç tarayıcıda toplam 102 görünümde otomatik ihlal bildirmedi. Bazı renk karşıtlıkları elle inceleme gerektiriyor.
- `tests/brand_atspi.py` Debian 13 üzerinde Xvfb ve Chromium ile geçti. AT-SPI 8 satır ve 8 sütun bildirdi. İkinci satır ve ikinci sütundaki düğme odaklı ve seçili, ilk hücre seçilmemişti. Sesli okuma ve mobil cihaz deneyimi ayrıca doğrulanmalı.

## Orca ve önizlemeyi geçme

Orca 48.1, Chromium ve Xvfb ile ayrı D-Bus oturumunda Türkçe konuşma günlüğü incelendi. Çizim alanına giriş, sağ ve aşağı hareket, boşlukla seçme ve Tab ile çıkma sırasında 8 satır ve 8 sütun, ikinci satır ve ikinci sütun, basılı durum ve Yazı ailesi kaydedildi. Orca kimi rol adlarını İngilizce bildirdi. Deneyde ses çıkışı kullanılmadı. İşitilebilir sesin kalitesi, mobil VoiceOver ve TalkBack doğrulanmadı.

Asistanın önizlemesinde Tab ilk site bağlantısına geçiyordu. Yeni geçiş düğmesinin adı Orca günlüğünde okundu, Enter sonrasında odak arama metni denetimine gitti. Esc sonrasında çağıran düğmeye döndü. Orca göz atma kipinde çerçevenin içeriğini ayrıca okuyabiliyor. tests/brief.py boş tarifte odağı ve erişilebilir açıklamayı, SEO ve doğrudan onay hedeflerini doğrular.

### WhatsApp ve randevu

Node 24 ile `node --test test.mjs tests/*.mjs` 506/506 geçti. Chromium, Firefox ve WebKit üzerinde tests/brief.py ile tests/providers.py geçti. Chromium’da mağaza, klinik, otel, restoran ve ilan örneklerinin iletişim bağlantıları dokuz genişlikte doğrulandı. 390 ve 1440 piksel görüntülerinde dört bağlantı ayrı satırlarda okunuyor. WhatsApp’a mesaj gönderilmedi.

### Asistana hazır metin verme

Node 24 tam koşusu 508/508 geçti. Chromium, Firefox ve WebKit üzerinde tests/brief.py ve tests/providers.py geçti. Başlık, düğme, açıklama ve SEO başlığı geri alma, yineleme ve yeniden açma sonrasında kontrol edildi. Renk, logo ve bölüm listesi korundu. Benzetilmiş sağlayıcıyla tam çeviri verilince istek sayısı ve günlük pay değişmedi. Kısmi çeviride hazır başlık istek gövdesinde yoktu ve model yanıtı başlığın üzerine yazmadı.

### Tarif kutusunda klavye odağı

tests/brief.py Chromium, Firefox ve WebKit üzerinde geçti. 320 × 256 görünümde satır yüksekliği 1,5, harf aralığı 0,12 em, kelime aralığı 0,16 em ve paragraf alt boşluğu 2 em ile Tab sonrasında alanın en az yüzde 90’ı görünür kaldı. Pencerede yatay taşma yoktu. Çıkarılan AVIF paketinde aynı senaryo Chromium’da geçti. Bu sonuç fiziksel cihaz veya tam WCAG uygunluğu anlamına gelmez.

### Alan hatalarının duyurulması

Linux üzerinde Chromium, AT-SPI ve Orca ile yapılan ilk klavye denemesinde eksik WhatsApp numarasının açıklaması konuşma günlüğünde art arda iki kez yer aldı. Alan hatası canlı işlem bölgesinden ayrıldı. İki tekrarın her birinde telefon uyarısı bir kez kaydedildi. Önizlemeyi atlama ve arama başlığına ulaşma da günlüğe yansıdı. Ses çıkışı dinlenmedi. Bazı rol adları İngilizce kaldı. tests/brief.py ile Chromium, Firefox ve WebKit üzerinde eksik alanın erişilebilir açıklaması, işlem bölgesinin boş kalması ve yazmaya başlayınca hatanın kaldırılması doğrulandı.

### Çok dilli kapak

- Node 24 ile `node --test test.mjs tests/*.mjs` sonucunda 509 test geçti. Eski projede aynı çıktı, geçersiz kodların elenmesi, proje dönüşü, tek HTML ve statik site, sunuculu panel güncellemesi doğrulandı.
- Chromium, Firefox ve WebKit üzerinde `tests/providers.py` hazır Fransızca çeviriyi, kısmi model yanıtını, ek çağrı yapmadan Arapça metin uygulamayı, geri alma, yineleme, yeniden açma ve tek alanı Türkçeye döndürmeyi doğruladı. Sağlayıcı benzetildi.
- Chromium üzerinde Arapça başlık, İngilizce açıklama ve Fransızca düğme ile dokuz genişlikte yatay taşma oluşmadı. 390 ve 1440 piksel ekran görüntüleri incelendi. Bu örnekte axe-core panelde ve sitede ihlal bildirmedi.
- `tests/brand_atspi.py` yalıtılmış Linux masaüstünde Fransızca başlık, Arapça açıklama ve İngilizce bağlantının dilini ve yazı yönünü doğruladı. Bu test seslendirme kalitesini ölçmez.

### Ortak asistan

- `node --test tests/shared_assistant.mjs` iki test geçti. Bir kotaya sığan iki eşzamanlı isteğin yalnızca biri sağlayıcıya ulaştı. Anahtar şifreleme, çalışma alanı ayrımı, sabit sağlayıcı ve model, ayrı görsel kotası, ayar değişikliği, silme ve hata yanıtı denetlendi.
- `.venv/bin/python tests/accounts.py` Chromium’da geçti. İki ayrı oturumla anahtar kaydı, üyeden yetkisiz ayar isteği, yanlış köken, onaylı önizleme, uygulama ve silme doğrulandı. SQLite ekip yedeğinde ortak ayar bulunmadığı ve asıl kurulumda kaldığı kontrol edildi.
- Firefox ve WebKit’te aynı dosyanın ortak asistan senaryosu iki ayrı hesapla çalıştırıldı. 390 piksel genişliğindeki yönetici ekranı incelendi. Görsel kotası sıfırken görsel modeli gizleniyor.
- Sağlayıcı yanıtları yerel benzetimden geldi. Gerçek anahtar kullanılmadı, ödeme yapılmadı.
- Node 24 tam koşusu 511/511, üç motorda tests/providers.py ve tests/brief.py geçti. AVIF ZIP bütünlüğü doğrulandı. Hesaplı Docker derlemesinde ağın sertifika zinciri için KURULUM.md içindeki npm_ca yöntemi kullanıldı. Dış ağı kapalı kapsayıcıda ana sayfa 200, oturumsuz ortak asistan isteği 401 döndürdü.

## Ana sayfa ve tuvalde kart sırası

Chromium, Firefox ve WebKit üzerinde tests/home.py ve tests/card_order.py geçti. Dokuz ekran genişliği, şablon değişimi, dosya indirme, önizleme, proje açma, sürükleme, iptal, geri alma, yeniden yükleme ve bağımsız çıktı sınandı. Chromium üzerinde tests/photography.py, tests/catalog.py (Portföy & kişisel), tests/team_center.py, tests/accounts.py, tests/layers.py, tests/canvas.py, tests/recovery.py ve HTTP üzerinden tests/browser.py geçti. tests/catalog_layouts.py 648, tests/layouts.py 792 kontrolü geçti. Bulut tarayıcısı file:// gezinmesini engelledi. Fiziksel cihaz testi yapılmadı.

Ana sayfa ile üç fotoğraf ve üç portföy örneğinde Chromium ve axe-core ile 390 ve 1440 pikselde yapılan 14 WCAG etiketli taramada otomatik ihlal bildirilmedi. Bu sonuç tam uygunluk beyanı değildir. Taşınabilir sürüm denetiminde ZIP üreten betik içindeki stil bağlantısı dış kaynak olarak algılandı. Bağlantı diğer kaynak paketiyle aynı sırada oluşturulduktan sonra tests/delivery.mjs ve tests/site.mjs içindeki 148 test geçti.

Form Fotoğraf, Ece Bal ve Lale Su çıktıları 320 ile 1920 piksel arasında Firefox ve WebKit üzerinde 14 genişlikte kontrol edildi. Başlıkların sözcükleri bölünmedi ve kapak bağlantıları ilk bölüme gitti. Chromium üzerinde tests/home.py, tests/photography.py, tests/browser.py ve 648 katalog kontrolü geçti.

## Üretim motoru

- tests/generator.py Chromium, Firefox ve WebKit üzerinde geçti. Geçersiz görsel, yeniden seçim, kaldırma, renk eşleştirme, üçlü önizleme, kalıcılık ve sistem değiştirme sınandı.
- Chromium üzerinde tests/catalog_layouts.py 648, tests/layouts.py 792 genişlik kontrolünü geçti. tests/design_locks.py, tests/browser.py, tests/brief.py, tests/directions.py ve tests/legacy.py geçti.
- tests/site.mjs tüm sektörlerde farklı görsel önerilerini, kilitleri ve görsel sistem sürümü eksik olan belgeleri denetler.

## Boş sayfa ve bilgi girişi

- `tests/blank.py` yerel HTTP üzerinde Chromium, Firefox ve WebKit ile geçti. Firefox'ta HTML dosyasından doğrudan açılış da geçti. Yerel Chromium ilkesi dosya adresini engellediği için GitHub Actions'ta bu yol ayrıca çalıştırılıyor.
- 320 piksel form genişliği, geçersiz e-posta, ilk bileşeni bırakma, alt kenara ekleme, geri al ve yinele, üst ve alt bilgi, yeniden açılış, ikinci boş sayfa, şablon kişiselleştirme sınandı. Chromium gerçek fare olayları, diğer iki tarayıcı sentetik sürükleme olayları kullandı.
- Örnek bölümsüz proje JSON dönüşünden geçiyor. Eski biçimde kapağı eksik sayfa ve yeni biçimde iki kapağı olan sayfa reddediliyor. Statik pakette editör ipucu bulunmadığı ve menüsüz sunucu çıktısında sepet bağlantısının korunduğu doğrulandı. Bu kontrol sunuculu mağazada gerçek işlem yapmıyor.
- Chromium üzerinde `tests/browser.py`, `tests/home.py`, `tests/generator.py` ve `tests/layouts.py` geçti. 792 düzen kontrolünde hata görülmedi. Fiziksel dokunmatik cihaz denenmedi.
- Node.js 24 ile `node --test test.mjs tests/*.mjs` çalıştırıldı. 513 test geçti.

## Sektör motoru ve şablonlar

- Node.js 24 üzerinde `node --test test.mjs tests/*.mjs` ile 515 test geçti. Kısa CSS renklerinin parlaklığı, 24 başlangıcın farklı kapakları, kartlar, kısa sayfa tercihi, kullanıcı görseli önceliği, kayıt ve ZIP varlıkları için test eklendi.
- Yerel Chromium ile `tests/catalog_layouts.py` 648, `tests/layouts.py` 792 yerleşim kontrolünde sıfır hata verdi. `tests/browser.py`, `tests/home.py`, `tests/catalog.py`, `tests/blank.py`, `tests/brief.py` ve `tests/generator.py` geliştirme sırasında geçti.
- 24 çok sayfalı sihirbaz örneği ve 72 katalog ana sayfası Chromium'da 1440 ve 390 pikselde kaydedildi. Sihirbaz ana sayfalarında 320, 360, 390, 430, 768, 1024, 1280, 1440 ve 1920 pikselde yatay taşma görülmedi.
- 96 örneğin masaüstü kapak düğmelerinde hesaplanmış yazı ve zemin renklerinin en düşük kontrast oranı 5,64:1 oldu. Bu ölçüm sayfanın diğer öğeleri, etkileşim durumları ve görsel üstü metinler için uygunluk beyanı değildir. Fiziksel cihaz denenmedi.

## Sektör kapakları ve mobil gezinme

- Node.js 24 ile `node --test test.mjs tests/*.mjs` çalıştırıldı. 516 test geçti. Yeni denetim 24 sihirbaz başlangıcını ve 72 hazır tasarımı karşılaştırıyor. Kapak kaynağı tekrarını ve görsellerde eksik alternatif metni denetliyor. Görsel benzerliği ölçmüyor.
- Chromium ile `tests/generator.py` ve `tests/blank.py` geçti. Ayrı örnek ZIP içindeki 96 ana sayfa açıldı. Görseller çözüldü, sihirbaz sayfalarının ana eylem bağlantıları kontrol edildi.
- Chromium ile `tests/browser.py` ve `tests/layouts.py` geçti (792 yerleşim). Pist şablonunda gün adı bölünmesi görüldüğü için sütun esnetildi. Gün adlarını da denetleyen `tests/catalog_layouts.py` 72 tasarımda dokuz genişliği kontrol etti (648 kontrol, sıfır hata). Son düzeltmeyle `node --test tests/site.mjs` içindeki 115 test ve 96 bağımsız örnek yeniden geçti.

## Ziyaretçi görünümü

Node.js 24 ile `node --test test.mjs tests/*.mjs` çalıştırıldı, 517 test geçti. Tema betiği için boyut sınırı cihaz ve depolama desteğiyle 500 bayttan 2 KiB'a çıkarıldı. İlgisiz modüllerin eklenmediği ayrıca denetlendi. Chromium'da `tests/navigation.py` ve `tests/motion.py` geçti. ZIP çıktısında özel çubuk rengi, yazı kontrastı, cihaz değişikliği, klavye ve yenileme sonrası seçim doğrulandı. Kuzey, Sahan, Avlu ve Pist iki görünümde 320, 390 ve 1440 pikselde açıldı. Tüm özel renk kombinasyonları denenmedi.

## Logo sunumu ve kişisel tema renkleri

- Node.js 24 ile `node --test test.mjs tests/*.mjs` çalıştırıldı. 518 test geçti.
- Chromium, Firefox ve WebKit ile `tests/motion.py` geçti. Kapak üstündeki koyu şeritten renk seçimi, logo bağlantısının erişilebilir adı, kartın özel renkleri, gündüz/gece zemini, yeniden açma ve ZIP içinden klavye ile geçiş denetlendi. Ekran okuyucu ile elle test yapılmadı.
- Chromium üzerinde `tests/brand.py`, `tests/navigation.py`, `tests/browser.py` ve `tests/layouts.py` geçti. 792 yerleşim kontrolünde hata görülmedi. Avlu örneği iki görünümde 320–1920 piksel arasında dokuz genişlikte kontrol edildi.

## Sektör sayfaları, mobil kurulum ve sunucu ölçümü

- Chromium'da `tests/page_design.py` ile 390 pikselde hızlı kurulum, ayraç için tuş ve işaretçi hareketi, yeniden açma, ZIP'te farklı sayfaların çubuk ve gece renkleri ve bağlantılı gezinme geçti. İlk yerel denemede seçim alanını bulan test düzeltildi. Bu test otomatik iş akışına eklendi.
- Chromium ile `tests/browser.py`, `tests/blank.py`, `tests/generator.py`, `tests/studio_widths.py`, `tests/catalog_layouts.py` (648 kontrol), `tests/layouts.py` (792 kontrol) geçti. Ayrıca bağımsız pakette 24 sektörün üçer sayfası dokuz genişlikte açıldı. 648 kontrol içinde yatay taşma, satır arasında bölünen başlık sözcüğü veya bozuk sayfa içi hedef görülmedi.
- `python3 tests/site_performance.py` ile Chromium ve yerel Node.js 24 süreçlerinde üç ayrı sunuculu paket test edildi. Her cihaz ve sektör için üç temiz tarayıcı bağlamı kullanıldı. Medyan değerler aşağıda. İlk sayfadaki tema değişikliği ve ikinci sayfaya geçiş de doğrulandı.

| Örnek | Genişlik | İlk bayt (ms) | İlk içerik boyaması (ms) | Yükleme (ms) | Aktarılan bayt |
|---|---:|---:|---:|---:|---:|
| Mağaza | 390 | 6,9 | 284 | 342,4 | 215033 |
| Mağaza | 1440 | 2,6 | 392 | 433,2 | 215033 |
| Konaklama | 390 | 10,3 | 380 | 415,6 | 285840 |
| Konaklama | 1440 | 4,5 | 752 | 608,9 | 550640 |
| Mimarlık | 390 | 7,3 | 296 | 347,2 | 301228 |
| Mimarlık | 1440 | 3,1 | 316 | 311,9 | 516290 |

İlk ölçümde mobil konaklama sayfası 550570 bayt, mimarlık sayfası 536166 bayt aktardı. Küçük kapak seçimiyle sırasıyla yaklaşık %48 ve %44 azalma ölçüldü. Aktarım miktarı ilk görünümde kaynak zamanlama kayıtlarına giren dosyaları kapsıyor. Sonradan yüklenen görseller bu sayıyı değiştirebilir. Sistem yükü süreleri etkiler. Yerel HTTP sonuçlarını genel ağ, Lighthouse, eşzamanlı yük testi veya gerçek katılımcı çalışması olarak yorumlamayın.

Node.js 24 ile `node --test test.mjs tests/*.mjs` sonucunda 520 test geçti. İlk turda mobil ayraç için sınama ortamının eksik üst öğesi tamamlandı. Eşzamanlı tarayıcı testleri sırasında süre sınırına takılan ekip senaryosu tam paket yeniden çalıştırılınca geçti.

## Mobil bağlantı benzetimi

`python tests/site_performance.py --mobile` ile 24 sektörün her biri yeni bir Chromium oturumunda 390 piksel genişlikte bir kez açıldı. Node.js sunucuları yerelde çalıştı. CDP ağ ayarları 4 Mbit/sn indirme, 1 Mbit/sn yükleme ve 100 ms gecikme olarak seçildi. İşlemci sınırlandırılmadı.

Sektörler arasında ortanca ilk içerik süresi 350 ms, yükleme olayı 756 ms ve aktarılan veri 190922 bayt oldu. En geç ilk içerik eğitimde 708 ms, en büyük aktarım restoran ve kafede 338594 bayttı. Tek örnekli tarama saha verisi veya hız sıralaması için yeterli değildir. Tema düğmesinin durumu değişti ve iç sayfanın betikleri yüklendiğinde 24 tercihin tamamı korundu. Varsayılan 18 açılış da geçti.

Ayrı bir dağıtım kontrolünde dışa aktarılan 96 örnek 320, 390 ve 1440 pikselde iki temada açıldı. 576 görünümde yatay taşma, HTTP hata yanıtı veya yakalanmamış sayfa hatası kaydedilmedi.

## Yüksek çözünürlüklü kapaklar ve gzip

`python tests/site_performance.py --mobile` ile önceki 24 sektör ölçümü aynı ağ ayarlarında tekrarlandı. İlk görünümde aktarılan verinin ortancası 190922 bayttan 145845 bayta indi. 23 örnekte azalma gözlendi. Tek tur olduğu için süreleri veya sonradan yüklenen resimleri doğrudan karşılaştırmak güvenilir değildir.

| Örnek | Önce (bayt) | Sonra (bayt) |
|---|---:|---:|
| Restoran | 338594 | 294815 |
| Kurumsal | 177803 | 139847 |
| Emlak | 212292 | 175837 |
| Fotoğrafçılık | 228690 | 243716 |

Ara denemede kurumsal kart büyük salon fotoğrafını indirdi ve sayfa 345866 bayt aktardı. Küçük kopyayı kartlara ekledikten sonra 139847 bayt ölçüldü. Fotoğrafçılıkta üç düzen 390 ve 1440 pikselde incelendi. Portrede yüzü örten başlığın ayrılması tercih edildi. İlk açılıştaki 15026 bayt artışın kesin nedeni ölçülmedi.

Node paketinde 522 test geçti. Son portre seçimiyle `node --test tests/site.mjs` içinde 120 test geçti. Chromium ile `tests/browser.py` geçti ve `tests/sector_pages.py` 648 kontrolde hata bulmadı. Restoran, emlak ve fotoğrafçılık ekranları 390 ve 1440 pikselde incelendi. Gzip kabulü, reddi, içerik eşitliği ve özel mobil görsel önceliği otomatik testlere eklendi.

## Yelkenli kartının ağ denetimi

Önceki bölümdeki artış için 2d345d5 ve 11c02c8 kaynaklarından iki sunucu paketi üretildi. 390 pikselde Chromium kaynak kayıtlarında ikinci sürümün ilk ölçüm aralığına 60584 baytlık yelkenli isteği de girdi. Portre aktarımı 18792 bayttan 18358 bayta düştü.

Yeni yelkenli kartında 768 × 512 görselin aktarımı başlıklarla birlikte 30372 bayt. Fotoğrafçılık sayfası iki ayrı kontrolde 213509 bayt aktardı. Son `python tests/site_performance.py --mobile` turunda 24 sektörün tümünde 2d345d5 ölçümünden düşük aktarım görüldü. Toplam 4636882 bayttan 3544433 bayta, ortanca 190922 bayttan 145845 bayta indi. Bu fark ilk açılıştaki veri miktarıdır. Süre, sayfanın tüm görselleri veya gerçek kullanıcı performansı hakkında genelleme yapmaz.

`node --test test.mjs tests/*.mjs` ile 522 test geçti. tests/site.mjs telefon kaynağının paket içindeki yelkenli dosyasına karşılık geldiğini denetliyor.

## Kapakların görüntüleme ölçeği

1440 × 900 Chromium görünümünde modern başlangıç sayfalarında kapak alanının genişliğini ve yüksekliğini fotoğrafın karşılık gelen boyutuna böldük. Büyük oran, alanı doldurmak için gereken ölçek. 1'in üzerinde kaynak büyütülür.

| Sektör | Önce | Sonra | 390 px ilk aktarım farkı |
|---|---:|---:|---:|
| İnşaat | 2,60 | 0,84 | −25530 bayt |
| Sanat ve sergi | 2,54 | 0,83 | −11633 bayt |
| Kreatif ajans | 2,54 | 0,83 | −10958 bayt |
| Bilim ve kulüp | 2,17 | 0,67 | +1401 bayt |

`python tests/site_performance.py --mobile` ile önceki tur karşılaştırıldı. Bu dört örnekte toplam 46720 bayt azalma ölçüldü. Değişmeyen mağazanın da ilk yükleme kaydı farklı çıktığından 24 örneğin toplam farkı yeni kapaklara atfedilmedi. Taşınabilir HTML 8367380 bayttan 8858925 bayta çıktı.

- Node.js 24 ile `node --test test.mjs tests/*.mjs` 522 test geçti.
- Chromium ile `FORMA_CAPTURE=1 python tests/sector_pages.py` 648 kontrol ve `python tests/browser.py` düzenleme, yedek dönüşü, kontrol ve dışa aktarma geçti. Dört yeni kapak 390 ve 1440 pikselde incelendi.
- `python tests/page_design.py` Chromium ve Firefox ile geçti. Chromium CDP ile dokunma hareketi de denetlendi. Firefox dokunma benzetimi açıkken fare olayları ulaşmadığından bu motorda dar görünümde fare kullanıldı. WebKit testi sistemdeki Playwright 1.62 ve yerel GLES kitaplığıyla geçti. Fiziksel telefon kullanılmadı.

## Hayalimi anlatarak oluştur

Önceki sürümde tarayıcıdan yazılan otel, mimarlık ve kupa satış tarifleri fotoğrafçı portföyü üretti. Kahve dükkânı tarifinde ocakbaşı, diş kliniği tarifinde sektör sorusu çıktı. Aynı otel için seçenek değiştirince işletmenin ili ve türü değişiyordu.

- `node --test test.mjs tests/*.mjs` Node.js 24 ile 525 başarılı. 24 sektör adı ve her biri için üç başlangıçta aynı başlık, açıklama ve bölüm içeriği denetlendi.
- `FORMA_CAPTURE=1 python tests/brief_sites.py` ile Chromium'da gerçek diyalog üzerinden sekiz tarif, 24 tasarım ve 72 genişlik kontrolü geçti. Sırasıyla otel, seramik, mimarlık, kafe, diş kliniği, takı, yazılımcı ve giyim denendi. Seçilen sektörün öneriyi geçersiz kılması, etiketli marka ve şehir ayrıca sınandı.
- `python tests/brief.py` ve `python tests/providers.py` Chromium ile geçti. Uzak sağlayıcı çağrıları benzetildi. Gerçek anahtar veya ücretli istek kullanılmadı.
- Konaklama ve mimarlığın üçer tasarımında 390 ve 1440 pikselde tipografi ve kırpmalar incelendi. Otelde kapak avluyu, mimarlıkta ana yapı ve gün ışığını gösteriyor. Üç seçenek aynı işletme bilgilerini kullanıyor.
- `python tests/sector_pages.py` 648 kontrol geçti. 1440 × 900 başlangıçlarında portföy, dergi ve mağaza kapağının alanı doldurma ölçekleri 1,89, 1,90 ve 2,00 iken 0,74, 0,73 ve 0,74 oldu. HTML boyutu 8858925 bayttan 9668153 bayta çıktı.
- `python tests/site_performance.py --mobile` 24 örnekte tamamlandı. Portföy, dergi ve mağazada ilk görünüm aktarımı sırasıyla 185803, 127635 ve 164084 bayt. Gecikmeli yüklenen kaynaklar ve eşzamanlı testler nedeniyle bu süreler saha verisi sayılamaz.

### Sınırlı okuma yükü

`python tests/site_load.py` geçici Node.js sunucuları ve yerel SQLite ile çalıştı. Üç örnekte tek ve sekiz işçi için ayrı ayrı 64 gzip yanıtı alındı. 384 yanıtın tamamı açıldığında aynı sunucunun sıkıştırılmamış ana sayfasına eşitti.

| Site | 1 işçi p95 | 8 işçi p95 |
|---|---:|---:|
| Mağaza | 43,8 ms | 38,5 ms |
| Konaklama | 102,1 ms | 99,5 ms |
| Mimarlık | 68,5 ms | 138,8 ms |

Bu deney yerel HTTP okuma süresini ölçer. Sayfanın görsel yüklenmesini, mobil donanımı, veri yazmayı veya üretim kapasitesini ölçmez.

İndirme örneklerindeki 24 bağımsız HTML, Chromium ile yerel HTTP üzerinden ve Firefox ile dosyadan açıldı. 320, 390, 768 ve 1440 pikselde yatay taşma ve sayfa hatası görülmedi. Ortamdaki Chromium doğrudan dosya erişimini yönetici politikasıyla engelledi.

### Tariften işletme bilgileri

- `node --test tests/brief.mjs` ile 18 test geçti. Özel ürünler, ekip, menü, odalar, hizmetler, ücretler, hatalı girdiler, kaynak koruması, iletişim ve seçenekler denetlendi. Sunuculu paketin config.json dosyasında 125050 kuruş, 12 ve 0 stok değerleri okundu.
- `python tests/brief_details.py` Chromium'da yerel HTTP ile, Firefox ve WebKit'te `FORMA_TEST_FILES=1` ile geçti. WebKit için sistem Python kurulumu ve yerel paylaşımlı kütüphaneler kullanıldı. Belirsiz fiyat uyarısı, üç önizleme, kayıt, yeniden açma, fiyat güncelleme, geri alma, yineleme ve ZIP'ten 390 ve 1440 pikselde açma doğrulandı.
- Chromium'da `python tests/brief.py`, `python tests/brief_sites.py` ve `python tests/providers.py` geçti. Ekran görüntüleri için `FORMA_CAPTURE=1 python tests/brief_details.py` kullanılabilir. Bu denemede ücretli sağlayıcıya bağlanılmadı, sipariş veya ödeme yapılmadı.
- `node --test test.mjs tests/*.mjs` ile 530 test geçti. AVIF paketinin ZIP bütünlük testi geçti.

### Bağlı ana sayfa ve tek paragraftan oluşturma

- Node.js 24 ile `node --test test.mjs tests/*.mjs` 533/533 geçti. Takvim ve fiyatların aynı ZIP ana sayfasına yansıması, hedef zorunluluğu ve Türkçe cümle ayrımı denetlendi.
- Chromium ile `tests/linked_home.py`, `tests/brief_details.py`, `tests/generator.py`, `tests/brief.py` ve `tests/brief_sites.py` geçti. Yeniden açma, bağlı bölüm koruması, ikinci bölüme yazma ve geri alma denetlendi.
- `node avif/build.mjs && python3 avif/package.py && python3 -m zipfile -t indir/FormaStudio-AVIF.zip` geçti.

### İstek üzerine şablon önizlemeleri

Chromium'da 900 piksel yükseklikte yeni profille sihirbaz açıldı. Yarım saniye sonra galeri içindeki dolu img.src sayısı ve adreslerin toplam karakter sayısı ölçüldü.

| Genişlik | Önce | Sonra | Önceki karakter sayısı | Sonraki karakter sayısı |
|---|---:|---:|---:|---:|
| 390 | 75 | 5 | 3.231.581 | 530.439 |
| 1440 | 75 | 9 | 3.231.581 | 834.171 |

Bu sayılar bellek veya ağ aktarımı ölçümü değildir. Çevrimdışı HTML bütün fotoğrafları içinde tutar. Galeri için küçük kopyalar kullanılır. IntersectionObserver olmayan tarayıcılarda tüm önizlemeler hazırlanır.

- Chromium, Firefox ve WebKit ile tests/starters.py ve tests/linked_home.py geçti. Son karta kaydırma, resim çözme, arama, filtre ve tam projeye geçiş sınandı.
- Chromium ile tests/media_volume.py iki profilde 14.451.499 baytlık yedeği, 32 JPEG'i, adı verilen eski sürümü ve geri alma öncesindeki görseli doğruladı. tests/quota.py, tests/touch_recovery.py ve tests/accessibility.py geçti. Ekranlar benzetimdir.
- tests/home.py için bağlantı ve başlatma ayrı kontrol ediliyor. GitHub WebKit önceki beş saniye içinde içeriği göremedi. Chromium ve WebKit yerelde yeni denetimle geçti. Bekleme süresi sınırı, açılış süresi hedefi değildir.

### Varyant bağlantısı ve sepet

- `node --test test.mjs tests/*.mjs` ile 533 test geçti. IntersectionObserver bulunmayan ortamda galeri görselleri doğrudan hazırlanıyor. Önceki sürümde Node test uyarlayıcısındaki olay dinleyicisi hatası bu yolla giderildi.
- `python tests/variants.py` Chromium, Firefox ve WebKit'te geçti. Tek HTML, statik ZIP ve kaynak paketini HTTP ile açma, bağlantı, panoya izin verilmediğinde elle kopyalama, benzetilmiş başarılı kopyalama ve sunuculu sitede ikinci varyantı açma sınandı. Sorgu parametreleri kopyalanmadı. Hızlı görünümde sepete ekleme, yerel sipariş, bağımsız stok ve tükenmiş düğme durumu doğrulandı. Gerçek tahsilat yapılmadı.
- Chromium ile `python tests/accounts.py` geçti. Teklif, bakım, plan ve teslim tarihi müşteri yanıtına, onaylı ZIP'e ve tasarımcı görünümüne girmedi. Tasarımcı görünümü kaydettikten sonra editörün yetkili kopyasında dört alan korundu. Bu doğrulama otomatik faturalama veya yenileme işlemi içermez.

### Sabit içerikle sektör karşılaştırması

- Chromium ile `python tests/brief_compositions.py` aynı marka, şehir ve sektör içi başlık, açıklama ve düğmeyle 24 × 3 tasarımı 1440 ve 390 pikselde açtı. 144 ekran görüntüsü alındı. Her iki genişlikte de sektör başına üç farklı yerleşim ölçüldü. Ölçüm başlık, görsel, açıklama ve üst çubuk alanlarını 10 piksellik aralıklarla karşılaştırır. Bu ölçüm öznel tasarım puanı vermez.
- Küçük görüntülerde kurumsal mobil tekrar ve bazı üst çubukların kenar boşlukları fark edilip düzeltildi. Değişiklikten sonra kapaklar yeniden incelendi.
- 534 Node testi geçti. Beş kapak için WebP kaynakları ve mobil ZIP kopyaları karşılaştırıldı. Standart HTML 9.690.298 bayttan 10.167.604 bayta çıktı. AVIF ZIP doğrulandı.
- WebKit katman testinde GitHub makinesi ilk sayfayı 6 saniyede yükleyemedi. İlk gezinmeye 30 saniye verildi. İşlem süresi sınırları korunarak yerel WebKit katman denetimi geçti.

### Kategori ve yayın yetkileri

Chromium ile `python tests/publishing.py` geçti. Kategori taslakta gizli kaldı, yayımlandığında liste, yazı ve BlogPosting verisine yansıdı. Önceki sürümde eski kategori açıldı. İçerik görevlisi yeni bir yazıya kategori verdi. Görevli yayımlayamadı, yetkili onayından sonra yazının yeni kategorisi ziyaretçiye gösterildi.

### Yerel model ve son teslim denetimi

- Chromium, Firefox ve WebKit için hesap, gizlilik, katman, medya kurtarma, taslak yayını ve 102 axe-core ölçümü [QA_MATRISI.md](QA_MATRISI.md) içinde. Tam WCAG denetimi yapılmadı.
- Chromium ile 127.0.0.1 üzerinde Qwen2.5-0.5B-Instruct Q4_K_M ve geçici node-llama-cpp bağlantısı kullanıldı. Kafe tarifi ilk denemede özür, son denemede talimat tekrarı üretti. Düzeltilmiş akış iki durumda da yerel başlığı gösterdi. Marka, menü fiyatı ve e-posta sunucuya giden örnek metinde yoktu.
- Gece gözlemi örneğinde uzatılan talimat başlığa karıştı. Kısa talimatla `FORMA_MODEL_PORT=<yerel_port> python tests/local_model.py` geçti. “Geceyi keşfet” ve gözlem etkinliğinin açıklaması önizlendi. İkinci önizleme aynı yanıtı kullandı. Bu iki örnek genel model başarısını ölçmez.
- `tests/brief.mjs` içinde özür, tekrar, sözcük ve Unicode sınırları, `tests/providers.py` içinde yerel seçeneğe dönüş, tekrar istek göndermeme ve mevcut sayfayı koruma sınanır.

### Mobil menü yükleme sırası

`tests/navigation.py` Chromium, Firefox ve WebKit ile geçti. İlk Chromium çalıştırması betiksiz sayfada iki öğenin aynı sınıfı taşıdığını gösterdi. Geçici denetimin sınıfı ayrıldı ve test tekrarlandı. Test betiği engeller, tarayıcı destekliyorsa menüyü klavyeyle açar, betiği sonradan çalıştırır ve odağı, bağlantıları ve ana içeriğin konumunu denetler. JavaScript kapalıyken bağlantıların erişilebilirliği ayrıca sınandı. `node --test test.mjs tests/*.mjs` ile 535 test geçti. AVIF arşivi bütünlük denetimini geçti.

Chromium 412 × 823 piksel, yerel Node sunucusu, yazı tipleri yüklendikten sonra. Sayılar betikten önce ve sonra ana içeriğin ekranın üst kenarına uzaklığını gösterir. Bu tek değişimin ölçümü tüm sayfanın CLS değeri değildir.

| Örnek | ea5978d (px) | Yeni paket (px) |
| --- | ---: | ---: |
| Emlak | 169 → 86 | 86 → 86 |
| Klinik | 168 → 85 | 85 → 85 |
| Otel | 136 → 89 | 89 → 89 |
| Restoran | 127 → 85 | 85 → 85 |

### e5fb81d · Üç tur mobil ölçüm

`tests/metrics.py --server` ile beş, `tests/metrics.py` ile altı örnek üçer kez ölçüldü. Lighthouse 13.9.1 ile yerel HTTP ve mobil benzetim kullanıldı. Önceki sürüm dahil [66 ölçüm](docs/mobil-performans.csv) performans, erişilebilirlik, iyi uygulamalar, SEO, CLS, TBT ve LCP değerlerini içerir. Önceki sürümde ilk tur başlarken WebKit de çalışıyordu. Puan değişiminin tamamı menü düzeltmesine bağlanamaz.

- Son 33 ölçümde erişilebilirlik, iyi uygulamalar ve SEO puanları 100. Elle WCAG denetimi ayrıca gereklidir.
- Her örneğin ortanca performansı 97–100 aralığında. Tekil puanlar 89–100. SaaS örneğinde son tur 89 ve toplam engelleme süresi 440 ms.
- Emlakta ortanca CLS 0,232 → 0,030, restoranda 0,183 → 0,000, Avlu sayfasında 0,181 → 0,000. Ölçümler canlı sunucu hızını temsil etmez.

GitHub Actions 53271692419 ilk çalışmasında WebKit için 221 MB Ubuntu paketi 9 dk 22 sn içinde indirildi. İş 12 dk sınırına ulaştığında testler tamamlanmamıştı. WebKit işinin toplam sınırı 25 dk oldu. Firefox sınırı 12 dk kaldı. Menü testi her iki tarayıcıda da çalışacak şekilde eklendi.

## Ticari hazırlık · İlk doğrulama

Başlangıçta 535 test geçti. `node --test test.mjs tests/*.mjs` sonrasında 540 test geçti. tests/rotation.mjs ve tests/commerce.mjs ile zamanlı ekip kopyası, saklama sınırı, yazılmış hedefi koruma, hatalı kaynak, anahtar iptali ve sipariş ile stok dönüşü sınandı. tests/shared_assistant.mjs ücretli bağlantı olmadan günlük USD hesabı, eski tablo geçişi, eşzamanlı iki istek ve gün değişimini sınadı.

Chromium ile tests/accounts.py, tests/variants.py ve tests/model_volume.py geçti. 2.304.948 bayt dokulu GLB, 390 ve 1440 pikselde WebGL 2 ile açıldı. 8 MiB tam sınırı ve bir bayt fazlası Node testinde sınandı. Fiziksel bellek tüketimi ölçülmedi. AVIF ZIP bütünlüğü doğrulandı.

### Arama, yasal bilgiler, lisanslar ve yerel yük

541 Node testi geçti. tests/site_search.py ve tests/variants.py Chromium, Firefox ve WebKit üzerinde geçti. Arama testi tek sayfa, ZIP dosyalarının HTTP sunumu, kaynak ve çalışan Node sitesini içerir. Gizli kart ve özel not dışa aktarılmadı. tests/commerce.mjs sayfa taslaklarının arama listesinden çıkarılmasını sınar. tests/navigation.py için ilk yükleme süresi WebKit işindeki 7 saniyelik zaman aşımı nedeniyle 30 saniyeye çıkarıldı.

`node tools/licenses.mjs --check` ile 26 kurulu paketin 18 farklı bildirim metni doğrulandı. `python tests/site_load.py` üç geçici Node sitesinde bir ve sekiz işçiyle toplam 384 sıkıştırılmış ana sayfa isteğini doğruladı. Sekiz işçide p95 değerleri sektör 7 için 58,2 ms, 8 için 25,4 ms ve 13 için 14,6 ms. Bu ölçüm internet, yazma trafiği ve üretim kapasitesini kapsamaz.
