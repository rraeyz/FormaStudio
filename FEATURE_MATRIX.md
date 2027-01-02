# Özellik matrisi

Durumlar yalnızca belirtilen kapsam için geçerlidir. Bir kontrolün geçmesi tüm modülün doğrulandığı anlamına gelmez.

| Özellik | Durum | Kanıt veya eksik |
|---|---|---|
| Proje merkezi | Çalışıyor ve doğrulandı | Üç motorda kopya, yeniden adlandırma, arşiv, favori, filtre, liste, yeniden açma ve yedek |
| JSON yedeği | Çalışıyor ve doğrulandı | Çalışma alanı mevcut projelere eklenir. Tarih ve arşiv korunur |
| Sürüm geçmişi ve geri alma | Çalışıyor ve doğrulandı | Adlandırılmış sürümü geri yükleme ve geri alma Node testinde |
| Taşınabilir HTML | Kısmen çalışıyor | Firefox doğrudan dosya açılışı geçti. Yönetilen Chromium doğrudan dosyayı engelliyor |
| Görsel düzenleme | Kısmen çalışıyor | Serbest kartlar üç motorda fareyle taşındı. Bölüm bırakma WebKit ve Firefox üzerinde sentetik sürükleme ile geçti |
| İç içe yerleşim ve çoklu seçim | Kısmen çalışıyor | Grid ve Flexbox grupları ve kart seçimi geçti. Serbest ızgarada çoklu taşıma var. İç içe yerleşim grupları ayrı düzenlenir |
| Tasarım alternatifleri | Kısmen çalışıyor | 24 × 3 çıktı genişlik kontrolünde. 72 tam sayfa iki genişlikte küçük görsellerle incelendi |
| HTML, ZIP, kaynak ve sunucu çıktısı | Çalışıyor ve doğrulandı | Chromium ve Firefox HTTP akışı, Node sunucusunda örnek sipariş ve mesaj |
| Ekip erişimi | Kısmen çalışıyor | Yönetici, tasarımcı, editör, taslak yazarı, içerik yöneticisi, müşteri ve okuyucu rolleri ile proje bazlı yetki testleri geçti |
| İşletme yönetimi ve ticaret | Kısmen çalışıyor | Hizmete bağlı panel, sayfalama, SQLite durum geçmişi, stok ve talep işlemleri doğrulandı. Tam CMS eksik |
| Gerçek ödeme | Test edilmedi | Yalnızca yerel simülasyon |
| Müşteri oturumu ve hesap kurtarma | Çalışıyor ve doğrulandı | Sunuculu mağazada yerel posta ile doğrulama ve kurtarma üç motorda geçti |
| Bağımsız medya arşivi ve yayın takvimi | Kısmen çalışıyor | Yerel arşiv ve kurulu blogda zamanlı yayın doğrulandı. Tüm sayfa türlerinde zamanlama yok |
| WCAG ve performans hedefleri | Kısmen çalışıyor | Altı yerel statik sitede Lighthouse mobil 93–100. WCAG elle incelemesi açık |
| Docker | Çalışıyor ve doğrulandı | Studio ve üretilen mağaza yeni birimlerle başlatıldı. İki hizmet de HTTP yanıtı verdi |
| Yerel kurtarma | Çalışıyor ve doğrulandı | Üç motorda geçici oturum, ham veri ve sağlam kopya |
| Çakışma önleme | Kısmen çalışıyor | IndexedDB sekmeleri korunuyor. localStorage üzerinde Web Locks ile sıra kontrolü var. Kilitsiz tarayıcılarda tam eşzamanlı yazma garantisi yok. |
| Yerel şablonlar | Çalışıyor ve doğrulandı | Üç motorda arama, kopya oluşturma, adlandırma ve silme |
| Müşteri dizini | Kısmen çalışıyor | Proje bilgileri ada göre gruplanıyor. Studio müşteri dizini mağaza üyeliklerinden ayrıdır |
| Yerel medya | Çalışıyor ve doğrulandı | Üç motorda yükleme, arama, açıklama, aynı içeriği ayırma ve yedek |
| Proje etkinlikleri | Çalışıyor ve doğrulandı | Yerel işlem geçmişi, filtreleme, tam JSON yedeği ve yeniden açılış |
| İsteğe bağlı Studio hesabı | Kısmen çalışıyor | Davet, profil, oturum, parola değişikliği ve ekip yetkileri geçti. Parola kurtarma ve doğrulama yerel testte geçti. Harici SMTP denenmedi |
| Üyeleri yönet | Çalışıyor ve doğrulandı | Yöneticiye özel liste, davet, iptal, rol değişimi ve eski liste denetimi |
| İki aşamalı ekip girişi | Çalışıyor | Uygulama kodu, yedek kod, yeniden başlatma ve kapatma üç motorda geçti |
| Mağaza hesapları | Kısmen çalışıyor | Kayıt, giriş, çıkış, profil, parola değişimi ve sipariş ayrımı geçti. Adres defteri ve favoriler geçti. Doğrulama ve parola kurtarma yerel kutuyla geçti. Harici SMTP denenmedi |
| Katmanlar | Kısmen çalışıyor | Bölüm ve öğe ağacı, çoklu seçim, toplu sıra ve taslak yönetimi geçti. Üç motorda tuvalde Shift ve dikdörtgen seçimi geçti |
| Katman panosu | Çalışıyor | Aynı sayfadaki uyumlu bölümlerde kesme, kopyalama, yapıştırma ve geri alma üç motorda geçti |
| Kart biçimi | Çalışıyor ve doğrulandı | Ortak, tablet ve telefon değerleri, çoklu düzenleme, geri alma ve bağımsız HTML ölçümü |
| İç içe düzen | Çalışıyor ve doğrulandı | Mağaza dışındaki içerik kartlarında Grid ve Flexbox, bağımsız HTML, üç motor |
| Seçim dikdörtgeni | Çalışıyor ve doğrulandı | Üç motorda Shift ile ekleme, Escape ile iptal ve önizleme. WebKit’te sahne üzerinden seçim |
| Serbest ızgara | Çalışıyor ve doğrulandı | Yatay hizalama, aralıkları dağıtma ve editöre özel kılavuzlar |
| Üyelik duraklatma | Çalışıyor ve doğrulandı | Hesap ve ekip anahtarları için alan bazında erişim kesme ve açma |
| Studio müşterisi | Çalışıyor ve doğrulandı | Tek sürüm, yerel kopya, özel alanların çıkarılması ve yöneticinin sürüm değiştirmesi |
| Müşteri değerlendirmesi | Çalışıyor ve doğrulandı | Tek karar, geçmiş, yeni sürüm ayrımı ve eski yanıtları reddetme |
| Kart efektleri | Kısmen doğrulandı | Üç motorda tipografi, opaklık, hareket azaltma geçti. Görsel filtreleri için model ve CSS testi geçti |
| Kart ekran sınırları | Çalışıyor ve doğrulandı | Kaydetme, geri alma, önizleme ve bağımsız HTML üç motorda geçti |
| Kayıtlı biçimler | Çalışıyor ve doğrulandı | Üç motorda kaydetme, çoklu uygulama, silme ve geri alma |
| Kenar yakalama | Çalışıyor ve doğrulandı | Bölüm panelindeki serbest ızgara çubuğunda fareyle taşıma ve genişlik ayarı |
| Fotoğrafçılık | Çalışıyor ve doğrulandı | Üç farklı sayfa yapısı ve klavyeli galeri üç motorda bağımsız HTML ile geçti |
| Konaklama | Kısmen çalışıyor | Üç başlangıç, tarih ve konuk sayısıyla taslak oluşturma geçti. Sunuculu pakette oda tipine göre gecelik kapasite, onay, iptal ve bakım engeli doğrulandı. Harici kanal bağlantısı yok |
| Klinik başlangıçları | Çalışıyor ve doğrulandı | Üç sunuculu ZIP, uygun saat, talep, onay, takip, takvim ve iptal |
| Randevu taşıma | Çalışıyor ve doğrulandı | Kapasite, önceki süre, eşzamanlı güncelleme, takip ve takvim |

- Restoran rezervasyonu çalışıyor ve doğrulandı. Toplam koltuk kontrolü var. Masa yerleşimi ve numara ataması yok.

- Altı ek sektörde 18 başlangıç ve bağımsız HTML çıktısı doğrulandı. Sunuculu emlak ilanları panelde düzenlenebilir. SaaS içerikleri örnek ürün tanıtımıdır.

- Bileşen arama, filtreleme, eklemeden önce statik önizleme, ekleme ve geri alma üç motorda doğrulandı.

- Renk, başlık yazı tipi, menü ve çizim tercihlerini kilitleme doğrulandı. Otomatik değerler düzene göre yorumlanır.

- İçerik bölümünde alternatif düzen üretimi ve bağımsız HTML doğrulandı. Kapak ve iletişim bu seçimin dışında.

- Kütüphane kopyası ve proje kapağı kırpma üç motorda doğrulandı. Logo ve kartlar aynı aracı kullanır, ayrı uçtan uca denemeleri yapılmadı.

- Hesap genelinde durdurma ve yeniden etkinleştirme yerel sunucu komutuyla çalışır. Çalışma alanı yöneticileri kendi alanlarındaki üyeliği yönetir. Mağaza kullanıcıları ayrı kalır.

- Ekip içerik yöneticisi ve sürümlü metin düzenleme çalışıyor. Yayındaki siteye otomatik dağıtım yok.

- Ekip metin taslakları üyelik bazında saklanır. Eski sürümün değişiklikleri elle taşınır.

- Blog ayrıntıları ve bağımsız çıktı doğrulandı. Tarih yalnız gösterim içindir. Sunuculu pakette ilk HTML çıktısı kurulu site veritabanından güncellenir.

- 24 sektörde üçer başlangıç, üç ek örnek ve 120 katalog bölümü var. Şablonlar örnek içerik sunar. Sektöre özel canlı veri hizmetleri ayrıca yapılandırılır.

### Mağaza iadeleri
Hesaplı mağazada tüm sipariş için iade talebi, karar, ürün teslimi ve harici işlem kaydı doğrulandı. Kısmi iade ve ödeme sağlayıcısı üzerinden geri ödeme yok.

### Stok takibi
İşletme panelinde ürün bazında uyarı sınırı, kod ve ad araması, azalan ve tükenen ürün filtreleri eklendi. Bildirimler panelle sınırlı.

### Ürün kartı
Teknik özellikler, bakım ve teslimat bilgileri kartta açılabilir, hızlı görünüm ve karşılaştırmada okunabilir. Ayrı ürün sayfası yok.

### Kapak ve alt bilgi
Tasarım üretirken kapak düzeni ve alt bilgi biçimi ayrı korunabilir. Beş alt bilgi biçimine otomatik menü uyumu eşlik eder.

### Site ekran sınırları
Kart biçimleri ve bölüm boşlukları için tüm sayfalarda ortak telefon ve tablet üst sınırı eklendi. Kart bazında geçersiz kılınabilir.

### Tuvalde kart yerleşimi
Serbest ızgaradaki tek kartı kenara hizalama, taşıma ve genişliğini değiştirme eklendi. İç içe grup taşıma ve dokunmatik sürükleme kapsam dışında.

### Görsel biçimleri
AVIF fotoğraf yükleme ve 960 piksel mobil kopya üretme doğrulandı. AVIF kodlama isteğe bağlı sürümde desteklenir.

### İşletme paneli erişimleri
Site sahibi, işletme ve stok görevlerine ayrı yetkiler tanımlandı. Kişiye özel 30 günlük anahtar oluşturma, iptal, süre sonu ve yedek dönüşü doğrulandı. Personel parola oturumu eksik.

### Panel işlem geçmişi
Site sahibi görevli adı, hedef ve zamanla birlikte son 50 başarılı panel değişikliğini görebilir. Veritabanında 500 kayıt saklanır.

### Yerel kurulum sihirbazı
Sunuculu pakette kur.mjs ve baslat.mjs eklendi. İlk site sahibi anahtarı, bağımlılık denetimi, temiz kurulum ve yedekten geri yükleme çalışıyor. Yerel sihirbazda isteğe bağlı parolalı site sahibi destekleniyor. İnternete açık kurulum kapsam dışında.

### Site sahibi girişi
Yerel sihirbazda isteğe bağlı parolalı site sahibi, müşteri oturumundan ayrım, parola değişimi ve çıkış doğrulandı. Sahip hesabı için e-posta ile kurtarma yok.

### Etkin yönetici oturumları
Site sahibi diğer oturumları tarayıcı ve saat bilgisiyle ayırt edip tek tek kapatabilir. Görevliler ve müşteriler listeye erişemez.

### Yerel parola yenileme
Site sahibi için terminalden tek kullanımlık bağlantı üretme ve yenileme sonrası tüm sahip oturumlarını kapatma doğrulandı. Harici e-posta servisi gerekmez.

Kurulu blog yönetimi kısmen çalışıyor. Mevcut yazıların metni, yayımlanması, zamanlaması ve sürümleri doğrulandı. Panelden yeni adres ekleme doğrulandı. Yayından kaldırma doğrulandı.

İçerik görevlisi doğrulandı. Yazı geçmişi ve taslak erişimi var. Yayın, müşteri ve görevli yönetimi sunucuda engellenir.

Blogda inceleme ve düzeltme döngüsü doğrulandı. Görevliye özel atama ve bildirim yok.

Bölüm sırası değiştiğinde bağlantı doğrulandı. Eski veritabanını ilk kez yükseltirken bölüm sırası korunmalı.

Koleksiyon alanları kısmen çalışıyor. Özel alanlar ve yayın görünürlüğü kartlarda doğrulandı. Aynı proje içinde kart koleksiyonları ortak kaynak kullanabiliyor. Blog ve mağaza bağlantıları kapsam dışında.

İsteğe bağlı kart araması ve özel alan filtreleri üç tarayıcıda doğrulandı. Arama bölümle sınırlıdır.

Kayıt ayrıntıları doğrulandı. Kartlar için HTML sayfaları pakete eklenir. Blog dışındaki kayıtlar için sunucudan düzenleme açık.

Mobil menü doğrulandı. Özel sınır, klavye, bağlantı takibi, ekran değişimi, betiksiz erişim ve sepete geçiş çalışıyor. Fiziksel telefon kontrolü bekliyor.

**Sunuculu site yöneticileri — çalışıyor ve doğrulandı.** Tek sahip, birden fazla davetli yönetici, bağımsız oturumlar, iptal ve hesap geçmişi. E-posta teslimi ve özelleştirilebilir yönetici rolleri yok.

**HTTPS arkasında parolalı panel — kısmen doğrulandı.** Yerel paket ve ayar kontrolleri çalışıyor. Canlı TLS, dış ağ ve parolalı Compose doğrulanmadı.

**Davetli içerik görevlisi — çalışıyor ve doğrulandı.** Bloga bağlı rol, taslak ve geçmiş erişimi, işlem günlüğü ve oturum iptali. Tüm yazılar veya tek yazı seçilebilir. Süreli görevli anahtarı tüm yazıları kapsar.

**Kişisel stok ve işletme hesapları — çalışıyor ve doğrulandı.** Sunuculu mağazada stok değişikliği, işletme kayıtları görünümü, yetki ayrımı ve erişim iptali üç tarayıcıda geçti.

**Panelde rol değişimi — çalışıyor ve doğrulandı.** Sahip onayıyla oturum iptali, yeniden davet, önceki ve yeni rolün kaydı.

**Kart boyutları — çalışıyor ve doğrulandı.** Cihaz başına ölçüler, konum, satır aralığı, yineleme ve bağımsız çıktılar.

**Canlı kart biçimi — çalışıyor ve doğrulandı.** Geçici değişiklikler proje kaydından ayrıdır. Geçersiz alanlarda son geçerli görünüm korunur.

**Kart kenarı ve klavye odağı — çalışıyor ve doğrulandı.** İndirilen HTML’de bağlantılar arasında Tab geçişi ve hareketi azaltma ayarı üç motorda sınandı.

**Bağlı kart biçimleri — çalışıyor ve doğrulandı.** Çoklu uygulama, proje genelinde güncelleme, bağımsız kopya, ayırma, silme, yedekten dönüş. Projeler arası bağlantı yok.

**Mobil kart fotoğrafları — çalışıyor ve doğrulandı.** 960 piksel ve ana görsel arasında kaynak seçimi. AVIF girişi destekleniyor. AVIF kopyası isteğe bağlı editörde üretilir.

**Hesaba bağlı sepet — çalışıyor ve doğrulandı.** Sunuculu mağaza, iki profil, oturum ayrımı, eski sipariş reddi, yedek dönüşü ve yerel sahte ödeme sağlayıcısı. Canlı ödeme denenmedi.

**Ürün varyantları — çalışıyor ve doğrulandı.** Bölüm bazında gruplama, arama ve renk filtresiyle uyumlu seçim, bağımsız fiyat ve stok. Otomatik renk ve beden kombinasyonu üretimi yok.

**Yüzdelik indirim kodları — çalışıyor ve doğrulandı.** Yönetim paneli, misafir ve müşteri siparişi, geçmiş, yedekten dönüş ve yerel ödeme benzetimi. Kullanım kotası ve ürüne özel kampanyalar eksik.

**Kargo ücreti — çalışıyor ve doğrulandı.** Sipariş başına sabit tutar, indirim sonrası ücretsiz kargo eşiği, ödeme ve sipariş geçmişi. Türkiye illerine ayrı tarife atanabilir. Ağırlık bazlı fiyat ve taşıyıcı bağlantısı yok.

**KDV dökümü — kısmen çalışıyor.** Genel ürün oranı, kalıcı ürün koduna özel oranlar, karma sepet ve ayrı kargo oranı desteklenir. KDV hariç fiyatlar ve fatura üretimi kapsam dışı.

**Harici kısmi geri ödeme kaydı — çalışıyor ve doğrulandı.** Bir iade talebine birden çok işlem kaydı girilebilir. Müşteri hesabında toplam görünür. Ürün satırı bazında iade başvurusu ve otomatik para transferi yok.

**Ürün bazında iade başvurusu — çalışıyor ve doğrulandı.** Hesap sahibi tamamlanmış sipariş için tek talepte birden çok ürün ve adet seçebilir. Aynı sipariş için ikinci başvuru ve misafir başvurusu desteklenmiyor.

**Planlanmış indirim kodları — çalışıyor ve doğrulandı.** Tarih aralığı, alt sınır, süresi dolan kodun reddi. Ürün bazında kampanya ve kullanım kotası açık.

**IndexedDB kota sınırı — Chromium üzerinde doğrulandı.** 128 KiB sınırında tarayıcı işlemi reddetti. Fiziksel disk doldurulmadı.

**AVIF kodlama — çalışıyor ve doğrulandı.** Ayrı tek dosyalı editör, medya kopyası, standart editörde yedek açma ve site çıktıları. Tarayıcının AVIF görüntüleyebilmesi gerekir.

**Gelişmiş kart zemini — çalışıyor ve doğrulandı.** Degrade, düz renk geçersiz kılma, katman sırası, dış boşluk ve hareket süresi. Kontrast ölçümü yalnızca uç renkler içindir.

### İçerik bileşenleri

Sekmeler ve zaman çizelgesi çalışıyor. Tek görünür kart düz içerik olarak kalır. Sekmeli bölümde kayıt araması kapalıdır. Ekran okuyucu ile manuel doğrulama bekliyor.

### Katman işlem menüsü

Çalışıyor. Kartlar ve katman ağacı aynı seçim ve işlem geçmişini kullanır. Klavye, sağ tık ve İşlemler düğmesi doğrulandı. Fiziksel dokunmatik ekran kontrolü bekliyor.

### Ekip metin izinleri

| Yetki | Taslak yazarı | İçerik yöneticisi | Editör ve yönetici |
|---|---|---|---|
| Güncel sınırlı metin görünümü | Evet | Evet | Evet |
| Kendi taslağını kaydetme ve kaldırma | Evet | Evet | Evet |
| Metinlerden ekip sürümü oluşturma | Hayır | Evet | Evet |
| Tam proje ve geçmişi açma | Hayır | Hayır | Evet |

Bu izinler çalışma alanı kapsamındadır. Başkasının kişisel taslağını inceleme veya onaylama akışı yoktur.

### Üyelik kapsamı

Editör, okuyucu, içerik yöneticisi ve taslak yazarı için tüm alan veya 1–32 proje seçilebilir. Sınırlı editör atanmış projenin sürümünü güncelleyebilir. Yeni proje oluşturamaz. Aynı üyeye farklı projelerde farklı roller verme açık.

### Ölçüm ve kaydırma

Katmanlarda cetveller, iki eksende birer kılavuz ve fare veya klavyeyle kaydırma doğrulandı. Birden çok kılavuza yapışma yok. Fiziksel dokunmatik ekran kontrolü açık.

### Kart açısı

Denetçi ve serbest ızgara tutamacı çalışıyor. Küçük ekranda denetçiden ayarlanır. Dönüş çevredeki öğelerin yerleşimini otomatik değiştirmez. Aşırı açılar içerik çakışmasına neden olabilir.

### Tasarım favorileri

Yerel tercihlerde 12 görünüme kadar saklama, uygulama, kaldırma ve sayfalama çalışıyor. Kilitli tasarım tercihleri ve müşteri içeriği korunur. Ekip modunda favoriler yalnızca açık oturumda kalır.

### Ürün bazında kampanya

Çalışıyor. Tek kodda 1–100 kalıcı ürün seçilebilir. Sepet geneli kuponlar korunur. Kapsam sonradan değiştirilemez. Kodu kapatıp yeni bir kod tanımla. PayTR testi yerel benzetimdir.

### İl tarifeleri

Türkiye’de il bazlı kargo, indirim sonrası eşik ve genel tarifeye dönüş doğrulandı. Teslimat ili beyana dayanır. Adres ile otomatik eşleme, ilçe ve yurt dışı tarifeleri yoktur.

- İlgili ürünler · Doğrulandı. Aynı bölümde kullanıcı seçimi, otomatik öneri yok.

- Hesap içi sipariş bildirimleri · Son 20 durum değişikliği ve hesap tercihi. E-posta veya cihaz bildirimi yok.

- Ürün yorumları · Doğrulandı. Müşteri hesabı ve kalıcı SKU gerekir. Aynı siparişte her ürüne bir yorum yazılabilir.

- Proje bazlı roller · Yönetici atanan projelerde üyelik rolünü özelleştirebilir. Müşterilerin tek sürüm paylaşımı ayrıdır.

- Depolama sınırı · SQLite sayfa limiti, Chromium kotası ve yeniden deneme doğrulandı. Fiziksel disk doluluğu sınanmadı.

- Site yayıncısı · Tek yazıda yayınlama ve yayından kaldırma, diğer yazılara erişim reddi ve işletme kayıtlarının ayrımı doğrulandı.

- Tasarımcı · Doğrulandı. Genel görünümü düzenler. Tam proje, özel not, geçmiş ve metin düzenleme yetkisi yoktur.

- Çoklu kılavuz · Üç tarayıcıda doğrulandı. Ölçüler katman görünümüne özeldir.

- Bölüm biçimi · İçerik bölümleri ve bağlı koleksiyonlar. Kapak ve iletişim ayrı ayar kullanır. Mağaza örneği üç tarayıcıda doğrulandı.

### Adlandırılmış bölüm görünümleri · Doğrulandı

İçerik bölümünde oluşturma, önizleme, uygulama, güncelleme, silme ve geri alma çalışıyor. Mağaza örneğinde JSON aktarımı ve dört çıktı türü denendi. Serbest yerleşim kapsam dışında.

Kapak ve iletişim biçimleri ve varyantları üç tarayıcıda doğrulandı. Başlık boyutu ve boşluklar dört teslim türünde korundu.

Kapak düğmesinin bağımsız görünümü, odak ve hareket tercihi üç tarayıcı ve dört çıktı türünde doğrulandı.

Dosya sistemi doluluğu Docker tmpfs üzerinde doğrulandı. Fiziksel telefon depolaması test edilmedi.

### Sunuculu sayfalar · Kısmen çalışıyor

Mevcut sayfada kapak metni, SEO, paylaşım ve çok sayfalı menü ayarları doğrulandı. Panelden bağımsız metin sayfası oluşturulabilir. Taslak, yayın, yayından kaldırma ve bağlantı güncellemeleri doğrulandı. Mevcut adreslerin değişimi ve serbest bölüm düzeni panelde desteklenmiyor.

Sunuculu panelde paketteki görsellerden ana ve telefon kapağı belirleme, alternatif metin ve sosyal paylaşım görselleri doğrulandı.

### Site medyası · Doğrulandı

Görsel yükleme, arama, yinelenen kayıt ve kullanılan kapak denetimi, silme, veritabanı yedeği ve geri yükleme çalışıyor. Panel yüklemeleri PNG olarak saklanır. Yüklemeler sayfa kapaklarında ve mağaza ürünlerinde kullanılabilir.

### Ürün metinleri · Doğrulandı

Siparişli sitelerde kalıcı kodlu ürünlerin metinleri yönetilebilir. TL fiyatı panelden değiştirilebilir. Ürün görselleri panelden değiştirilebilir. Panelde yeni ürünün vitrini ve önceki kartı seçilebilir. Ad ve kod sabittir. Varyant ve kategori oluşturma Studio üzerinden yapılır.

Sunuculu site ilk kurulumunda dosyadan ve paket klasöründen SQLite yedeğine dönüş doğrulandı. Bozuk dosya ile kurulum yapılmaz.

Panelden SQLite yedeği alma yerel başlatıcı ve site sahibiyle doğrulandı. Genel sunucuda yedek alma komut satırındadır.

**Panel ürünü arşivi — çalışıyor ve doğrulandı.** Site sahibi ve yönetici arşivleyebilir. Eski sepetten satış engellenir. Paket ürünlerinde bu işlem kapalıdır.

**Kapak ve iletişim öğeleri — çalışıyor ve doğrulandı.** Üst yazı, açıklama, görsel, adres ve iletişim bağlantılarının ayrı biçimleri varyantlara ve dört yayın paketine taşınır.

**Ayrıntı penceresi ve yan çekmece — çalışıyor ve doğrulandı.** HTML, statik ZIP ve kaynak paketinde üç tarayıcıda klavye kontrolü yapıldı. Sunuculu pakette betiğin HTTP yanıtı doğrulandı.

**Geniş menü — çalışıyor ve doğrulandı.** Çok sayfada bölüm bağlantıları, tek sayfada uygun kartlara geçiş ve JavaScript kapalıyken ana bağlantılar desteklenir.

**Bülten talep formu — çalışıyor ve doğrulandı.** Statik taslak ve sunuculu işletme mesajları desteklenir. E-posta dağıtımı ve onaylı abone listesi bulunmuyor.

## P4 · Sunuculu koleksiyon kayıtları

Yayımlanan metin, sayı ve tarih değerlerini panelden düzenleme ve paket değerlerine geri dönme doğrulandı. Bağlı sayfalar aynı veriyi kullanır.

## P4 · Panelden alan yönetimi

Panelde ortak alan ekleme, yeniden adlandırma, gizleme ve geri açma doğrulandı. Paket alanlarının tanımları Studio’da yönetilir.

## P4 · Koleksiyon kartı oluşturma

Yönetici mevcut koleksiyona taslak kart ekleyebilir, içeriğini ve ortak alanlarını kaydedebilir, yayımlayabilir ve tekrar taslağa çevirebilir. Bağlı bölümler ve kayıt filtresi doğrulandı.

## P4 · Rezervasyon başına kişi sınırı

Restoranlarda salon kapasitesini değiştirmeden tek rezervasyonda alınabilecek kişi sayısı sınırlandırılabilir. Form, saat arama ve kayıt doğrulandı.

## P4 · Gecelik oda rezervasyonu

Konaklama sitelerinde tarih aralığı sorgusu, talep, onay, kodla takip ve iptal doğrulandı. Tek tip oda kapasitesi kullanılır. Bir talep bir oda ayırır.

**Yerel 3B ürün gösterimi — kısmen doğrulandı.** Gömülü GLB ve glTF, yedekleme, yeniden açma, WebGL 2 ve basit görünüm denendi. Harici kaynaklar desteklenmez. Gömülü PNG doku test edildi. İskelet animasyonları ve fiziksel telefonun GPU davranışı doğrulanmadı.

**Etkileşim modülleri ve hareket tercihi — çalışıyor ve doğrulandı.** Menü, tema, hareket, galeri ve mağaza gereksinime göre seçilir. Mağazanın kendi içindeki araçlar aynı modüldedir.

**Emlak ilanları — çalışıyor ve doğrulandı.** Yaka ve Kat başlangıçlarında alan filtreleri ve fiyat değişikliği çalışır. Koy tek bir yazlık için bilgi sunar. Dış ilan platformu bağlantısı yoktur.

## P0 · Özel koleksiyon alanları

Kopya gizliliği doğrulandı. Yetkili tam proje sürümleri ve yedeklerde özgün içerik korunur.

## P1 · Ekip proje merkezi

Doğrulandı · Ekip anahtarı, okuyucu ve editör görünümü, proje arama, filtre, sıralama, geçmiş, yedek odağı ve sürüm çakışması. Çevrimdışı sürümde ekip bağlantısı gösterilmez.

## P4 · Panelden ayrıntı sayfası

Doğrulandı · Panelde yeni kartlara ayrıntı metni ekleme, sabit adres, taslağa alma, tekrar yayımlama, adresi kapatma ve SQLite geçişi. HTTPS site adresi varsa kanonik adres ve site haritası üretilir.

## P4 · Oda bakım takvimi

Doğrulandı · Sahip ve yönetici için gecelik bakım, çakışan kayıtların reddi, değişiklik geçmişine yazma, ziyaretçi kapasitesi. Fiziksel oda numarası atanmaz.

## P4 · Oda tipleri

Doğrulandı · Oda tipini düzenleme, sunuculu siteye aktarma, farklı kapasite, talep, yönetim, takip, iptal, bakım ve eski tabloların geçişi. Oda numarası ve gecelik ücret hesabı dahil değildir.

## P2 · İşaretçi ve klavye renkleri

Doğrulandı · Odak ve işaretçi renkleri, telefon geçersiz kılması, varyant, yedek dönüşü ve dört çıktı. Kontrast uyarısı açıkça belirlenmiş düz renk çiftlerini denetler. Otomatik WCAG uygunluk kararı vermez.

## P3 · Hazır şablonların kapakları ve alt bilgileri

Doğrulandı · 24 sektörün 72 başlangıcında ana başlık, iç bağlantı hedefleri, yatay taşma ve alt bilgi çeşitliliği. İlk ekranlar iki genişlikte küçük önizlemelerle incelendi. Alt bölümlerin ayrıntılı tasarım incelemesi sürüyor.

## P5 · Düzene göre stil çıktısı

Doğrulandı · On düzenin tek HTML ve site klasöründe ana stil seçimi. Ortak CSS kuralları ve özelliklere özgü stiller ayrıca kullanılır.

## P5 · 3B görüntüleyicinin açılış maliyeti

Doğrulandı · İlk isteği erteleme, yeniden açma ve hata sonrası tekrar deneme. Modelin kendi baytları hâlâ sayfaya gömülüdür. Firefox bu ortamda dokusuz basit görünümü kullanır.

## P5 · Aynı sayfadaki ortak 3B veri

Doğrulandı · Tek sayfada ortak model verisi. Farklı modellerin ayrılması ve gizli kartların elenmesi sınandı. Sayfalar arası veya yedek içinde tekilleştirme yok.

## P0 · Kompakt çalışma alanı yedeği

Çalışıyor ve doğrulandı. Klasik ve kompakt yedeğin başka profilde açılması, bozuk dosyanın reddi ve yeniden yüklemeden sonra geçmiş ile medyanın korunması üç tarayıcıda geçti.

## P4 · E-posta onaylı bülten

Bülten adresi doğrulama, vazgeçme, arama, etkin listeyi indirme ve yetkili kaldırma yerel posta ile doğrulandı. Gerçek SMTP ve Docker üzerinden posta denenmedi.

## P4 · Görselli koleksiyonlar ve sektör testleri

Doğrulandı. Konaklama, klinik, restoran ve etkinlikte koleksiyon yayınıyla eşzamanlı talep, onay ve iptal çalıştı. Emlak alan güncellemesi ile portfolyo görseli ayrı sınandı. Panelde oluşturulan kart bir ana görsel destekler.

## P2 · Etkileşimli bileşenlerin biçimleri

Doğrulandı. Alt öğe biçimleri, sekme klavye geçişi, geri alma ve yineleme, varyant, ayrı profilde JSON içe aktarma, bağımsız site ve kart ekran sınırları. HTML, statik ZIP, kaynak ZIP ve Node çıktılarında temsilî bileşenler karşılaştırıldı. Bu kontrol tüm olası proje birleşimlerini kapsamaz.

## P5 · İlk incelemede model verisi

İlk yükten 3B geometriyi ayırma ve tekrar kullanım üç tarayıcıda doğrulandı. Firefox yerel dosyada basit görünüm kullandı. Gerçek telefonda dokulu model kontrolü açık.

## Site paneli · Sunucuda yedek yönetimi

Doğrulandı. Yerel başlatıcı ve HTTPS ters vekilinde site sahibine özel oluşturma, listeleme, yeniden doğrulama. Yönetim anahtarı olmayan veya görevli yetkili istekler kopyalara erişemez. Uzak canlı sunucu ve Docker denemesi yapılmadı.

## P5 · Klavye erişimi ve sunuculu ölçümler

Klavye kısayolları üç motorda geçti. Chromium erişim taraması 18 görünümde sıfır otomatik ihlal bildirdi. Proje merkezi, mağaza ve emlak sayfalarında kontrast veya etiket uyumu için elle inceleme uyarıları bulunuyor. Ekran okuyucu ve fiziksel cihaz kontrolleri açık.

## Onaylı sürüm teslimi ve eski projeler

| İşlev | Durum | Kanıt |
|---|---|---|
| Onaylı statik ZIP | Çalışıyor ve doğrulandı | Üç motorda `tests/accounts.py` |
| Eski çalışma alanı | Çalışıyor ve doğrulandı | İki sürüm, 16 örnek, üç motor |
| Katalog alt bölümleri | Kısmen doğrulandı | 1.944 otomatik kontrol, [örnek sayfalar](docs/katalog-tam-sayfa.jpg), fiziksel ekran incelemesi açık |

## Korumalı WebKit önizlemesi

Kütüphaneden bölüm ekleme ve menüden proje sayfası açma WebKit üzerinde doğrulandı. Test sürükleme olaylarını programla gönderir. Gerçek dokunmatik denemesi açık.

## Cihazda saklama

Yerel saklama izni ve iki sekme çakışması üç motorda doğrulandı. İzin sonuçları ve düşük alan uyarısı benzetildi. Kayıt reddinden sonra bellekten kurtarma ve farklı profilde yeniden açma dokunma benzetimiyle geçti. Cihaz kotası, kullanıcının tarayıcıyı kapatması ve fiziksel ekran okuyucu davranışı açık.

## Seçili kartları birlikte taşıma

Serbest ızgaradaki aynı bölüme ait doğrudan kartlar birlikte taşınır. Fare ve klavye üç motorda, dokunma benzetimi Chromium’da doğrulandı. İç içe kapsayıcının kendisini sürükleme bu kapsamda değil.

## Proje ve vitrin simgeleri

[Mobil simgeler](docs/simgeler-mobil.jpg) Chromium ile incelendi. Favori ekleme, çıkarma, ürün filtresi ve galeri geçişi klavyeyle doğrulandı.

## Yoğun 3B yüzeylerin basit görünümü

Firefox ve Chromium üzerinde WebGL kapalıyken 38.400 üçgenli vazo iki genişlikte açıldı. Her modelin aynı sınırlar içine sığması garanti edilmez. [Firefox görünümü](docs/buyuk-model.png).

## Mobil kayıt durumu ve yatay düzen

Mobil kayıt ve hata göstergesi, ekipte bekleyen kayıt, çakışma ve yatay düzen üç motorda doğrulandı. Fiziksel klavye ve ekran okuyucu denetimi açık.

## Korumalı önizlemede metin düzenleme

Çalışıyor ve doğrulandı. Chromium ve Firefox doğrudan, WebKit Katmanlar açıkken üst belge üzerinden fareyle başlık düzenlemeyi destekliyor. Üç motorda iptal, tek adımlı geri alma, yineleme ve kalıcılık geçti.

## Klavye tercihleri ve koyu tema

F kısayolu tercihi, tam ekran düğmesi, Etkinlik geçmişi ve odak dönüşü üç motorda doğrulandı. Açık ve koyu görünüm tarandı. Fiziksel ekran okuyucu doğrulaması açık.

## Logo ve favicon stüdyosu

Çevrimdışı 12 simge ve 8×8 çizim, ayrı favicon, marka paketi ve kalıcılık üç motorda doğrulandı. PDF görsel tabanlıdır. OpenRouter bu aşamaya dahil değil.

## Tarifle site oluşturma

Yerel tarifler için 24 sektörde üçer taslak model testi, fotoğrafçılık ve tek adımlı geri alma tarayıcı testi geçti. Serbest dilin tamamı yorumlanmaz.

## İsteğe bağlı model sağlayıcıları

Benzetilmiş istek ve yanıtlarla üç tarayıcıda doğrulandı. Canlı model, CORS ve faturalandırma doğrulanmadı. OpenRouter herkese açık görsel fiyat kaydı okundu. Ekip modunda harici çağrı kapalı.

## Düğün fotoğrafçılığı için üç tasarım

Üç ayrı düğün kompozisyonu, değiştirilebilir çizim ve WhatsApp bağlantısı üç motorda doğrulandı.

## Asistan, marka ve güncel panel

| İşlev | Durum | Kanıt ve sınır |
|---|---|---|
| Yerel logo, çizim, favicon ve medya paketi | Çalışıyor, doğrulandı | tests/brand.py, üç motor |
| Türkçe tariften üç tasarım ve geri alınabilir düzenleme | Çalışıyor, doğrulandı | tests/brief.mjs, tests/brief.py. Yerel mod tanımlı kalıplarla sınırlı |
| Yerel sunucudan SEO metni | Çalışıyor, doğrulandı | Gerçek llama.cpp ve Ollama, Qwen 0.5B. Dil kalitesi insan denetimi gerektiriyor |
| Uzak model, çeviri ve görsel üretim | Kısmen doğrulandı | İstek, onay, bütçe, yanıt ve önizleme benzetimle sınandı. Gerçek ücretli çağrı yapılmadı |
| Sunuculu ek sayfa zamanlaması | Çalışıyor, doğrulandı | tests/scheduled_pages.mjs ve tests/page_settings.py |
| Tek sonuçlu proje merkezi | Çalışıyor, doğrulandı | tests/dashboard.py, üç motor |

### Ekip asistanı

- **Çalışıyor ve doğrulandı.** Hesaplı Studio’da yönetici anahtarı, üye kullanımı, ekip kotası, anahtar silme ve yedek temizliği. Sunucu ile tarayıcı gerçek oturum kullandı, sağlayıcı benzetildi.
- **Denenmedi.** Gerçek sağlayıcıda ücretli metin veya görsel işlemi ve faturaya yansıyan tutar.

### Tarif ve sunuculu çıktı denetimi

| İşlev | Durum | Kanıt ve sınır |
|---|---|---|
| Sektör önerisi ve açık seçim | Doğrulandı | tests/brief_sites.py ile sekiz tarif ve ayrıca açık seçim. Kural kümesi serbest Türkçenin tamamını kapsamaz. |
| Üç tasarımda aynı işletme | Doğrulandı | tests/brief.mjs ile 24 sektörün örnek içerik karşılaştırması. Özel düğün örneklerinde başlıklar ayrıdır. |
| Tariften ürünler ve hizmetler | Kısmen çalışıyor | Etiketli ürün, menü, hizmet, oda, paket, ekip ve iletişim bilgileri ile TL tutarları doğrulandı. Serbest anlatım sınırlı. Oda kartı rezervasyon tarifesini güncellemez. |
| Ana sayfanın eşzamanlı okunması | Doğrulandı | tests/site_load.py ile yerel süreçler. İnternet, uzun süreli yük, eşzamanlı sipariş yazımı ve fiziksel cihaz bu deneyin dışında. |

### Ana sayfa ve tarif doğrulaması

| Özellik | Durum | Kanıt |
|---|---|---|
| Seçki, takvim ve fiyatları kaynak sayfadan güncelleme | Çalışıyor, doğrulandı | tests/linked_home.py ve tests/site.mjs. Sipariş kartları ve yazılar bağımsız kalır. |
| Tek paragraf ve birden fazla bölümde hedef seçimi | Çalışıyor, doğrulandı | tests/brief_details.py, tests/brief.mjs ve tests/linked_home.py. Cümle tanıma belirli Türkçe kalıplarla sınırlı. |

### Ürün paylaşımı

Hızlı görünüm ve eşsiz SKU ile HTTP üzerinden ürün bağlantısı, varyanta özel sepet ve stok üç motorda tests/variants.py ile doğrulandı. Ayrı ürün sayfası üretilmez.

### Blog yönetimi

Kategori değişiklikleri, geçmiş sürümler, taslak ve planlı yayın tests/publishing.py ile denetlendi. Site içi medya tests/site_media.py, müşteri sürümü ve inceleme yetkileri tests/accounts.py kapsamında. Kategori, yazı başına bir metin alanıdır. Hiyerarşik kategori ağacı yoktur.

### Yerel model yanıt denetimi

Chromium ile gerçek Qwen2.5 0.5B üzerinde gece gözlemi için geçerli SEO metni ve kafe için hatalı talimat tekrarı gözlendi. Yeni projede ikinci durumda yerel tasarım gösterildi. Denetim belirli Türkçe ve İngilizce sohbet kalıplarını tanır. Bilgilerin doğruluğu, dil kalitesi ve uzak sağlayıcılar için garanti vermez. Tarayıcı teslim kapsamı [QA_MATRISI.md](QA_MATRISI.md) içinde.
