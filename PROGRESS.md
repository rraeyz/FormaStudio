# Geliştirme günlüğü

## 1 · Geri yükleme ve tarayıcı testleri

- Başlangıç `e432e13`. Aktif yedek tarihinin değiştiğini doğrulayan test önce başarısız oldu. `fbe0865` ile olay düzeltildi.
- Tarayıcı araçları tests/runtime.py içinde. tests/browser.py geçici profili yayımlanan test dosyalarından ayırır. tests/layouts.py artık 11 genişlik kullanır. CI içinde doğrudan dosya senaryoları da korunur.
- Node 24 ile `node --test tests/editor.mjs` geçti. Playwright 1.52 ile `.venv/bin/python tests/browser.py` Chromium ve Firefox HTTP akışında geçti. Firefox sürükleme olayları sentetik. Chromium ve WebKit yerleşim taramalarında 792 kontrol geçti.
- Açık konu WebKit düzenleyici sürüklemesi. Korumalı önizlemede olay dinleyicilerini incele. Ardından proje merkezini geliştir.

## 2 · Yerel proje merkezi

- dashboard.js ile proje gezinmesi, kart ve liste, yeniden adlandırma, çoğaltma, arşiv ve yedekler ayrıldı. index.html ve studio.css güncellendi. model.js içinde ortak çalışma alanı doğrulaması kullanılıyor. editor.js kayıt ve açılışı yönetiyor.
- `node build.mjs` taşınabilir dosyayı üretti. `node --test test.mjs tests/*.mjs` 375 başarılı. tests/dashboard.py üç motorda geçti. Her motorda 792 düzen kontrolü geçti.
- WebKit sürükleme testi korumalı çerçevede başarısız. Olay dinleyicisi değişikliği çözmediği için geri alındı. Korumayı gevşetme.
- Sıradaki iş bozuk yerel veriden sağlam projeleri ayırıp özgün kayıt üzerine yazmadan kurtarma ve kota hatasında tekrar deneme.

## 3 · Kayıt güvenilirliği

- editor.js IndexedDB sürüm kontrolü, dashboard.js tekrar deneme ve özgün kayıt indirme, model.js sağlam proje kurtarma. Taşınabilir dosya tekrar üretildi.
- tests/workspace.mjs ile Node sayısı 378 oldu. tests/recovery.py ve tests/dashboard.py üç motorda geçti. Büyük medya yükü ve localStorage sekme çakışmaları açık.
- Sonraki adım yerel şablonlarda müşteriye özel alanları temizleyen bağımsız kopya ve şablon yönetimi. Ardından müşteri dizini, medya ve kimlik altyapısı.

## 4 · Şablon ve müşteri dizini

- model.js, dashboard.js, editor.js, studio.css ve taşınabilir sürüm güncellendi. Şablonlar bağımsız kopyalar. Müşteriler proje adlarındaki eşleşmelerden değil müşteri alanından türetilir.
- tests/dashboard.py üç motorda geçti. tests/workspace.mjs dahil 379 Node testi geçti. Firefox doğrudan dosya kontrolü bir önceki aşamada geçti.
- Sıradaki iş yerel medyanın seçimi, aynı görselin tekrarını engelleme, açıklamaları taşıma ve yedekten dönüş testi.

## 5 · Medya

- media.js, editor.js, dashboard.js, model.js, index.html, studio.css ve taşınabilir sürüme yerel kütüphane eklendi. tests/media.py üç motorda geçti. Güncel doğrulamalar TEST_REPORT.md içinde.
- Bir sonraki iş Docker imajında yalnız sahibine okunabilir kaynakların node kullanıcısı tarafından okunamamasını gidermek. Kök imajı ve üretilen sunuculu imajı ayrı doğrula.

## 6 · Docker doğrulaması

- Dockerfile ve service.js içinde kopyalanan kaynakların sahipliği düzeltildi. tests/delivery.mjs regresyon denetimi eklendi. `node build.mjs` ve `node --test test.mjs tests/*.mjs` geçti. Node 24 ile 380 başarılı test.
- Studio ve yeni üretilen örnek mağaza ayrı Compose projelerinde yerel HTTP üzerinden doğrulandı. Temizleme yalnız bu test projelerini kapsadı.
- Devam noktası P0 büyük medya yükü ve P1 etkinlik geçmişi. Önce geçici tarayıcı profilinde büyük çalışma alanını tam JSON olarak yedekle, yeni profilde geri yükleyip medya ve proje sayılarını doğrula. Gerçek kota sınırı, WebKit sürükleme sorunu, hesap sistemi ve P2–P5 çalışmaları açık. Tam liste MASTER_PLAN.md içinde.

## 7 · Büyük medya yedeği ve ekran görüntüleri

- tests/media_volume.py Chromium üzerinde geçti. 32 görsellik 13.598.332 bayt yedek iki profilde karşılaştırıldı. docs/projeler-1440.jpg ve docs/projeler-390.jpg güncel örnek projelerle çekildi, KILAVUZ.md içine bağlandı.
- Sıradaki iş P1 yerel etkinlik geçmişi. Proje oluşturma, adlandırma, arşivleme ve geri yükleme olayları için zaman ve işlem türü kaydet. İçerik ve özel müşteri notlarını geçmişe kopyalama. Yeniden açılış, JSON geçişi, eski yedekler ve çıktı gizliliği testlerini ekle. Ardından sunucu kimlik seçeneklerini değerlendir.
- WebKit tam editör sürüklemesi, gerçek kota sınırı ve fiziksel cihaz doğrulaması açık. P2–P5 tamamlanmadı.

## 8 · Etkinlik geçmişi

- model.js üst veri doğrulaması, editor.js işlem kaydı, dashboard.js ve studio.css filtreli liste, FormaStudio.html derlemesi tamamlandı. tests/workspace.mjs ve tests/dashboard.py genişletildi.
- Node 24 ile 381 test ve üç motorda proje merkezi testleri geçti.
- Sıradaki iş isteğe bağlı ekip hesapları. Node SQLite üzerinde Better Auth kayıt denemesi başarılı. Hesap oluşturmayı çalışma alanı üyeliğinden ayır ve anahtarlı erişimi koru.

## 9 · İsteğe bağlı Studio hesapları

- accounts altında Better Auth 1.7.32, SQLite geçişi ve ayrı hesap ekranı eklendi. team.mjs, team.js ve backup.js üyelik, yazma denetimi ve geri yüklemeyi kapsıyor. compose.accounts.yaml ek hedefi seçiyor.
- npm ci --prefix accounts --omit=dev --ignore-scripts ile kur. node build.mjs ve node --test test.mjs tests/*.mjs geçti. tests/accounts.py üç motorda geçti. Docker yerel denemesi için KURULUM.md içindeki npm_ca seçeneği kullanıldı.
- Sıradaki iş çalışma alanı yönetici rolü, arayüzden davet, rol değiştirme ve üyelik sonlandırma. Sonrasında hesap kurtarma ve işletme paneli. WebKit editör sürüklemesi halen açık.

## 10 · Ekip yönetimi

- accounts/server.mjs ve accounts/ui.js içinde çalışma alanına özel üye paneli, rol ve davet işlemleri. team.mjs, team.js, studio.css ve taşınabilir sürüm güncellendi.
- node --test test.mjs tests/*.mjs ile 381 test geçti. tests/accounts.py Chromium, Firefox ve WebKit üzerinde yönetici, editör, okuyucu akışlarını tamamladı.
- Sıradaki iş isteğe bağlı e-posta doğrulama ve parola kurtarma. Yerel geliştirmede gerçek alıcıya ileti gönderme. Ardından ikinci faktör ve müşteri sitesi yönetimi.

## Hesap kurtarma

- accounts/mail.mjs, server.mjs, ui.js, paket kilidi ve Compose yapılandırması güncellendi. tests/accounts.py üç motorda yerel doğrulama ve sıfırlama akışını geçti. Harici SMTP denenmedi.
- Sıradaki adım Better Auth ile isteğe bağlı iki faktörlü giriş ve kurtarma kodları.

## İki aşamalı giriş

accounts/server.mjs Better Auth eklentisini ve SQLite geçişlerini çalıştırıyor. accounts/ui.js ve tests/accounts.py güncellendi. Üç tarayıcı geçti. Çevrimdışı dosya etkilenmedi. Sırada bağımsız işletme panelinde modül görünürlüğü ve gerçek kayıt sayaçları var.

## İşletme paneli

service.js ve FormaStudio.html güncellendi. tests/commerce.mjs durum çakışması ve geçmişi, tests/business.py iki bağımsız çıktıyı doğruluyor. Node 381/381, Chromium editör ve 792 yerleşim denetimi, üç motor işletme paneli geçti. Komutlar ve görüntüler TEST_REPORT.md içinde.

Bir sonraki adım işletme panelindeki tüm listeyi alan isteği SQLite üzerinden arama, sıralama ve sayfalama ile değiştirmek. CLI list çıktısı ve genel sayaçlar korunmalı. Sonrasında müşteri hesaplarını Studio üyeliklerinden ayrı tutarak kurmak gerekiyor.

## İşletme panelinde sayfalama

service.js, FormaStudio.html, tests/business.py ve docs/isletme görüntüleri güncellendi. node build.mjs, 381 Node testi ve üç tarayıcıda işletme paneli geçti. Talep listesi ve geçmişi sayfalıdır. Stok listesi henüz sayfalanmıyor.

Sıradaki P1 adımı sunuculu site dışa aktarımında isteğe bağlı müşteri hesabı modülünü başlatmak. İlk test, geçici bir mağazada iki müşteri oluşturup yalnızca giriş sırasında kendi hesaplarına bağlanmış siparişlerini görebildiklerini doğrulamalı. Eski misafir siparişlerini yalnızca eşleşen e-posta ile otomatik bağlama. Ortak işletme anahtarının yerine kişi bazlı yetki, P2–P5 ve tam WebKit editör testi açık.

## Müşteri hesapları

model.js, editor.js, service.js, backup.js ve FormaStudio.html güncellendi. tests/store_fixture.py bağımsız paket sağlar. tests/customers.py üç motorda, Node 382 testte başarılı. Ayrıntılar TEST_REPORT.md içinde. Sonraki adım kayıtlı teslimat adreslerini hesaba bağlamak ve sipariş formunda seçim sunmak.

## Adres defteri

service.js, FormaStudio.html, tests/customers.py ve docs/musteri-mobil.png güncellendi. Adresler müşteri kimliği ve sürümle denetlenir. Sipariş sırasında teslimat kopyası saklanır. Üç tarayıcı geçti. Sırada kalıcı ürün kodu üzerinden mağaza favorileri var.

## Favoriler

service.js ve FormaStudio.html içinde müşteri kimliği ile ürün kodunu eşleyen favoriler eklendi. tests/commerce.mjs ve tests/customers.py genişletildi. 383 Node testi ve üç tarayıcı başarılı. Sonraki adım hesaplı mağazada isteğe bağlı yerel e-posta kutusu ve parola kurtarma. Studio hesaplarıyla ortak teslimat kodu kullanılabilir. Mağaza veritabanını ve gizli anahtarı ayrı tut.

## Mağaza hesap iletileri

mail.js teslimat kodu Studio ve mağaza arasında ortak. accounts/server.mjs, Dockerfile, .dockerignore, index.html, service.js, FormaStudio.html ve test kaynakları güncellendi. 383 Node testi geçti. Üç motorda müşteri doğrulama ve parola yenileme ile oturum kapanması geçti. SMTP dışarıya gönderilmedi. İki Compose imajı da çalıştı. Sıradaki adım sürekli entegrasyonda müşteri testlerinin çalıştırılması ve P2 bölüm ağacı için kalıcı kimliklerin incelenmesi.

## Sürekli entegrasyon

.github/workflows/test.yml bağımsız işletme ve müşteri mağazası testlerini npm ci sonrasında çalıştıracak şekilde genişletildi. Yerelde Chromium tests/browser.py ile tests/layouts.py geçti (792 kontrol). GitHub Actions sonucu ayrıca doğrulanmalı.

## P2 · Katmanlar

model.js, layers.js, editor.js, engine.js, index.html, studio.css ve FormaStudio.html güncellendi. tests/workspace.mjs ve tests/layers.py genişletildi. 384 Node testi, üç motor ve Firefox dosya testi geçti. WebKit önizlemesinde doğrudan seçim çalışmıyor. Sırada seçili öğelerin aynı türden bölümler arasında güvenli kopyalanması ve taşınması var. Mağaza kopyalarının SKU ve stoklarını çoğaltma.

## P2 · Katman panosu

layers.js, model.js, editor.js, studio.css, FormaStudio.html ve katman testleri güncellendi. Node 385/385 ve üç tarayıcı geçti. Sırada seçilen öğelere tablet ve telefon için bağımsız biçim ayarlarının uygulanması ve dışa aktarılan sayfada ölçülmesi var.

## P2 · Kart biçimlendirme

model.js, layers.js, engine.js, studio.css, FormaStudio.html ve testler güncellendi. tests/inspector.py sürekli entegrasyona eklendi. 387 Node testi ve üç tarayıcı geçti. Ölçüm yalnız açıkça tanımlanan renk çiftleri içindir. Sırada içerik bölümlerinde seçili öğeleri iç içe Grid ve Flexbox gruplarında düzenleme, geri alma ve çıktı ölçümü var.

## P2 · İç içe gruplar ve seçim

model.js, editor.js, engine.js, layers.js, studio.css ve FormaStudio.html güncellendi. tests/workspace.mjs, tests/groups.py ve tests/marquee.py ile sürekli entegrasyon genişletildi. node build.mjs ve node --test test.mjs tests/*.mjs çalıştırıldı. 389 test geçti. Tarayıcı komutları ve WebKit sınırlaması TEST_REPORT.md içinde. Sırada serbest ızgarada seçili kartların hizalanması, eşit aralık ve çıktı kontrolü var.

## P2 · Serbest ızgara
model.js, layers.js, editor.js, studio.css ve FormaStudio.html güncellendi. Mevcut span ve offset alanları korundu. node --test test.mjs tests/*.mjs ve üç motorda tests/grid.py geçti. Yatay dağıtım ardışık ve grup dışı kartları kapsar. Sırada P1 ekip hesabı devre dışı bırakma, erişim denetimi ve geri açma var.

## P1 · Alan üyeliği
team.mjs, accounts/server.mjs, accounts/ui.js, tests/team.mjs, tests/accounts.py ve KURULUM.md güncellendi. node --test test.mjs tests/*.mjs ve üç motorda tests/accounts.py geçti. Bu işlem tek çalışma alanıyla sınırlı. Sırada sınırlı müşteri rolü için sunucuda görünür proje içeriğini ayırma var.

## P1 · Müşteri rolü
team.js, team.mjs, accounts/server.mjs, accounts/ui.js, FormaStudio.html ve tests/accounts.py güncellendi. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/accounts.py geçti. Bir üyeliğe tek proje sürümü bağlı. Sonraki adım seçili sürüme müşteri onayı ve düzeltme isteği eklemek.

## P4 · Müşteri kararı
team.js, team.mjs, accounts/server.mjs, accounts/ui.js, studio.css, FormaStudio.html ve tests/accounts.py değişti. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/accounts.py geçti. Üyelik silindiğinde kararlar da kaldırılır. Sonraki adım P2 kart denetçisinde tipografi, gölge ve saydamlık seçeneklerini genişletmek.

## P2 · Kart efektleri
model.js, engine.js, layers.js, FormaStudio.html, tests/inspector.py ve tests/site.mjs güncellendi. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/inspector.py geçti. Opaklık sonrası gerçek kontrast ölçülmüyor. Sırada kart bazında özel ekran aralıklarını doğrulama ve çıktı desteği var.

## P2 · Özel ekran sınırları
model.js, engine.js, layers.js, studio.css, FormaStudio.html, tests/inspector.py ve tests/site.mjs güncellendi. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/inspector.py geçti. Sayfa ve bölüm yerleşimi önceki sınırları korur. Sırada kart biçimlerini tekrar kullanılabilir varyant olarak kaydetme var.

## P2 · Kayıtlı biçimler
model.js, layers.js, team.mjs, FormaStudio.html, tests/site.mjs ve tests/inspector.py güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs başarılı. Tarayıcı sonuçları TEST_REPORT.md içinde. Biçimler bağımsız kopya olarak uygulanır. Sonraki adım P2 serbest ızgarada komşu kart kenarlarını gösteren hizalama ve yakalama desteği. Ardından P3 sektör kompozisyonlarına geç.

## P2 · Kenar yakalama
model.js, editor.js, studio.css, FormaStudio.html, tests/workspace.mjs, tests/snap.py ve CI güncellendi. node --test test.mjs tests/*.mjs ve üç motorda tests/snap.py geçti. Bu davranış bölüm panelindeki konum çubuğuyla sınırlı. Sırada P3 fotoğrafçılık için üç ayrı sayfa yapısı ve bağımsız çıktı ölçümü var.

## P3 · Fotoğrafçılık
model.js, editor.js, engine.js, experience.js, studio.css, FormaStudio.html, tests/site.mjs, tests/photography.py ve CI değişti. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/photography.py geçti. Yerel örnek görseller yeniden kullanıldı. Sıradaki sektör konaklama. Oda seçkisi, konuk evi günlüğü ve etkinlik odaklı üç ayrı düzen kur. Gerçek müsaitlik sunucuda doğrulanana kadar rezervasyon sözü verme.

## P3 · Konaklama
model.js, editor.js, experience.js, engine.js, export.js, studio.css, FormaStudio.html, tests/site.mjs, tests/stays.py ve CI güncellendi. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/stays.py ile tests/photography.py geçti. Gerçek rezervasyon yok. Sonraki adım klinik sektöründe üç ayrı düzen kurup mevcut randevu hizmetiyle bağımsız sunucu çıktısını doğrulamak.

## P3 · Sağlık ve klinik
art.js, presets.js, model.js, editor.js, service.js, FormaStudio.html, tests/service.mjs, tests/clinics.py ve CI güncellendi. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/clinics.py geçti. Otomatik e-posta bildirimi yok. Sonraki adım yönetici panelinde randevu saatini güvenli biçimde değiştirmek ve değişiklik geçmişini göstermek.

## P4 · Randevu taşıma
service.js, FormaStudio.html, tests/clinics.py ve tests/service.mjs güncellendi. node build.mjs, node --test test.mjs tests/*.mjs ve üç motorda tests/clinics.py geçti. Bildirim elle yapılır. Sırada restoranlar için kişi sayısına göre kapasite ve üç başlangıç var.

### Restoranlar
model.js, editor.js ve studio.css içinde üç restoran başlangıcı ve arama, service.js içinde SQLite kişi kapasitesi tamamlandı. node build.mjs ve node --test test.mjs tests/*.mjs geçti (398). tests/service.mjs eşzamanlı talepleri kontrol ediyor. FORMA_DINING=1 python tests/clinics.py üç motorda geçti ve CI akışına eklendi. Masa ataması yok. Sırada altı sektör için üçer kompozisyon ve bağımsız HTML kontrolleri var.

### İlk on sektör
model.js içinde industryCatalog tanımları her seçimde verifyProject ile yeni proje oluşturur. editor.js galerisinde altı sektör daha var. art.js ve presets.js üç yerel çizim içeriyor. node build.mjs, node --test test.mjs tests/*.mjs (399), python tests/catalog.py (üç motor), Chromium tests/browser.py geçti. tests/site.mjs JSON dönüşünü, SKU ve stokları kontrol ediyor. Gerçek sipariş alınmadı. Sırada bileşen arama, filtre ve önizleme var.

### Bileşen kütüphanesi
editor.js ve studio.css içinde kategori, arama ve betiksiz önizleme eklendi. Katalog ilk açılışta yükleniyor. 36 örnek copyLayer üzerinden çoğaltılıyor, ürün stokları aktarılmıyor. node build.mjs ve node --test test.mjs tests/*.mjs (399) geçti. python tests/library.py üç tarayıcıda geçti, CI akışına eklendi. Sırada model.js içindeki bölüm yerleşimi kilidinden bağımsız renk, tipografi ve menü kilitlerini tasarım üretimi ve JSON dönüşünde sınamak var.

### Tasarım kilitleri
model.js içindeki designLocks yalnızca dört tanımlı tercihi kabul eder. Eski projelerde seçimler boştur. Kilitler düzenlenebilir dosyaya kaydedilir, sunucu hizmet ayarlarına eklenmez. editor.js ve studio.css içinde manuel değişikliğe izin veren kontroller var. node build.mjs, node --test test.mjs tests/*.mjs (400), python tests/design_locks.py (üç motor) ve Chromium tests/browser.py geçti. tests/site.mjs ve CI güncellendi. Otomatik tercihler düzene göre görünür. Sonraki adım, tek bölümde alternatif düzen üretimi için model.js variants işlevindeki yerleşim mantığını ayırmak, kilitli ve serbest ızgaralı bölümleri koruyarak diğer bölümlerin değişmediğini sınamak.

### Bölüm düzeni
model.js içinde sectionDirection görünür grupları tek öğe sayıyor. editor.js ve studio.css mevcut tasarımla karşılaştırma sunuyor. tests/site.mjs, tests/sections.py ve CI güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (401), python tests/sections.py üç motorda geçti. Kapak, iletişim, kilitli ve serbest bölümler kapsam dışı. Sonraki iş görsel kırpmada özgün kütüphane kaydını ve açıklamayı korumak.

### Görsel kırpma
media.js tarayıcı Canvas API ile çalışıyor. editor.js ve studio.css ortak kırpmayı proje alanlarına bağlıyor. Kütüphane kopyaları bağımsız. Projede özgün veri için geri alma geçmişi veya ayrı kütüphane kopyası gerekir. node build.mjs, node --test test.mjs tests/*.mjs (401), python tests/crop.py (üç motor), Chromium tests/media.py geçti. CI güncellendi. Sırada çalışma alanı üyeliği ile hesap genelinde devre dışı bırakma farkını incelemek var.

### Studio hesabının tamamını durdurma
team.mjs komutları, accounts/server.mjs içindeki SQLite geçişi ve Better Auth denetimi ile accounts/ui.js kullanıcı bildirimi eklendi. KURULUM.md işletmeci adımlarını açıklar. node --test test.mjs tests/*.mjs (401) ve Chromium python tests/accounts.py geçti. tests/accounts.py iki ekipte iki oturumu, sunucu yeniden başladıktan sonra engelin sürmesini ve yeniden giriş gerekliliğini kapsıyor. Hesap genelinde müdahale yalnız sunucu işletmecisine açık. Sıradaki adım, içerik yöneticisi için mevcut sürümle karşılaştırmalı alan izinlerini tanımlayıp sunucuya ve ekip paneline birlikte eklemek.

Son kontrolde enabled_account_members görünümü proje yazma, değerlendirme ve yönetici işlemlerinde hesap durumunu yeniden denetliyor. tests/accounts.py son sürümde Chromium, Firefox ve WebKit üzerinde geçti. node build.mjs taşınabilir dosyada fark oluşturmadı.

### İçerik yöneticisi
team.mjs ve content.mjs sunucuda metin kapsamını ve sürümü denetliyor. team.js ve studio.css düzenleme ve karşılaştırma ekranını, accounts sunucu ve arayüz dosyaları rol yönetimini içeriyor. Dockerfile ve .dockerignore güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (401), python tests/accounts.py üç motorda, Chromium tests/browser.py ve docker build --target studio --network=none . geçti. Kayıt ekip sürümü oluşturur, canlı siteye dağıtım yapmaz. Sırada üyeye özel metin taslağı ve çakışmada veri koruma var.

### Kişisel taslaklar
team.mjs üyelik ve proje bazında taslakları SQLite içinde tutuyor. team.js düzenleme ve karşılaştırma ekranında eski taslakları ayırıyor. node build.mjs, node --test test.mjs tests/*.mjs (401), python tests/accounts.py Chromium, Firefox ve WebKit üzerinde geçti. tests/team.mjs eşzamanlı kayıt, üye ayrımı ve sürüm çakışmasını sınadı. Çakışmada otomatik birleştirme yok. Sırada Yazılar bölümünden bağımsız blog sayfaları, yazar ve kategori bilgisi üretmek var.

### Blog sayfaları
editor.js, model.js, engine.js, export.js ve ekip metin ekranında tam yazı desteği eklendi. node build.mjs, node --test test.mjs tests/*.mjs (402), python tests/blog.py üç motorda geçti. tests/service.mjs sunucu paketindeki dosyayı karşılaştırdı. Blog testi CI kapsamına alındı. Canlı CMS veya zamanlanmış yayın henüz yok. Sırada 14 sektör için başlangıç tasarımları var.

### Sektör kataloğu
14 yeni grupta 42 tasarım model.js içinde. art.js ve presets.js yerel çizimleri, editor.js ve studio.css grup seçimi ile betiksiz önizlemeyi ekliyor. node build.mjs ve node --test test.mjs tests/*.mjs geçti (402). tests/catalog.py, tests/library.py, tests/starters.py ve CI güncellendi. Katalog örnekleri otomatik sektör işletim yazılımı içermez. Sonraki adım sipariş sahibine bağlı iade talebi ve işletme kararı.

### Tam sipariş iadesi
service.js ve tests/customers.py güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (402) geçti. python tests/customers.py üç motorda, tests/business.py ve tests/browser.py Chromium'da geçti. Gerçek para hareketi, otomatik stok artışı ve kısmi iade yok. Sırada panelde SKU bazında düşük stok sınırı ve filtreleri var.

### Stok uyarısı
service.js içindeki stock_alerts tablosu SKU başına sınırı saklıyor. node build.mjs ve node --test test.mjs tests/*.mjs (403) geçti. tests/commerce.mjs ve tests/customers.py güncellendi. python tests/customers.py üç motorda geçti. Panel yenilenince uyarı hesaplanır. E-posta gönderilmez. Sıradaki adım ürün kartında isteğe bağlı ayrıntıların dışa aktarımı.

### Ürün bilgileri
model.js, editor.js, engine.js ve experience.js güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (404) geçti. python tests/products.py üç motorda geçti ve CI kapsamına eklendi. Ayrı ürün adresi henüz yok. Sırada kapak yerleşimi ve alt bilgi tercihlerinin tasarım üretiminden bağımsız korunması var.

### Kapak ve alt bilgi
model.js, editor.js, engine.js, tests/site.mjs ve tests/design_locks.py güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (405) geçti. python tests/design_locks.py üç motorda, tests/browser.py ve tests/layouts.py Chromium üzerinde geçti. Kilitler şablon üretimindeki tercihleri korur. Sonraki adım site genelinde kart biçimleri ve bölüm boşluklarının telefon ve tablet sınırları.

### Site sınırları
model.js, layers.js, editor.js ve engine.js içinde siteBreaks alanı varsayılan kart ve bölüm aralıklarını yönetir. tests/editor.mjs DOM modeli, tests/site.mjs ve tests/inspector.py güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (406) ve python tests/inspector.py üç tarayıcıda geçti. Menü kapsam dışı. Sıradaki adım WebKit'te önizlemenin betik kısıtını koruyarak editör üzerinden seçim yapma.

### WebKit katman seçimi
layers.js önizlemede dinleyici çalışmıyorsa Katmanlar sekmesinde fare olaylarını editörden alır. editor.js ve studio.css sekme ve tam ekran sınırını uygular. node build.mjs ve node --test test.mjs tests/*.mjs (406) geçti. python tests/layers.py ve python tests/marquee.py üç motorda geçti. Sırada serbest ızgarada seçili kartı tuvalden hizalama ve genişletme var.

### Tuvalde serbest kart
layers.js, editor.js, tests/canvas.py ve CI güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (406) ve python tests/canvas.py üç motorda geçti. python tests/grid.py Chromium üzerinde geçti. İç içe ve çoklu kartlar için doğrudan taşıma yok. Sonraki adım bağımsız örnek çıktılarda Lighthouse ölçümü ve bulunan sorunların giderilmesi.

### Lighthouse
tests/metrics.py, KURULUM.md ve THIRD_PARTY_LICENSES.md güncellendi. LIGHTHOUSE ortam değişkeni ile python tests/metrics.py ve python tests/metrics.py dental courtyard saas çalıştırıldı. Altı örnekte performans 93–100, diğer üç kategoride 100. Sonuçlar yerel benzetimle sınırlı. Sırada tarayıcının desteklediği AVIF dosyalarını içe alarak çevrimdışı projelere uyumlu görsele dönüştürmek var.

### AVIF ve mobil kapak
editor.js ile media.js içe aktarmada ortak biçim listesi kullanıyor. Proje şeması aynı kaldı. node build.mjs, node --test test.mjs tests/*.mjs (406) ve tests/fixtures/teal.avif ile python tests/media.py üç motorda geçti. Çıktı WebP veya PNG. Sırada işletme panelinde tek anahtara bağımlılığı azaltmak için sunuculu site kurulumunu ve kullanıcı rollerini incelemek var.

### İşletme görevlileri
service.js ve backup.js görevli erişimleri için süreli anahtar ve geri yüklemede erişim temizliği içeriyor. node build.mjs, node --test test.mjs tests/*.mjs (407, tests/commerce.mjs dahil) ve üç motorda python tests/business.py ile python tests/customers.py geçti. Yetki modele göre sunucuda uygulanıyor. Kişi doğrulaması ve parola oturumu henüz yok. Sırada başarılı yönetim işlemlerinin aynı SQLite işleminde kaydedilip yalnızca site sahibine gösterilmesi var.

### Panel geçmişi
service.js, tests/commerce.mjs ve tests/business.py güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (408) geçti. python tests/business.py üç motorda, python tests/customers.py ve python tests/clinics.py Chromium'da geçti. Kayıtlar yönetim API'siyle sınırlı. Yalnızca site sahibi görebilir. Görevli kimliği anahtara dayanıyor. Sonraki adım sunuculu site kurulumunda yerel önkoşul kontrolü ve yönlendirmeli ilk yönetici oluşturmayı mevcut anahtar kurulumlarıyla uyumlu tasarlamak. Ardından içerik koleksiyonları, yayın takvimi ve ticaret modülleri açık.

### Yerel kurulum sihirbazı
service.js ve üretilen FormaStudio.html yeni yerel kurulum ile başlatıcıyı paketliyor. tests/setup.py ve .github/workflows/test.yml güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (408), FORMA_SETUP_CUSTOMERS=1 python tests/setup.py üç tarayıcıda geçti. Yerel kurulum, ücretli servis veya gerçek ödeme gerektirmiyor. İlk erişim anahtarla. Parolalı yönetici hesabı henüz yok.

Devam için main dalında git status -sb ve MASTER_PLAN.md kontrolüyle başla. İlk iş sunuculu site yöneticisi için isteğe bağlı, mağaza müşterisinden ayrı Better Auth oturumları tasarlamak. accounts/server.mjs, service.js ve backup.js içinde ayrı veritabanı ve çerez kapsamı, ilk sahibin yerel oluşturulması, eski anahtarlı kurulumlar, geri yüklemede oturum iptali ve yetki ayrımını birlikte test et. Sonraki kapsam içerik koleksiyonları, yayın takvimi, ticaret ve fiziksel cihaz incelemesi.

### Yerel site sahibi
service.js ve kurulum çıktısı, tests/owner.py ve CI güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (408) geçti. python tests/owner.py üç motorda, FORMA_OWNER_ONLY=1 python tests/owner.py ve eski kurulum ile iş paneli Chromium'da geçti. Tek sahip yerel sihirbazla oluşturulur. Parolayla giriş mevcut anahtar akışının yanında isteğe bağlıdır. Sırada site sahibine etkin oturumlarını listeleme ve ayrı ayrı sonlandırma eklemek var.

### Etkin oturumlar
service.js içinde Better Auth oturum listeleme ve kapatma panelle bağlandı. Oturum belirteçleri liste yanıtına eklenmiyor. node build.mjs, node --test test.mjs tests/*.mjs (408) ve python tests/owner.py üç motorda geçti. Sırada yerel yönetici için tek kullanımlık parola kurtarma var.

### Yerel parola yenileme
service.js içindeki yerel başlatıcı ve yönetim paneli Better Auth yenileme bağlantılarını kullanıyor. node build.mjs, node --test test.mjs tests/*.mjs (408), python tests/owner.py üç motorda geçti. Kurtarma komutu yerel kurulumla sınırlı. Sırada sunuculu site yazılarının panelden düzenlenmesi, taslak ve revizyonların yayımlanmış içerikten ayrılması var.

### Sunuculu yazılar
editor.js, engine.js, export.js ve service.js içine mevcut yazıları yönetme eklendi. node build.mjs ve node --test test.mjs tests/*.mjs (409) geçti. tests/service.mjs, tests/publishing.py ve CI genişletildi. python tests/publishing.py üç motorda, tests/blog.py ve tests/business.py Chromium'da geçti. Kılavuz ve ekran görüntüsü eklendi. Adresler Studio'dan geliyor. Sırada yalnızca taslak yazabilen içerik görevlisi ve sahibin yayımlaması var.

### İçerik görevlisi
service.js, tests/publishing.py, kılavuz ve panel görüntüsü güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (409), python tests/publishing.py üç motorda, python tests/business.py Chromium’da geçti. Görevli tüm yazıları görür. Sıradaki adım sahibin düzeltme notu göndermesi ve inceleme bekleyen taslakları bulması.

### Yazı incelemesi
service.js, tests/publishing.py, panel görüntüleri ve belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (409) ve python tests/publishing.py üç motorda geçti. Görevli taslağı, düzeltme isteği, güncelleme, yayın ve bağımsız yedekten dönüş sınandı. Ayrı kişi ataması yok. Sonraki adım Studio adresleriyle çakışmayan yeni yazıları panelden oluşturmak. Önce tests/publishing.py içinde gizli ilk taslak, liste kartı, site haritası ve sunucu yeniden başlatma senaryolarını ekle. Adres ve bölüm ilişkisini SQLite içinde sakla.

### Panelden yazı oluşturma
engine.js, service.js, tests/publishing.py ve belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (409) ve python tests/publishing.py üç motorda geçti. Tek sunucuda mevcut blog bölümüne yeni kayıt eklenir. Panelden kapak ekleme açık. Sıradaki iş yayın kaldırma ve yeniden yayımlama akışını liste, detay, zamanlama ve site haritasıyla birlikte sınamak.

### Yazıyı yayından kaldırma
engine.js, service.js, tests/publishing.py ve belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (409) ve python tests/publishing.py üç motorda geçti. Statik kopyalar etkilenmez. Sıradaki iş panelde oluşturulan yazıların bölüm bağlantısını Studio sırası değiştiğinde korumak ve paket yenileme testi eklemek. Sonrasında koleksiyonlar ve özel alanlara devam et.

### Bölüm bağlantısını koruma
service.js, tests/service.mjs, tests/publishing.py ve kurulum belgeleri güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (410) geçti. python tests/publishing.py üç motorda geçti. İlk yükseltmede özgün sırayı koru. Sonraki adım dinamik koleksiyonlar için model.js ve mevcut veri yapısını incelemek, özel alanlı kayıtları çevrimdışı kaydetme ve yedekten geri yükleme testleriyle başlamak. Kalıcı hedef tüm P0–P5 kapsamını içeriyor.

### Koleksiyon alanları
model.js, editor.js, engine.js, layers.js, studio.css, tests/service.mjs, tests/records.py ve CI güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (411) ve python tests/records.py Chromium, Firefox, WebKit geçti. İlk aşamada kayıtlar bölüm içinde. Sırada yayınlanan kartları başlık ve özel alan değerlerine göre arama ve süzme var.

### Kart arama ve filtreleri
model.js, editor.js, engine.js, experience.js, export.js, tests/records.py ve tests/service.mjs güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (412), python tests/records.py üç motorda, FORMA_BROWSER=firefox FORMA_TEST_FILES=1 python tests/records.py, Chromium blog ve Firefox publishing geçti. Arama yalnızca bölüm içi. Sonraki iş özel alanlı kayıtlar için detay sayfaları. model.js articleFiles ve export.js siteEntries adres çakışma kurallarını koruyarak önce yayınlanabilir kayıtların benzersiz adreslerini ve taslak gizliliğini sına. Ortak veri kaynakları henüz uygulanmadı.

### Kayıt sayfaları
model.js, engine.js, editor.js, export.js, service.js, tests/service.mjs, tests/record_pages.py, tests/publishing.py ve CI güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (413) ve iki Playwright akışı üç motorda geçti. Sunuculu kayıt sayfaları statik. Sırada bölüm içeriğini başka sayfada ortak kaynaktan göstermek ve bağı koparabilmek var.

### Bağlı koleksiyonlar
model.js, editor.js, engine.js, layers.js, tests/service.mjs, tests/shared_records.py ve CI güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (414), python tests/shared_records.py üç motorda, FORMA_BROWSER=firefox FORMA_TEST_FILES=1 ile iki yeni akış ve Chromium tests/browser.py geçti. Aynı projenin mağaza ve blog dışındaki kartları bağlanabilir. Sonraki adım P2 menü kırılımını site genelinde doğrulamak. engine.js, model.js ve editor.js içindeki menü yapısını incele, dar ekranda klavye ile açılıp kapanan gezinme, odak dönüşü, özel sınır ve paket testlerini ekle. Daha sonra P1 çoklu yönetici ve P4 sunucu koleksiyonları açık.

### Mobil menü
model.js, editor.js, engine.js, experience.js, tests/site.mjs, tests/navigation.py ve CI güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (415) ve python tests/navigation.py üç motorda geçti. WebKit önizlemesi yerleşik açılır panel kullanıyor. Sırada P1 çoklu yönetici hesapları için service.js ownerService ve tests/owner.py incelemesi var. Site sahibinin kurtarma akışı, oturum ayrımı ve eski kurulumlar korunmalı.

## P1 · Davetli site yöneticileri

service.js, FormaStudio.html, tests/administrators.py, .github/workflows/test.yml, docs/yonetici-hesaplari.png ve Türkçe rehberler güncellendi. Better Auth ile ayrı panel rolleri ve hesap günlüğü eklendi. node build.mjs ve node --test test.mjs tests/*.mjs başarılı (415). python tests/administrators.py, python tests/owner.py ve python tests/customers.py üç tarayıcıda geçti. Davet elle iletilir. İşletme yedeği yönetici hesaplarını taşımaz. Sonraki adım parolalı site için Node.js üretim yapılandırmasını pakette belgelemek ve yerel HTTPS yapılandırma denetimini sınamak.

## P5 · Parolalı panel kurulumu

service.js üzerinden sunuculu pakete denetle.mjs ve KURULUM.txt yönergeleri eklendi. FormaStudio.html yeniden üretildi. tests/owner.py genişletildi. KURULUM.md, KILAVUZ.md ve durum belgeleri güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (415) başarılı. python tests/owner.py üç motorda ve FORMA_OWNER_ONLY=1 ile Chromium'da geçti. Üretime dağıtım yapılmadı. Sonraki adım P1 için davetli hesaplara yayın yetkisi olmayan içerik rolü ekleyip oturum ve görevli anahtarlarının aynı yetki sınırlarına uyduğunu sınamak.

## P1 · Parolalı içerik görevlisi

service.js, FormaStudio.html, tests/administrators.py, tests/owner.py, docs/yonetici-hesaplari.png ve Türkçe belgeler güncellendi. Rolü ayrı bir hesap olarak saklayan geçiş ve bloga bağlı davet eklendi. node build.mjs, node --test test.mjs tests/*.mjs (415), python tests/administrators.py (üç motor), python tests/owner.py ve python tests/publishing.py (Chromium) geçti. İçerik hesabı tüm yazıları görebiliyor. Sonraki adım P1 için stok görevlisinin işletme kayıtlarına erişmeden kişisel parolayla stok yönetmesini sağlamak ve stoksuz pakette rolü kapatmak.

## P1 · Stok ve işletme hesapları

service.js, FormaStudio.html, tests/owner.py, tests/administrators.py, docs/yonetici-hesaplari.png ve Türkçe belgeler güncellendi. Parolalı roller paket hizmetlerine göre seçiliyor. node build.mjs ve node --test test.mjs tests/*.mjs (415) geçti. python tests/owner.py üç tarayıcıda ve python tests/administrators.py Chromium'da geçti. Hesabın rolü henüz yerinde değiştirilemiyor. Sonraki adım site sahibinin rol değiştirirken açık oturumları ve eski davetleri iptal edebilmesi, yeniden davet ve işlem geçmişi doğrulaması.

## P1 · Davetli rol değişimi

service.js, FormaStudio.html, tests/administrators.py, docs/yonetici-hesaplari.png ve Türkçe belgeler güncellendi. Rol değişimi eski oturumları kapatıyor ve yeni davet gerektiriyor. node build.mjs ve node --test test.mjs tests/*.mjs (415), python tests/administrators.py (üç motor) geçti. Tek tek yazılara erişim kapsamı henüz tanımlanmıyor. Sonraki adım içerik görevlisini seçili blog yazısıyla sınırlandırmak, yayın ve diğer yazıların sürümlerine erişimi sunucuda reddetmek.

## P1 · Tek yazı erişimi

service.js, FormaStudio.html, tests/administrators.py ve Türkçe rehberler güncellendi. Kişisel içerik hesabında tek yazı seçimi, sürüm ve inceleme kısıtları eklendi. node build.mjs, node --test test.mjs tests/*.mjs (415), python tests/administrators.py (üç motor), python tests/publishing.py (Chromium) geçti. Kapsam yazı adresine bağlıdır. Süreli anahtarlar tüm yazıları kapsar. Sonraki adım P2 kart denetçisinde mevcut özellikleri incelemek, eksik responsive özelliklerden birini proje doğrulaması, geri alma, yeniden açma ve bağımsız çıktılarla tamamlamak.

## P2 · Kart boyutları

model.js, layers.js, engine.js, FormaStudio.html, tests/inspector.py, tests/site.mjs, docs/bicim*.png ve Türkçe belgeler güncellendi. node build.mjs ve node --test test.mjs tests/*.mjs (416) başarılı. python tests/inspector.py üç motorda geçti. Boyutlar yerleşim hücresine göre hesaplanıyor. Sonraki adım kart denetçisinin alanları değişirken projeye yazmadan canlı önizleme ve değişikliği iptal etme.

## P2 · Canlı kart biçimi

editor.js, layers.js, engine.js, FormaStudio.html, tests/inspector.py ve Türkçe belgeler güncellendi. Geçici değişiklikler önizleme stilinde tutuluyor. node build.mjs, node --test test.mjs tests/*.mjs (416) ve python tests/inspector.py (üç motor) geçti. Uygulanmamış değerler seçim değiştiğinde bırakılıyor. Sonraki adım P2 kart kenarlığı ve odak biçiminin cihaz bazında seçilmesi, klavye odağının görünürlüğü ve hareket azaltma denetimi.

## P2 · Kenarlık ve klavye odağı

model.js, engine.js, layers.js, FormaStudio.html, tests/site.mjs, tests/inspector.py, docs/kart-odagi.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (417) ve python tests/inspector.py (üç motor) geçti. Klavye odağı etkileşimli öğelerde görünür. Sonraki adım P2 kayıtlı kart biçimine bağlı örnekler, toplu güncelleme ve bağlantıyı ayırma.

## P2 · Bağlı kart biçimleri

model.js, layers.js, FormaStudio.html, tests/site.mjs, tests/linked_styles.py, .github/workflows/test.yml, docs/bagli-bicimler.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (418), python tests/linked_styles.py (üç motor) ve python tests/inspector.py (Chromium) geçti. Kapsam tek projedir. Sonraki adım P3 kart fotoğrafları için küçük ekran kopyası, fotoğraf değişiminde temizleme, dışa aktarma ve bağımsız doğrulama.

## P3 · Mobil kart fotoğrafları

editor.js, engine.js, model.js, FormaStudio.html, tests/site.mjs, tests/media.py ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (419) ve python tests/media.py (üç motor) geçti. Tek dosyalı HTML iki görseli içerir. AVIF kodlama açık iş. Sonraki adım P4 mağazada oturum açmış müşterinin sepetini SQLite ile cihazlar arasında saklamak, misafir sepetini ayrı tutmak ve sipariş sonrası temizliği sınamak.

## P4 · Müşteri hesabında kalıcı sepet

service.js, FormaStudio.html, tests/customers.py, tests/cart_payment.py, .github/workflows/test.yml, docs/hesap-sepeti.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (419), python tests/customers.py (üç motor), python tests/cart_payment.py geçti. Misafir sepeti ayrı tutuluyor. Hesap sepeti açılışta ve işlemler sırasında eşleşiyor, arka planda canlı eşitleme yok. Sonraki adım ürün varyantlarının ortak bir ürün altında seçilebilmesi, bağımsız SKU ve stok denetimi.

## P4 · Ürün varyantları

model.js, editor.js, layers.js, engine.js, experience.js, FormaStudio.html, tests/commerce.mjs, tests/variants.py, .github/workflows/test.yml, docs/urun-varyanti.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (420), python tests/products.py ve python tests/variants.py (üç motor) geçti. JavaScript kapalıyken seçenekler ayrı karttır. Sonraki adım P4 indirim kodları için sipariş tutarlarını kuruş bazında sunucuda hesaplamak ve eski siparişlerin fiyatlarını korumak.

## P4 · İndirim kodları

service.js, FormaStudio.html, tests/cart.mjs, tests/commerce.mjs, tests/customers.py, tests/coupons.py, .github/workflows/test.yml, docs/indirim-kodu.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (421), python tests/cart_payment.py, python tests/coupons.py ve python tests/customers.py (son ikisi üç motorda) geçti. Fiyat ve indirim siparişle aynı işlemde kaydediliyor. Kodlar kapanana kadar sınırsız, tek sepette bir kod kullanılabilir. Sonraki adım yönetimden sabit kargo bedeli ve ücretsiz kargo eşiği tanımlama, indirim sonrası toplamı sepet, ödeme ve yedek dönüşünde doğrulama.

## P4 · Sabit kargo ve ücretsiz kargo eşiği

service.js, FormaStudio.html, tests/commerce.mjs, tests/coupons.py, tests/customers.py, docs/kargo.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (422), python tests/cart_payment.py, python tests/coupons.py ve python tests/customers.py (son ikisi üç motorda) geçti. Eşik indirim sonrası ürün tutarına uygulanır. Bölgesel fiyatlandırma yok. Sonraki adım P4 için yönetilebilir KDV dahil fiyat dökümü, kuruş yuvarlama ve sipariş geçmişi testi.

## P4 · Fiyata dahil KDV

service.js, FormaStudio.html, tests/commerce.mjs, tests/coupons.py, tests/customers.py, docs/kdv.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (423), python tests/cart_payment.py ve üç motorda python tests/coupons.py ile python tests/customers.py geçti. Ürünler ortak oran kullanıyor. Kargo ayrı hesaplanıyor. Sonraki adım harici kısmi geri ödeme kayıtlarında kalan tutarı doğrulamak ve referansı müşteri hesabından uzak tutmak.

## P4 · Kısmi harici geri ödeme kaydı

service.js, FormaStudio.html, tests/customers.py, docs/kismi-iade.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (423) ve python tests/customers.py (üç motor) geçti. İade başvurusu siparişin tamamını kapsıyor. Tutarı bilinmeyen geçmiş kayıtlarda tek referans akışı korunuyor. Sonraki adım müşteri iade başvurusunda ürün satırı ve adet seçimi, siparişe ait olmayan satırların reddi ve panelde seçimin görünmesi.

## P4 · Ürün ve adet seçerek iade başvurusu

service.js, FormaStudio.html, tests/customers.py, tests/return_limit.py, .github/workflows/test.yml, docs/urun-iadesi.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (423), python tests/customers.py (üç motor) ve python tests/return_limit.py geçti. Sipariş başına tek talep var. Kısmi seçimlerde üst sınır kargo hariç indirimli ürün tutarı. Sonraki adım P4 indirim kodlarına isteğe bağlı başlangıç ve bitiş zamanı eklemek, süresi geçmiş kodun açık sepette stok hareketi yaratmadan reddedildiğini sınamak.

## P4 · Kampanya takvimi

service.js, FormaStudio.html, tests/commerce.mjs, tests/coupons.py, docs/kampanya.png ve Türkçe belgeler güncellendi. node build.mjs, node --test test.mjs tests/*.mjs (424) ve python tests/coupons.py üç motorda geçti. Zaman dilimi Türkiye, kodlar tekrar kullanılabilir. Sonraki adım P0 tarayıcı kota sınırında IndexedDB yazma ve kurtarma denemesi.

## P0 · Depolama kotası

tests/quota.py, .github/workflows/test.yml ve Türkçe belgeler güncellendi. Chromium üzerinde python tests/quota.py ve python tests/recovery.py geçti. Kota sadece geçici profilin yerel test adresi için tanımlanıyor. Sonraki adım standart taşınabilir paketi büyütmeden AVIF çıktısı üretmek.

## P3 · AVIF kopyası

avif/, indir/FormaStudio-AVIF.zip, media.js, model.js, service.js, export.js, FormaStudio.html, tests/avif.py, tests/commerce.mjs, CI ve Türkçe belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, node --test test.mjs tests/*.mjs (425), python tests/avif.py ve python tests/media.py üç motorda geçti. WebKit çevrimdışı kip sınırı TEST_REPORT.md içinde. Sonraki adım ilk ürün hedefleriyle açık işlerin kapsam karşılaştırması. Editör değişikliklerinden sonra AVIF paketini yeniden oluştur.

## P2 · Kart denetçisi ve kapsam

model.js, engine.js, layers.js, tests/site.mjs, tests/inspector.py, iki taşınabilir paket ve Türkçe belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, node --test test.mjs tests/*.mjs (425), python tests/inspector.py (üç motor) geçti. MASTER_PLAN.md sonundaki karşılaştırma ilk talebin açık kabul kontrollerini özetler. Sonraki adım bileşen kütüphanesinde klavye uyumlu sekmeler ve zaman çizelgesi.

## P3 · Sekmeler ve zaman çizelgesi

model.js, editor.js, layers.js, engine.js, experience.js, export.js, dağıtımlar, CI, tests/site.mjs, tests/commerce.mjs, tests/tabs.py ve belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP bütünlük testi, node --test test.mjs tests/*.mjs (427) ve python tests/tabs.py (üç motor) geçti. Ekran okuyucu kontrolü açık. Sonraki adım katman ağacı ve tuval için sağ tık ve klavye menüsü.

## P2 · Katman işlem menüsü

layers.js, studio.css, tests/context.py, CI, iki dağıtım ve Türkçe belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP testi, node --test test.mjs tests/*.mjs (427), python tests/context.py ve python tests/layers.py (üç motor) geçti. Gerçek dokunmatik cihaz testi açık. Sonraki adım P1 içerik taslağı yazma ve ekip sürümüne aktarma yetkilerini ayırmak.

## P1 · Taslak yazarı

team.mjs, team.js, accounts/server.mjs, accounts/ui.js, tests/team.mjs, tests/accounts.py, iki dağıtım ve belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP testi, node --test test.mjs tests/*.mjs (427) ve python tests/accounts.py (üç motor) geçti. Kişisel taslak başka üyeye gösterilmez. Sonraki adım proje bazında erişim sınırlarını ekip listesi, geçmiş, metin, kayıt ve davet yollarına uygulamak ve iki ayrı proje ile sınamak. MASTER_PLAN.md sonunda geniş kapsamın açık kontrolleri var.

## P1 · Proje kapsamı

team.mjs, team.js, accounts/server.mjs, accounts/ui.js, studio.css, tests/team.mjs, tests/accounts.py, iki dağıtım ve belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP bütünlük kontrolü, node --test test.mjs tests/*.mjs (427) ve python tests/accounts.py (üç motor) geçti. Birden çok projeyi ayrı ayrı yetkilendirme açık. Sonraki adım P2 katman görünümünde cetvel ve tuvali elle kaydırma.

## P2 · Cetveller ve el aracı

layers.js, editor.js, studio.css, tests/measures.py, CI, dağıtımlar ve belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP testi, node --test test.mjs tests/*.mjs (427), python tests/measures.py ve python tests/marquee.py (üç motor) geçti. Kılavuzlar geçicidir. Sonraki adım serbest ızgarada kart döndürme ve ekran bazında açı ayarları.

## P2 · Döndürme

model.js, editor.js, engine.js, layers.js, tests/site.mjs, tests/rotation.py, CI ve dağıtımlar güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP kontrolü, node --test test.mjs tests/*.mjs (428), python tests/rotation.py (üç motor), python tests/canvas.py ve python tests/inspector.py (Chromium) geçti. Dönüşte çevre boşlukları kullanıcı denetimindedir. Sonraki adım tasarım yönlerini favorilere ekleyip proje içeriğini değiştirmeden geri çağırma.

## P3 · Tasarım favorileri

model.js, editor.js, studio.css, tests/site.mjs, tests/directions.py, CI, belgeler ve iki dağıtım güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP testi, node --test test.mjs tests/*.mjs (429), python tests/directions.py (üç motor) ve python tests/browser.py (Chromium) geçti. Favoriler ekip sunucusuna yazılmaz. Sonraki adım P4 ürün bazlı kampanyalar için service.js içindeki kupon ve sepet hesaplarına uygun ürün kodları eklemek. Önce tests/commerce.mjs içinde karma sepet, uygun olmayan ürün, değişen kampanya ve eski kuponla geriye uyumluluk senaryolarını yaz. İlk ürün kapsamının diğer açık kontrolleri MASTER_PLAN.md sonundadır.

## P4 · Seçili ürün kampanyası

service.js, tests/commerce.mjs, tests/coupons.py, dağıtımlar ve Türkçe belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, python3 -m zipfile -t indir/FormaStudio-AVIF.zip, node --test test.mjs tests/*.mjs (431), python tests/coupons.py (üç motor) geçti. Gerçek ödeme yapılmadı. Kapsam için kalıcı ürün kodu ve TL fiyatı gerekir. Sonraki adım P4 bölgesel kargo. Önce tests/commerce.mjs içinde bölgeye göre tutar ve eşik, geçersiz bölge, değişen tarife ve eski genel tarife senaryolarını yaz. Ardından service.js içinde sunucu tutarı, yönetim paneli ve ödeme ekranını birlikte güncelle. Diğer açık başlıklar MASTER_PLAN.md sonundadır.

## P4 · İl tarifeleri

service.js, tests/commerce.mjs, tests/regions.py, CI, taşınabilir dağıtımlar ve belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP doğrulaması, node --test test.mjs tests/*.mjs (432) ve python tests/regions.py (üç motor) geçti. Türkiye illeri destekleniyor. Adres doğrulama manuel. Sonraki adım ürün koduna göre KDV oranları, karma sepet ve eski siparişlerin korunması.

## P4 · Karma KDV

service.js, tests/commerce.mjs, tests/vat.py, tests/coupons.py, CI, iki dağıtım ve belgeler güncellendi. node avif/build.mjs, python3 avif/package.py, ZIP testi, node --test test.mjs tests/*.mjs (434), python tests/vat.py ve python tests/coupons.py (üç motor), python tests/customers.py (Chromium) geçti. Yalnızca KDV dahil fiyatlar desteklenir. 81 il kaydı için paneldeki toplu işlem sınırı düzeltildi. Sonraki adım ürün kartından ilgili ürünlere ulaşma, filtre ve varyant uyumluluğu, statik ve sunuculu çıktılar.

## P4 · İlgili ürünler

model.js, editor.js, engine.js, experience.js, tests/site.mjs, tests/commerce.mjs, tests/related.py, CI, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (436 geçti), üç motorda tests/related.py ve AVIF paket kontrolü başarılı. SKU aynı bölümde çözülür. Sırada müşteri hesabında sipariş durum bildirimleri, okunma kaydı ve tercihleri var.

## P4 · Hesap içi bildirimler

service.js ve tests/customers.py, belgeler ve iki dağıtım güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (436 geçti), tests/customers.py (Chromium, Firefox, WebKit), python3 avif/package.py ve ZIP kontrolü geçti. request_events son 20 kayıtla sınırlı, yeni olaylar yenilemede yüklenir. Sırada tamamlanmış siparişin sahibine ürün yorumu, panelde yayın onayı ve vitrinde onaylı yorumlar var.

## P4 · Ürün yorumları

service.js, tests/customers.py, belgeler ve iki dağıtım güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (436 geçti), tests/customers.py (Chromium, Firefox, WebKit), python3 avif/package.py ve ZIP kontrolü geçti. Vitrinde seçilen ürünün son 20 onaylı yorumu gösterilir. Sıradaki adım P1 ekip erişiminde birden fazla proje seçiminin uygulanması ve sunucu izinlerinin doğrulanması.

## P1 · Birden çok proje

team.mjs, team.js, accounts/server.mjs, accounts/ui.js, studio.css, tests/accounts.py, tests/team.mjs, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (437 geçti), üç motorda tests/accounts.py, python3 avif/package.py ve ZIP testi geçti. Aynı rol 1–32 projeye atanabiliyor. Sonraki adım ayrı proje rollerinin sunucu, ekip listesi ve üyelik ekranında uygulanması.

## P1 · Proje bazlı rol

team.mjs, team.js, accounts/server.mjs, accounts/ui.js, studio.css, tests/accounts.py, tests/team.mjs, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (437 geçti), üç motorda tests/accounts.py, AVIF paketleme ve ZIP denetimi geçti. Görsel docs/proje-rolleri.png. Tasarımcı ve yayıncı ayrımı açık. Sırada P0 kapsamında SQLite doluluk hatasında otomatik geri alma ve kurtarma testi var.

## P0 · SQLite kapasitesi

team.mjs, accounts/server.mjs, service.js, tests/team.mjs, tests/commerce.mjs, tests/fixtures/limited-db.mjs, Türkçe belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (440 geçti), Chromium tests/quota.py ve tests/recovery.py, AVIF paketleme ve ZIP kontrolü geçti. SQLite otomatik geri alma korunuyor. İşletim sistemi disk doluluğu ayrıca sınanmalı. Sırada P1 site yayıncısının işletme verilerinden ayrılması ve tasarımcı rolü var.

## P1 · Site yayıncısı

service.js, tests/administrators.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (440 geçti), tests/administrators.py üç tarayıcıda, python3 avif/package.py ve ZIP testi geçti. Yayıncı kişisel panel hesabıdır. Bir sonraki adım Studio tasarımcısına özel alanları açmadan görünüm kaydetme yetkisi tanımlamak.

## P1 · Studio tasarımcısı

model.js, team.mjs, team.js, accounts/server.mjs, accounts/ui.js, studio.css, tests/team.mjs, tests/accounts.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (441 geçti), üç motorda tests/accounts.py, AVIF paketleme ve ZIP kontrolü geçti. Tasarımcı genel görünümü değiştirir. Sonraki adım P2 aynı eksende birden çok kılavuz ekleme, silme ve kaydırma kontrolleri.

## P2 · Çoklu kılavuzlar

layers.js, studio.css, tests/measures.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (441 geçti), tests/measures.py üç motorda, AVIF paketleme ve ZIP denetimi geçti. Konumlar katman görünümünden çıkınca sıfırlanır. Sırada kart ve bölüm denetçisinde eksik özelliklerin tamamlanması var.

## P2 · Cihaza göre bölüm biçimi

model.js, engine.js, editor.js, studio.css, tests/site.mjs, tests/commerce.mjs, tests/section_styles.py, CI ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (443 geçti), tests/section_styles.py üç motorda, tests/inspector.py Chromium, AVIF paket ve ZIP testi geçti. Kapak ve iletişim kapsam dışı kaldı. Sonraki adım aynı bölümün içerik korunarak değiştirilebilen adlandırılmış görünüm varyantları.

## P2 · Bölüm varyantları ve yedekten çıktı

editor.js, model.js, team.mjs, tests/site.mjs, tests/sections.py, tests/section_styles.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (444 geçti), tests/sections.py ve tests/section_styles.py üç tarayıcıda geçti. Projeye ait adlandırılmış görünüm kopyaları içeriğe bağlanmaz. Sonraki adım kapak ve iletişim alanlarını bölüm denetçisine bağlamak ve özel başlık seçicilerini dört çıktıda sınamak.

## P2 · Kapak ve iletişim

editor.js, engine.js, model.js, tests/section_styles.py, tests/site.mjs, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (445 geçti), tests/section_styles.py üç motorda, tests/browser.py ve tests/layouts.py Chromium üzerinde geçti. Özel alanlar mevcut bölüm veri yapısını kullanır. Sonraki adım kapak düğmesi için bağımsız tipografi, renk, etkileşim ve odak ayarlarını eklemek.

## P2 · Kapak düğmesi

editor.js, engine.js, model.js, tests/section_styles.py, tests/site.mjs, belgeler ve dağıtımlar değişti. node avif/build.mjs, node --test test.mjs tests/*.mjs (446 geçti), tests/section_styles.py üç tarayıcıda geçti. Denetçi bileşeni ayrı izin listeleri kullanır. Sonraki adım gerçek dosya sistemi doluluğunu yalıtılmış Docker tmpfs üzerinde test etmek.

## P0 · Gerçek dosya sistemi doluluğu

tests/capacity.sh, tests/fixtures/capacity.mjs, tests/commerce.mjs, tests/team.mjs, CI ve belgeler güncellendi. bash tests/capacity.sh (3 geçti), node --test test.mjs tests/*.mjs (446 geçti). Docker tmpfs alanı yalnız test için kullanılıyor. Uygulama dağıtımı değişmedi. Fiziksel mobil cihaz kontrolü açık. Sonraki adım sunuculu sitede sayfa başlığı ve menü ayarlarını editör olmadan yetkili panelden yönetmek.

## P1 · Sunuculu site sayfaları

service.js, tests/commerce.mjs, tests/store_fixture.py, tests/page_settings.py, CI, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (447 geçti), tests/page_settings.py üç tarayıcıda, python3 avif/package.py ve ZIP kontrolü geçti. Ayarlar yayımlanmış dosya adresine bağlıdır. Yeni sayfa ekleme henüz Studio içinde. Sonraki adım sayfa panelinde kapak görseli seçimi ve alternatif metin yönetimi.

## P1 · Paket görsellerinden kapak seçimi

service.js, export.js, tests/commerce.mjs, tests/page_settings.py, tests/store_fixture.py, dağıtımlar ve belgeler değişti. node avif/build.mjs, node --test test.mjs tests/*.mjs (448 geçti), tests/page_settings.py üç tarayıcıda, python3 avif/package.py ve ZIP denetimi geçti. Sonraki adım paket dışında yeni medya yükleme ve silme işlemlerini site sahibi ile yönetici için SQLite üzerinde uygulamak.

## P1 · Site medya kütüphanesi

service.js, tests/commerce.mjs, tests/site_media.py, CI, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (449 geçti), tests/site_media.py üç tarayıcıda, python3 avif/package.py ve ZIP kontrolü geçti. PNG depolaması kayıpsızdır ancak fotoğraf boyutunu artırabilir. Sonraki adım mevcut SKU ürünlerinin metinlerini yönetim panelinden kalıcı olarak güncellemek ve mağaza çıktılarındaki tutarlılığı doğrulamak.

## P1 · Mağaza ürün metinleri

service.js, engine.js, tests/commerce.mjs, tests/descriptions.py, CI, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (451 geçti), tests/descriptions.py üç tarayıcıda, tests/variants.py, tests/page_settings.py, tests/site_media.py Chromium üzerinde ve bash tests/capacity.sh geçti. Kalıcı ürün kodu olmayan mağazaya bu modül eklenmez. Sonraki adım panelden SKU fiyat yönetimi ve açık sepetlerde sürüm uyuşmazlığı denetimi.

## P1 · Ürün fiyatları

service.js, tests/commerce.mjs, tests/descriptions.py, tests/customers.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (452 geçti), tests/descriptions.py üç tarayıcıda ve tests/customers.py Chromium üzerinde geçti. Fiyat düzenlemesi sayısal TL tutarı ve kalıcı SKU gerektirir. Sonraki adım panel medya kütüphanesini ürün görsellerine bağlamak ve kullanımda silme denetimini genişletmek.

## P1 · Ürün görselleri

service.js, tests/commerce.mjs, tests/descriptions.py, tests/store_fixture.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (452 geçti), tests/descriptions.py üç tarayıcıda geçti. Sonraki adım yerel kurulum yardımcısında yedek dosyasını seçerek güvenli, yeni bir kuruluma aktarma.

## P0 · Sihirbazdan geri yükleme

service.js, tests/setup.py, kılavuzlar ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (452 geçti), tests/setup.py üç tarayıcıda ve FORMA_SETUP_CUSTOMERS=1 ile Chromium üzerinde geçti. Sonraki adım yalnızca yerel başlatıcıyla çalışan sitede sahibin doğrulanmış yedek oluşturabilmesi.

## P0 · Site sahibi panelinden yedek

backup.js, service.js, tests/commerce.mjs, tests/setup.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (452 geçti), tests/setup.py üç tarayıcıda ve FORMA_SETUP_CUSTOMERS=1 ile Chromium üzerinde geçti. Panel yalnız yerel başlatıcıdaki site sahibine açılır. Ayrı yönetici veritabanı bu kopyaya dahil değildir. Sonraki adım panelde menü değiştiğinde alt bilgi bağlantılarını da eşitlemek ve bağımsız sayfa eklemek.

## P1 · Bağımsız içerik sayfaları

service.js, tests/commerce.mjs, tests/page_settings.py, tests/site_media.py, docs/yeni-sayfa görselleri, belgeler ve dağıtımlar güncellendi. SQLite üzerinde taslak, yayın, yayından kaldırma ve alt bilgi eşitlemesi eklendi. node avif/build.mjs ve node --test test.mjs tests/*.mjs (453 başarılı) tamamlandı. İki Python senaryosu Chromium, Firefox ve WebKit üzerinde geçti. Ek sayfalar sabit adresli, düz metinli ve sunucuya özgü. Sonraki adım panelden yeni ürün oluşturabilmek için paket dışı SKU kayıtlarını stok ve katalogla birleştirmek.

## P1 · Panelden ürün ekleme

service.js, tests/commerce.mjs, tests/descriptions.py, tests/customers.py, docs/yeni-urun görselleri, belgeler ve dağıtımlar güncellendi. Kalıcı kodlu mağazada sunucunun SQLite kataloğu stok ve müşteri hesaplarıyla birlikte çalışır. node avif/build.mjs ve node --test test.mjs tests/*.mjs (454 başarılı) tamamlandı. tests/descriptions.py üç tarayıcıda, tests/customers.py Chromium üzerinde geçti. Ürün ilk kalıcı kodlu kartın yanına girer, ad ve kod sabittir. Sonraki adım çok vitrinli mağazalarda hedef vitrini panelden seçmek, seçimi yeniden başlatma ve yedekten dönüşte doğrulamak.

## P1 · Vitrin seçimi

service.js, tests/commerce.mjs, tests/descriptions.py, tests/customers.py, iki vitrin görseli, kılavuz ve paketler güncellendi. node avif/build.mjs ve node --test test.mjs tests/*.mjs (456 geçti), tests/descriptions.py üç tarayıcıda ve tests/customers.py Chromium üzerinde başarılı. site_products.host paket ürününün kodunu saklar. Konum oluştururken seçilir. Sonraki adım panel ürünlerini stok ve sipariş geçmişini koruyarak arşivleme ve geri yükleme.

## P1 · Ürün arşivi

service.js, tests/commerce.mjs, tests/descriptions.py, tests/customers.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (457 geçti), tests/descriptions.py üç tarayıcıda, tests/customers.py Chromium üzerinde geçti. Arşiv yalnız panelden eklenen ürünlerde geçerli. Sonraki adım P2 kapsamında kapak açıklamasının tipografisini ve görünümünü düğmeden bağımsız düzenlemek.

## P2 · Kapak görseli ve metin biçimleri

model.js, engine.js, editor.js, studio.css, tests/site.mjs, tests/section_styles.py, docs/kapak görselleri, belgeler ve dağıtımlar güncellendi. Ortak denetçi tür bazında doğrulanmış alanları gösterir. node avif/build.mjs, node --test test.mjs tests/*.mjs (459 geçti) ve tests/section_styles.py üç tarayıcıda başarılı. İletişim bağlantıları tek biçimi paylaşır. Sonraki adım P3 kitaplığına klavye destekli ayrıntı penceresi ve yan çekmece eklemek.

## P3 · Ayrıntı penceresi ve yan çekmece

model.js, editor.js, engine.js, experience.js, export.js, tests/site.mjs, tests/commerce.mjs, tests/panels.py, iş akışı, belgeler, ekran görüntüleri ve paketler güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (461 geçti) ve tests/panels.py üç tarayıcıda başarılı. Betik yalnız görünür kartlar için paketlenir. Bazı eski tarayıcılarda korumalı önizleme metni doğrudan gösterir. Sonraki adım çok sayfalı sitelerde bölümlere ayrılmış, klavyeyle gezilebilir geniş menü seçeneği.

## P3 · Geniş menü

model.js, editor.js, engine.js, experience.js, tests/navigation.py, tests/site.mjs, tests/commerce.mjs, belgeler, görüntüler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (463 geçti), tests/navigation.py üç tarayıcıda başarılı. Tek sayfada ilk beş uygun karta kısayol verilir. Sonraki adım bülten kayıt ve ayrılma talebi bileşenini çevrimdışı e-posta taslağı ve sunuculu mesaj kutusuyla bağlamak.

## P3 · Bülten formu

model.js, engine.js, editor.js, experience.js, export.js, service.js, tests/newsletter.py, tests/site.mjs, tests/commerce.mjs, iş akışı, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (465 geçti), tests/newsletter.py üç tarayıcıda başarılı. Bülten yalnızca kayıt ve ayrılma talebi toplar. Sonraki adım P4 kapsamında herkese açık koleksiyon alanlarını sunucu panelinden güncellemek ve kartlarla ayrıntı sayfalarında eşitlemek.

## P4 · Sunuculu koleksiyon kayıtları

model.js, engine.js, editor.js, export.js, service.js, tests/commerce.mjs, tests/site_records.py, CI ve dağıtımlar güncellendi. node avif/build.mjs ve 466 Node testi ile üç tarayıcıdaki kayıt akışı geçti. Sırada panelden koleksiyona alan eklemek ve şema değişirken eski formların üzerine yazmasını engellemek var.

## P4 · Panelden alan yönetimi

service.js, export.js, tests/commerce.mjs, tests/site_records.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (467 geçti), üç tarayıcıda tests/site_records.py başarılı. Sırada mevcut koleksiyona panelden yeni kart ekleme, taslak ve yayın durumu var.

## P4 · Koleksiyon kartı oluşturma

engine.js, export.js, service.js, tests/commerce.mjs, tests/site_records.py, belgeler ve dağıtımlar güncellendi. node avif/build.mjs ve node --test test.mjs tests/*.mjs başarılı (468 test). Üç tarayıcıda kart akışı geçti. Yeni kartlarda ayrı ayrıntı adresi henüz yok. Sonraki adım restoranlarda rezervasyon başına kişi sınırı eklemek.

## P4 · Rezervasyon başına kişi sınırı

model.js, editor.js, service.js, tests/service.mjs, tests/clinics.py ve paketler güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (468 geçti) ve FORMA_DINING=1 ile üç tarayıcı başarılı. Sonraki adım konaklama için oda ve gece bazında müsaitlik hesaplamak.

## P4 · Gecelik oda rezervasyonu

model.js, editor.js, service.js, tests/commerce.mjs, tests/lodging.py, CI, belgeler ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (469 geçti), üç tarayıcıda tests/lodging.py başarılı. Tek tip oda destekleniyor. Sırada yerel GLB ve GLTF ürün gösterimi için çevrimdışı görüntüleyici, model doğrulama ve koşullu dışa aktarma var.

## P5 · 3B ürün modeli

viewer, modelviewer.js, index.html, editor.js, model.js, engine.js, experience.js, export.js, service.js, tests/product_models.mjs, tests/product_models.py, CI, lisanslar ve dağıtımlar güncellendi. node viewer/build.mjs, node avif/build.mjs, node --test test.mjs tests/*.mjs (471 geçti), üç tarayıcıda model testi ve Firefox dosya modu başarılı. Chromium dosya modu ortam ilkesiyle kapalı. Otomatik örnek dokusuz vazo kullanıyor. Sonraki adım ortak experience.js paketinde kullanılmayan mağaza ve hareket kodunu ayırmak, azaltılmış hareket tercihini ve çıktı boyutunu sınamak.

## P5 · Etkileşim paketleri

experience.js, editor.js, engine.js, export.js, tests/site.mjs, tests/motion.py, CI ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (472 geçti), tests/motion.py üç tarayıcıda başarılı. Ölçümler TEST_REPORT.md içinde. Katalogda ilk altı grubun 18 masaüstü kapağı incelendi. Emlak ile mimarlıkta aynı cephe resmi, üç farklı projede aynı iş akışı çizimi görülüyor. Sonraki adım bu tekrarları azaltmak ve emlak ilanlarına düzenlenebilir filtreler eklemek.

## P3 · Filtrelenebilir ilanlar

art.js, model.js, presets.js, tests/catalog.py, tests/commerce.mjs ve dağıtımlar güncellendi. node avif/build.mjs ve node --test test.mjs tests/*.mjs (473 geçti) başarılı. Emlak grubu üç tarayıcıda, SaaS ve portföy Chromium’da doğrulandı. Fiyatlar metin olarak süzülür. Sonraki adım ekip sunucusunda ortak projeler ile sekmedeki kopyaları aynı proje merkezinde erişilebilir kılmak. Çevrimdışı projeler otomatik gönderilmemeli.

## P0 · Özel koleksiyon alanları

model.js, team.mjs, tests/accounts.py, tests/team.mjs, tests/workspace.mjs ve dağıtımlar güncellendi. node avif/build.mjs, node --test test.mjs tests/*.mjs (474 geçti), Chromium tests/accounts.py başarılı. Daha önce teslim edilmiş dosyalar değişmez. Sonraki adım ekip panelini proje merkezine bağlamak.

## P1 · Ekip proje merkezi

dashboard.js, team.js, studio.css ve CI güncellendi. tests/team_center.py ve accounts.py üç tarayıcıda, dashboard.py ve browser.py Chromium’da geçti. 474 Node testi geçti. Tek dosya ve AVIF paketi yenilendi. Ekipte kayıt elle yapılır. Sırada service.js ve export.js ile panel kartları için yayıma bağlı ayrıntı adresleri ve site haritası var.

## P4 · Panelden ayrıntı sayfası

export.js ve service.js içinde aynı ayrıntı şablonu yeniden kullanıldı. tests/commerce.mjs ve tests/site_records.py güncellendi. 476 Node testi ve üç tarayıcı geçti. Standart ve AVIF sürümleri üretildi. Sunucudaki metinler site veritabanındadır. Sırada oda takviminde gecelik bakım kapasitesi ve mevcut rezervasyonların korunması var.

## P4 · Oda bakım takvimi

service.js, tests/commerce.mjs ve tests/lodging.py güncellendi. 477 Node testi ve üç tarayıcı geçti. İki paket yenilendi. Şu an tek oda havuzu var. Sırada model.js ve editor.js ile oda tipi tanımlama, ardından service.js içinde her tipin müsaitlik ve bakımını ayırma var.

## P4 · Oda tipleri

model.js, editor.js, service.js, tests/commerce.mjs ve tests/lodging.py güncellendi. 478 test ve üç tarayıcı geçti. Taşınabilir ve AVIF paketleri yenilendi. Kapasite oda tipi düzeyindedir. Sonraki adım P2 kapsamında eylem düğmelerinde işaretçi ve klavye renklerini ayrı düzenleyip aktarımlarda doğrulamak.

## P2 · İşaretçi ve klavye renkleri

model.js, editor.js, engine.js, tests/site.mjs ve tests/section_styles.py güncellendi. 479 test ve üç tarayıcı geçti. İki paket yenilendi. Degrade kontrastı elle incelenmeli. Sırada 72 hazır şablonun dokuz genişlikte taranması ve masaüstü ile telefon kapaklarının görsel incelemesi var.

## İlerlemeyi yeniden sayma

`node ilerleme.mjs 63cb01d` 129/135, `node ilerleme.mjs 58aeca8` 135/141 verdi. Açık madde sayısı iki kayıtta da altı. Ana listenin paydasındaki değişiklikten iş gücü yüzdesi çıkarılamaz. ilerleme.mjs, tests/ilerleme.mjs ve MASTER_PLAN.md güncellendi. `node --test tests/ilerleme.mjs` geçti. Sıradaki kontrol hazır tasarımların 72 × 9 yerleşim taraması ve kelime bölünmelerinin giderilmesi.

## P3 · Hazır şablonların kapakları ve alt bilgileri

model.js, engine.js, tests/site.mjs, tests/catalog_layouts.py, CI ve KURULUM.md güncellendi. 480 Node ve üç motorda toplam 1.944 yerleşim kontrolü geçti. İki paket yenilendi. Sonraki işlem kullanılmayan düzen CSS kurallarını çıktılardan ayırıp boyut ve görünüm karşılaştırması yapmak.

## P5 · Düzene göre stil çıktısı

engine.js ile tests/site.mjs güncellendi, standart ve AVIF paketleri yenilendi. 481 Node testi ve 1.440 Chromium genişlik kontrolü geçti. Sırada klasörlü paketlerde 3B görüntüleyiciyi ilk tıklamada yüklemek, başarısız indirme ve yeniden denemeyi doğrulamak var.

## P5 · 3B görüntüleyicinin açılış maliyeti

experience.js, engine.js, export.js, service.js, tests/product_models.mjs, tests/product_models.py ve kurulum belgesi güncellendi. 481 Node testi, üç tarayıcı ve Firefox yerel dosya denemesi geçti. İki paket yenilendi. Kalan P5 işi büyük görseller ve aynı modelin farklı kartlarda tekrar kullanımı. Sıradaki adım yinelenen model verisinin çıktıda bir kez saklandığını denetlemek ve boyutunu ölçmek.

## P5 · Aynı sayfadaki ortak 3B veri

engine.js, experience.js, tests/product_models.mjs ve tests/product_models.py güncellendi. 482 Node testi, üç motor ve Firefox dosya modu geçti. Standart ve AVIF paketleri yenilendi. `node ilerleme.mjs HEAD` ile ana listeyi say. Açık kabul kontrolleri MASTER_PLAN.md sonunda. Sırada büyük görseller içeren sayfalarda yinelenen verinin HTML ve yedek boyutlarına etkisini ölçmek, ardından görsel değişimi ve eski yedek uyumluluğunu sınamak var.

## P0 · Kompakt çalışma alanı yedeği

`dashboard.js`, `studio.css`, `tests/compact.{mjs,py}` ve CI güncellendi. Standart ve AVIF paketleri üretildi. Node 485/485 ve üç tarayıcıda kompakt geri yükleme geçti. Komut ve sınırlar TEST_REPORT.md ve KILAVUZ.md içinde. Sırada sunucu çıktısında ayrı e-posta onaylı bülten listesi ve yetkili panel işlemleri var.

## P4 · E-posta onaylı bülten

`service.js`, `mail.js`, `experience.js`, `tests/newsletter.py`, `tests/subscribers.mjs` ve iki paket güncellendi. 486 Node testi ve üç tarayıcıda dokuz genişlik geçti. Posta isteğe bağlıdır. Liste 50 satırlık gruplarla çizilir, veri sunucudan topluca gelir. Sonraki adım sektör sitelerinde koleksiyon yayını sırasında rezervasyon ve kapasite regresyonu.

## P4 · Görselli koleksiyonlar ve sektör testleri

`service.js`, `tests/commerce.mjs`, `tests/site_records.py` ve iki paket güncellendi. Node 492/492, üç motorda kart yayını ve yeniden açma geçti. Sunucu tabanlı koleksiyonlar ve sektör modülleri maddesi kapatıldı. Görsel seçimi panelde oluşturulan kartlar için geçerli. Sırada sekme, bülten ve ayrıntı düğmelerini duyarlı biçim denetçisine bağlama var.

## P2 · Etkileşimli bileşenlerin biçimleri

`editor.js`, `engine.js`, `model.js`, `tests/site.mjs`, `tests/control_styles.py`, CI ve paketler güncellendi. 493 Node testi ile dört çıktıda üç tarayıcı kontrolü geçti. Yalnız ölçülen bileşenler için biçim eşdeğerliği doğrulandı. Sonraki adım büyük 3B dosyaların sayfa açılış maliyetini ölçmek ve klasörlü yayınlarda yüklemeyi ilk incelemeye ertelemek.

## P5 · İlk incelemede model verisi

`engine.js`, `experience.js`, `export.js`, `tests/product_models.*`, `tests/model_fixture.py`, `tests/model_volume.py` ve paketler güncellendi. 68 tarayıcı komutu olan CI işinin süre sınırı 45 dakikaya çıkarıldı. 493 Node testi, üç motor ve Firefox yerel dosya kontrolü geçti. İlk dosya toplamı yaklaşık %54 azaldı. Toplam paket boyutu azalmadı. Sırada ayrı kabul tablosundaki sunucu yedeğini site sahibine açma ve geri yüklemede geçici onayları iptal etme var.

## Site paneli · Sunucuda yedek yönetimi

`backup.js`, `service.js`, `tests/commerce.mjs`, `tests/setup.py`, `tests/server_backup.py`, CI ve paketler güncellendi. 494 Node testi, üç motorda geçici HTTPS ve kurulum denemesi geçti. Kopyalar sunucuda saklanır. Gerçek ortama dağıtım yapılmadı. Sırada Studio, panel ve sektör siteleri için erişilebilirlik denetimi ve bulguların düzeltilmesi var.

## P5 · Klavye erişimi ve sunuculu ölçümler

`index.html`, `studio.css`, `editor.js`, `dashboard.js`, `engine.js`, `service.js`, tarayıcı testleri, CI ve paketler güncellendi. Komutlar KURULUM.md içinde. Node 494/494, klavye üç motor, Lighthouse performans 96–100. Tam WCAG denetimi açık. Sırada rol, hesap ve ticaret kontrollerinin topluca yeniden çalıştırılması ve şablonların alt bölümleri var.

## Onaylı sürüm teslimi ve eski projeler

`team.mjs`, `team.js` ve `tests/accounts.py` ile sunucudan tekrar doğrulanan onaylı statik ZIP teslimi eklendi. `tests/legacy.py`, tarihî örnekler, CI ve `tests/catalog_layouts.py` güncellendi. Node 494/494, üç motorda müşteri teslimi, 16 eski proje ve 1.944 yerleşim kontrolü geçti. Komutlar TEST_REPORT içinde. Standart ve AVIF paketleri yenilendi. Sonraki adım `tests/model_fixture.py` ile gömülü doku üretip WebGL ve basit görünümü ayrı sınamak. Fiziksel cihaz bağlı değil.

## WebGL 2 olmadan ürün desenleri

`viewer/view.js`, `modelviewer.js`, `tests/model_fixture.py` ve `tests/product_models.py` güncellendi. `node viewer/build.mjs`, `node avif/build.mjs` ile derlendi. Doku rengi sayımı üç motorda geçti, iki paket yenilendi. Genel tarayıcı taraması başladı. Sonraki adım WebKit üzerinde `tests/browser.py` içinde kütüphaneden bölüme sürükleme hatasını ayırmak ve düzeltmek. Fiziksel telefonda deneme yapılmadı.

## Korumalı WebKit önizlemesi

`layers.js`, `editor.js`, `studio.css` ve `tests/browser.py` güncellendi. WebKit'te `tests/browser.py` yeniden geçti. 494 Node testi başarılı. Standart ve AVIF paketleri yenilendi. Genel testler sürüyor. Sonraki adım Yedekler bölümüne isteğe bağlı kalıcı tarayıcı depolaması ve kullanım uyarısı eklemek.

## Yerel kayıt ve dokunmatik kurtarma

- `editor.js`, `dashboard.js`, `studio.css` ile localStorage çakışma denetimi, izin ve kota paneli, uyarıdan doğrudan yedek alma eklendi. Okunamayan dosya ve geçersiz JSON ayrı bildirilir. Proje şeması değişmedi.
- `tests/storage.py`, `tests/touch_recovery.py` ve `tests/local_conflict.py` otomasyona eklendi. Üç motorda denendi. WebKit ağ engelleme yönteminin ayrıntısı TEST_REPORT içinde. `node --test test.mjs tests/*.mjs` 494/494 geçti. Taşınabilir sürümler `node avif/build.mjs` ve `python3 avif/package.py` ile yenilendi.
- Sıradaki iş genel tarayıcı matrisini tamamlamak. Chromium katalog denetimi geçti. Firefox ve WebKit için altı dakikalık yerel süreç süresi doldu. `FORMA_BROWSER=firefox python tests/catalog.py` ve WebKit karşılığını süre sınırı olmadan yeniden çalıştır. Geçici ortamda /tmp/qa-{ch,ff,wk}/results ve /tmp/regress-{ff,wk}catalog/results dosyalarını kontrol et. Yerel koşucu dosyaları yoksa .github/workflows/test.yml adımlarını temel al. Fiziksel denemeler CIHAZ_KONTROLU.md içinde açık.

## Seçili kartları birlikte taşıma

`layers.js`, `editor.js`, `tests/canvas.py` ve `tests/editor.mjs` ile çoklu kart hareketi tamamlandı. Mevcut konum alanları kullanılıyor. Yeni şema gerekmedi. İki paket yenilendi. Sonraki adım proje yıldızı, kapatma, galeri okları ve vitrin favori simgeleri için otomatik erişilebilirlik taramasının inceleme istediği öğeleri düzeltmek. Genel tarama devam ediyor.

## Proje ve vitrin simgeleri

`index.html`, `studio.css`, `dashboard.js`, `engine.js`, `experience.js`, `tests/browser.py` ve `tests/accessibility.py` değişti. SVG düğmeler ve bağımsız mağaza filtresi Chromium klavye testinden geçti. Firefox katalog tekrarında 60 tasarım geçti. İki paket güncellendi. Sonraki adım Firefox üzerinde WebGL olmadan `tests/model_volume.py` testindeki 38.400 üçgenli ürünü sadeleştirilmiş görünümle açmak.

## Yoğun 3B yüzeylerin basit görünümü

`viewer/view.js`, `modelviewer.js`, `tests/model_volume.py` ve CI güncellendi. Sadeleştirilmiş önizleme testi Firefox ve Chromium üzerinde geçti. İki paket yenilendi. Sonraki adım seri Node testini ve üç motorlu genel taramayı sonuçlandırmak. /tmp/view-node, /tmp/qa-{ch,ff,wk}/results ve /tmp/regress-wkcatalog/results izleniyor. Fiziksel cihaz ölçümü açık.

## Mobil kayıt durumu ve yatay düzen

editor.js, team.js, index.html, studio.css, tests/{touch_recovery,local_conflict,team_center}.py, iki görsel ve iki paket güncellendi. Durum için tek canlı bölge korundu. Dört tarayıcı senaryosu üç motorda geçti. Seri Node testi 495/495. Komut ve kanıtlar TEST_REPORT.md içinde. Sırada WebKit korumalı önizlemede doğrudan metin düzenleme, iptal ve geri alma denetimi var. Fiziksel telefon ve elle WCAG doğrulaması açık.

## Korumalı önizlemede metin düzenleme

editor.js, layers.js, studio.css, tests/inline.py, .github/workflows/test.yml ve taşınabilir paketler güncellendi. Üç motorda inline, layers, local_conflict ve touch_recovery geçti. Node 495/495. Sıradaki adım genel tarama ile son paketlerin sonuçlarını birleştirip fiziksel cihaz kontrollerini ayrı izlemek.

## Üç motorlu tarama sonuçları

Genel tarama ve tekrarlar tamamlandı. QA_MATRISI.md, TEST_REPORT.md, TASKS.md ve MASTER_PLAN.md güncellendi. eff36dc üzerinde beş senaryo üç motorda tekrarlandı. Firefox’ta FORMA_TEST_FILES=1 ile browser, layouts ve inline geçti. İki paket yeniden üretildi ve Git ile birebir eşleşti. 139/141 plan maddesi kapalı. Fiziksel telefon bağlı değil. Sonraki işlem CIHAZ_KONTROLU.md ile gerçek cihazda depolama, kurtarma, büyük model belleği ve VoiceOver veya TalkBack denemelerini kaydetmek, ardından elle WCAG incelemesini tamamlamak.

## Klavye tercihleri ve koyu tema

editor.js, studio.css, tests/keyboard.py, tests/accessibility.py, tests/editor.mjs ve CI güncellendi. Kısayol tercihi, odak sırası, koyu görünüm kontrastı ve seçili kontrol işaretleri düzeltildi. Node 495/495, üç motorda klavye, proje merkezi ve 26 görünümde axe taraması geçti. Komutlar ve kalan elle kontrol uyarıları TEST_REPORT.md içinde. Standart HTML ve AVIF paketi üretildi. Sonraki işlem emlak üst menüsünün tüm bağlantılarını görüntü üzerinden tek tek incelemek ve CIHAZ_KONTROLU.md içindeki fiziksel denemeleri yapmak.

## Emlak bağlantı denetimi

tests/keyboard.py ve docs/emlak-odak.png eklentileriyle beş bağlantının ileri ve geri klavye geçişi üç motorda doğrulandı. Sonuçlar TEST_REPORT.md içinde. Sırada CIHAZ_KONTROLU.md kapsamında gerçek mobil tarayıcıda ekran okuyucu, depolama ve kurtarma denemeleri var. Bu ortamda fiziksel mobil cihaz bağlı değil.

## GitHub Actions tarayıcı kurulumu

52690132189 çalışmasında editor ve container geçti. Firefox ve WebKit testlerden önce Ubuntu 26.04 üzerinde kurulumda durdu. .github/workflows/test.yml içinde yalnız preview işini Ubuntu 24.04’e sabitledik. Sonraki adım gönderilen sürümün dört işini gh run view ile denetlemek.

## Logo ve favicon stüdyosu

brand.js, model.js, engine.js, export.js, service.js, index.html, editor.js, studio.css, iki yerel beceri, paketler ve testler güncellendi. Harici bağımlılık eklenmedi. Chromium, Firefox ve WebKit marka akışı geçti. Sırada yerel tariften 24 sektör ve üç seçenekle proje üretimi var.

## Tarifle site oluşturma

assistant.js, brand.js, index.html, editor.js, studio.css, tests/brief.mjs, tests/brief.py ve tests/brand.py güncellendi. Üç motor yerel akışı geçti. Tariften düğün fotoğrafçılığı seçildiğinde ilgisiz yemek örneklerinin gelmesi düzeltildi. Sonraki adım sağlayıcı arayüzü ve taklit uç noktalarla bütçe denetimi.

## İsteğe bağlı model sağlayıcıları

providers.js, assistant.js, index.html, studio.css, tests/providers.py ve tests/brief.mjs güncellendi. Üç tarayıcı benzetilmiş sağlayıcı akışını geçti. 58928b4 için dört GitHub işi geçti. Sonraki adım farklı sektörlerde gerçek ekran görüntülerinden tipografi, içerik ve bölüm düzeni iyileştirmeleri. Harici model ve fiziksel cihaz doğrulaması açık.

## Düğün fotoğrafçılığı için üç tasarım

art.js, presets.js, assistant.js, engine.js, tests/brief.py ve örnek görüntüler güncellendi. 499 Node testi ve üç motorlu tarif akışı geçti. 32c5965 CI başarılı. Sonraki iş bağımsız CMS sayfalarını zamanlamak.

## Bağımsız sayfalar için zamanlı yayın

service.js içinde yayın anını SQLite sayfa kaydında sakladım. Aynı görünürlük kuralı adres, menü ve site haritasında geçerli. tests/scheduled_pages.mjs ve tests/page_settings.py geçti. Sonraki adım editör ve yeni araçlarda tema ve klavye denetimi.

## Editör, SEO önizlemesi ve gerçek yerel bağlantı

editor.js ve studio.css içindeki gezinme ve tema değişiklikleri bağımsız site çıktılarından ayrı tutuldu. providers.js yalnız tek nesne ve izin verilen alanları kabul ediyor. assistant.js içinde SEO düzeltmesi seçili taslağa uygulanıyor. tests/local_model.py ile llama.cpp yerel sunucusu sınandı ve kapatıldı. Ağırlıklar dağıtılmadı. KURULUM.md tekrar adımlarını içeriyor. tests/brief.mjs, tests/providers.py ve tests/accessibility.py genişletildi. 502 Node testi, üç motorda 102 erişilebilirlik taraması ve ZIP bütünlüğü geçti. Komutlar ve modelin Türkçe sınırlaması TEST_REPORT.md içinde.

Sıradaki adım kilitli bölümlerde tarif ile gelen içerik ve görsel değişikliklerini ayrı ayrı sınamak. Ollama ve uzak API bağlantıları benzetimle sınandı. Gerçek cihaz, ekran okuyucu ve sağlayıcı kabulü açık.

## Ollama, kapak koruma ve proje merkezi

assistant.js ve providers.js koruma talimatını ağ isteğinden önce kontrol ediyor. dashboard.js ve studio.css geniş ekranda tek etkin sonucu ayrı gösteriyor. tests/brief.mjs, tests/providers.py, tests/dashboard.py ve tests/local_model.py genişletildi. Node 503/503, üç motorda proje merkezi, benzetimli sağlayıcı ve yerel Ollama SEO testi başarılı. Gerçek Ollama sunucusu yalnız geri döngüye bağlandı ve ardından kapatıldı. Yeniden deneme KURULUM.md içinde. Taşınabilir dosya ve AVIF arşivi oluşturuldu, ZIP doğrulandı.

Sonraki kontrol GitHub Actions sonuçları ve kalan elle denetlenmesi gereken renk karşıtlıkları. Uzak model hesabı ve fiziksel cihaz doğrulamaları açık. Önceki oturumda benzetimle sınırlı olan Ollama SEO akışı artık gerçek modelle sınandı.

## Studio genişlik matrisi ve iş akışı

tests/studio_widths.py ile üç tarayıcıda 198 görünüm karşılaştırıldı. Renk karşıtlığı ölçümleri TEST_REPORT.md içinde. .github/workflows/test.yml içinde checkout, setup-node ve upload-artifact eylemlerinin v6 kaynakları sabit commit kimlikleriyle seçildi. GitHub denetiminde son gönderimin dört işini ve çalışma zamanı uyarılarını kontrol et. Sonraki fiziksel kabul adımları CIHAZ_KONTROLU.md içinde.

## WebKit 18.4 dar ekran düzeltmesi

GitHub çalışması 52809576351 eski WebKit sürümündeki proje merkezi taşmasını gösterdi. studio.css içinde proje merkezinin kendi genişliğini izleyen kapsayıcı sorguları uygulandı. Klasik ve AVIF paketleri yeniden oluşturuldu. WebKit 2158 ile aynı test önce başarısız oldu, sonra geçti. ZIP bütünlüğü doğrulandı. Devam ederken son main çalışmasının durumunu kullan. Gerçek cihaz ve ekran okuyucu testleri ayrıca açık.

## Çizim ve günlük token sınırları

brand.js ve studio.css içinde klavye geçişi ve erişilebilir hücre semantiği eklendi. providers.js ve assistant.js seçili bağlantıyı ve tahmini payı gösterir. Sınırlar ayrıca kaydedilebilir. API anahtarı ve sağlayıcı tercihi kayda alınmaz. KILAVUZ.md kullanım adımlarını, KURULUM.md isteğe bağlı Linux denetimini içerir. 504 Node testi, üç motorda marka, tarif, sağlayıcı ve erişilebilirlik akışları ile Linux AT-SPI okuması geçti. Komutlar ve sınırlar TEST_REPORT.md içinde.

Devam ederken son main çalışmasını doğrula. Sesli okuma, fiziksel mobil cihaz ve ücretli işlem olmadan yapılamayan uzak model denemelerini açık tut. AT-SPI testini gerçek sesli okuma olarak sayma.

## Orca ve asistan önizlemesi

assistant.js ve studio.css ile eksik alanın açıklaması ve çerçeveyi geçme düğmesi eklendi. tests/brief.py ve tests/studio_widths.py üç motorda geçti. GitHub ile aynı WebKit 2158 üzerinde tests/brief.py ayrıca geçti. Klasik dosya ve AVIF paketi güncellendi. Orca 48.1 konuşma günlüğü ve sınırlamalar TEST_REPORT.md içinde. Devam ederken main üzerindeki son GitHub Actions sonucunu incele. Fiziksel telefonda depolama, VoiceOver ve TalkBack ile gezinme, uzak modellerde ücret gerektirmeyen gerçek bağlantı doğrulamaları açık.

### İletişim kanalları

model.js isteğe bağlı whatsapp alanını saklıyor. editor.js, assistant.js ve engine.js bu alanı telefon ve randevudan ayrı işliyor. Eski bookingLink değerleri değiştirilmedi. tests/brief.mjs, tests/site.mjs, tests/workspace.mjs, tests/brief.py ve tests/providers.py güncellendi. Node tam koşusu 506/506, üç motorda iki tarayıcı senaryosu geçti. Canlı hat doğrulaması yapılmadı. Sırada asistanın başlık içindeki sözcükleri komut saymasını önlemek var.

### Hazır metinler ve token bütçesi

assistant.js beş metin alanını komutlardan ayırıyor. providers.js eksik alanları seçiyor. tests/brief.mjs, tests/brief.py, tests/providers.py ve KILAVUZ.md güncellendi. Node tam koşusu 508/508 geçti. Üç motorda asistan ile benzetilmiş sağlayıcı testleri geçti. Yerel dil çözümlemesi kalıp tabanlıdır. Karmaşık olumsuz cümlelerin her çeşidi desteklenmez. Sonraki adım 320 × 256 görünümde büyütülmüş yazı aralığıyla tarif alanına klavye odağını düzeltmek.

### Küçük ekranda tarif alanı

assistant.js içinde odak kaydırması ve tests/brief.py içinde küçük görünüm denetimi eklendi. Üç motorda geçti. İki dağıtım yeniden üretildi, AVIF ZIP bütünlüğü ve çıkarılmış pakette Chromium akışı doğrulandı. Sırada son main koşusundaki dört GitHub Actions işini kontrol etmek ve kalan cihaz kontrollerini ayrı izlemek var.

### Asistan hata metni

assistant.js hata metnini alanın yanında gösteriyor. tests/brief.py erişilebilir açıklamayı ve durum alanını ayrı doğruluyor. Üç tarayıcıdaki asistan testi ve iki Orca telefon uyarısı kontrolü geçti. Taşınabilir HTML ve AVIF paketi yeniden üretildi. 4ef2163 için GitHub Actions dört işi geçti. Sonraki adım son sürümün CI sonuçlarını kontrol etmek. Fiziksel mobil depolama, ekran okuyucu ve gerçek uzak model kabulü hâlâ açık. Cihaz sağlandığında CIHAZ_KONTROLU.md içindeki boş profille kayıt ve kurtarma akışından başla.

### Çevrilen kapaklarda dil ve yön

Önceki 5d6f1ea için dört GitHub işi geçti. model.js isteğe bağlı copyLanguages alanını doğruluyor. editor.js ile elle seçilebilen diller assistant.js ve providers.js üzerinden çeviriye bağlandı. engine.js ve service.js etiketleri bağımsız çıktıda ve panel güncellemesinde koruyor. tests/site.mjs, tests/commerce.mjs, tests/providers.py ve tests/brand_atspi.py güncellendi. İki paket yeniden üretildi.

Node tam koşusu 509/509 geçti. Üç motorda tests/brief.py ve tests/providers.py geçti. AT-SPI üç dili ve iki yönü doğruladı. Bu özellik tüm siteyi çevirmiyor. Fiziksel cihaz ve gerçek uzak model denemeleri açık. Sonraki adım son main koşusunda editör, iki önizleme ve Docker işlerini denetlemek. Fiziksel cihaz sağlandığında CIHAZ_KONTROLU.md üzerinden depolama ve ekran okuyucu kabulüne devam et.

### Ekip yöneticisinin ortak API anahtarı

4404935 için dört GitHub işi geçti. accounts/assistant.mjs, team.mjs, accounts/ui.js, team.js, providers.js ve studio.css ortak asistanı bağladı. Dockerfile ve .dockerignore hesaplı imaja sunucu modülünü ekliyor. backup.js ortak anahtarı ekip yedeğinden temizliyor. İki paket yeniden üretildi.

Node 24 ile `node --test test.mjs tests/*.mjs` 511/511 geçti. tests/shared_assistant.mjs kota ve yetkileri, tests/accounts.py Chromium’da gerçek oturumları ve benzetilmiş sağlayıcıyı doğruladı. Firefox ile WebKit’te ortak asistan akışı, üç motorda tests/providers.py ve tests/brief.py geçti. Docker hesaplı imajı npm_ca ile derlendi ve yalıtılmış sunucu açıldı. Gerçek sağlayıcı harcaması yapılmadı.

Sonraki adım son main koşusunun dört işini kontrol etmek. Gerçek sağlayıcı ve fiziksel cihaz doğrulaması açık. Sunucunun kök adresi editörü açar. Ayrı bir FormaStudio tanıtım sayfası eklenmedi.

## Ana sayfa, kompozisyonlar ve kart hareketi

index.html ile home/ tanıtım sayfasını, studio.html geliştirme editörünü içerir. team.mjs ve accounts/ui.js giriş ve eski e-posta bağlantılarını yönlendirir. model.js, art.js, engine.js, experience.js, typefaces.js, export.js ve service.js kompozisyonları ve çevrimdışı yazıları taşır. editor.js ve layers.js üzerinden aynı bölümdeki uygun kartlar doğrudan sıralanır. Yerleşim kilitleri ve gruplar korunur.

Doğrulama için node build.mjs, node --test test.mjs tests/*.mjs, python tests/home.py, python tests/card_order.py ve python tests/catalog_layouts.py çalıştır. Tarayıcı sonuçları TEST_REPORT.md içinde. AVIF paketi için node avif/build.mjs ve python avif/package.py kullan. Sonraki adım mimarlık ve otel şablonlarının masaüstü ve mobil ekranlarını karşılaştırıp görsel odak ve içerik sırasını iyileştirmek. Gerçek sağlayıcı ve fiziksel telefon doğrulaması ayrıca bekliyor.

## İkinci kapak incelemesi

experience.js, model.js, art.js ve presets.js içindeki üç tasarım güncellendi. Lale Su için ana sayfa bağlantısı tests/home.py ile doğrulandı. Düğün tarifinde görsel seçimi artık menü biçimi yerine kompozisyona bağlı. Sonraki adım tüm sektörlerde tasarım üretimini sektörle eşleştirmek.

## Ortak üretim motoru ve sihirbaz

model.js, experience.js ve engine.js standart yerleşimler için sektör görsellerini, renk kontrastını ve başlık ölçeğini hesaplar. art.js ve presets.js iki yeni çizim içerir. editor.js ve studio.css fotoğraflı karşılaştırmayı, assistant.js tarifle yerleşim değişikliğini uygular. Yeni testler tests/site.mjs ve tests/generator.py içindedir. Komutlar node --test test.mjs tests/*.mjs, python tests/generator.py, python tests/catalog_layouts.py ve python tests/layouts.py. Sonuçlar TEST_REPORT.md içinde.

Bir sonraki adım kapak sonrası bölümlerin görsel ritmini sektörlere göre değerlendirmek. Fiziksel cihaz ve gerçek uzak model doğrulaması bekliyor. Önceki standart görünümü korumak için visualVersion alanını eski kayıtlara topluca ekleme.

## Boş sayfa ve bilgi girişi

`model.js` içindeki sayfa düzeyinde `canvas` seçeneği kapak ve iletişimi isteğe bağlı yapar. Eski projelerde her ikisinin doğrulaması korunur. `editor.js`, `layers.js` ve `studio.css` ortak bilgi formunu, boş alanı ve sürükleme işaretlerini yönetir. `engine.js`, `service.js` ve `assistant.js` eksik bölümleri hesaba katar. İpucu yalnız önizlemenin belgesine eklenir. `node build.mjs`, `node avif/build.mjs`, `python3 avif/package.py` ve ZIP bütünlük denetimi çalıştırıldı.

`tests/blank.py` üç tarayıcıda ve Firefox dosya modunda geçti. `tests/browser.py`, `tests/home.py`, `tests/generator.py` ve `tests/layouts.py` Chromium'da geçti. Ayrıntılar TEST_REPORT.md içinde. Yeni test GitHub Actions akışına da eklendi.

Sonraki adım dokunmatik ekranda uzun basma ile sayfa kaydırmanın çakışıp çakışmadığını fiziksel cihazda ölçmek. Şimdilik dokunarak ekleme ve oklarla sıralama kullanılabilir.

Son derlemede `node --test test.mjs tests/*.mjs` ile 513 test geçti.

## Sektöre göre üretim ve ortak tasarım

`model.js` içinde `generate` seçki ve isteğe bağlı ikinci bölüm üretir. `directProject` yeni projelerde `editorial:1` değerini ayarlar. `verifyProject` bu değeri yalnızca sayısal 1 için korur. Eski projelere örnek içerik eklenmez. `experience.js` bölüm düzenlerini, `engine.js` yayın ve önizlemeyi, `editor.js` sihirbaz ve iletişim başlığını, `art.js`, `presets.js` ve `photos.js` yerel görselleri sağlar. Kapakları değişen üç örneğin tanıtım görselleri home dizininde yenilendi.

Node.js testleri ve Chromium kontrolleri TEST_REPORT.md içinde. `node build.mjs`, `node avif/build.mjs`, `python3 avif/package.py` ve `python3 -m zipfile -t indir/FormaStudio-AVIF.zip` çalıştırıldı. Yeni görseller temsili ve bazı şablonlarda ortaktır. Sihirbaz seçkisi bağımsız bir kopyadır. Sonraki adım, kaynağa bağlı seçki seçeneğini satış ve stok kaydı çoğaltmadan eklemek ve değişen fiyatın her iki yerde göründüğünü doğrulamak.

## Sektör kapakları ve mobil gezinme

Önceki 96 başlangıçta 51 ayrı kapak vardı. photos.js ve model.js içinde 45 WebP ve Türkçe açıklamaları yeni proje üretimine bağlandı. Yeni katalog projelerinde menü eşiği tanımlandı. experience.js sade kartların düzenini değiştirir. home dizinindeki Avlu, Sahan ve Adım önizlemeleri yenilendi. Eski projelerin görsel verisi dönüştürülmez.

tests/site.mjs içindeki tekrar denetimi sihirbaz ve katalogdaki varsayılan başlangıçları kapsar. Test komutları TEST_REPORT.md içinde. Yeni temsili görseller 490 piksel genişliğindedir. Sonraki adım geniş kapaklar için yüksek çözünürlüklü seçenekleri taşınabilir dosya boyutu ve çevrimdışı kullanım açısından değerlendirmek.

Program günlerine metin uzunluğuna göre yer açıldı. tests/catalog_layouts.py artık başlığın yanında program etiketlerinde de kelime bölünmesini denetliyor. Dokuz genişlikte 648 kontrol geçti.

## Üretilen sitelerde görünüm

model.js, editor.js, engine.js ve experience.js ile üst çubuk zemini, ziyaretçi düğmesi ve başlangıç tercihi bağlandı. Düğme kapalıyken tema kodu pakete girmez. tests/motion.py gerçek ZIP, tests/site.mjs proje doğrulama ve koşullu çıktı kapsamını genişletti. Tarayıcı tercihi için depolama engeli kalıcı seçimi sınırlar. Sonraki kontrol özel kart renklerini ve müşteri logolarını iki görünümde örneklemek.

## Marka görünümü, kapak ve tema

model.js seçimleri ve renkleri doğrular. editor.js ve studio.css içinde logo önizleme, boyut, zemin ve fotoğraftan üst çubuk rengi seçimi var. engine.js ve experience.js erişilebilir marka adını, kart renklerini ve gündüz/gece zeminlerini çıktıya taşır. Başlangıçtaki tasarım renkleri seçeneği ilk açılışta özel zeminleri kullanmaz.

tests/site.mjs ve tests/motion.py ile veri doğrulama, klavye, ZIP ve yeniden açma denetlendi. KILAVUZ.md kullanım adımlarını içerir. Sonraki adım çok sayfalı projelerde her sayfanın farklı kapağı için üst çubuk renginin ayrı belirlenmesini değerlendirmek. Şimdiki seçim site genelinde ortaktır.

## Sektör iç sayfaları ve mobil kurulum

- model.js yeni projelerde 24 sektöre göre iç sayfa içeriği, kapak seçimi, öneri ve favori ayarlarını üretir. engine.js ve experience.js bu düzenleri, yerel renkleri ve tema seçimini işler. Özel seçenek bulunmayan eski sayfalar genel ayarları izler.
- studio.html, studio.css ve editor.js hızlı başlangıcı, mobil tutamacı ve sayfa denetimlerini içerir. photos.js dört büyük kapak ve mobil türevlerini taşır. export.js ve service.js mobil kopyaları ZIP ve sunuculu siteye ekler. Tek HTML sürümü ana görseli kullanır.
- tests/page_design.py, tests/site.mjs, tests/editor.mjs, tests/sector_pages.py, tests/site_performance.py ve .github/workflows/test.yml güncellendi veya eklendi. Sonuçlar TEST_REPORT.md içinde. `FORMA_CAPTURE=1 python3 tests/sector_pages.py` görsel inceleme dosyalarını test-output/sector-pages içine yazar.
- Sonraki iş diğer küçük sektör fotoğraflarını gerçek gösterim boyutlarına göre sıralamak ve mobil türevleriyle yenilemek. İlk dört yüksek çözünürlüklü örnek çevrimdışı dosyayı büyüttü. Gerçek ağ ve insanlarla görev tamamlama çalışması bekliyor.

## Mobil ağ taraması

`python tests/site_performance.py --mobile` ile 24 örnek, varsayılan komutla 18 açılış geçti. İlk denemede tema betiğinden erken okunan düğme için sayfa yüklenmesi bekleniyor. TEST_REPORT.md ölçüm koşullarını içerir. Sonraki adım restoran kapaklarının aktarım boyutunu görsel ayrıntıyı koruyarak düşürmek.

## Kapak ve kart aktarımı

photos.js ve model.js ile üç yeni kapak ve portre düzeni, export.js ile hazır kartların küçük kopyaları, service.js ile metin dosyalarında isteğe bağlı gzip eklendi. tests/commerce.mjs ve tests/site.mjs yeni davranışları denetliyor. Standart HTML ve AVIF paketi yenilendi. Test komutları ve aktarım sonuçları TEST_REPORT.md içinde.

Sonraki adım fotoğrafçılıkta ağ isteklerini tek tek karşılaştırmak, küçük sektör kapakları için boyut önceliklendirmesini sürdürmek. Taşınabilir HTML yaklaşık 7,9 MB. Yeni örnekleri eklerken dosya boyutunu izle. İnsanlarla kullanılabilirlik ve genel ağ üzerinden performans henüz ölçülmedi.

## Fotoğrafçılık ve seyahat

photos.js, model.js ve tests/site.mjs güncellendi. Fotoğrafçılık sayfasındaki ek istek yelkenli kartına aitti. Yüksek çözünürlüklü görseli ve mobil kopyasını ekledik. Son mobil aktarım kontrolü 24 sektörde de düşüş gösterdi. TEST_REPORT.md sonuçları, sınırlamaları ve komutları içerir. Sonraki adım kalan küçük görselleri listeleyip taşınabilir dosyayı büyütmeden öncelikli sektörlerde çözünürlük artırma seçeneklerini incelemek. HTML yaklaşık 8 MB.

## Çözünürlük ve dört büyük kapak

editor.js yayın kontrolünde her sayfanın ana ve özel mobil kapaklarını ayrı ölçüyor. En az %25 büyüme olduğunda en yüksek büyütme gerektiren ekran için tek öneri üretiyor. photos.js dört ana ve dört mobil görsel içeriyor. tests/site.mjs ve tests/page_design.py kapsamı genişledi. FormaStudio.html ve indir/FormaStudio-AVIF.zip üretildi. Ölçümler ve komutlar TEST_REPORT.md içinde.

Sıradaki öncelik 1440 pikselde iki kat büyüyen çömlekçi görseli, ardından dergi ve portföy kapakları. Her yenilemede taşınabilir dosya boyutunu izle. Yayın kontrolü CSS pikseli üzerinden çalışıyor. Fiziksel cihaz ve katılımcı testi bekliyor.

## Tarifi deneyerek oluşturma

assistant.js sektör önerilerini ve olumsuz istekleri ayırıyor. Yeni projede briefSeed işletme içeriğini seçip üç düzen uyguluyor. Açık proje düzenlemeleri bu başlangıçtan geçmiyor. photos.js altı görseli ve telefon kopyalarını taşıyor. FormaStudio.html ve indir/FormaStudio-AVIF.zip üretildi.

tests/brief.mjs, tests/site.mjs, tests/brief_sites.py, tests/site_load.py ve .github/workflows/test.yml ile denetimler genişledi. TEST_REPORT.md komutları, ölçümleri ve tarayıcı sınırlarını içeriyor. 525 Node testi, sekiz tarifte 24 tasarım ve üç yerel sunucuda 384 okuma geçti.

Sonraki iş kullanıcı tarafından verilen gerçek ürün adları ve ücretleri için yerel, doğrulamalı alanlar eklemek. Katalogda olmayan işlerde otomatik örnek içerikleri yayın öncesinde kullanıcı düzeltmeli. Fiziksel telefon, gerçek katılımcılarla kullanılabilirlik, uzak ücretli servisler ve genel ağ ölçümleri açık. Diğer küçük kapaklarda ve çevrimdışı dosya boyutunda çalışma sürüyor.

## İşletme bilgilerini tariften aktarma

assistant.js tanınan satırları yerelde doğruluyor. Yeni projede örnek kartlar verilen listeyle değişir. Açık projede güncelleme koda veya ada göre yapılır. İşlem kaynak projeyi değiştirmeden hazırlanır ve onaydan sonra geri alınabilir. Tarifteki yardımcı veri proje şemasına eklenmedi. model.js içindeki doğrulama ve kuruş hesabı kullanılıyor.

tests/brief.mjs ile sunuculu paketin ürünleri, tests/brief_details.py ile mağaza oluşturma, değişiklik, kayıt ve ZIP doğrulandı. .github/workflows/test.yml üç tarayıcı işinde yeni akışı çalıştırır. KILAVUZ.md örnekleri, TEST_REPORT.md komutları içeriyor. FormaStudio.html ile indir/FormaStudio-AVIF.zip yeniden üretildi.

Sonraki adım aynı işletme için iki ayrı ürün bölümü bulunduğunda kullanıcıya önizlemede hedef seçtirmek. Şu an yanlış bölümü değiştirmemek için işlem durur. Serbest anlatım, gerçek katılımcılarla değerlendirme ve fiziksel telefon ölçümleri açık.

## Seçki ve tarif hedefleri

model.js ve editor.js içinde sihirbaz mevcut recordSource bağlantılarını kullanıyor. assistant.js bölüm kimliğiyle hedef seçimi ve tek paragraf desteği kazandı. tests/linked_home.py CI kapsamına alındı. tests/site.mjs, tests/brief.mjs ve tests/brief_details.py genişletildi. İki taşınabilir paket üretildi. 533 Node testi ve beş Chromium akışı geçti. Komutlar TEST_REPORT.md içinde.

Sonraki iş fotoğraf paketlerinin hangi noktada yüklendiğini ölçüp çevrimdışı açılışı koruyarak gereksiz yüklemeyi azaltmak. Fiziksel cihaz ve katılımcı ölçümleri ayrı kalıyor.

## Galeri açılışı ve büyük medya yedeği

editor.js ilk açılışta kart başlıklarını hazırlar. Kaydırma, arama veya odakla ilgili şablon oluşturulur. tests/starters.py, tests/media_volume.py ve tests/home.py ile GitHub görevleri güncellendi. Mobil benzetimde 75 kartın 5 tanesine başlangıçta görsel atandı. İki ayrı profilde sürüm ve görseller geri yüklendi. Üç motorda galeri ve bağlı ana sayfa sınandı. TEST_REPORT.md ölçüm yöntemini açıklar. HTML ve AVIF sürümleri yeniden üretildi.

Sonraki adım ürün detayına doğrudan bağlantıyı ve varsa varyant seçimini sunuculu çıktı üzerinde tek kartta sınamak. Fiziksel testler ve dış servis doğrulamaları ayrı izleniyor.

## Ürün bağlantısı, hızlı sepet ve özel iş bilgileri

experience.js ürün kodunu aynı sayfadaki hızlı görünüme bağlar. tests/variants.py üç tarayıcıda statik ve Node çıktıları ile geçti. editor.js gözlemcisiz açılış yolunu kullanabilir. tests/accounts.py Chromium'da dört özel alanın müşteri ve tasarımcıdan ayrıldığını, yetkili kayıtta korunduğunu doğruladı. Node 533/533 geçti. Taşınabilir dosyalar yeniden üretildi.

Sonraki adım müşteri onayı, içerik yayını ve görsel çeşitlilik için açık kabul maddelerini güncel testlerle karşılaştırmak. Harici hizmet, fiziksel cihaz ve katılımcı doğrulamaları ayrıdır.

## Sabit içerik karşılaştırması

assistant.js, experience.js, photos.js, tests/brief_compositions.py, tests/site.mjs ve tests/layers.py güncellendi. Sektörler aynı içerikle 144 görünümde incelendi. HTML ve AVIF paketleri oluşturuldu. 534 Node testi ve Chromium kapak karşılaştırması geçti. tests/brief_compositions.py ekranları test-output/brief-compositions içine kaydeder. Beş kapağın boyutları THIRD_PARTY_LICENSES.md içinde.

Sıradaki işlem sunuculu blogun kategori bilgisini taslaktan yayına ve geçmiş sürüme bağlamak. Kategori Studio'da düzenlenebiliyor, sunucu panelinde alan eksik.

## Blog kategorisi

service.js yeni yazı ve düzenleme formlarında mevcut tag alanını kullanır. Yayımlanmayan değerler ziyaretçiye verilmez. tests/publishing.py Chromium ile kategori, sürüm ve yetki denetiminden geçti. KILAVUZ.md ve FEATURE_MATRIX.md güncellendi. İki dağıtım dosyası yeni kaynakla derlendi.

Sıradaki kontrol üç tarayıcıdaki son erişilebilirlik, medya ve yetki ölçümlerini QA_MATRISI.md ile karşılaştırıp GitHub Actions durumunu kaydetmek. Fiziksel cihaz, katılımcı, gerçek e-posta ve uzak model ölçümleri yerel testlerden ayrıdır.

## Gerçek modelde sohbet yanıtı ve teslim kontrolleri

- providers.js ve assistant.js artık özür veya talimat tekrarı içeren önerileri ayıklıyor. Yeni projede yerel sonuç korunuyor. Açık projede kullanıcıya uyarı gösteriliyor. Aynı model ve tarif tekrar seçildiğinde önbellek ikinci isteği önlüyor.
- Chromium ile tests/providers.py, tests/local_model.py ve ayrı kafe denemesi yapıldı. tests/brief.mjs denetimleri geçti. Node paketinde 535 test geçti. FormaStudio.html ile indir/FormaStudio-AVIF.zip yeniden üretildi. QA_MATRISI.md üç tarayıcıdaki sonuçları, TEST_REPORT.md modelin sınırlamalarını içeriyor.
- Son commit için GitHub Actions üzerindeki editor, container ve iki preview işinin sonucunu kontrol et. Sonrasında CIHAZ_KONTROLU.md adımlarını fiziksel telefonlarda uygula. Katılımcı deneyleri, ücretli sağlayıcı, canlı ödeme ve üretim performansı yerel ölçümlere dahil değildir.

## Mobil menü ve yazı tipi yükleme

ea5978d için GitHub Actions 53238712547 dört işi de geçti. engine.js ile experience.js dar ekranda menünün ilk çizimini ve etkileşim durumunu koruyor. export.js sunucu paketinde sayfaya ait yazı tiplerini önceden yüklüyor. tests/site.mjs ve tests/navigation.py güncellendi. TEST_REPORT.md içinde dört sayfanın karşılaştırması yer alıyor. FormaStudio.html ve AVIF paketi yeniden üretildi.

Sıradaki denetim bu sürümün GitHub Actions sonuçları ve tests/metrics.py ile yerel mobil performans tekrarlarıdır. Fiziksel telefon ve katılımcı testleri ayrı izleniyor.

## Mobil ölçümler ve sürekli doğrulama

e5fb81d sürümündeki mobil sonuçlar ve önceki sürümle karşılaştırma docs/mobil-performans.csv ve TEST_REPORT.md içinde. On bir örneğin ortanca performansı 97–100. GitHub Actions 53271692419 ilk denemesinde editör, Docker ve Firefox geçti. Ubuntu indirmesi yüzünden WebKit işi zaman aşımına uğradı ve yeniden başlatıldı. .github/workflows/test.yml dosyasında WebKit süresi artırıldı ve tests/navigation.py iki ek motorda etkinleştirildi. Ürün kodu ve paketler e5fb81d ile aynı.

Yeni çalıştırmanın dört işini kontrol et. Ardından CIHAZ_KONTROLU.md içindeki fiziksel cihaz ölçümlerini gerçek donanım sağlandığında kaydet. Yerel testlerle doğrulanamayan katılımcı, uzak sağlayıcı ve üretim kontrolleri MASTER_PLAN.md içinde açık.

## Ticari hazırlık · İlk uygulama

backup.js, team.mjs, service.js ve compose.yaml günlük kopyaları destekliyor. accounts/assistant.mjs ve accounts/ui.js ekip bütçesini yönetiyor. model.js ve editor.js ürün kombinasyonları ve 8 MiB model yüklemesini destekliyor. Paketler yeniden derlendi. 540 Node testi ile üç Chromium akışı geçti. Komutlar ve sınırlar TEST_REPORT.md ile KURULUM.md içinde. Sırada TICARI_PLAN.md kapsamındaki site geneli arama, işletme metinleri ve lisans envanteri var.

## Ticari hazırlık · Arama ve yasal bilgiler

model.js, editor.js, engine.js, export.js ve service.js site araması ile işletme metinlerini saklıyor ve yayımlıyor. Arama ve varyant testleri üç motorda geçti. 541 Node testi, yerel yük ve lisans kontrolleri TEST_REPORT.md içinde. 632fece için WebKit ilk açılışta 7 saniyeyi aştı. tests/navigation.py ilk yükleme süresi güncellendi. Sırada kargo tarifeleri ve sipariş işlemleri var.
