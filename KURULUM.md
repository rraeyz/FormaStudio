# FormaStudio kurulumu

[Tek kişilik kullanım ve Linux menü kısayolu](README.md#hemen-aç)

Tek dosyalı editör, ortak proje sunucusu ve bir müşteriye teslim edilen site ayrı çalışır. PayTR seçilmedikçe çevrimiçi ödeme hizmetine bağlantı kurulmaz.

| İhtiyaç | Başlangıç | Veri |
| --- | --- | --- |
| Tek kişilik editör | FormaStudio.html | Tarayıcı profili ve elle alınan JSON yedekleri |
| Ekip editörü | Repo kökünde node team.mjs | team.sqlite |
| Müşteri sitesi | Açılmış sunuculu ZIP içinde node server.mjs | requests.sqlite |

## Ekip editörü

Kaynak kodunu indir ve Node.js 24 ile depo kökünde çalıştır.

```sh
node team.mjs add atolye idris editor
node team.mjs add atolye kontrol viewer
node team.mjs
```

İlk iki komut birer 30 günlük erişim anahtarı üretir. Anahtarı yalnızca ilgili kişiye güvenli kanaldan ilet. [Ekip editörünü aç](http://127.0.0.1:3100) ve **Ekip** menüsünde anahtarla bağlan. Bir alanın tüm üyeleri o alandaki tüm kayıtları ve özel notları görebilir. Müşterilere düzeltme formu göndermek için çevrimdışı içerik panelini kullan.

- **Editor** kayıt ve sürüm ekler. **Viewer** sunucuya yazamaz, açtığı içeriği okuyabilir ve dışa aktarabilir.
- Yerel bir projeyi taşımak için önce tek kişilik editörde JSON yedeği al. Ekip menüsünden sekmedeki projelere geçip JSON aç ve **Aktif projeyi ekibe kaydet** seçeneğini kullan.
- Ortak kayıtlar elle kaydedilir. Yeni sürüm varsa sunucu eski çalışma üzerinden kaydı reddeder. Ayrı proje olarak saklayıp güncel sürümü açabilirsin. Geçmişteki son 50 sürüm görüntülenir. Eski bir sürümü açmak bağımsız bir kopya oluşturur.
- Sekme yenilenince kaydedilmemiş işler ve oturum anahtarı unutulur. Anahtar süresi dolduğunda önce `node team.mjs revoke atolye idris`, sonra yeni anahtar için `node team.mjs add atolye idris editor` çalıştır. İptal, sonraki isteklerden itibaren geçerlidir.
- İstek başına 16 MB sınırı vardır. Yüksek çözünürlüklü görselleri küçült. Sürüm geçmişi alan tüketir. Sunucuyu durdurup veri dosyasını yedekle.

Docker seçeneği için depo kökünde `docker compose up --build -d` çalıştır. Kullanıcı oluştururken aynı veri birimine erişmek için `docker compose exec studio node team.mjs add atolye idris editor` kullan. İnternete açarken HTTPS ters vekili, ayrı alan adı, erişim ve hız sınırı ile `PUBLIC_ORIGIN` ayarını hazırla. Dış adresin sonunda eğik çizgi olmasın.

## İşletme paneli

**Site → Sunucu hizmetleri** altında ihtiyaç duyulan özellikleri seçip **Sunuculu site** paketini aç. Yönetim paneli isteğe bağlıdır. Node.js 24 ile paket klasöründe `node server.mjs key` çalıştır. Üretilen anahtarı sunucunun `FORMA_ADMIN_KEY` ortam değişkenine kaydet. Anahtarı koda veya herkese açık dosyalara ekleme.

```sh
node server.mjs
```

[Yerel işletme panelinde](http://127.0.0.1:3000/panel.html) anahtarla giriş yap. Anahtar tüm taleplere ve stok hareketlerine erişim verir. Listeyi yenile, başvuru koduyla ara veya duruma göre filtrele. Kapalı, ödenmiş ya da inceleme gerektiren işlemlerde iptal kısıtları vardır. Anahtarı değiştirdikten sonra sunucuyu yeniden başlat.

Özet düğmeleri ilgili kayıtları açar ve aramayı temizler. Sayaçlar tüm kayıtları kapsar. Talepler 24 kayıtlık sayfalarda listelenir. Tarih sırasını değiştirdiğinde ilk sayfaya dönersin. Stok takibi yapılmıyorsa stok alanı gizlenir. **Durum geçmişi** bu sürümden itibaren kaydedilen değişiklikleri gösterir. Daha önce alınmış taleplerin eski durumları tahmin edilmez. Bir kayıt başka bir ekranda değişirse yenileyip son durumunu incele.

Docker ile kurulum için açılmış ZIP klasöründe `docker compose up --build -d` kullan. Bu servisin adı `site`, ekip editörünün adı `studio` olur. Her müşteri için ayrı klasör ve farklı Compose proje adı seç. Aynı makinede birden çok mağaza çalışacaksa yerel bağlantı noktalarını ayır. Konteynerlerde veriler /data biriminde tutulur. Veri birimini silme. Tek makinede bir mağaza için tek sunucu örneği hedeflenir.

## Stok ve sipariş

1. Ürün vitrini öğesine sabit ve benzersiz bir SKU ver. Örneğin `kupa-01`. Fiyatı `650,00 ₺` biçiminde yaz. Binlik ayraç kullanma.
2. Başlangıç adedi boşsa stok sınırı uygulanmaz. Sıfır, ürünün tükendiğini belirtir. Aynı SKU yeniden yüklendiğinde veritabanındaki miktar korunur. Dışa aktarma sırasında harici bir ödeme düğmesi eklediysen bu bağlantı sepetten bağımsız çalışır.
3. Yönetim panelinde artış veya azalış gir. Örneğin `-2` satılabilir miktarı iki azaltır. Komut satırında `node server.mjs stock` listeyi gösterir, `node server.mjs stock kupa-01 10` miktarı doğrudan 10 yapar.
4. Talep kaydedilince stok ayrılır. Normal sipariş iptali adedi geri verir. Birden fazla ürünün herhangi birinde stok yetersizse hiçbirinin miktarı değişmez.

## PayTR ile isteğe bağlı ödeme

PayTR iFrame entegrasyonu tek çekim TL içindir. Harici ödeme bağlantısıyla eşzamanlı kullanmak çift ödeme riski doğurabilir. PayTR sepeti kullanılan ürünlerde ayrıca ödeme bağlantısı verme.

| Sunucu ayarı | Kullanım |
| --- | --- |
| PAYTR_ID, PAYTR_KEY, PAYTR_SALT | Mağazaya ait sağlayıcı bilgileri. Yalnızca sunucuda sakla. |
| PAYTR_MODE | Varsayılan test. Sadece `live` değeri gerçek ödeme isteği açar. |
| PUBLIC_ORIGIN | Örneğin `https://magaza.example.com` |
| TRUST_PROXY | Yalnızca güvenilir ters vekil istemcinin X-Real-IP değerini kendisi yazıyorsa 1 kullan. |

PayTR panelinde bildirim adresini `https://magaza.example.com/api/paytr` olarak kendi alan adına uyarlayıp tanımla. Ödeme ekranı dönüş sayfası siparişi onaylamaz. İmzalı bildirimde sipariş, tutar, para birimi ve çalışma modu denetlenir. Test siparişi, hata veya 45 dakikalık süre aşımı stoğu geri verir. Tutar uyuşmazlığı ve gecikmiş başarı bildirimleri inceleme gerektirir. İnceleme kayıtlarını sağlayıcı paneliyle karşılaştır. Gerçek para iadesi, otomatik kargo entegrasyonu, fatura ve otomatik işlem mutabakatı kapsam dışındadır.

Gerçek işlemleri açmadan önce sağlayıcının test ortamında doğrulamayı, IP aktarımını, bildirim tekrarlarını ve sipariş sayfasını denetle. Yerel otomatik testler sağlayıcıyı taklit eder. Resmî belgeler için [ödeme formu](https://dev.paytr.com/iframe-api/iframe-api-1-adim) ve [sonuç bildirimi](https://dev.paytr.com/iframe-api/iframe-api-2-adim) sayfalarına bak.

## İnternete açmadan önce

Paketleri özel klasörlerde sakla. HTTPS, yedekleme, ters vekil, hız sınırları, kullanıcı ve müşteri verilerinin saklama süreleri, bildirim metinleri ve silme süreci işletmeye göre yapılandırılmalıdır. Veritabanını, gizli anahtarları ve JSON proje yedeklerini statik sunucunun erişebileceği bir dizine koyma. Her müşterinin kendi veri dosyasını ve alan adını kullan.


## Randevu takvimi

**Site → Sunucu hizmetleri → Randevu takvimi** bölümünde çalışma günlerini ve Türkiye saatiyle açılış ve kapanış saatlerini seç. Kapalı tarihleri her satıra bir tarih gelecek şekilde gir (örneğin `2027-01-01`). Geçersiz tarihler sunuculu ZIP oluşturulmasını engeller.

Randevu süresi 15, 30, 45, 60, 90 veya 120 dakikadır. Saatler açılıştan itibaren bu aralıkla sıralanır. Kapanışa sığmayan son aralık sunulmaz. Onay bekleyen kayıtlar da kapasite kullanır. İptal edilen kaydın yeri açılır.

Takvimi güncellemek için sunuculu paketi yeniden üret. Aynı SQLite veritabanını koru ve önce yedek al. Çalışma günlerinin değişmesi mevcut randevuları iptal etmez. Eski sürümde açılan kayıtlar 60 dakika kabul edilir. Yeni kayıtlar oluşturuldukları andaki süreyi korur.

## Kargo ve müşteri takibi

**İşletme paneli → Talepler** içinde siparişi onayla. Gönderi taşıyıcıya teslim edildiğinde **Kargo bilgisi ekle** bölümüne firma ve takip kodunu yaz. Kaydetmeden önce kodu kontrol et. Gönderilmiş siparişin takibi ikinci kez kaydedilemez. Teslimatı doğruladığında **Teslim edildi** seçeneğini kullan. Kargoya verilen siparişin stoğu iptal düğmesiyle geri alınamaz. Kargo firmasıyla otomatik veri alışverişi yapılmaz.

Müşteri, sunuculu sitede **Talebimi takip et** alanına ilk başvuruda aldığı kodu ve aynı e-postayı girer. Kargo firmasının takip numarası ayrı bir bilgidir. İşletme panelinde, müşterinin talep kodu veya kargo takip numarasıyla arama yapılabilir. Onaylı randevularda müşteri takvim dosyası indirebilir. Daha sonra yapılan iptaller indirilen takvim kaydını otomatik olarak güncellemez.

## SQLite yedeği ve geri yükleme

Node.js 24 kullan. İlk çalıştırmada güncel tablolar oluşturulur. Eski sürümden geçerken önce servisi kapatıp mevcut veri dizininin kopyasını al. Komutları sunucu kullanıcı hesabıyla ve yalnızca güvendiğin yedekler için çalıştır. Örnekteki klasör önceden oluşturulmuş, yazılabilir ve web kökünün dışında olmalıdır.

```sh
node team.mjs backup /data/ekip-01.sqlite
node team.mjs verify /data/ekip-01.sqlite
FORMA_DB=/data/ekip-yeni.sqlite node team.mjs restore /data/ekip-01.sqlite

node server.mjs backup /data/site-01.sqlite
node server.mjs verify /data/site-01.sqlite
FORMA_DB=/data/site-yeni.sqlite node server.mjs restore /data/site-01.sqlite
```

- Ekip komutlarını depoda, müşteri komutlarını ilgili sunuculu ZIP klasöründe çalıştır. Yedek alırken servisle aynı FORMA_DB ayarını kullan. Yedekleme çalışan SQLite veritabanından tutarlı bir kopya alır. Her seferinde yeni dosya adı kullan.
- Doğrulama SQLite bütünlüğünü ve beklenen tabloların varlığını kontrol eder. Dosyanın müşteriye ait olduğunu ayrıca doğrula. Yedek şifrelenmez. Güvenli bir kopyasını ayrı bir depoda sakla. Uygulama dosyalarını, yapılandırmayı ve anahtarları ayrıca koru.
- Geri yükleme mevcut dosyanın üzerine yazmaz. Geçişten önce hizmeti durdur, yeni dosyadaki kayıtları incele ve hizmetin FORMA_DB değerini yeni yola ayarla. Son yedekten itibaren gelen sipariş, ödeme ve randevuları karşılaştır. Ödeme kayıtlarını sağlayıcıyla doğrulamadan canlı mağazayı açma.
- Ekip projeleri ve sürümleri korunur. Eski erişim anahtarlarının yeniden etkinleşmemesi için geri yüklenen kopyadaki üyelikler silinir. Yeni dosyayı kullanarak her kullanıcı için yeniden `add` çalıştır.
- Docker içinde komutlara `docker compose exec studio` veya `docker compose exec site` ön ekini ekle. Geri yüklemede yeni yolu örneğin `docker compose exec -e FORMA_DB=/data/site-yeni.sqlite site node server.mjs restore /data/site-01.sqlite` ile seç. Kalıcı geçiş için Compose ortam ayarını ayrıca güncelle.

## Ürün seçenekleri

Ürün vitrini içindeki **Varyant kopyası ekle** ile taslak oluştur. Renk ve beden bilgisini, benzersiz SKU değerini, başlangıç stoğunu ve fiyatı ayarla. Ardından görünürlüğü Yayında yap. Varyantlar ayrı kartlar olarak listelenir. **Tasarım → Efektler ve mağaza araçları → Kategori filtresi** açıkken dolu alanlar için alt kategori, renk ve boyut filtreleri oluşur. Her seçeneğin stoğu sunucuda kendi SKU değeriyle takip edilir. Statik paket listeleme ve filtrelemeyi destekler. Sipariş ve stok işlemleri için sunuculu paket gerekir.

## Geliştirici doğrulaması

Node.js 24 ile aşağıdaki komutları depo kökünde çalıştır. Python Playwright ve Chromium test bağımlılığıdır. Editörün çevrimdışı çalışması bunlara bağlı değildir.

```sh
node build.mjs
node --test test.mjs tests/*.mjs
python -m venv .venv
.venv/bin/python -m pip install playwright
.venv/bin/python -m playwright install chromium --only-shell
.venv/bin/python tests/browser.py
.venv/bin/python tests/layouts.py
FORMA_CAPTURE=1 .venv/bin/python tests/catalog_layouts.py
docker compose config --quiet
```

`tests/catalog_layouts.py` hazır 72 tasarımda ana başlığın sözcüklerini, yatay taşmayı, sayfa içi menü hedeflerini ve sektör başına üç ayrı alt bilgi seçimini denetler. `FORMA_CAPTURE=1` ile 390 ve 1440 piksel görünümleri `test-output/catalog` dizinine kaydedilir.

Tarayıcı testleri geçici profiller ve yerel test sunucuları kullanır. Görseller test-output dizinindedir. Gerçek ödeme yapılmaz. Yerel denemelerde müşteri verilerini kullanma.

### Tarayıcı matrisi

HTTP testleri editör, taşınabilir sürüm ve ZIP içeriklerini ayrı yerel adreslerde açar. Kalıcı tarayıcı profili yalnızca test süresince tutulur. Doğrudan dosya açma ayrı bir kontroldür. Desteklenen sistemlerde aşağıdaki komutları depo kökünde çalıştır.

```sh
.venv/bin/python -m playwright install --with-deps firefox webkit
FORMA_BROWSER=firefox .venv/bin/python tests/browser.py
FORMA_BROWSER=webkit .venv/bin/python tests/browser.py
FORMA_BROWSER=firefox .venv/bin/python tests/layouts.py
FORMA_BROWSER=webkit .venv/bin/python tests/layouts.py
FORMA_BROWSER=firefox .venv/bin/python tests/catalog_layouts.py
FORMA_BROWSER=webkit .venv/bin/python tests/catalog_layouts.py
FORMA_TEST_FILES=1 .venv/bin/python tests/browser.py
FORMA_TEST_FILES=1 .venv/bin/python tests/layouts.py
FORMA_TEST_FILES=1 FORMA_BROWSER=firefox .venv/bin/python tests/product_models.py
```

Chromium sürükleme testinde fare kullanılır. Diğer iki motorda sürükleme olayları programla gönderilir. Bu kontrol fiziksel sürükleme deneyimini doğrulamaz. Yönetilen tarayıcılarda dosya açma engellenirse HTTP sonucu çevrimdışı test olarak sayılmaz.

## Davetli Studio hesapları

Bu isteğe bağlı mod yalnızca ekip sunucusunu etkiler. Tek dosyalı editör ve üretilen müşteri siteleri ayrı kalır. Hesapları açmadan önce ekip veritabanını yedekle. Node.js 24 kullan. İlk çalıştırmada Better Auth kendi tablolarını mevcut SQLite veritabanına ekler. Eski ekip anahtarları kullanılabilir.

Yerel deneme için depo kökünde aşağıdaki komutları çalıştır. Her başlatmada aynı gizli değeri kullan. Örnekteki ilk oluşturma komutunu yalnızca yeni bir ortamda çalıştır. Değeri güvenli bir gizli bilgi yöneticisinde sakla. Git'e ekleme.

```sh
npm ci --prefix accounts --omit=dev --ignore-scripts
export PUBLIC_ORIGIN=http://127.0.0.1:3100
export BETTER_AUTH_SECRET="$(openssl rand -hex 32)"
export FORMA_ACCOUNTS=1
export FORMA_REGISTRATION=1
node team.mjs invite atolye tasarimci editor
node team.mjs
```

Davet komutu 48 saat geçerli, tek kullanımlık kod üretir. Kodu yalnız davet ettiğin kişiye güvenli kanaldan ilet. Ekip üyesi **Ekip → Ekip hesabı → Davetle kayıt ol** adımlarını izler. Mevcut kullanıcı giriş yaptıktan sonra **Yeni davet kodu** alanını kullanır. Üyelik kabulden itibaren 30 gün sürer. Ekipteki tüm kullanıcılar özel müşteri notlarını görebilir. Son müşteriye sunum göndermek için inceleme çıktısını tercih et.

- **Profil ve parola** ile görünen adını veya parolanı değiştir. Çalışma alanındaki üye adı sabit kalır. Parola değişikliği diğer oturumları kapatır.
- Yeni hesap açmayı kapatmak için FORMA_REGISTRATION değerini 0 yapıp sunucuyu yeniden başlat. Mevcut hesaplar giriş yapabilir. Davet olmadan yeni hesap açılmaz.
- Yetki değişikliği için `node team.mjs role atolye tasarimci viewer`, iptal için `node team.mjs revoke atolye tasarimci` kullan. Aynı alan ve üye adıyla yenileme öncesinde süresi dolmuş üyeliği iptal et.
- Doğrudan yerel bağlantı dışında PUBLIC_ORIGIN için HTTPS kökeni gerekir. Sonuna eğik çizgi ekleme. Ağ geçidi arkasında istek sınırı sunucunun gördüğü bağlantı adresini paylaşan kullanıcılara birlikte uygulanır.
- Veritabanı yedeğinde hesap bilgileri de bulunur. Geri yükleme üyelik, davet, oturum ve doğrulama kayıtlarını temizler. Hesaplar ve projeler korunur. Geri dönüşte parolalar yedek tarihine döner. Yeni davet verme öncesinde hesap sahiplerini doğrula.

Docker ile aynı gizli değer ve köken ayarlarını kullan. Ek Compose dosyası yalnızca isteğe bağlı imajı seçer.

```sh
docker compose -f compose.yaml -f compose.accounts.yaml up --build -d
docker compose -f compose.yaml -f compose.accounts.yaml exec studio node team.mjs invite atolye yeniuye viewer
```

Yerel tarayıcı testi için bağımlılıklar kurulduktan sonra `.venv/bin/python tests/accounts.py` çalıştır. Test geçici SQLite dosyaları ve ayrı tarayıcı profilleri kullanır.

Kurumsal ağda npm sertifika zinciri sistem imajınca tanınmıyorsa doğrulanmış kök sertifika paketini BuildKit derleme sırrı olarak bağlayabilirsin. Örneğin aşağıdaki içeriği ayrı bir Compose dosyasına kaydedip komuta üçüncü bir `-f` parametresi ekle. Yol, derleme makinesinin güvenilir PEM paketine karşılık gelmelidir. Sertifikalar imaja kaydedilmez.

```yaml
services:
  studio:
    build:
      secrets: [npm_ca]
secrets:
  npm_ca:
    file: /etc/ssl/certs/ca-certificates.crt
```

### İlk ekip yöneticisi

Hesap modunu açtıktan sonra güvenilir yönetici için sunucuda `node team.mjs invite atolye yonetici admin` çalıştır. Kodu ilgili kişiye güvenli kanaldan ilet. Hesap sahibinin daveti kabul etmesi gerekir. Yönetici rolü yalnız bu sunucu komutuyla verilir. Önceden tanımlanmış üyelerin yetkileri otomatik yükseltilmez.

Yönetici kendi çalışma alanındaki editör ve okuyucuları **Ekip → Üyeleri yönet** ile davet edebilir, rollerini değiştirebilir ve erişimi kaldırabilir. Yönetici üyeliğini sonlandırmak için sunucuda `node team.mjs revoke atolye yonetici` kullan. Bu işlem diğer çalışma alanlarına etki etmez.

### Hesap iletileri

Varsayılan `FORMA_MAIL_MODE=off` ile posta gönderimi kapalıdır. Hesaplı Studio için aşağıdaki yöntemlerden birini seç. `FORMA_VERIFY_EMAIL=1` açılırsa mevcut doğrulanmamış hesaplar da giriş ekranında e-posta adresini yazıp **Doğrulama bağlantısını yenile** ile doğrulama yapmalıdır. Yeni kullanıcı doğrulamadan sonra giriş yapar ve davet kodunu kabul eder.

- Yerel Linux denemesinde hesap sunucusunu başlatmadan önce `export FORMA_MAIL_DIR="$(mktemp -d)" FORMA_MAIL_MODE=local FORMA_VERIFY_EMAIL=1` çalıştır. Hem PUBLIC_ORIGIN hem BIND_HOST için 127.0.0.1 kullan. Doğrudan Node ile çalıştır. İletiler sadece sana açık dizindeki JSON dosyalarına yazılır. Metindeki bağlantıyı tarayıcıda aç. Bu dosyaları paylaşma ve denemeden sonra sil.
- Gerçek gönderim için HTTPS, `FORMA_MAIL_MODE=smtp`, SMTP_HOST, SMTP_USER, SMTP_PASS ve SMTP_FROM gerekir. SMTP_PORT varsayılanı 465 (TLS), diğer portlarda STARTTLS zorunludur. Parolaları depo dışında sakla. Ters vekil günlüklerinde bağlantı sorgularını kaydetme. Teslimat hatalarını sunucu günlüğünden izle.
- **Parolamı unuttum** bağlantısı 15 dakika geçerlidir. Parola yenilenince önceki oturumlar kapatılır. Adres doğrulama bağlantısı 60 dakika geçerlidir.

### İki aşamalı giriş

**Ekip hesabı → İki aşamalı giriş → Kurulumu başlat** ile parolanı onayla. Anahtarı doğrulama uygulamana zamana dayalı (TOTP) hesap olarak gir. Kurtarma kodlarını ayrı ve güvenli bir yerde sakla. Kurulumu 6 haneli kodla tamamla. Daha sonra her girişte uygulama kodunu veya kullanılmamış bir kurtarma kodunu gir. İki aşamalı girişi kapatmak için oturum ve parola gerekir. Parola yenileme ikinci adımı kaldırmaz.

Sunucu taşınırken aynı BETTER_AUTH_SECRET değerini güvenli biçimde aktar. TOTP anahtarı ve kurtarma kodları bu değere bağlıdır. Eski yedekten dönüşte kodlar da yedek tarihindeki durumlarına döner. Yeniden davet öncesinde hesap sahibini doğrula ve kodların yenilenmesi için kurulumu tekrarlat.

## Sunuculu mağazada müşteri hesapları

Sunucu hizmetlerinde **Ürün siparişi ve sepet** ile **Müşteri hesapları ve sipariş geçmişi** seçeneklerini açıp sunuculu ZIP indir. Bu ayar herkese açık müşteri kaydını etkinleştirir. Çevrimdışı editör ve statik çıktı için kurulum gerekmez.

Yerel denemede paketi aç ve Node.js 24 ile kendi klasöründe çalıştır.

```sh
npm install --omit=dev --ignore-scripts
export PUBLIC_ORIGIN=http://127.0.0.1:3000
export FORMA_CUSTOMER_SECRET="$(node server.mjs key)"
node server.mjs
```

Kalıcı kullanımda bir kez ürettiğin anahtarı depo dışında sakla. Her yeniden başlatmada aynı değeri kullan. Studio veya işletme anahtarını burada kullanma. Compose paketleri derleme sırasında kurar. PUBLIC_ORIGIN ve FORMA_CUSTOMER_SECRET yine gereklidir. Yayında HTTPS kullan.

Sepetteki hesap bağlantısından kayıt ol. Hesabım sayfasında profil, parola ve siparişler yer alır. Misafir siparişleri takip koduyla sorgulanır. Hesaplı yedekler kişisel veri içerir. Geri yükleme oturumları kapatır ve hesapları yedek tarihine döndürür. Posta varsayılan olarak kapalıdır. Yukarıdaki hesap iletileri bölümündeki FORMA_MAIL_MODE ve FORMA_VERIFY_EMAIL seçenekleri mağaza sunucusunda da geçerlidir. Mağaza için ayrı bir yerel posta dizini oluştur. Hesap bağlantıları /hesabim.html sayfasını açar. SMTP kullanırken HTTPS gerekir. Mevcut doğrulanmamış müşteriler giriş ekranından doğrulama bağlantısı isteyebilir.

**Hesabım → Adres defteri** içinde farklı başlıklarla en fazla 12 adres saklayabilirsin. Sipariş talebinde adres seçimi isteğe bağlıdır. PayTR açıkken seçim teslimat alanlarını doldurur. Siparişe kaydedilen bilgileri adres defterinden yapılan değişiklikler etkilemez.

**Favorilerim** için ürün kartlarına kalıcı ve benzersiz ürün kodu gir. Aynı kodu başka bir ürün için kullanma. Müşteri giriş yaptığında bu kartlarda **Favorilere ekle** seçeneği görünür. Hesabımdaki bağlantı ürünün güncel sayfasını açar. Kaldırılmış ürünler listeden silinebilir.

### Ekip üyeliğini duraklatma

Yönetici **Üyeleri yönet** ekranında editör ve okuyucu erişimini **Duraklat** ile geçici olarak kapatabilir. **Yeniden aç** önceki rolü ve son geçerlilik tarihini korur. Sunucu yöneticisi aynı işlemi yönetici üyeliği dahil geçerli hesap ve anahtarlarda yapabilir.

```sh
node team.mjs pause ALAN AD
node team.mjs resume ALAN AD
```

İşlem yalnızca ilgili çalışma alanındaki sonraki sunucu isteklerini etkiler. Açık oturum, başka alanlar ve önceden kaydedilen yerel kopyalar korunur. Kalıcı kaldırma için revoke kullan. Süresi dolmuş üyeye yeni davet gerekir.

### Studio hesabını tüm ekiplerde durdurma

Bu işlem, sunucuya yerel erişimi olan işletmeci içindir. Tek çalışma alanında geçici ara vermek için **Üyeleri yönet** ekranındaki duraklatmayı kullanın. Hesabı tüm ekiplerde kapatmak için önce güncel Studio sunucusunu hesaplar açıkken çalıştırıp veritabanı geçişini tamamlayın. Aynı FORMA_DB dosyasını kullanan terminalde e-posta adresini standart girdiden verin.

```bash
read -r -p 'Studio hesabı e-posta adresi ' adres
printf '%s\n' "$adres" | node team.mjs disable-account
unset adres
```

Yeniden açmak için aynı adımlarda `disable-account` yerine `enable-account` kullanın. Sonuç 1 ise durum değişti, 0 ise hesap zaten istenen durumdaydı. Oturumlar kapatılır. Üyelik ve projeler korunur. Yeniden açıldığında kullanıcı tekrar giriş yapmalıdır. Süresi dolmuş veya ayrıca duraklatılmış üyelikler açılmaz. Bağımsız ekip anahtarları ile sitenin mağaza hesapları bu işlemin dışındadır.

Eski bir yedekten dönüşte hesap durumu yedek tarihine döner. Yeniden davet göndermeden önce bu tarihten sonra kapatılan hesapları kontrol edin.

### İçerik yöneticisi
Ekip üyeleri panelinde davet rolü olarak İçerik yöneticisi seçilebilir. Sunucuda aynı rol için `node team.mjs invite atolye yazar content` kullanılabilir. Hesapsız ekip anahtarı için `node team.mjs add atolye yazar content` çalıştırın. Elle kurulumda team.mjs yanında content.mjs dosyasını da güncelleyin.

### Statik sitelerde Lighthouse
Node.js 24, sistemde Chromium veya Google Chrome ve tarayıcı testlerindeki Python ortamı gerekir. Aşağıdaki komutlar Linux üzerinde ölçüm aracını proje dışında kurar.

```sh
olcum=$(mktemp -d)
npm install --prefix "$olcum" --ignore-scripts --no-audit --no-fund lighthouse@13.9.1
LIGHTHOUSE="$olcum/node_modules/.bin/lighthouse" python tests/metrics.py
```

Yalnızca belirli örnekleri ölçmek için komutun sonuna örneğin `suma dental` ekle. Araç geçici dizindeki statik siteyi yalnızca 127.0.0.1 üzerinden açar. Mobil benzetim raporları test-output altında lighthouse- ile başlayan JSON dosyalarına yazılır. Her çalıştırmada ilgili raporlar yenilenir. Bu raporları sürüm kontrolüne ekleme.

### Sunuculu sitede görevli erişimleri
Site sahibi yönetim anahtarını yalnızca kendi girişinde kullanır. HTTPS üzerinden `/panel.html` sayfasını açıp **Görevli erişimleri** altında ad ve rol seç. Oluşturulan anahtarı yalnızca ilgili kişiye güvenli biçimde ilet. Anahtar kapatıldıktan sonra gösterilmez. Kaybolursa erişimi kaldırıp yenisini oluştur. Her görevli aynı giriş sayfasında kendi anahtarını kullanır. Anahtar 30 gün geçerlidir. Bir sitede en fazla 50 etkin görevli anahtarı bulunur.

- **Stok görevlisi** yalnızca ürünleri, stokları ve uyarı sınırlarını görüp miktar ve sınırları günceller. Bu rol stok takibi etkin mağazalarda sunulur.
- **İşletme görevlisi** müşteri iletişim bilgileri dahil tüm işletme kayıtlarını görüp işleyebilir. Anahtar oluşturamaz ve iptal edemez.
- **Site sahibi** görevli erişimlerini de yönetir. **Erişimi kaldır** sonraki sunucu isteğinden itibaren geçerlidir. Daha önce görüntülenmiş veriler uzaktan silinmez.

Görevli anahtarları Studio üyeliklerinden ve mağaza müşterilerinin hesaplarından bağımsızdır. Ana yönetim anahtarını değiştirirsen bağlı anahtarlar çalışmaz. Eski ana yönetim anahtarlarını tekrar kullanma. `restore` komutuyla geri yükleme tüm görevli anahtarlarını temizler. Yetkileri yeniden oluştur.

### Sunuculu siteyi yerel sihirbazla açma

1. Sunuculu site ZIP dosyasını bilgisayarında boş bir klasöre çıkar. Node.js 24 kullan. Müşteri hesaplarını seçtiysen bu klasörde önce `npm install --omit=dev --ignore-scripts` çalıştır.
2. Aynı siteye ait güvenilir SQLite yedeğini hazırla. 256 MiB üzerindeki yedekleri `yedek.sqlite` adıyla bu klasöre koy. Önceki paketi ve veritabanını sakla.
3. Klasörde `node kur.mjs` çalıştır. Terminalin gösterdiği tek kullanımlık bağlantıyı aynı bilgisayarda 10 dakika içinde aç. Bağlantıyı paylaşma.
4. Boş bir bağlantı noktası seç. Yedekten başlamak için **Yedek dosyası seç** ile SQLite dosyanı aç veya paket klasöründeki yedeğin kutusunu işaretle. Bir dosya seçtiğinde klasör seçimi devre dışı kalır. Oluşturulan site sahibi anahtarını güvenli bir yere kaydet. Eski görevli erişimleri ve oturumlar yedekten açılmaz.
5. `node baslat.mjs` çalıştır. Terminaldeki adresten siteye, sonuna `/panel.html` ekleyerek yönetim paneline ulaş. Durdurmak için Ctrl+C kullan. Sonraki açılışlarda yalnızca `node baslat.mjs` gerekir.

`yerel-veri/ayarlar.env` yönetim anahtarı ve varsa müşteri hesabı sırrını, `yerel-veri/site.sqlite` işletme kayıtlarını tutar. Bu dosyaları ve yedekleri yayımlama. Yedekleme komutu paket dizininde `node --env-file=yerel-veri/ayarlar.env server.mjs backup kopya.sqlite` şeklindedir. Hedef dosya mevcut olmamalıdır.

Yerel başlatıcı ödeme ve posta gönderimini etkinleştirmez. Genel erişim, HTTPS ve Docker için elle yapılandırma bölümünü izle. Kurulum sihirbazı yayın sunucusunun bir rotası değildir.

### Site sahibinin parolayla giriş yapması

Yerel kurulumda site sahibi hesabı isteğe bağlıdır. Müşteri hesabı içeren pakette Better Auth zaten bağımlılıklar arasındadır. Diğer sunuculu paketlerde bu seçeneği açmak için paket dizininde `npm install --no-save --ignore-scripts better-auth@1.7.32` çalıştır. Ardından `node kur.mjs` komutunu kullan.

Sihirbazda **Site sahibi e-posta ve parolayla giriş yapsın** seçeneğini işaretle. E-posta adresini ve en az 12 karakterli benzersiz parolanı gir. Bu seçim ana anahtarla sahip girişini kapatır. Görevli anahtarları kullanılabilir. İşaretlemezsen mevcut anahtar sistemi devam eder. `node baslat.mjs` ile başlatıp `/panel.html` adresine git.

Site sahibi verileri `yerel-veri/site.sqlite.owner.sqlite` dosyasında, ayrı oturum sırrı `yerel-veri/ayarlar.env` içinde tutulur. İkisini de gizli tut. E-posta doğrulaması veya e-postayla kurtarma yoktur. Parola kaybında çalışır yerel sunucu için ikinci terminalde paket klasöründen `node baslat.mjs --parola-yenile` çalıştır. Bağlantı 15 dakikalık ve tek kullanımlıktır. Sahip veritabanı kaybında mevcut işletme yedeğini al. Paketi boş bir klasöre çıkarıp yedekten kurarken yeni site sahibi oluştur. Site yedeği eski sahip hesabını, parolasını veya oturumlarını taşımaz. Eski sunucuyu durdur ve yeni kurulumdaki verileri doğrulamadan özgün dosyaları silme.

### Panel yazılarını yeni sunucu paketine taşıma

Önce hizmeti durdur ve site veritabanını yedekle. Eski blog_extra tablosunda yalnızca bölüm sırası saklanır. İlk güncellemede özgün sayfa ve bölüm sırasıyla yeni paketi başlat. Sunucu mevcut bölümlerin ilk eşleşen Studio yazısını kaynak olarak kaydeder. Bu geçişten sonra bölümleri yeniden sıralayabilirsin. Studio yazılarının adreslerini sabit tut ve başka bir yazıya verme. Eksik kaynaklar açılışta sunucu günlüğünde bildirilir. Eşleşme için kaynak yazıyı eski adresiyle geri getir. Panel yazısıyla aynı adrese sahip bir Studio sayfası varsa Studio adresini değiştirip paketi yeniden oluştur.

### Yönetici hesaplarını güncelleme

Hizmeti durdurup işletme veritabanı, yanındaki `.owner.sqlite` dosyası ve gizli ayarları ayrı ve güvenli bir konumda sakla. Yeni paketi aynı veri yolu ve sırlarla başlat. Eski tek sahip otomatik tanınır. Beklenmeyen kullanıcı sayısında geçiş durur. Eski sürüme dönerken geçiş öncesi dosya takımını kullan.

`node baslat.mjs --parola-yenile` yalnızca ilk sahibin parolasını yeniler. Ek yöneticilere panelden yeni davet verilir. İşletme yedeği sahip ve yönetici hesaplarını, oturumlarını veya davet geçmişini içermez. Yeni kurulumda yöneticileri yeniden davet et.

### Parolalı paneli HTTPS arkasında çalıştırma (Linux, Node.js 24)

1. Yeni pakette önce yerel kurulumla parolalı site sahibini oluştur. Yerel girişi doğrula ve sunucuyu durdur. Üretime geçmeden önce açık oturumları kapat. Hizmeti ayrı bir sistem kullanıcısıyla çalıştır. Paketi, yerel-veri dizinini ve yedeğini web kökünün dışında tut.
2. Paket dizininde umask 077 uygula. Yeni kurulumda cp -n yerel-veri/ayarlar.env .env.yayin ile ayrı ayar dosyası hazırla. chmod 600 .env.yayin uygula. Var olan ayarları ezme. FORMA_OWNER_SECRET, FORMA_ADMIN_KEY ve varsa FORMA_CUSTOMER_SECRET farklı kalmalı. FORMA_DB işletme dosyasını gösterir. Yanında aynı adın sonuna .owner.sqlite eklenmiş hesap dosyası bulunmalıdır.
3. .env.yayin içinde PUBLIC_ORIGIN değerini kendi HTTPS kök adresinle değiştir (örneğin https://site.example). BIND_HOST=127.0.0.1 kullan. PORT ile aynı makinedeki ters vekilin hedefini eşleştir. Kabuktan devralınan değişkenler dosyadakilere üstün gelir.
4. Paket dizininde hizmet kullanıcısıyla node --env-file=.env.yayin denetle.mjs çalıştır. Hataları gider. Bu komut sunucu açmaz, sertifika, posta, ödeme veya dış erişimi doğrulamaz. İlk kurulum için güncel paket gerekir. Eski sahip veritabanında önce yedek alıp yerel geçişi tamamla.
5. node --env-file=.env.yayin server.mjs ile başlat. Caddyfile.example içindeki alan adını ve portu düzenle. Ters vekil yalnızca uygulamaya yönlendirsin, paket dizinini sunmasın. HTTPS, giriş hız sınırı ve güvenlik duvarını denetle. TRUST_PROXY=1 ancak vekil X-Real-IP değerini kendisi yazıyorsa kullanılmalı.
6. /panel.html üzerinden sahip girişi, çıkış ve yeni daveti doğrula. Kullanıcı işlemlerini açmadan önce yedek dönüşünü ayrı bir dizinde dene. Sorunda hizmeti durdur, önceki paket ve eşleşen veritabanlarıyla gizli ayarları birlikte geri al. Sahip parolasını yenilemek için yayını durdurup özgün yerel ayarlarla yalnızca 127.0.0.1 üzerinde yerel kurtarmayı kullan. Aynı verilerle iki sunucu başlatma.

Bu yöntem doğrudan Node.js içindir. Hazır Compose ayarları parolalı paneli otomatik etkinleştirmez.

### Hesap sepeti ve yedekler

Müşteri hesaplarının etkin olduğu sunuculu pakette customer_carts tablosu ilk başlatmada oluşturulur. Yeni bir hizmet veya bağımlılık gerekmez. Mevcut sitenin veritabanını önce yedekle. Site yedeği sepet kayıtlarını da içerir. Misafir sepetleri tarayıcıya özeldir. Ürün kodlarını sabit tut. Başka bir ürün için eski kodu kullanma.

### İsteğe bağlı AVIF paketi

Depo kökünde aşağıdaki komutları çalıştır. İlk komut kayıtlı sürümleri npm üzerinden edinir. HTML dosyası oluşturulduktan sonra çevrimdışı çalışır.

```bash
npm ci --prefix avif --ignore-scripts --no-audit --no-fund
node avif/build.mjs
python3 avif/package.py
```

FormaStudio-AVIF.html tek dosyalı editördür. indir/FormaStudio-AVIF.zip kılavuzu ve lisans bilgilerini de içerir. Standart sürüm için yalnızca node build.mjs yeterlidir.

### Kişisel taslak yetkisi

Hesap daveti için `node team.mjs invite atolye yazar author`, anahtar için `node team.mjs add atolye yazar author` kullanılır. Mevcut üyelikte `node team.mjs role atolye yazar author` ile yetki daraltılabilir. `content` rolüne geçiş ortak metin sürümü oluşturmayı açar. Taslak aynı üyeliğe bağlıdır. Rol değişikliği için üyeliği silip yeniden oluşturma.

### Üyeliği projeye bağlama

Güncellemeden önce ekip veritabanını yedekle. Hesap sunucusunu, ekip sunucusunu ve editörü birlikte güncelle. İlk açılışta member_projects tablosu oluşur. Mevcut üyeliklerde bir sınırlama tanımlanmadıkça tüm çalışma alanı erişimi devam eder. Proje kapsamını tanımayan eski sunucuya dönerken sınırlı üyelikleri önce duraklat veya kaldır.

Yönetici panelinde Proje erişimi alanını kullanabilirsin. Komut satırında `node team.mjs invite atolye ayse editor PROJE_KIMLIGI` veya anahtar için `node team.mjs add atolye ayse editor PROJE_KIMLIGI` çalıştır. Rolün ardından boşlukla ayrılmış en fazla 32 ekip projesinin tam kimliğini verebilirsin. Parametre atlanırsa yetki alanın tamamı için geçerlidir.

Tasarımcı rolü için örnek davet komutu `node team.mjs invite atolye ayse designer PROJE_KIMLIGI`. Güncellemeden önce ekip yedeği al. Başlangıçta project_roles tablosu eski atamalar korunarak dönüştürülür.

### Depolama doluluğu testi

Depo kökünde Docker ve Bash ile `bash tests/capacity.sh` çalıştır. Test yalnız gerekli kaynakları ağ erişimi kapalı, geçici bir Node 24 konteynerine aktarır. Üç işlem için ayrı ayrı 8 MiB tmpfs alanını doldurur. Proje veya veri dizini bağlanmaz. Normal Node testleri ise SQLite sayfa sınırını kullanır.

Görsel yüklemesi için ters vekil kullanıyorsan /api/admin isteklerindeki gövde sınırının en az 8.600.000 bayt olduğundan emin ol. Uygulama bu sınırı yalnızca yetkili medya yüklemesine açar. Görsel verileri SQLite yedeğinin boyutunu artırır.

Yerel başlatıcı, site sahibi için yerel-veri/yedekler dizininde SQLite kopyası oluşturmayı etkinleştirir. Ekip veritabanı için komut satırı yedekleme adımları geçerlidir.

## Site paneli · Sunucuda yedek yönetimi

HTTPS ters vekili arkasındaki sunucuda `PUBLIC_ORIGIN=https://site.example`, `FORMA_DB=/data/site.sqlite` ve `FORMA_SERVER_BACKUP=1` ayarla. Node bağlantısını yalnız güvenilir vekile aç. Bu örnekte kopyalar `/data/site.sqlite.yedekler/` dizinindedir. Dizin hizmet kullanıcısına ait ve yalnız ona açık olmalıdır. 30 kopyaya ulaşmadan önce güvenli arşive taşı. Panelde indirme, silme ve çalışan veritabanının üstüne geri yükleme yoktur. Kurtarma için `node server.mjs verify DOSYA` sonrasında yeni bir veritabanı yoluna geri yükle. Eski oturumlar, personel anahtarları ve bekleyen bülten bağlantıları taşınmaz.

## Erişim ve sunucu performansı

Node.js 24 ile geçici ölçüm dizininde kur. Playwright ve Chromium kurulumu yukarıdaki tarayıcı testleriyle aynıdır.

```sh
olcum=$(mktemp -d)
npm install --prefix "$olcum" --ignore-scripts --no-audit --no-fund axe-core@4.14.1 lighthouse@13.9.1
FORMA_AXE="$olcum/node_modules/axe-core/axe.min.js" python tests/accessibility.py
python tests/keyboard.py
LIGHTHOUSE="$olcum/node_modules/.bin/lighthouse" python tests/metrics.py --server
```

Sunuculu ölçümde yalnız seçilmiş siteleri çalıştırmak için `--server` sonuna `shop clinic hotel dining listings` adlarından istediklerini ekle. Her örnek kendi geçici SQLite dosyasıyla yerel adreste çalışır. Lighthouse raporları `test-output/` içine yazılır. axe-core çıktısındaki elle kontrol satırlarını ekran okuyucu ve klavye ile incele. Otomatik sonuçlar tek başına WCAG uygunluk kararı vermez.

## İsteğe bağlı yerel model doğrulaması

Python Playwright ve Chromium kurulu olmalı. Örnek deneyde llama.cpp b13837 ve Qwen2.5-0.5B-Instruct-GGUF Q4_K_M kullanıldı. Sunucu ve model kurulumu Studio için zorunlu değildir. Yalnız izole test ortamında, dış erişime kapalı olarak çalıştır.

```sh
llama-server -m qwen2.5-0.5b-instruct-q4_k_m.gguf --alias forma-test -c 2048 --port 18417 --host 127.0.0.1 -t 3 --temp 0 --parallel 1
```

Ayrı terminalde `python3 tests/local_model.py` çalıştır. Farklı kurulum için `FORMA_MODEL_NAME` ve `FORMA_MODEL_PORT` kullanılabilir. Test yapay örnek içeriği yalnız 127.0.0.1 adresine gönderir. Gerçek bir model yanıtını, arama önizlemesini ve ikinci istekte önbelleği denetler. Sonuç metninin anlatım kalitesini ölçmez. Denemeden sonra sunucuyu kapat.

Ollama ile aynı testi çalıştırmak için yalnız deneme ortamında Qwen GGUF dosyasının yanında bir `Modelfile` oluştur.

```text
FROM ./qwen2.5-0.5b-instruct-q4_k_m.gguf
PARAMETER temperature 0
PARAMETER num_ctx 2048
PARAMETER seed 17
```

Yerel Ollama sunucusu varsayılan localhost:11434 adresinde çalışırken kullanılmayan bir deneme adı seç. Örnekte kullanılan adı kendi ortamına göre değiştir.

```sh
ollama create forma-test -f Modelfile
FORMA_TEST_OLLAMA=1 FORMA_MODEL_NAME=forma-test python3 tests/local_model.py
```

Tarayıcı testi localhost üzerindeki OpenAI uyumlu sohbet yolunu kullanır. Model indirme veya ücretli bir istek başlatmaz.

## Linux erişilebilirlik arayüzü testi

Debian ortamında Chromium, Playwright, dbus-run-session, Xvfb, xauth, at-spi2-core, gir1.2-atspi-2.0 ve sistem Python yorumlayıcısı için python3-pyatspi gerekir. Proje dizininde `.venv/bin/python tests/brand_atspi.py` çalıştır. Test ayrı bir D-Bus oturumu ve sanal ekran açar. Logo aracında klavye ile çizim yapıp AT-SPI ağacında odaklanan düğmenin adını ve durumunu okur. Ardından bağımsız kapakta üç dilin ve iki yazı yönünün erişilebilirlik ağacına aktarıldığını doğrular. Sesli okuma ve fiziksel cihaz kontrolleri [cihaz kılavuzunda](CIHAZ_KONTROLU.md) ayrıca izlenir.

### Ekip asistanı

Hesaplı Studio kurulumunda ilk yönetici **Ekip → çalışma alanı → Ortak asistan ayarları** içinden sağlayıcı seçer. Sunucu yalnız seçilen hizmete HTTPS ile bağlanır. Çalışma alanı başına tek anahtar kullanılır. Hesaplı üyeler ve süresi geçmemiş kişisel ekip anahtarları ortak kotayı kullanabilir. Yalnızca yönetici hesabı anahtarı kaydedebilir veya silebilir. Paylaşılan sürüme erişen müşteri rolü hariçtir.

Anahtar SQLite içinde AES-256-GCM ile şifrelenir. Şifreleme anahtarı BETTER_AUTH_SECRET değerinden çalışma alanına göre HKDF ile türetilir. Sunucu sırrını veritabanından ayrı koru. Ekip yedekleme ve geri yükleme işlemleri ortak anahtarı temizler. Geri yükledikten sonra yeniden gir. Veritabanının doğrudan dosya kopyası şifreli kaydı içerir.

Günlük kota UTC gününe göre hesaplanır. Metin için istemin UTF-8 bayt sayısı, 64 birim ek pay ve 240 yanıt tokeni ayrılır. Görsel için ayrı adet sayacı vardır. Başarısız dış isteklerin payı iade edilmez. Ayar veya anahtar değişikliği o günün sayacını sıfırlamaz. Faturalandırma için sağlayıcının kayıtları geçerlidir. Ters vekil ve uygulama izleme araçlarında istek gövdesi kaydını kapalı tut.

### Ekip sunucusunun açılış sayfası

Sunucu klasöründe index.html ve home/ dizinini de bulundur. Ana sayfa kök adreste, editör /studio altında, taşınabilir indirme /FormaStudio.html adresindedir. Ters vekil kullanıyorsan /home/ isteklerini de geçir. PUBLIC_ORIGIN değerini sitenin dışarıdan görünen kök adresine ayarla. Hesaplar etkinse giriş bağlantısı otomatik gösterilir.

## Otomatik kopyalar ve kurtarma provası

Ekip sunucusunda veya dışa aktarılan Node sitesinde `FORMA_AUTO_BACKUP_DIR` değerini yalnızca sunucu kullanıcısının eriştiği mutlak bir dizine ayarla. Linux'ta izin 0700 olmalı. Her kurulum için ayrı ve web kökünün dışında bir dizin kullan. Docker'da dizinin kalıcı, yazılabilir bir birime bağlı olduğundan emin ol. Aynı diskte tutulan kopyalar disk kaybına karşı yeterli değildir.

İlk çalıştırmada ve son kopya en az 24 saatlik olduğunda otomatik kopya alınır. Denetim saatte birdir. Varsayılan 14 kopya tutulur. `FORMA_BACKUP_KEEP` 2 ile 365 arasında olabilir. Yeni kopyanın bütünlüğü onaylanmadan eski nesiller kaldırılmaz. Elle verilen farklı dosya isimleri korunur. Uygulama çalışmıyorsa dış zamanlayıcıyla aşağıdaki ilk komutu kullanabilirsin.

1. Ekip için `node team.mjs rotate /mnt/ekip-yedek`, site için `node server.mjs rotate /mnt/site-yedek` çalıştır. FORMA_DB doğru canlı dosyayı göstermelidir.
2. Kopyaları şifreli bağımsız depoya aktar. Paket kaynaklarını, ortam ayarlarını ve ayrı sahip veritabanını (.owner.sqlite) erişimi kısıtlanmış bir kasada ayrıca sakla. Sahip veritabanının tutarlı kopyası için hizmet durdurulmuşken tüm SQLite yan dosyalarını koru. Kopyalar müşteri bilgisi içerir.
3. İzole bir dizinde `node server.mjs verify /mnt/site-yedek/KOPYA.sqlite` çalıştır. Ardından `FORMA_DB=/tmp/prova/yeni.sqlite node server.mjs restore /mnt/site-yedek/KOPYA.sqlite` kullan. Önce boş prova dizinini oluştur. Ekip için her iki komutta team.mjs seç. Mevcut hedef üzerine yazılmaz.
4. Uzak ödeme ve e-posta ayarlarını bağlamadan örnek kayıtları, stokları ve erişimleri karşılaştır. Eski ekip anahtarları ve oturumlar geri açılmaz. Gerekli erişimleri yeniden ver. Kaybolabilecek zaman aralığını ve gerçek dönüş süresini her provada kaydet.
