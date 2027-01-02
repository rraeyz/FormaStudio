# Takip listesi

22 Aralık 2026 itibarıyla teslim kapsamı ve test ayrıntıları CHANGELOG.md ve TEST_REPORT.md içinde.

- [x] Yeni sayfa adını içerik türünden bağımsız belirleme ve dosya adını önceden görme.
- [x] Linux menüsünden çevrimdışı başlatma ve kısayol kaldırma desteği ekle.

## Öncelikli

- [x] Mobil görünümde büyük medya yedeğini, kota dolmasını ve sürüm geri yüklemesini sınayıp şablon görsellerini ihtiyaç anında hazırla. tests/media_volume.py, tests/quota.py, tests/starters.py.
- [x] Görsel düzenleyicide iç içe grid ve flex kapsayıcılarını, çoklu seçimi, hizalama kılavuzlarını ve bağımsız kırılım ayarlarını ekle.
- [x] Sektörleri tek tek ele al. Fotoğrafçılık, konaklama ve klinik ile başla. Marka ve metin sabitken üç kompozisyonun farklı olduğunu görsel olarak doğrula.
- [x] Teslim öncesi tarayıcılar arası erişilebilirlik, veri gizliliği, yetki ve yedekten dönüş denetimi yap.

## Ürün geliştirme

- [x] Ürüne aynı sayfada bağlantı, varyant seçimi, kupon ve iade kayıtları. tests/variants.py, tests/commerce.mjs, tests/customers.py, tests/return_limit.py.
- [x] Müşteri hesapları, sipariş geçmişi ve kargo seçenekleri ekle. PayTR denemelerini simülasyondan ayrı raporla.
- [x] CMS medya arşivi, yazı kategorisi, taslak, zamanlı yayın, yayıncı onayı ve müşteriye özel sürüm erişimi. tests/site_media.py, tests/publishing.py, tests/accounts.py.
- [x] Bakım, teklif ve abonelik kayıtlarını faturalama ve yenileme sürecine bağlamadan önce yetki modelini doğrula.
- [x] 3B model, efekt bazında JS paketleme, AVIF ve kurulum sihirbazını değerlendir.

Doğrudan yayın veya satın alma yapma. YunoHost sonraki bir sürüme bırakıldı.

## Proje merkezi ve uyumluluk

- [x] Yerel arşiv, geri yükleme, proje adı ve görünüm tercihi.
- [x] Üç tarayıcı motorunda 11 genişlikte yerleşim taraması.
- [x] WebKit önizlemesinde sürükleme ve satır içi düzenlemeyi güvenli biçimde doğrula.
- [x] Bozuk yerel kayıt, IndexedDB çakışması ve benzetilmiş kota hatasında tekrar deneme.
- [x] Şablonlardan özel müşteri bilgilerini temizleme ve yerel müşteri dizini.
- [x] Medya seçimi, tekrar denetimi, açıklama ve yedekten geri yükleme.
- [x] Temiz Docker birimlerinde Studio ile üretilen mağazayı yönetici yetkisi olmadan çalıştır.
- [x] 32 görsellik JSON içeriğini ikinci tarayıcı profilinde birebir karşılaştır.
- [x] Yerel etkinlikleri ad ve özel içerik kopyalamadan kaydet ve tam yedeğe dahil et.
- [x] Davetli kullanıcı kaydı, oturum ve editör/okuyucu rolüyle ekip erişimi.
- [x] Yönetici panelinden ekip üyeliği, davet ve rol işlemleri.

- [x] Ekip hesabında yerel posta ile kurtarma ve adres doğrulama testi.

- [x] Better Auth doğrulama uygulaması ve kurtarma kodu desteği.

- [x] Bağımsız işletme panelinin mobil görünümü, hizmet seçimi ve durum geçmişi.
- [x] İşletme kayıtlarında sunucu tarafında filtreleme ve sayfalama.

- [x] Mağazada misafir ve iki ayrı müşteriyle sipariş geçmişi ve yedek geri yükleme.

- [x] Adres yönetimi ve eşzamanlı sekmelerde eski adresle siparişin önlenmesi.

- [x] Kalıcı mağaza favorileri ve güncel ürüne dönüş.

- [x] Mağaza müşteri hesabında yerel posta ile doğrulama ve parola sıfırlama.

- [x] Katman kimliği, seçim, toplu taşıma, taslağa alma ve geri yükleme.
- [x] WebKit önizleme tıklamalarının editöre iletilmesi.

- [x] Katman panosu ve mağaza kopyalarında kod çakışmasını önleme.

- [x] Cihaz bazlı kart biçimi ve dışa aktarılan HTML ölçümü.
- [x] İç içe düzenler ve seçim dikdörtgeni (Chromium, Firefox).
- [x] WebKit önizlemesinde fare olaylarını korumalı çerçeve içinde destekle.
- [x] Sütun kılavuzları ve toplu yatay hizalama.
- [x] Üye paneli ve sunucuda erişim duraklatma.
- [x] Müşteri rolüyle seçili sürümü paylaşma ve güncelleme.
- [x] Sürüm bazında müşteri kararlarını saklama ve gösterme.
- [x] Kart efektlerini ve cihaz ayarlarını bağımsız çıktıda denetle.
- [x] Kart kırılımlarını özel genişliklerle doğrula.
- [x] Kayıtlı kart biçimleri ve toplu uygulama.
- [x] Serbest ızgara konum çubuğunda hizalama çizgisi ve Alt ile geçici kapatma.
- [x] Fotoğrafçılık için üç başlangıç ve galeri.
- [x] Konaklama başlangıçları ve e-posta talebi hazırlama.
- [x] Klinik paketlerini üç tarayıcıda geçici sunucuyla doğrula.
- [x] Mevcut süreyi ve takip kodunu koruyarak randevu taşıma.

- [x] Restoran şablonları ve eşzamanlı grup rezervasyonlarında koltuk kontrolü.

- [x] İlk on sektörde üçer farklı başlangıç tasarımı.

- [x] Kayıtlı bölümleri ve 36 sektör örneğini arama, önizleme ve sayfaya ekleme.

- [x] Tasarım tercihlerini proje dosyasında saklama ve üretim sırasında koruma.

- [x] Tek bölümde düzen üretimi ve kilitli bölümlerin korunması.

- [x] Kütüphanede kırpılmış kopya ve projede geri alınabilir kırpma.

- [x] Studio hesabını sunucu komutuyla tüm çalışma alanlarında durdurma ve yeniden açma.

- [x] Ekip içerik yöneticisinin izinli metinleri yeni sürüme kaydetmesi.

- [x] Kişisel taslak saklama, tekrar açma ve eski sürümdeki taslağı ayırma.

- [x] Yazı ayrıntıları, metin ve metadata doğrulaması, blog çıktıları.

- [x] 24 sektör için üçer başlangıç, toplam 72 tasarım ve 120 katalog bölümü.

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

### Korumalı önizlemede seçim
WebKit üzerinde katman seçimi ve sürükleyerek seçim kutusu çizme doğrulandı. Önizleme betik izinleri değişmedi.

### Tuvalde kart yerleşimi
Serbest ızgaradaki tek kartı kenara hizalama, taşıma ve genişliğini değiştirme eklendi. İç içe grup taşıma ve dokunmatik sürükleme kapsam dışında.

### Mobil ölçümler
Altı örnek sitenin statik çıktısı Lighthouse ile ölçüldü. Komutlar KURULUM.md, sonuçlar TEST_REPORT.md içinde.

### Görsel biçimleri
AVIF fotoğraf yükleme ve 960 piksel mobil kopya üretme doğrulandı. AVIF kodlama isteğe bağlı sürümde desteklenir.

### İşletme paneli erişimleri
Site sahibi, işletme ve stok görevlerine ayrı yetkiler tanımlandı. Kişiye özel 30 günlük anahtar oluşturma, iptal, süre sonu ve yedek dönüşü doğrulandı. Personel parola oturumu ve kişi bazlı işlem günlüğü eksik.

### Panel işlem geçmişi
Site sahibi görevli adı, hedef ve zamanla birlikte son 50 başarılı panel değişikliğini görebilir. Veritabanında 500 kayıt saklanır.

### Yerel kurulum sihirbazı
Sunuculu pakette kur.mjs ve baslat.mjs eklendi. İlk site sahibi anahtarı, bağımlılık denetimi, temiz kurulum ve yedekten geri yükleme çalışıyor. İnternete açık kurulum ve parolalı ilk yönetici hesabı kapsam dışında.

### Site sahibi girişi
Yerel sihirbazda isteğe bağlı parolalı site sahibi, müşteri oturumundan ayrım, parola değişimi ve çıkış doğrulandı. Sahip hesabı için e-posta ile kurtarma yok.

### Etkin yönetici oturumları
Site sahibi diğer oturumları tarayıcı ve saat bilgisiyle ayırt edip tek tek kapatabilir. Görevliler ve müşteriler listeye erişemez.

### Yerel parola yenileme
Site sahibi için terminalden tek kullanımlık bağlantı üretme ve yenileme sonrası tüm sahip oturumlarını kapatma doğrulandı. Harici e-posta servisi gerekmez.

- [x] Bağımsız yayın akışını iki sekme ve ziyaretçiyle üç tarayıcıda doğrula.

- [x] İçerik görevlisini yayın ve müşteri işlemlerinden ayır.

- [x] Taslağı geri gönderme, yeniden inceleme ve yedekten dönüşü sına.

- [x] Yeni yazının gizliliğini, yayınını ve sunucu yeniden başlatmasını doğrula.

- [x] Kurulu blogda yayından kaldırma ve yeniden yayımlamayı üç motorda sına.

- [x] Eski blog_extra şemasını ve sırası değişen bölümleri sınayarak güncelle.

- [x] Koleksiyon özel alanlarında kayıt, geri yükleme, görünürlük ve geri almayı doğrula.

- [x] Kart aramasını tek HTML, statik ZIP ve kaynak paketinde sına.

- [x] Kayıt ayrıntılarını bağımsız paketlerde ve tek HTML dosyasında doğrula.

- [x] Bağlı koleksiyonları, kaynağı kaldırmayı ve geri almayı üç tarayıcıda doğrula.

- [x] Mobil menüyü yedi biçimde ve bağımsız paketlerde üç motorda doğrula.

- [x] Site yöneticilerini davet etme, oturum iptali, hesap geçmişi ve eski sahip geçişi.

- [x] Parolalı panel için Linux ve Node.js kurulum rehberi ve yerel denetim.

- [x] Parolalı içerik görevlisi ve iki rollü hesap tablosundan geçiş.

- [x] Stok ve işletme görevlileri için parolalı davet, hizmete bağlı rol seçimi ve iptal.

- [x] Davetli panel hesabının rolünü yeni davetle değiştir ve geçmişe kaydet.

- [x] Davetli içerik görevlisine tek yazı, sürüm ve inceleme kapsamı.

- [x] Kart ölçüsü, hizalama ve başlık aralığını kaydetme ve dışa aktarma.

- [x] Kart stillerini uygulamadan deneme ve vazgeçme.

- [x] Kart kenarlığı ve odak halkasını seçme, cihazlar arasında koruma.

- [x] Bağlı kart biçimleri, ayırma ve JSON yedeğinden geri alma.

- [x] Mobil kart kopyası ve bağımsız paketlerde görsel aktarımı.

- [x] SQLite hesap sepeti, sürüm çakışması, bağlantı ve ödeme kesintisi testleri.

- [x] Tek kartta varyant seçimi, taslak ayrımı ve SKU bazında bağımsız stok.

- [x] İndirim kodu yönetimi, sunucu fiyat kontrolü ve siparişte tutar kaydı.

- [x] Sabit kargo, ücretsiz kargo eşiği, sepet, ödeme ve geçmiş tutarları.

- [x] Fiyata dahil ürün ve kargo KDV dökümü ile siparişte oranların korunması.

- [x] Harici geri ödeme kayıtlarında kısmi tutar, tekrar kontrolü ve müşteri gizliliği.

- [x] Sipariş satırlarıyla doğrulanan iade adedi ve yönetim panelinde kısmi başvuru görünümü.

- [x] Türkiye saatiyle planlanmış indirim kodları ve asgari sepet tutarı.

- [x] Tarayıcı tarafından uygulanan depolama kotasında JSON kurtarma ve kayıt tekrarı.

- [x] İsteğe bağlı AVIF sürümü, proje aktarımı ve bağımsız paketlerde görsel doğrulaması.

- [x] Kartlarda doğrusal degrade, üst ve alt dış boşluk, katman sırası ve etkileşim süresi.

- [x] Sekmeler ve zaman çizelgesini kütüphane, önizleme ve bağımsız çıktılara ekle.

- [x] Katmanlarda çoklu seçimi koruyan işlem menüsü, kopyalama ve çoğaltma.

- [x] Taslak yazarı daveti, kişisel taslak yetkisi ve rol değişiminde taslak koruması.

- [x] Liste, doğrudan erişim, geçmiş, taslak ve yeni sürüm işlemlerinde proje kapsamını doğrula.

- [x] Katman görünümüne cetvelleri, X ve Y kılavuzlarını ve el aracını ekle.

- [x] Kart açısını denetçi, serbest tuval, geri alma ve bağımsız çıktı ile bütünleştir.

- [x] Tasarım yönlerini ve karşılaştırma seçeneklerini içerikten bağımsız favorilere ekle.

- [x] Ürün bazlı kuponlarda arama, kapsam, karma sepet alt sınırı, stok ve tutar doğrulaması.

- [x] İl tarifelerini yönetim paneli, sepet, sipariş ve geçmişe bağla.

- [x] Karma KDV, ürün bazlı oranlar ve geçmiş dökümünü koruma.
- [x] 81 il tarifesini tek istekte kaydetme ve istek sınırı denetimi.

- [x] P4 · Aynı vitrinde kalıcı kodlu ilgili ürünler ve varyant bağlantısı.

- [x] P4 · Sipariş durumları için hesap içi bildirimler, okuma kaydı ve kapatma tercihi.

- [x] Tamamlanmış müşteri siparişinden ürün puanlama, yorum denetimi ve yayından kaldırma.

- [x] Ekip üyesine 1–32 proje atama ve eski tek proje izinlerinin korunması.

- [x] Atanan her proje için ekip rolü özelleştirme ve üyelik rolü değiştiğinde özel izinleri kaldırma.

- [x] SQLite kapasite sınırında ekip sürümü, sipariş, stok ve panel geçmişinin korunması.

- [x] Yayıncıyı işletme ve üyelik yetkilerinden ayır, tek yazı kapsamı tanımla.

- [x] Studio tasarımcı ekranı, korunan içerik ve kilitlere uyan sunucu kaydı.

- [x] Her eksende 16 kılavuz, tekli silme ve toplu temizleme.

- [x] İçerik bölümleri için ortak, tablet ve telefon görünümü ile aralık sıfırlama.

- [x] İçerikten bağımsız bölüm varyantları ve yerleşim kilidi denetimi.

- [x] Kapak ve iletişimde cihaza göre görünüm ve varyant yönetimi.

- [x] Kapak düğmesi biçimi, cihaza özel değerler ve azaltılmış hareket.

- [x] Yalıtılmış dosya sisteminde sıfır boş blokla kayıt reddi, bütünlük denetimi ve yeniden deneme.

- [x] Sunuculu sitede mevcut sayfalar için sürümlü kapak, üst veri ve menü yönetimi.

- [x] Sunuculu sayfalarda paket görsellerinden kapak seçimi ve paylaşım güncellemesi.

- [x] Sunuculu site paneli medya yüklemesi, kullanım denetimi ve yedek dönüşü.

- [x] Ürün ve varyant açıklamalarını panelden düzenleme, arama, sürüm denetimi ve paket değerlerine dönme.

- [x] SKU fiyat güncellemesi, sepet sürümü ve geçmiş sipariş tutarının korunması.

- [x] Mağazada ürün ve varyant görseli yönetimi.

- [x] Yerel kurulum yardımcısında dosya seçimi, bozuk yedek reddi ve yeni dizine geri yükleme.

- [x] Yerel site sahibi için panelden yedek alma ve sihirbazdan geri yükleme.

- [x] Sunuculu paketlerde panelden eklenen içerik sayfalarının yayın durumunu, yetkileri, menüleri ve site haritasını doğrula.

- [x] Panelden oluşturulan ürünlerin fiyat, görsel, stok ve sipariş akışlarını bağımsız mağaza paketinde doğrula.

- [x] Vitrin seçimini birden çok sayfada, eski veritabanıyla ve yedekten dönüşte doğrula.

- [x] Ürün arşivini açık sepet, favori, iptal sonrası stok ve yedekten dönüş ile doğrula.

- [x] Kapak ve iletişim alt öğelerini varyant, yedek ve dört çıktı türünde denetle.

- [x] Pencere ve çekmece bileşenlerinde klavye odağı, mobil görünüm, geri alma, kayıt ve bağımsız yayın testi.

- [x] Geniş menüde tek sayfa, çok sayfa, klavye odağı ve panelden sayfa gizleme testi.

- [x] Bülten talebinde açık onay, ayrılma, e-posta taslağı ve panel mesajlarını doğrula.

## P4 · Sunuculu koleksiyon kayıtları

- [x] Yönetici kart alanlarını güncelleyebilsin ve bağlı sayfalarda aynı değerleri görebilsin.

## P4 · Panelden alan yönetimi

- [x] Koleksiyonun ortak alanları panelden değiştirilebilsin ve saklı değerler korunabilsin.

## P4 · Koleksiyon kartı oluşturma

- [x] Panelde oluşturulan kartlar bağlı sayfalarda birlikte yayımlansın ve taslaklara geri alınabilsin.

## P4 · Rezervasyon başına kişi sınırı

- [x] Tek masa talebi ve toplam eşzamanlı kişi sınırı ayrı uygulansın.

## P4 · Gecelik oda rezervasyonu

- [x] Konaklama talebinde gecelik kapasite aşılamasın ve iptal odayı tekrar açsın.

- [x] Ürün modelleri için GLB ve glTF yükleme, yedek, erişilebilir denetimler ve koşullu çıktı.
- [ ] Dokulu büyük modellerin gerçek cihazlarda bellek kullanımını ölç.

- [x] Ortak betiği işlevlere ayır ve açık sayfanın hareket tercihini izle.

- [x] Emlak ilanlarını koleksiyonlara bağla ve tekrar kullanılan dört kapak çizimini ayrıştır.

## P0 · Özel koleksiyon alanları

- [x] Gizli koleksiyon alanlarının sınırlı kopyalara geçmesini engelle.

## P1 · Ekip proje merkezi

- [x] Ekip ve sekme projelerini tek merkezde göster. Gecikmiş anahtar yanıtını ve çakışan sürümü denetle.

## P4 · Panelden ayrıntı sayfası

- [x] Paneldeki yeni kart için isteğe bağlı sayfa ve arama motoru bağlantılarını yayınla eşleştir.

## P4 · Oda bakım takvimi

- [x] Bakım, müsaitlik, rezervasyon ve iptal akışlarını bağla.

## P4 · Oda tipleri

- [x] Farklı oda tiplerinde bağımsız müsaitlik, yönetim, talep takibi ve bakım.

## P2 · İşaretçi ve klavye renkleri

- [x] Eylem renklerini klavye ve işaretçi durumlarına göre düzenle, dışa aktarımda doğrula.

## P3 · Hazır şablonların kapakları ve alt bilgileri

- [x] 72 hazır tasarımda başlık sözcüklerini ve gezinme hedeflerini kontrol et. Her sektörün üç başlangıcına farklı alt bilgi ata.

## P5 · Düzene göre stil çıktısı

- [x] On düzenin CSS çıktısını karşılaştır ve ortak yerleşimi koru.

## P5 · 3B görüntüleyicinin açılış maliyeti

- [x] Klasörlü paketlerde Three.js betiğini ilk açılışa ertele, tekrar deneme ve çevrimdışı dosya erişimini doğrula.

## P5 · Aynı sayfadaki ortak 3B veri

- [x] Aynı sayfadaki birden fazla üründe ortak 3B dosyasını tek kez sakla.

## P0 · Kompakt çalışma alanı yedeği

- [x] Klasik JSON uyumunu koruyarak kompakt çalışma alanı yedeğini ve hasar testlerini ekle.

## P4 · E-posta onaylı bülten

- [x] Bülten kaydı ve ayrılma için adresi doğrula, yetkili liste yönetimi ve yerel posta testleri ekle.

## P4 · Görselli koleksiyonlar ve sektör testleri

- [x] Site panelinden görsel ekleme, alternatif metin zorunluluğu ve kullanımda silme koruması. Sektör modülleriyle birlikte koleksiyon yayınını doğrula.

## P2 · Etkileşimli bileşenlerin biçimleri

- [x] Bileşen biçimlerini varyantlara bağla, önizlemeyi seçime kaydır ve iç içe düzenin sabit telefon eşiğini kaldır.

## P5 · İlk incelemede model verisi

- [x] Çok sayfalı model paylaşımı, yükleme hatasından dönüş ve büyük medya ile bağımsız mağaza açılış ölçümü.

## Site paneli · Sunucuda yedek yönetimi

- [x] Site sahibine özel sunucu yedekleri ile kurtarma ve yeniden doğrulama kontrollerini ekle.

## P5 · Klavye erişimi ve sunuculu ölçümler

- [x] Beş bağımsız sunuculu sitede mobil Lighthouse ve erişilebilirlik taramasını çalıştır. Editörde tam ekran klavye odağını koru.

## Onaylı sürüm teslimi ve eski projeler

Onaylı ZIP, eski kayıtların yeniden açılması ve alt bölüm kontrolleri tamamlandı. Fiziksel cihazdaki depolama, erişilebilirlik ve dokulu ürün modeli kontrolleri açık.

## WebGL 2 olmadan ürün desenleri

Dokulu ürünlerin dört çıktıdaki testleri geçti. Fiziksel telefon denemesi açık.

## Korumalı WebKit önizlemesi

WebKit önizlemesinde bölüm ekleme ve sayfa geçişi düzeltildi. Katmanlar görünümünde fare ile başlık düzenleme, iptal, geri alma ve yeniden açma üç motorda geçti. WebKit bölüm ekleme denemesi sentetik sürükleme kullandı.

## Yerel veri koruması

Yerel depolamada çakışma uyarısı, uyarıdan doğrudan yedek indirme ve tarayıcı saklama izni eklendi. Fiziksel telefon, sınırlı depolama ve ekran okuyucu kabul adımları [cihaz kontrolünde](CIHAZ_KONTROLU.md) açık.

## Seçili kartları birlikte taşıma

Birden fazla kartı yatay kaydırma ve dışa aktarma geçti. Dokunmatik donanım testi açık.

## Proje ve vitrin simgeleri

Proje ve ürün simgelerinin klavye ve durum denetimleri eklendi. Emlak masaüstü menü kontrastı ayrıca incelenecek.

## Yoğun 3B yüzeylerin basit görünümü

Firefox büyük model açılışı düzeltildi. Otomasyonda WebGL 2 kapalı ek test var. Emlak örneğinin masaüstü başlığında açık zemin ve koyu metnin kontrastı ayrıca ölçüldü.

## Mobil kayıt durumu ve yatay düzen

Kayıt hatası, çakışma ve kaydedilmemiş ekip değişikliği için kısa metin ve erişilebilir açıklama doğrulandı.

## Üç motorlu tarama sonuçları

[Tarayıcı matrisi](QA_MATRISI.md) tamamlandı. Fiziksel cihaz denemeleri ve elle erişilebilirlik incelemesi ayrı izleniyor.

## Klavye tercihleri ve koyu tema

F kısayolunu devre dışı bırakma, otomatik tuş tekrarını önleme, Etkinlik geçmişi odak sırası ve koyu temada etiket kontrastı üç motorda sınandı.

- [x] Emlak masaüstü örneğinde beş üst menü bağlantısının klavye ve kontrast denetimi.

## GitHub Actions tarayıcı kurulumu

Tarayıcı işlerinde Playwright sürümü değiştiğinde hedef Ubuntu sürümünün Firefox ve WebKit kurulumunu desteklediğini doğrula.

## Logo ve favicon stüdyosu

Logo ve favicon stüdyosu tamamlandı. Yeni hedefler MASTER_PLAN.md son bölümünde izleniyor.

## Tarifle site oluşturma

Yerel tarif, tasarım seçimi ve paylaşım görseli eklendi. Sırada isteğe bağlı sağlayıcılar var.

## İsteğe bağlı model sağlayıcıları

Harici hizmet kullanmadan sağlayıcı testleri tamamlandı. Gerçek model doğrulaması ve görsel kalite çalışması ayrı izleniyor.

## Düğün fotoğrafçılığı için üç tasarım

Düğün önerileri için dokuz genişlikte bağımsız çıktı testi tamamlandı.

## Bağımsız sayfalar için zamanlı yayın

- [x] Sunuculu sitenin bağımsız sayfasını zamanla, değiştir ve iptal et.

## Editör ve yerel model

- [x] Editörün iki temasını, yeni proje düğmesini ve tarifle düzenlemeyi güncelle.
- [x] Gerçek yerel modele bağlan, SEO sonucunu önizle ve önbelleği doğrula.
- [x] Başlığı ve açıklamayı yeni model çağrısı yapmadan düzelt.

## Asistan ve proje merkezi

- [x] Yerel Ollama servisini Qwen ile tarayıcıdan doğrula.
- [x] Korumalı tariflerle çelişen beş model işlemini istekten önce engelle.
- [x] Tek proje kaldığında geniş önizleme göster.

- [x] Tarayıcı matrisine iki tema ve 11 genişlikte Studio yerleşim kontrolü ekle.
- [x] GitHub Actions adımlarının Node 20 kullanımını kaldır.

- [x] GitHub çalıştırıcısındaki WebKit 18.4 ile 320–430 piksel genişliklerde proje merkezi taşmasını yeniden üret ve düzelt.

## Çizim ve bütçe

- [x] Çizim alanını tek Tab durağı yap, ok tuşları ve satır uçlarını doğrula.
- [x] Linux AT-SPI üzerinden satır, sütun, düğme adı, odak ve seçili durumu oku.
- [x] Asistandaki sağlayıcı bilgisini düzelt, kalan payı göster ve token sınırlarını isteğe bağlı sakla.

- [x] Önizlemeyi atlayarak SEO ve onay düğmesine ulaşma, alan uyarısı ve odağı doğrulama.
- [x] Linux Orca konuşma günlüğünde çizim alanı ve önizlemeyi geçme komutlarını inceleme.
- [x] WhatsApp hattını telefon ve randevudan ayır, şablonda temizle, yayında ve geri almada doğrula.
- [x] Asistanda etiketli kapak ve SEO metinlerini koru, tam metinlerde model çağrısını atla ve kısmi çeviriyi doğrula.
- [x] 320 × 256 ekranda artan yazı aralığıyla tarif alanına klavye erişimini doğrula.
- [x] Asistanda alan hatalarını işlem durumundan ayır ve WhatsApp uyarısını Orca konuşma günlüğünde doğrula.
- [x] Kapak dillerini alan bazında sakla, çeviri ve çıktılarla bütünleştir, AT-SPI ile dil ve yön bilgisini doğrula.
- [x] Yöneticiye ortak asistan anahtarı, ekip düzeyinde sunucu kotası ve erişimi kapatma seçeneği ekle.

## Tasarım ve ilk kullanım

- [x] Ana sayfadan şablon önizleme ve proje oluşturma.
- [x] Kişisel portföy ve fotoğrafçılıkta üçer kompozisyon.
- [x] Gruplanmamış kartların aynı bölüm içinde sürüklenmesi.
- [x] 24 sektörün her birinde aynı içerikle üç tasarımı masaüstünde ve telefona uygun genişlikte karşılaştır.
- [ ] Fiziksel telefonlarda dokunma hareketlerini dene.

- [x] Ürün kataloğu, baskı portföyü ve gezi yazılarının masaüstü ile mobil kapaklarını yenile.

- [x] Sektör görsellerini ve kapak kurallarını ortak üretim motoruna bağla.
- [x] Sihirbazdan fotoğraf, açıklama ve renklerle üç seçenek üret.

- [x] Boş projeye ve mevcut projedeki boş sayfaya bölüm ekleme, sıralama ve kayıt.
- [x] Şablonu oluştururken veya sonrasında tek formdan ortak bilgileri güncelleme.

- [x] Sihirbazda sektör seçkileri, kısa ana sayfa, kapak önceliği ve temsili görsel tercihi.
- [x] Hazır şablonlarla ortak görsel kuralları, değiştirilebilir iletişim başlığı ve kısa renk kodu kontrast testi.

- [x] 24 sektörün sihirbaz ve katalog kapaklarını birbirinden ayır, tekrarları otomatik testle denetle.

- [x] Program etiketlerinde kelime bölünmesini dokuz genişlikte denetle.

- [x] Üst çubuğun rengini menü biçiminden ayır ve ziyaretçiye isteğe bağlı kalıcı gündüz/gece seçimi sun.

- [x] Üst çubuk için fotoğraftan renk seçimi, logo sunumu ve iki görünümün bağımsız zeminlerini ekle.

- [x] Sektöre göre iç sayfa üretimi, üç kapak seçeneği, bağımsız sayfa renkleri, dört yüksek çözünürlüklü görsel, hızlı kurulum ve mobil önizleme tutamacı.
- [x] Klinik, otomotiv, kuaför, hukuk ve spor kapaklarını yenile, mobil kopyaları ve paket boyutunu kontrol et.
- [ ] Gerçek kullanıcılarla görev tamamlama sürelerini ölç.

- [x] 24 sektör için sınırlı mobil ağda ilk içerik, aktarım ve tema geçişlerini ölç.

- [x] Kahvaltı, Boğaz manzaralı salon ve portreyi büyük ve küçük boylarda paketle.
- [x] Hazır görsellerin mobil kopyalarını kartlara taşı ve yayındaki metin dosyalarını gzip ile sun.

- [x] Fotoğrafçılıkta ilk aktarım artışını kaynak bazında incele ve yelkenli kartını mobil boyutla sun.

- [x] Modern başlangıçta 1440 pikselde en fazla büyütülen dört kapağı yenile.
- [x] Yayın kontrolünde ana ve mobil kapaklar için önerilen çözünürlüğü sayfa bazında göster.

- [x] Tarif önizlemesinde butik otel, mimarlık, diş kliniği, geliştirici, kafe ve üç mağazanın sektör ve metinlerini denetle.
- [x] Yazarken sektör önerisi, etiketli marka ve konum, birlikte reddedilen seçenekler ve manuel seçim önceliği.
- [x] WebP ve telefon sürümlerini ekle. Tarayıcıda üç yeni sektör kapağının büyütme oranını ölç.
- [x] Node.js sunucularına sınırlı yerel okuma yükü uygula ve dönen HTML'i karşılaştır.
- [x] Yerel tariften işletme verilerini al, üç tasarımda göster, fiyat düzenlemesini ve paketleri doğrula.
- [x] Ana sayfaya bağlı fiyat ve program ekle, dışa aktarılan kayıtları ve hedef bölüm seçimini doğrula.
- [x] Tek paragrafta verilen marka, şehir, menü ve iletişim alanlarını tanı.
- [x] Mobil menü betiği geciktiğinde ilk görünümdeki kaymayı ölç, menü durumunu ve klavye odağını koru. Sunucu yazı tipleri için ön yükleme ekle.
- [x] 11 örnekte üçer mobil Lighthouse ölçümü al, tekil sonuçları sakla ve menü testini Firefox ile WebKit işlerine ekle.
- [x] Otomatik veritabanı kopyaları, tahmini USD kotası, toplu varyant ve büyük model testlerini tamamla.
- [ ] Kalan ticari hazırlık işlerini TICARI_PLAN.md üzerinden izle.
- [x] Aramayı çok sayfalı çıktılara bağla, yayın durumunu sınayıp paket lisanslarını ve işletme metinlerini belgele.
