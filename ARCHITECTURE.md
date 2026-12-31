# Mimari

## Ürün sınırları

- Yerel Studio, studio.html içindeki sıralı betiklerle veya bunların tek dosyaya gömülmüş eşdeğeriyle çalışır. Kullanıcı hesabı gerekmez. build.mjs kaynakları okuyarak FormaStudio.html üretir.
- Ekip Studio, team.mjs ile aynı taşınabilir editörü ekip kipinde sunar. SQLite çalışma alanı, üye ve revizyonları ayırır. Ekip kipinde yerel projeler kendiliğinden aktarılmaz.
- İşletme yönetimi ve ziyaretçi uygulaması üretilen sunuculu pakette çalışır. service.js sunucu kaynaklarını oluşturur. Yönetici ve müşteri verileri Studio üyeliklerinden ayrıdır.
- engine.js ve experience.js yayın görünümünü, export.js statik ve kaynak paketlerini hazırlar. Proje yedeği özel içerik taşır ve yayın çıktısı olarak dağıtılmaz.

## Veri akışı

Proje şeması sürüm 2. model.js eski sürümü dönüştürür ve desteklenen alanları doğrular. Yerel kayıtta IndexedDB içindeki forma-studio / workspace / v2 kullanılır. IndexedDB açılamadığında localStorage kullanılır. Projeler ile üst veriler aynı dizin sırasındadır. Ekran filtreleri bu sıralamayı değiştirmemelidir.

Çalışma alanı JSON türü forma-workspace-1. İçe aktarma mevcut projelere kopyalar ekler. Düzenlenme zamanı yalnızca içerik değişikliğinde yenilenir. Geri alma zinciri aktif projeyle sınırlıdır. Adlandırılmış sürümler yerel üst veridedir. Kalıcı kimliklere geçmeden önce eski JSON örnekleriyle dönüşüm testi eklenmelidir.

## Kararlar

Tarayıcı API'leri ve mevcut derleyici korunur. Yeni çalışma zamanı bağımlılığı eklemeden önce lisans, paket boyutu, çevrimdışı çalışabilirlik ve bakım yükü belgelenir. Ekip veya müşteri hesaplarına geçiş mevcut anahtarların otomatik olarak yönetici yetkisi kazanmasına yol açmamalıdır.

## Yerel kayıt tutarlılığı

IndexedDB çalışma alanında v2 kaydıyla aynı işlem içinde ayrı bir revision sayacı tutulur. Eski kayıtlarda sayaç sıfır kabul edilir. Yazma işlemi okunan sayacı en son açılış veya başarılı yazma değeriyle karşılaştırır. Çakışmada sekme geçici çalışmaya geçer. Başarı yalnız işlem tamamlandığında gösterilir. localStorage yolunda son okunan veya başarıyla yazılan kayıt karşılaştırılır. Tarayıcı Web Locks destekliyorsa karşılaştırma ve yazma aynı adlandırılmış kilit altında çalışır. Kilit desteği yoksa aynı anda yazan iki süreç için atomiklik garantisi yoktur.

Normal içe aktarma bir bozuk proje varsa tüm dosyayı reddeder. Açılışta kurtarma ayrı bir akıştır. Sağlam projeler ve onlara ait üst veriler özgün sıra ilişkisiyle alınır, geçici oturum otomatik kayıt yapmaz.

## Yerel şablonlar

Çalışma alanındaki isteğe bağlı templates dizisi ad ve doğrulanmış proje kopyalarından oluşur. Eksik dizi boş kabul edilir. Yeni şablon, içe alınan şablon ve şablondan üretilen her proje aynı temizleme işleminden geçer. Müşteri dizini mevcut projelerdeki müşteri adlarından türetilir. Hesap veya izin kaydı oluşturmaz.

## Medya

Çalışma alanındaki isteğe bağlı media dizisi ad, klasör, alternatif metin ve yerel görsel verisi içerir. model.js yalnız desteklenen gömülü resim biçimlerini kabul eder. Birleştirmede aynı veri için önceki kayıt korunur. Kullanıcı bir resmi seçince proje kendi kopyasını alır. Kütüphane proje yayın verisinin parçası değildir. Bu tasarım eski tek dosya biçimini korur, büyük arşivlerde depolama maliyeti ölçülmelidir.

## Proje etkinlikleri

Üst verideki activity dizisi son 100 işlem türü ve zaman damgasını içerir. Bilinmeyen işlem türleri, geçersiz tarihler ve fazladan alanlar içe alınmaz. Adlar gösterim sırasında projenin güncel verisinden okunur. Proje JSON dosyasına veya yayımlanan sayfalara katılmaz. Bir çalışma alanı kopyalandığında özgün etkinlik dizisi korunur.

## İsteğe bağlı Studio hesapları

Better Auth 1.7.32 doğrudan Node 24 DatabaseSync ile kayıt ve oturum deneyinde doğrulandı. Auth.js Core 0.41.3 daha küçük bir çekirdek sunuyor. Bu senaryoda parola, kullanıcı saklama ve oturum akışlarını birlikte sağladığı için Better Auth seçildi. Tek başına Argon2 veya WebAuthn kitaplığı hesap ve oturum katmanını karşılamıyor. Paketler yalnız accounts dizininde çözülür. Varsayılan Docker hedefi ve çevrimdışı editör kuruluma ihtiyaç duymaz.

Sunucu kendi SQLite dosyasında Better Auth geçişlerini yalnız hesap modu açıkken uygular. Kullanıcı kimliği çalışma alanı yetkisi sağlamaz. Davet kabulü tek işlem içinde daveti tüketir ve account_members aracılığıyla bir üyeliğe bağlar. Üyelikteki rol ve süre her erişimde okunur. Proje yazımı sırasında izin ve revizyon yeniden kontrol edilir. Ekip anahtarı ve hesap erişimi alternatif yollardır. İsteklerde seçilen çalışma alanı sunucudaki üyelik listesinde bulunmalıdır.

Hesap işlemleri yalnız izin verilen Better Auth uçlarına gönderilir. Arayüz aynı kaynaktan yüklenir. Tarayıcıdaki proje ve çalışma alanı yedeklerine hesap, oturum ve davet bilgileri eklenmez. SQLite yedeği özel veridir. Yetkileri ve oturumları yeniden etkinleştirmemek için geri yüklemede ilgili kayıtlar temizlenir.

### Yönetici yetkisi

Yalnız hesapla giren yönetici kendi alanında /team/members üzerinden üye adı, erişim türü, rol ve son kullanma tarihini görür. Sunucu işlem anında yetkiyi tekrar kontrol eder. Rol güncelleme ve iptal isteklerinde ekranda görünen önceki rol ve süre eşleşmelidir. Yönetici kayıtları panelden değiştirilemez. Hesaplar kapalıysa üye yönetim uçları da kapalıdır.

## Hesap iletileri

mail.js iki ayrı hesap sisteminde teslimatı, accounts/server.mjs Better Auth doğrulamasını yönetir. Bağlantı tarayıcıda adres parçasından okunup geçmişten kaldırılır. İletiler projelere veya dışa aktarılan sitelere eklenmez.

## İşletme kayıtları

Sunuculu çıktıdaki SQLite veritabanında request_events tablosu talep oluşturma ve durum değişikliklerini tetikleyicilerle aynı işlem içinde kaydeder. Başarısız işlem geçmiş üretmez. Geçmiş yalnızca yönetim yanıtına eklenir. Eski kayıtlar korunur. Panel, etkin hizmetleri ve daha önce oluşmuş kayıt türlerini gösterir. Ekip oturumu bu panele erişim sağlamaz.

Panelde GET /api/admin yanıtı en fazla 24 talep içerir. page, pages, total ve counts alanlarını kullan. Arama ifadesi URL günlüklerine girmemesi için X-Forma-Search başlığında yüzde kodlamasıyla gönderilir. SQLite sorgusu Türkçe küçük harf dönüşümü uygular. CLI list tam döküm vermeyi sürdürür.

## Mağaza kimliği

model.js müşteri hesabını sadece sipariş açıkken kabul eder. service.js yalnız seçilen paketlere customers.mjs ve hesap sayfasını ekler. Better Auth mağazanın SQLite dosyasını ve bağımsız gizli anahtarını kullanır. Sepetteki hesap kimliği oturum değişikliğini saptar. Yetki sunucudaki oturumdan gelir. customer_orders ile talep aynı işlemde kaydedilir. E-posta eşleşmesi üyelik oluşturmaz. Önceki misafir siparişlerinin takibi değişmez.

## Katman modeli

model.js sayfa, bölüm ve öğe için proje içinde benzersiz layerId ve bir layerSerial sayacı tutar. Sürüm 2 projelerinde eksik, yinelenen ve geçersiz kimlikler onarılır. Sıralama mevcut kimlikleri korur. Kopyalama yeni kimlik üretir. layers.js seçimi bir Set içinde tutar. Seçili kart çerçevesi yalnız editörün önizleme belgesine uygulanır.

## Kart biçimleri

model.js içindeki cleanCardStyle, cardStyle alanında ortak, tablet ve telefon ayarlarını ayrı doğrular. Bilinmeyen alanlar atılır. engine.js yalnızca yayındaki öğeler için sınırlı CSS değerleri üretir. layers.js çoklu seçimde yalnızca değiştirilmiş alanları tek bir geçmiş adımında kaydeder.

### İçerik grupları

Bölümün düz rows dizisi okuma sırasını belirler. groups içindeki items dizileri kalıcı öğe kimliklerine bağlanır. layoutRanges kesişen ve kopuk aralıkları eler, layoutTree en çok dört seviyeyi oluşturur. Silme ve kesmede en az iki üyeli düzenler korunur. Eşitlenen aralıklarda iç düzen kalır. Önizleme seçim kutusu yalnızca editör belgesine eklenir.

SQLite içinde paused_members üyeliğe silme zinciriyle bağlıdır. enabled_members görünümü, anahtar ve hesap sorguları ile kayıt işleminin son yetki kontrolünü aynı kurala bağlar. Duraklatılan üyelik süre bitimine kadar aynı hesap için alanı ayırır.

Müşteri daveti client_shares tablosunda bir üyelik, proje ve sürüme bağlanır. Davet kabulünde SQLite bağlantıyı yeni üye kimliğine taşır. Sunucu yalnızca bağlı sürümü okur, proje alanlarını doğrular ve özel bilgileri yanıt öncesinde ayıklar. Yönetici yeni sürüm paylaşırken önceki sürüm eşleşmelidir. Mağaza müşterileri bu tablonun dışında kalır.

Değerlendirme kaydı client_reviews tablosunda paylaşım ve sürüm başına tektir. SQLite aynı yazma işleminde rolü, süreyi, etkin üyeliği, proje kimliğini ve sürümü kontrol eder. Yalnızca yönetici geçmişi görür. Kararlar proje JSON'una ve dışa aktarılan siteye girmez. Üyelik kaldırma ve ekip yedeğini geri yükleme paylaşımı ve bağlı kararları temizler.

Kart biçimleri proje içinde en fazla 50 öğelik cardPresets dizisinde tutulur. Her öğe ad, doğrulanmış cardStyle ve cardBreaks alanlarından oluşur. Uygulama bağımsız kopyalar üretir. Kayıtlı biçim dizisi müşteri sürümüne veya yayımlanan HTML dosyasına girmez.

experienceScript, galeri ile konaklama talebi kodunu etkin seçeneklere göre HTML ve experience.js dosyasına ekler. Düzenleyici korumalı önizlemede işlevleri doğrudan çağırır.

Sunuculu randevularda /api/next-slot bugünden itibaren 14 gün boyunca mevcut available işlevini kullanır. Seçim geçicidir. Kayıt sırasında uygunluk SQLite işlemi içinde tekrar sorgulanır. Klinik paketlerinde randevu mesajı alınmaz. Takvim dosyaları onaydan sonra sunulur.

### Restoran kapasitesi
service.js rezervasyona bağlı kişi sayısını parties tablosunda saklar. Her 15 dakikalık dilimde çakışan grupların kişi sayıları toplanır. Eski bireysel kayıtlar bir kişilik sayılır. Taşıma sırasında mevcut kayıt hesap dışında tutulur.

### Hesap erişimi
Studio hesap sunucusu açılışta disabled_accounts tablosunu oluşturur. Hesap durumu üyeliklerden bağımsızdır. team.mjs durdurma kaydını ve Better Auth oturumlarının silinmesini tek SQLite işlemi içinde tamamlar. Yeni oturumları Better Auth oluşturma kancası denetler. Kapanışla eşzamanlı eklemeleri SQLite tetikleyicisi de kontrol eder. Çalışma alanı yöneticisine hesap genelinde yetki verilmez.

### Ekip metinleri
content.mjs güncel proje sürümünden düzenlenebilir metin listesini çıkarır. Sayfa, bölüm ve kart sıraları yalnız aynı sürümde anlamlıdır. team.mjs kayıtta üyeliği ve temel sürümü SQLite işlemi içinde denetler. Sunucu alanları tekrar çıkarıp yalnız eşleşen metinleri uygular. İstemciye tam proje, müşteri notları veya gizli kartlar gönderilmez. İçerik yöneticisi rolü çalışma alanı kapsamındadır.

### Kişisel metin taslakları
text_drafts tablosunda her üyelik ve proje için tek kayıt tutulur. Taslağın dayandığı sürüm ve rastgele kayıt kimliği güncelleme öncesi karşılaştırılır. Aynı işlemde ekip sürümü kaydedilir ve yalnız ilgili yazarın taslağı silinir. Kalıcı üyelik silme bağlı taslakları da kaldırır.

### Blog çıktısı
Modelde isteğe bağlı articleBody, articleAuthor, articleDate, articleTags ve articleSlug yalnız articles satırlarında korunur. articleFiles önce normal sayfaları, ardından açık yazı adreslerini ve otomatik başlıkları dikkate alır. export.js görselleri tekrar kullanır. Tek sayfalık çıktıda details, ZIP içinde BlogPosting verisine sahip bağlantılı HTML kullanılır.

### Mağaza iadeleri
Sunucu paketinde order_returns tablosunun anahtarı sipariş kimliğidir. INSERT SELECT oturum sahibini ve tamamlanmış siparişi birlikte denetler. Koşullu UPDATE karar, teslim ve harici referans sırasını korur. Müşteri yanıtına harici işlem referansı eklenmez. Ödeme ve stok tabloları bu akıştan bağımsızdır.

### İşletme görevlileri
Sunuculu site kendi SQLite veritabanında staff_keys tablosu kullanır. Kişisel anahtar iki bağımsız randomUUID ile üretilir. Tabloda yalnızca ana yönetim anahtarına bağlı HMAC-SHA256 özeti, kişi etiketi, rol, kimlik ve son geçerlilik zamanı bulunur. Yönetim anahtarı yoksa panel kapalıdır. Her istek sunucuda denetlenir. POST gövdesi okunduktan sonra yetki yeniden doğrulanır. Stok rolü için talepler sorgulanmadan yalnızca stok yanıtı oluşturulur. Geri yüklemede personel erişimleri kopyadan silinir. Anahtarı bilen kişi ilgili yetkiyi kullanabildiğinden bu model kişi kimliği doğrulaması sağlamaz.

### Panel geçmişi
Yönetim API'sinde başarılı değişiklikle panel_history satırı aynı SQLite işlemine bağlıdır. İşletme ve stok görevlilerine bu tablo gönderilmez. En fazla 500 kayıtta zaman, rol, görevli adı ve kimliği, işlem türü ve hedef tutulur. Hedef, talep kimliği, stok kodu veya görevli adıdır. Anahtar değeri, teslimat bilgileri, ödeme referansı, serbest metin yanıtları ve müşteri mesajları kaydedilmez. Yönetim API'si dışındaki CLI ve otomatik ödeme durumları bu günlüğün dışındadır.

### Yerel kurulum süreci
kur.mjs tek kullanımlık bağlantıyla yalnızca 127.0.0.1 üzerinde çalışır. İlk açılışta Node, SQLite ve seçilen müşteri bağımlılıklarını denetler. Yönetim anahtarı paket oluşturulduktan sonra yerel makinede üretilir. Kurulum POST isteğinin kaynağı ve oturum belirteci denetlenir. Kurulum, mevcut requests.sqlite veya yerel-veri klasörü varsa durur. İsteğe bağlı geri yükleme normal restore komutunu kullanır. init tabloları ve seçilen müşteri şemasını oluşturur. baslat.mjs yalnızca gereken yerel ayarları yeni Node sürecine aktarır. Ödeme ve posta kimlik bilgileri aktarılmaz.

### Site sahibi kimliği
Yerel sihirbaz, Better Auth kuruluysa ilk sahibin parolasını alt sürecin standart girdisinden iletir. Sahip için ayrı SQLite dosyası, oturum sırrı, çerez öneki ve /api/owner yolu kullanılır. Kayıt işlemi yalnızca ilk kurulumda sunucu içinde yapılır. Oturum sekiz saat geçerlidir. Yetki denetiminde açıkça sunulan görevli anahtarı oturum çerezinden önceliklidir. Sahip oturumu etkinleştirilmişse ana yönetim anahtarı panel girişinde kabul edilmez. Sahip dosyası varken sırrın eksik olması sunucunun başlamasını engeller. Normal site yedeği yalnızca işletme veritabanını taşır.

### Sunuculu yazılar
siteEntries görünür, tam metinli yazılardan adres ve kart bilgilerini serverEntries için toplar. blogService ilk açılışta her adresi bir kez SQLite'a yazar. blog_entries tablosu son, canlı ve planlı sürümlere işaret eder. blog_revisions satırları korunur. Eşzamanlı kayıt sürüm denetimi, değişiklik ve işlem günlüğü aynı işlem içinde yürür. Zaman geldiğinde liste ve detay istekleri planlı sürümü seçer. Sonraki kayıt bu geçişi kalıcılaştırır. Harici zamanlayıcı gerekmez. Dinamik sayfaları önbelleğe almadan Node üzerinden sun. public klasörü tek başına ilk dışa aktarımın görüntüsünü içerir.

Yazı içeren paketlerde content rolü yalnızca yazı okur ve taslak kaydeder. Sunucu anahtarı kayıt öncesinde yeniden denetler. Eski staff_keys tablosu işlem içinde genişletilir. Kimlikler, özetler ve süreler korunur. Yedekten dönüşte görevli anahtarları yine silinir.

blog_reviews adres ve sürümle bağlıdır. Boş not inceleme bekleyen görevli kaydını, dolu not sahibin düzeltme isteğini belirtir. Gösterge yalnızca en güncel sürümle eşleşenleri sayar. Geçmiş notlar yönetim yanıtında kalır. Ziyaretçi görünümü yalnızca yayın sürümünün metninden üretilir.

Panel yazılarının adresi ve dönüş bağlantısı blog_extra tablosunda tutulur. live=0 henüz yayımlanmamış sürümü belirtir. Sunucu bu durumda 404 döndürür. FormaStudio dışa aktarımında bölüm başına eklenen işaretler üzerinden kartlar oluşturulur. Yeni yazılar için dosya oluşturulmaz.

Yayından kaldırma işlemi live değerini sıfırlayıp planı temizler. Sunucu, Studio kartının dış işaretleri sayesinde görsel ve doğrudan bağlantı dahil tüm kartı çıkarır. Site haritası ve detay aynı yayın durumunu kullanır.

blog_extra.source ilk Studio yazısının adresini saklar. Sunucu her başlangıçta o adresin güncel bölüm bağlantısını alır. Eski tabloya source alanı işlem içinde eklenir. Kaynağı kaldırılmış yazılar otomatik başka bölüme aktarılmaz.

Koleksiyon şeması sürüm 2 içinde isteğe bağlı recordFields dizisidir. Bölümdeki f1 benzeri kimlikler satırın recordValues nesnesine bağlanır. verifyProject alan türü ve sınırlarını doğrular. Adlar değişse de anahtarlar korunur. Yalnızca visible değeri boolean true olan alanlar yayımlanır. Katman panosu aynı tür ve şemaya sahip bölümler arasında taşıma yapar.

Koleksiyon araması recordSearch ile bölüm bazında etkinleşir. mountRecordSearch yalnızca ziyaretçiye sunulan HTML içinden değer toplar. Ek ağ isteği yoktur. Tek sayfa ve dosya paketleri için experienceScript işlevi bu kodu gerektiğinde ekler. Mağaza filtreleri ayrı kalır.

articleFiles, includeRecords açıkken recordBody içeren görünür kartları da toplar. Normal sayfa adresleri korunur, sonra özel adresler ve otomatik adresler ayrılır. kayit- ve yazi- ön ekleri ayrıdır. publicFacts yalnızca açık alanları aktarır. Kayıt sayfaları WebPage, blog yazıları BlogPosting olarak işaretlenir. Yalnızca yazılar blogService için toplanır.

Bağlı bölüm recordSource alanında kaynak bölümün layerId değerini taşır. Kalıcı rows listesi boştur. resolveSection sunum sırasında kaynak satırları, alanları ve grupları bağlar. Böylece aynı satır nesnesi aynı ayrıntı dosyasına gider. Kaynak başka bağlı bölüm olamaz. İçe aktarma eksik, yinelenen veya türü uyuşmayan bağlantıları reddeder. Kaynağı silmeden önce kalan görünümler copyLayer ile ayrılır.

Menü davranışı eski effects.menu tercihini korur. Geçerli menuLimit, 320–1440 arasında tam sayıdır. Dar ekranda matchMedia ile bağlantılar açılır ve Escape odağı düğmeye taşır. Betiksiz çıktıda bağlantılar görünür kalır. WebKit korumalı önizlemesi olayları engellediğinde editör ResizeObserver ve yerleşik Popover API kullanır. Çerçevenin güvenlik izinleri değişmez.

### Sunuculu sitenin yönetici hesapları

Better Auth kullanıcıları ve panel_accounts aynı .owner.sqlite dosyasında tutulur. Kısmi benzersiz indeks tek sahip sağlar. Yönetici pending, active veya disabled durumundadır. Parola belirleme kancası yalnızca bekleyen yöneticiye erişim açar. Yenileme ve kapatma, oturum ve yenileme kayıtlarını aynı SQLite işleminde siler. Her panel isteğinde etkin rol denetlenir. Kayıt ve davet oluşturma sadece sunucu içinden çağrılır.

SQLite tetikleyicisi hesap durumunu, adı ve kısa kodu account_history tablosuna kaydeder. Sahip son 50 olayı iki geçmişten birleştirilmiş olarak görür. Her tablo en fazla 500 olay tutar. İşletme işlemlerinde yönetici kimliği panel_history içinde kalır.

### Kurulum denetimi

Sunuculu ZIP içindeki denetle.mjs, checkPanel işlevinden üretilir. SQLite dosyalarını salt okunur açar. Ortam değişkenlerini, yerel ters vekil adresini ve panel sahibinin varlığını kontrol eder. Dinleme başlatmaz ve geçiş uygulamaz.

### Parolalı içerik görevlisi

Eski panel_accounts tablosu tek SQLite işleminde content rolünü de kabul edecek şekilde yeniden kurulur. Kimlik, durum ve oturum bağlantıları korunur. Parolalı içerik görevlisi ve süreli içerik anahtarı aynı sunucu kurallarından geçer. Blog olmayan pakette içerik rolüyle oturum açılamaz. Yeniden davet rolü değiştirmez.

### Hizmete bağlı roller

panelRoles aynı yapılandırmadan dışa aktarılan panel seçeneklerini ve sunucuda izin verilen kişisel hesap rollerini üretir. Stok görevlisi için stok izlenen ürün, işletme görevlisi için sipariş, ileti veya randevu hizmeti gerekir. Eski görevli anahtarları korunur.

### Davetli rolünün değiştirilmesi

reassign işlemi beklenen eski rolü ve hesap durumunu denetler. SQLite işlemi yeni rolü beklemeye alır, açık oturumları ve önceki bağlantıları siler. account_role_change tetikleyicisi önceki ve yeni rolü işlem geçmişine yazar. Bağlantı üretimi tamamlanamazsa hesap beklemede kalır ve sahibi yeniden bağlantı verebilir.

### Yazı erişimi

Hesap veritabanındaki post_access, kullanıcı kimliğini tek bir yazı adresiyle eşler. Eski içerik hesaplarında satır olmaması tüm yazılara erişimi korur. Hesabın yazısı artık pakette bulunmuyorsa erişim açılmaz. Yenilemede eşleme korunur. Rol veya kapsam değişikliği oturumları iptal eder. Sunucu listeleme, okuma, sürüm, inceleme ve taslak yanıtlarını aynı kapsamla sınırlar. Görevli anahtarlarının kapsamı değişmez.

### Kart boyutları

cardBounds ve cleanCardStyle ölçüleri ve konumları doğrular. cardRules yalnızca tanımlanan özellikleri üretir. Konum veya genişlik verilirse kutu kendi hücresini sınıra kadar doldurur. Minimum yükseklik içeriği kesmez.

### Geçici kart biçimi

Önizleme modunda engine.js her kart bölümünün kurallarını ayrı stil düğümünde üretir. layers.js aynı doğrulayıcı ve cardRules ile sadece seçili kartların bulunduğu bölümleri geçici olarak günceller. Seçim yenilenirken ve denetçiden ayrılırken özgün CSS geri konur. Kalıcı yazma yalnızca change üzerinden yapılır. Dışa aktarılan HTML bu düzenleme işaretlerini içermez.

### Kart kenarlığı ve odak halkası

cleanCardStyle yalnızca tanımlı borderStyle ve focusRing değerlerini kabul eder. cardRules odak biçimini kart içindeki :focus-visible öğesine uygular. Kartın üzerine gelindiğinde çalışan hareketten bağımsızdır. Eski projeler kalınlık belirtmişse düz çizgi korunur.

### Bağlı kart biçimleri

İlk bağlantı oluşturulurken biçime rastgele bir kimlik atanır. Ad aynı olsa bile farklı biçimler karışmaz. Kartta cardPresetId ile birlikte son geçerli cardStyle ve cardBreaks saklanır. assignLayers bağlantıları doğrular ve geçerli değerleri eşler. Bulunamayan kaynaklar son görünümle bağımsız kalır. Eski, kimliksiz kayıtlı biçimler desteklenir. Biçim adı ve kimliği yayınlanan kartın HTML veya CSS çıktısına eklenmez.

### Kart fotoğrafı kaynakları

İsteğe bağlı mobileImage alanı ana fotoğrafla birlikte doğrulanır. Kart veya site sınırı picture ve source media ile uygulanır. Varsayılan img kaynağı büyük fotoğraftır. siteEntries aynı görseli tek dosyaya yazar. Fotoğraf seçme, kırpma ve silme işlemleri eski kopyayı kaldırır.

### Hesap sepeti

Müşteri hesapları açıkken customer_carts her müşteri için bir sürüm ve ürün listesi saklar. Kimlik Better Auth oturumundan alınır. İstemci ürün kodu ve adet gönderir. Sunucu ürün adını ve fiyatını kendi kataloğundan okur. Eşleşmeyen kalemler yeniden yüklenmez. Her yazma mevcut sürümü karşılaştırır. GET /api/customer?cart=1 son sürümü, POST /api/customer/cart ise güncelleme sonucunu döndürür.

Sipariş sırasında sürüm ve satırlar stok işlemiyle aynı SQLite işlemi içinde doğrulanır. Ödeme başlangıcı başarısız olursa stok serbest bırakılır. Bu sırada sepet değişmemişse kalemler geri konur. Misafirler yalnızca sekmeye ait depoyu kullanır. Eski istemcilerin sürüm belirtmediği siparişleri hesap sepetini silmez.

### Ürün seçenekleri

variantGroup proje içinde en fazla 60 karakterdir. engine.js her mağaza bölümü için yalnızca birden fazla görünür satırı olan grupları numaralandırır. Grup adı yayımlanmaz. experience.js seçenek değişiminde ilgili kartı gösterir. Arama, filtre ve favoriler her SKU için ayrı değerlendirilir. Stok ve sipariş API'leri eski ürün kodlarını kullanmaya devam eder.

### İndirim hesabı ve sipariş geçmişi

Sunuculu paketin başlangıcında coupons ve order_prices tabloları yoksa oluşturulur. Kodlar tek bir orana bağlı kalır. Kapatma işlemi active değerini sıfırlar. Yetki denetimi ile panel geçmişi mevcut yönetim yolunu kullanır.

Sepetteki fiyat sorgusu stok ayırmaz. Sunucu SKU üzerinden birim fiyatı bulur ve her birim için indirimi tam sayı kuruşla hesaplar. Siparişte hesap tekrarlanır. Kodun etkinliği stok düşmeden önce yazma işlemi içinde tekrar kontrol edilir. İndirimli birim fiyatlar ödeme sepetine girer. Yeni ve fiyatı hesaplanabilen siparişlerin ara toplamı, indirimi, kodu, oranı ve toplamı siparişle birlikte saklanır. Eski siparişler güncel katalog fiyatıyla yeniden hesaplanmaz.

### Kargo ücretinin saklanması

Sunuculu mağazada shipping_policy tek bir satır tutar. Varsayılan ücret ve eşik sıfırdır. Yönetim paneli güncellemede aynı sürümü bekler. Katalog yanıtı X-Forma-Shipping başlığında ücret, eşik ve sürümü taşır. Sipariş sırasında sunucu fiyatları yeniden hesaplar, değişmiş sürümü stok düşmeden reddeder. Eşik indirimli ürün toplamına uygulanır.

order_prices eski tutarlılık kuralını korur ve yalnızca ürün toplamını saklar. Kargo tarifesi açıkken order_shipping aynı işlemde siparişe bağlanır. Sıfır ücretsiz kargoyu gösterir. Satır yoksa geçmiş kayda ücret eklenmez. Ücret pozitifse ödeme sepetine ayrı satır eklenir.

### Fiyata dahil KDV

vat_policy ürün ve kargo oranlarını ve ayar sürümünü tutar. İki oran da boşsa özellik kapalıdır. Katalog yanıtında X-Forma-Vat kullanılır. includedVat hem sepet hem de sunucu paketine aynı kaynaktan eklenir. Her kalem grubu için brüt kuruş tutarı oranla çarpılıp 100 ile oranın toplamına bölünür, en yakın kuruşa yuvarlanır. Ürünler indirimli toplam üzerinden, kargo ayrıca hesaplanır.

Siparişin yazıldığı işlemde tarife sürümü doğrulanır ve etkinse oranlar ile vergi tutarları order_vat tablosuna yazılır. orderPricing yönetim paneli ve müşteri hesabının ortak geçmiş sorgusudur. Döküm, ödeme tutarını artırmaz.

### Harici geri ödeme kayıtları

refund_entries her sipariş ve harici işlem referansı çifti için tek kayıt tutar. Yönetim işleminde ürün teslim durumu, kayıtlı toplam ve önceki geri ödemeler aynı SQLite yazma işlemi içinde denetlenir. Ekrandaki kalan tutar değişmişse kayıt reddedilir. Son girişle bakiye sıfırlanınca order_returns.recorded doldurulur. Tutarı saklanmamış eski siparişlerde tek referans akışı korunur.

Müşteri sorgusu yalnızca ilgili müşterinin siparişleri için tutarların toplamını döndürür. Referanslar müşteri API'sine eklenmez. Bu kayıtlar stok ve ödeme sağlayıcısında işlem başlatmaz.

### İade satırları

Sunucu başlangıçta order_returns tablosuna eksikse selection sütununu ekler. Eski kayıtlar ve tam sipariş iadeleri bu sütunda NULL taşır. Eski istemciler adet göndermediğinde tam iade akışı korunur.

Yeni istemci sipariş sırasıyla adet dizisi yollar. Ürün adı, birim fiyat ve üst sınır sunucudaki sipariş satırlarından türetilir. Başka hesap, tamamlanmamış sipariş, yanlış satır sayısı ve satın alınandan fazla adet reddedilir. Kısmi seçimlerde ürün adı, adet ve indirimli toplam saklanır. Harici geri ödeme kayıtlarının üst sınırı da bu toplamdır.

### Kampanya koşulları

coupon_terms isteğe bağlı başlangıç ve bitiş anlarını milisaniye, sepet alt sınırını kuruş olarak saklar. Bağlı satırı olmayan eski kodlar sınırsız kalır. Türkiye saati UTC+3 olarak yorumlanır. Sunucu geçerliliği fiyat sorgusunda ve stok yazma işlemi içinde denetler. Süresi geçen kodlar etkin kod kotasından çıkar. Panel açık ve planlanmış kodlara öncelik vererek en fazla 120 kayıt getirir.

### AVIF

avif/build.mjs standart derlemeyi çalıştırır. Ayrı HTML için tek iş parçacıklı kodlayıcı ile lisansları ekler. Medya kütüphanesindeki düğme yalnızca kodlayıcılı sürümde görünür. Kopya üretimi geçici bir modül işçisinde gerçekleştirilir. Çıktı yeniden çözülüp boyutları doğrulandıktan sonra kütüphaneye eklenir. İşçi sonlandırılır ve nesne adresi serbest bırakılır. Paketler oluşturulurken standart editör kodu kullanılır.

Kart denetçisinde her ekran aralığında eksik degrade değerleri temel ayarlardan alınır. cleanCardStyle ile sayısal sınırlar, renk ve tür doğrulanır. cardRules taslak ve site için ortak CSS üretir.

### Sekmeli bölümler

Sekmeler ve zaman çizelgesi mevcut kart şemasını kullanır. mountTabs görünür kartlara erişilebilir ilişkiler ekler. Editör dinleyicileri korumalı çerçeveye bağlar. Çerçeve olayları engelliyorsa seçim için yerleşik radyo düğmeleri ve CSS kullanır. Kütüphane ayrı bir belgede statik örnek üretir. HTML betiği içinde taşır. ZIP ve sunucu paketleri gerektiğinde tabs.js içerir. Çizelge yalnızca CSS kullanır.

### Katman işlem menüsü

İşlem menüsü editör belgesinde yerel dialog kullanır. Kart ve liste aynı layerId ile eşlenir. Komutlar paneldeki etkin işlemlere yönlenir. Çoğalt işlemi pasteLayers ile çalışır ve kopyalama panosuna yazmaz. Korumalı WebKit çerçevesinde üst sahne sağ düğmeyi pointerdown sırasında algılar. Menü ve seçili öğeler siteye aktarılmaz.

### Metin yetkileri

author ve content yalnızca çalışma alanındaki proje listesinin sınırlı görünümünü ve izin verilen metinleri alır. Kişisel taslaklar üyelik, alan ve proje ile ayrılır. author bir ekip sürümü oluşturamaz. Sunucu metin ekranına canCommit değerini verir. Her yazmada eylemi ve üyeliği denetler, SQLite işlemi içinde güncel rolü tekrar okur. Yeni rol mevcut metin sütununda saklanır.

### Proje kapsamı

member_projects bir üyelik için 1–32 proje kimliği tutar. İlk açılışta eski tablo SQLite işlemi içinde birleşik birincil anahtara taşınır. API tek projede eski metin biçimini korur, birden çok projede sıralı kimlik dizisi döndürür. Satır yoksa mevcut çalışma alanı davranışı korunur. SQLite yabancı anahtarı davet kabulünde değişen üyelik kimliğini izler ve üyelik silinince kapsamı kaldırır. Davet ve kapsam tek işlemde yazılır. Liste sorgusu çalışma alanı ve proje kimliğiyle daraltılır. Doğrudan açma, geçmiş, metin ve kaydetme istekleri de aynı kapsamı kullanır. Yazma sırasında rol ve kapsam BEGIN IMMEDIATE içinde yeniden kontrol edilir. Yönetici kapsam değiştirirken previousScope gönderir. Eski seçimle gelen güncelleme 409 döndürür. Müşteri paylaşımları ayrı bir tabloyla tek sürüme bağlı kalır.

### Tuval ölçümü

layers.js içindeki cetvel ve kılavuzlar yalnızca önizleme belgesine eklenir. Konumlar sayfanın CSS pikseli cinsindendir. Kaydırma ve boyut değişikliği olayları engellenen çerçevelerde yalnızca cetveller açıkken kare başına konum kontrol edilir. El aracı işaretçiyi üst sahnede yakalar ve sürüklemeyi önizleme ölçeğine dönüştürür. Katman görünümünden ayrılırken dinleyiciler ve ölçüm öğeleri temizlenir.

### Kart açısı

model.js içindeki rotation alanı −180 ile 180 arasında tam sayıdır. engine.js bağımsız CSS rotate özelliğini kullanır. Bu sayede hover için translate ve giriş hareketleriyle birlikte çalışabilir. Tutamaç sürüklenirken geçici satır içi açı uygulanır. Bırakıldığında etkin ekran aralığına tek geçmiş kaydı yazılır. İptalde geçici açı kaldırılır.

### Tasarım favorileri

variants ürettiği nesnelerin görünüm tercihlerini WeakMap ile eşler. Yerel tercihlere yalnızca model.js tarafından doğrulanan düzen, renk, yazı tipi, çizim, menü, alt bilgi, kompozisyon, bölüm tonu ve yerleşimi yazılır. applyFavoriteStyle hedef projenin kopyası üzerinde generatedStyle ve sectionDirection ile kilitleri denetler. Galeri aynı anda en fazla üç önizleme üretir.

### Ürün bazlı kampanyalar

Sunuculu dışa aktarım kalıcı kodlu ve TL fiyatlı ürünleri config.couponSkus içine alır. coupon_targets tablosunda kayıt yoksa kupon sepet geneline uygulanır. Kayıt varsa ürün kimliği hem hedef listesinde hem geçerli katalogda olmalıdır. Konuma göre üretilen kimlikler indirim alamaz. Hedefler kod oluşturulduktan sonra değişmez. İndirim birim başına kuruş cinsinden yuvarlanır. Net birim fiyatlar ödeme ve iade hesabında kullanılır. order_coupon_bases indirime giren tutarı siparişle aynı işlemde saklar. Eski siparişler ek tutar olmadan okunur.

### İl bazında teslimat

shipping_regions tablosu il plaka numarasını ücret ve eşikle eşler. Genel tarife ve il listesi aynı SQLite işlemi ve sürüm numarasıyla güncellenir. Liste boşken eski sepet davranışı korunur. Katalog başlığında sayısal kodlar kullanılır. Sunucu indirimli tutara göre tarifeyi seçer ve toplamı doğrular. order_regions teslimat ilinin adını sipariş anında saklar. Tarife değişikliği eski kaydı etkilemez.

### Karma KDV oranları

product_vat tablosu kalıcı ürün kodlarına bağlı oranları saklar. Ürün tarife değişiklikleri genel KDV sürümüyle tek işlemde yazılır. Katalogda özel oran ürünle birlikte aktarılır. Sunucu sepetten gelen oranları kullanmaz. İndirimli birim fiyatlar adetle çarpılıp aynı orana sahip satırlar toplanır ve her grubun içindeki vergi kuruşa yuvarlanır. order_vat_groups tutarları sipariş anında saklar. Özel oran içermeyen eski siparişlerin yanıt biçimi değişmez.

Panelde tarife, KDV ve kupon komutları için yetkili yöneticinin istek boyutu sınırı 16 KiB olur. Diğer yönetim komutları 2 KiB ile sınırlı kalır. Blogun ayrı sınırı korunur.

Mağaza satırında isteğe bağlı related dizisi en çok dört SKU tutar. Model tekil görünür kodları bölüm içinde çözer. HTML yalnızca geçerli hedefin sayfa içi kimliğini kullanır. Varyant seçimi ve odak experience.js içinde uygulanır.

### Hesap içi bildirimler

Sunuculu çıktıda müşteri modülü etkinse customer_alerts tablosu ilk açılışta oluşturulur. Hesap başına etkinlik tercihi, son okunan olay sırası ve sürüm bulunur. Durumlar request_events üzerinden customer_orders sahiplik bağıyla sorgulanır. Aynı sekmede gösterilen en güncel olay veya tercih sürümü değişirse sunucu 409 döndürür. Geçmişin ayrı kopyası tutulmaz.

### Mağaza yorumları

Müşteri modülü product_ratings tablosunu ilk çalıştırmada ekler. Sipariş ve kalıcı ürün kodu birlikte tekildir. Ürün, oturum sahibinin tamamlanmış sipariş satırlarıyla sunucuda eşleştirilir. Yayın durumu ve sürüm panel işlem geçmişiyle aynı SQLite işlemi içinde değişir. Genel /api/ratings uç noktası sadece yayımlanmış puan ve metni döndürür. Metin tarayıcıda textContent ile yazılır.

### Proje bazlı rol

project_roles tablosu member_projects birleşik anahtarına bağlıdır. Atama silinince özel rol silinir. Üyelik rolü güncellendiğinde SQLite tetikleyicisi o üyeliğin özel rollerini temizler. Liste sorgusu proje başına rol ile özel alanları süzer. Sunucu düzenleme sırasında yetkiyi yeniden okur. Üyelik panelinde bekleyen bir değişiklik önceki rollerle uyuşmazsa 409 döner.

Panelde publisher rolü blog modülüne bağlıdır. Kişisel davetle etkinleşir. panel_accounts rol kısıtı güncellenirken eski hesaplar korunur. post_access tek yazı sınırını hem içerik görevlisi hem yayıncı için uygular. Blog erişimi işletme yönetimi yetkilerinden ayrıdır.

Tasarımcı için /team/projects/:id/design uç noktası güncel sürümün müşteri önizlemesinde kullanılan arındırılmış kopyasını döndürür. Kaydetme sırasında sunucu sürümü kontrol eder ve model.js içindeki designerPatch ile izinli değişiklikleri asıl kayda uygular. Tasarım kilitleri sunucuda denetlenir.

Kılavuz konumları katman görünümünde eksen başına 16 alanla sınırlı iki dizide tutulur. Kaydırma çizgilerin konumunu günceller. Kılavuzlar proje şemasına ve dışa aktarılan siteye girmez.

İçerik bölümündeki isteğe bağlı sectionStyle, base, tablet ve phone gruplarını tutar. cleanSectionStyle yalnızca izinli ve sınırları denetlenmiş değerleri kabul eder. elementRules kart ve bölüm kurallarını aynı üreticiyle yazar. Bölüm boşluğu doğrudan kart dizisine, başlık özellikleri bölümün h2 öğesine uygulanır.

### Bölüm varyantları

Projedeki isteğe bağlı sectionVariants dizisi, tür ve Türkçe büyük/küçük harf duyarsız adla ayrılır. model.js içindeki sectionLook yalnızca izin verilen görünüm alanlarını taşır. applySectionVariant önce türü ve yerleşim kilidini denetler, önceki cihaz biçimlerini değiştirir. Önizleme bağlı koleksiyonun güncel satırlarını kullanır. Şablon görünümü uygulandığında bağımsız bir kopya oluşur. Kısıtlı ekip kopyasından liste çıkarılır.

Kapak ve iletişim bölümleri de sectionStyle kullanır. engine.js başlık kurallarını kapakta .copy içindeki h1, iletişimde doğrudan h2 ile sınırlar. Bu iki bölümün varyant önizlemesi yalnız ilgili bölümü işler.

Kapak bloğuna özgü actionStyle, bölümden bağımsız izin listesi ile cleanElementStyle üzerinden doğrulanır. Düğme stilleri doğrudan bağlantıya uygulanır. Hareket kuralları prefers-reduced-motion tercihine bağlıdır.

### Sunuculu sayfa ayarları

service.js içindeki publishedPages, config.json dosyasındaki yayımlanmış sayfaları temel alır. SQLite site_pages tablosunda dosya yolu, artan sürüm ve paketten ayrılan alanlar saklanır. Sıfırlamada sürüm ilerler. Panel komutu ve geçmiş kaydı aynı işlemde yazılır. Yalnız site sahibi ve yönetici okuyup değiştirebilir. Statik site paketi etkilenmez.

Sunucu, istek sırasında blog işlemesinden sonra engine.js tarafından üretilen kapak, başlık, meta, JSON-LD ve ana menü işaretlemesini günceller. Bu işaretleme değiştiğinde tests/commerce.mjs ve tests/page_settings.py tekrar çalıştırılmalıdır. Menü görünürlüğü erişim yetkisi değildir.

export.js içindeki siteEntries, yayımlanan görsellerin eşlemesini isteğe bağlı olarak çağırana verir. service.js panelde yalnız bu dosyaların yolunu ve byte sayısını listeler. Görsel alanları yayımlanan dosyalarla karşılaştırılır. Kaynak resim verisi panel yanıtına eklenmez.

### Site medyası

Site paneli tarayıcıda açılmış görselin boyutlarını ve RGBA piksellerini gönderir. Ayrı yükleme sorgusu için gövde sınırı 8.600.000 bayttır. Sunucu boyutu ve veri uzunluğunu doğrular. Node 24 zlib ile PNG oluşturur. Kullanıcının dosya yolu, dosya başlığı ve EXIF verisi taşınmaz. Ad bilgisi yalnızca yetkili panel yanıtına girer. Görselin içerik özetinden türetilen yol herkese açıktır. site_media tablosu aynı veritabanında yedeklenir. Kota, yinelenen kayıt ve kapak bağlantısı denetimleri geçmiş kaydıyla aynı SQLite işleminde çalışır.

### Ürün açıklamaları

Siparişli sitede görünür ve kalıcı kodlu ürünlerin açıklama alanları config.descriptions ile taşınır. product_copy tablosunda yalnız değişen alanlar ve sürüm saklanır. Kimlik için SKU kullanılır. Ürün ayrıntılarını statik ve sunuculu sayfalarda engine.js içindeki productDetailsHTML üretir. İşlem geçmişi ve ürün değişikliği aynı transaction içindedir.

### Fiyat sürümü

product_copy içinde TL tutarı tam sayı kuruş olarak saklanır. Fiyat değişikliği veya paket fiyatına geri dönüş priceRevision değerini ilerletir. Salt metin düzenlemesi fiyat sürümünü korur. Tarayıcı her satırın son gördüğü sürümü gönderir. Sunucu fiyatı kendi kayıtlarından hesaplar, sürümü istek sırasında ve stok işleminde yeniden denetler. Eski siparişlerde tutar ve indirim sipariş anındaki veriden okunur.

Ürün ve kapak seçimleri mediaStore.known ile doğrulanır. product_copy içindeki image ve phoneImage bağlantıları kullanımdaki yüklemelerin silinmesini engeller. Mobil görsel kartın etkin telefon sınırına göre picture içinde sunulur.

Yerel kurulumda kur.mjs tarayıcıdan gelen ayarları en fazla 4096 baytlık JSON öneki ile alır. Yedek akışı rastgele geçici dizine 0600 izniyle yazılır, tür ve bütünlük doğrulanır. Mevcut restore işlemi ayrı bir kuruluma kopyalar. İstek sonunda geçici dizin temizlenir. Dosya seçimi isteğe bağlıdır.

Yerel başlatıcı FORMA_LOCAL_BACKUP seçeneğini etkinleştirir. Panel isteğinde sahip rolü, yerel uçlar, Host ve köken denetlenir. Aynı süreçte tek bir yedek alınır. backup.js açık veritabanını ayrı dosyaya kopyalayıp doğrular. Panel kopyayı indirmez. Kayıt geçmişi yedek tamamlandıktan sonra yazılır.

## Panelden eklenen sayfalar

Sunucuda site_pages tablosunun sayfa.<kısa-ad>.html yolları bağımsız sayfalara ayrılır. Oluşturma ve düzenleme yönetici işlemi içinde kaydedilir. Düzenleme sırasında sürüm karşılaştırılır. Ziyaretçi yanıtı ana sayfanın kabuğunu kullanır. İçerik düz metin olarak kaçışlanır. Yalnızca yayımlanmış ek sayfalar yönlendirme, menüler ve yapılandırılmış site haritasına katılır. Studio proje dosyası ve statik çıktılar değişmez. Bu içerik için site veritabanını yedekleyin.

## Sunucuda eklenen ürünler

Kalıcı ürün kodu içeren sipariş paketlerinde site_products ilk adı, fiyatı (kuruş) ve açıklamayı saklar. Yeni ürün, inventory satırı ve işlem geçmişi aynı SQLite işlemiyle yazılır. İşlem tamamlanınca ve sunucu açılınca katalog, kampanya kodları ve müşteri listeleri güncellenir. Paketle kod çakışması sunucu açılışında bildirilir. Böyle bir durumda paket tarafındaki çakışan kodu değiştirin.

Ek ürünlerin konumu site_products.host sütununda paket kartının kalıcı koduyla tutulur. Sütun eski veritabanlarına açılışta eklenir. Seçim yoksa veya kart artık bulunamazsa ilk kalıcı kodlu kart kullanılır. product_copy düzenlemeleri ve sürüm kontrolü paketle gelen ürünlerle ortaktır. Ziyaretçinin sepetinde saklanan ilk başlık için visitor.js yanıtına ek ürün listesi katılır. Fiyat ve stok sunucuda denetlenir. Dağıtım tek Node.js süreci varsayar.

## Ürün arşivi

Panelden eklenen ürünler için product_copy içindeki archived bayrağı ve revizyon aynı işlemde değiştirilir. Ürün satırı ve stok kaydı silinmez. Arşivdeki ürünler vitrinde ve ziyaretçi sepet betiğinde görünmez. Sunucu önce istek doğrulamasında, sonra stok işlemi içinde satışa açıklığı kontrol eder.

## Kapak ve iletişim öğelerinin biçimi

model.js içinde styling, kapak üst yazısı için tagStyle, görsel için visualStyle, açıklama ve adres için copyStyle, iletişim bağlantıları için linkStyle alanlarını yalnız uygun bölüm türünde tutar. Boş alanlar eski projelere eklenmez. Adlandırılmış bölüm varyantı uygulanırken önceki alt öğe ayarları temizlenir. engine.js aynı doğrulamayı önizleme ve dışa aktarım için kullanır.

## Ayrıntı pencereleri

modal ve drawer mevcut satır modelini kullanır. Metin önce normal makale içinde oluşturulur. mountPanels yalnız desteklenen tarayıcılarda düğme ve yerleşik dialog ekler. Korumalı önizleme çerçevesinde olay dinleyicileri çalışmadığında yerleşik commandfor komutları kullanılır. Bu komutlar yoksa metin açık kalır. Görünür kartı olan sayfalarda tek HTML içine kod gömülür, diğer yayın paketlerine panels.js eklenir.

## Geniş menü

megaMenu seçeneği visualOptions ile doğrulanır. Aynı anda bir mobil menü sınırı verilirse sınır önceliklidir. Ana bağlantılar HTML olarak sunulur. mountNavigation görünür bağlantıları gruplar ve çok sayfalı çıktıda bölüm adreslerini data-outline alanından okur. Sunucu paneli sayfa sırası ve başlığını güncelleyebilir.

## Bülten talepleri

newsletter bileşeninde yayımlanan her kart bir konu tanımlar. Statik çıktıda ziyaretçi e-posta taslağını açık bir bağlantıyla açabilir. Sunucuda iletişim kutusu etkinse konu kimlikleri paket oluşturulurken tanımlanır. Sunucu konu, işlem, adres ve kayıt onayını doğrular, mesajı kendisi oluşturur ve mevcut inbox akışında saklar. Bu istekler adres sahipliği kanıtı sayılmaz. Ziyaretçi adresi proje dosyasına yazılmaz.

## P4 · Sunuculu koleksiyon kayıtları

export.js yalnızca görünür alanları ve kartları sunucuya aktarır. service.js her kartın farklarını SQLite site_records içinde katman kimliği ve sürümüyle tutar. Etiket ve tür eşleşmesi eski değerlerin başka alanlarda kullanılmasını önler. Sunucu yanıtında kart ve ayrıntı sayfaları aynı kaynaktan oluşturulur. Her site için ayrı veritabanı kullanın.

## P4 · Panelden alan yönetimi

site_schemas tablosu kaynak bölüm kimliğiyle tutulur. Sunucudaki alanların c öneki paket alanlarıyla çakışmayı önler. Değer ve şema sürümleri bağımsızdır. Eski şemayla gönderilen değerler 409 alır. Şema değişikliği ve işlem günlüğü aynı veritabanı işlemindedir.

## P4 · Koleksiyon kartı oluşturma

site_cards tablosu panel kartlarının metin ve yayın durumunu saklar. d önekli kimlikler Studio katmanlarından ayrıdır. site_records ve site_schemas aynı kayıt ve sürüm kurallarını uygular. Sunucu, kaynak bölüm kimliğini taşıyan işaretlere sadece yayımlanan kartları ekler.

## P4 · Rezervasyon başına kişi sınırı

model.js yalnız masa rezervasyonu açık restoranlarda partyLimit değerini işler. Eski projelerde sınır salon kapasitesidir. Mevcut rezervasyonları taşırken kayıtlı kişi sayısı ve salon kapasitesi geçerlidir.

## P4 · Gecelik oda rezervasyonu

room_stays tablosu requests kaydına bağlıdır. roomCalendar giriş dahil, çıkış hariç her geceyi sayar. Sorgu yalnızca gece sayısı ve minimum boş oda sayısını verir. Talep yazılırken SQLite yazma işlemi içinde yeniden kontrol edilir. roomCalendar ve roomAvailability yalnız etkin sunucu çıktısına eklenir.

## Ürün modelleri

model.js, ürünün model3d alanında en fazla 2 MiB boyutunda dosyanın Base64 içeriğini tutar. Proje doğrulaması dosya biçimi, kaynak adresleri, sahne derinliği, düğüm ve veri sınırlarını denetler. Biçim kontrolleri tam glTF uygunluk denetimi sağlamaz. Three.js yükleyicisi yalnızca data ve blob kaynaklarını kabul eder. Sunucuda bu kaynaklar için görüntü ve bağlantı izinleri sadece ilgili sayfalarda genişler.

Three.js 0.188.0 ve GLTFLoader birlikte seçildi. Kendi WebGL çizicisini yazma maliyeti, OGL yükleyicisinde malzemeleri ayrıca yorumlama ihtiyacı ve model-viewer bileşeninin ek özellikleri değerlendirildi. viewer/view.js içinde isteğe bağlı WebGL 2 çizimi ve sınırlı yazılımsal görünüm bulunur. Dosya aktarımı ve çalışma anında CDN gerekmez. WebGL kaynakları pencere kapanınca bırakılır.

Görüntüleyici kaynaklarını değiştirirseniz önce viewer dizininde npm ci ve npm run build çalıştırın. modelviewer.js depoda derlenmiş olarak bulunur. Ardından kökte node avif/build.mjs ve python3 avif/package.py çalıştırın. Taşınabilir editör 642.043 baytlık görüntüleyiciyi çevrimdışı kullanım için taşır. HTML çıktısı sadece görünür modeli olan sayfada betiği içerir. ZIP ve sunucu paketleri aynı product-view.js dosyasını paylaşır. Kaynak paketinde dosya js klasöründedir.

## Etkileşim betiği

experienceParts, proje seçenekleri ile bölüm içeriğinden gereken işlevleri seçer. Tek HTML için yalnız o sayfanın, ZIP paketleri için tüm sayfaların ortak işlevleri alınır. Sadece CSS gerektiren seçenekler betik oluşturmaz. Mağaza ve kapak galerisi aynı görsel kopyalama yardımcısını paylaşır. Sistem hareket tercihi değişince gözlemci, kaydırma ve işaretçi olayları yeniden düzenlenir.

## İlan şablonları

industryCatalog içindeki listings yardımcısı, ilanları standart koleksiyon alanlarına ve sabit ayrıntı adreslerine dönüştürür. Metrekare ve kapasite sayıdır. Fiyat, para birimiyle yazılan metindir. Filtreler tam değer eşleşmesi kullanır. Eski projelerin mevcut çizim kimlikleri korunur.

## P0 · Özel koleksiyon alanları

model.js içindeki stripPrivateRecords doğrulanmış kopyanın gizli satırlarını ve alanlarını çıkarır. team.mjs aynı yordamı müşteri ve tasarımcı yanıtlarında kullanır. Sunucudaki proje doğrulayıcısı 3B dosya başlıkları için atob ve TextDecoder kullanır.

## P1 · Ekip proje merkezi

Sunuculu Studio, projectsDialog içinden teamPanel açar. Anahtar yalnız başarılı yanıt geldiğinde hâlâ açık olan panelde etkinleşir. Sekme kopyaları açık kaydetme işlemiyle sunucuya gider. Sürüm denetiminde sunucu belirleyicidir.

## P4 · Panelden ayrıntı sayfası

site_cards.recordBody boş metin varsayımıyla açılışta eklenir. kart.dN.html yalnız yayın açık, kaynak koleksiyon mevcut ve metin doluysa articleDocument ile oluşturulur. Liste, site haritası ve ayrıntı aynı veriyi okur. Ayrıntılar önbelleğe alınmaz.

## P4 · Oda bakım takvimi

room_maintenance tablosu gece başına kapalı oda sayısını ve sürümü saklar. Sıfırlama sürümü silmez. Bakım ve oda talebi aynı SQLite yazma kilidi altında diğerinin kapasitesini kontrol eder. Çıkış gecesi hariçtir.

## P4 · Oda tipleri

Standart oda eski kapasite alanlarını korur. model.js ek oda tiplerini kimliğe göre doğrular. SQLite geçişi eski konaklama ve bakım kayıtlarını standard kimliğine bağlar. Oda tipi ile gece bakım anahtarını oluşturur. Geçmiş kayıtlarda talep anındaki ad saklanır.

## P2 · İşaretçi ve klavye renkleri

cleanActionStyle, kapak düğmesi ve iletişim bağlantılarının dört durum rengini altı haneli onaltılık değerlerle sınırlar. :focus-visible seçicisi fareyle üzerine gelme renginden önceliklidir. Ortak değerler cihaz aralıklarında devralınır.

## P3 · Hazır şablonların kapakları ve alt bilgileri

starterFooter yalnız yeni başlangıç oluştururken alt bilgiyi seçer. Sonradan menü ve alt bilgi birbirinden bağımsız değiştirilebilir. Eski projelerin auto davranışı korunur.

## P5 · Düzene göre stil çıktısı

engine.js oluşturma sırasında etkin kapak düzenini çözüp yalnız gerektiğinde Sofra, Raf ve diğer yerleşimlerin ana stil bloklarını ekler. Ortak kurallar kalır. Özel kompozisyonlar seçilen düzenin önüne geçer.

## P5 · 3B görüntüleyicinin açılış maliyeti

Klasörlü çıktıda product-loader.js, product-view.js adresini kendi yerel betik adresine göre çözer. İlk açılışta ortak bir Promise oluşturur. Başarısız isteğin ardından yeniden denemeye izin verir. Açılış sırasında pencere kapatılmışsa çizim başlatılmaz. Model verisi HTML içinde, Three.js lisansı görüntüleyicide kalır.

## P5 · Aynı sayfadaki ortak 3B veri

engine.js her sayfada görünür ürün modellerini Base64 metnine göre eşler. Her benzersiz model için main içinde bir template üretilir. Kartlar aynı veri kimliğini kullanabilir. Başlık ve pencere denetimleri karta özeldir. Proje şeması ve yedek biçimi değişmedi.

## P0 · Kompakt çalışma alanı yedeği

`forma-workspace-2` içinde klasik çalışma alanının JSON metni, kaynak tablosu ve CRC32 denetim değerleri bulunur. CRC32 kazara bozulmayı saptar, kimlik doğrulamaz. Kaynaklar açılırken toplam uzunluk kontrol edilir. Mevcut proje doğrulaması ve ekleyerek geri yükleme akışı korunur.

## P4 · E-posta onaylı bülten

SQLite bekleme ve üye tabloları müşteri hesaplarından ayrıdır. 30 dakika geçerli rastgele belirtecin özeti saklanır. Bağlantının parçası adres çubuğundan temizlenir. Aynı kökenden açık onay geldiğinde kayıt ve karşıt bekleyen işlemlerin iptali tek işlemde yapılır. Konu anahtarı veya başlığı değişen liste etkin dışa aktarıma katılmaz.

## P4 · Görselli koleksiyonlar ve sektör testleri

`site_cards` tablosu eksik `image` ve `alt` sütunlarını açılışta işlem içinde ekler. Mevcut kimlikler ve sürümler korunur. Kütüphanedeki yol saklanır. Taslaklar dahil karta bağlı görsellerin silinmesi engellenir.

## P2 · Etkileşimli bileşenlerin biçimleri

`model.js` içindeki `controlTargets` bölüm türünü izin verilen alt öğelerle eşleştirir. CSS seçicileri proje verisinden alınmaz. `controlStyle`, `entryStyle` ve `activeTabStyle` mevcut renk ve sayı doğrulamasını, cihaz aralıklarını ve varyant mekanizmasını kullanır. Önizleme ve yayında aynı kurallar üretilir.

## P5 · İlk incelemede model verisi

`siteEntries` doğrulanmış model dizelerini tekilleştirir. Çakışan CRC32 dosya adlarına sıra numarası eklenir. Yerel dosya erişimi için üretilen klasik betik doğrulanmış Base64 verisini yalnız kendi betik düğümüne atar. Yükleyici sabit dosya biçimini denetler, devam eden isteği paylaşır ve hata sonrası tekrar denemeye izin verir.

## Site paneli · Sunucuda yedek yönetimi

Sunucu yedekleme varsayılan olarak kapalıdır. Etkinleştirildiğinde panel mevcut sahip kimliği ve köken denetimlerini kullanır. Yalnız uygulamanın ad biçimiyle eşleşen özel dosyalar listelenir. SQLite bütünlüğü ve beklenen tablo adları kontrol edilir. Tarayıcıya dosya içeriği veya mutlak yol gönderilmez. Sunucuda 30 kopyaya ulaşılınca eski kopyalar silinmeden yeni işlem reddedilir.

## P5 · Klavye erişimi ve sunuculu ölçümler

`tests/hosted_fixture.py` her ölçüm için ayrı yerel Node sunucusu ve geçici SQLite oluşturur. `tests/accessibility.py` ve `tests/metrics.py --server` aynı beş örneği kullanır. axe-core yalnız test ortamında yüklenir.

## Onaylı sürüm teslimi ve eski projeler

`GET /team/projects/{id}/delivery?rev=N` müşteri oturumundaki üyelik ile sabit paylaşımı ve aynı sürümün onayını eşler. Diğer roller 403, eski veya onaysız sürüm 409 alır. Normal inceleme kopyası onaydan önce de açıktır. Tarayıcı `clientCopy` çıktısını tekrar doğrular ve `siteEntries` ile arşivler. Teslim düğmesi yerel düzenlemeleri kullanmaz.

## WebGL 2 olmadan ürün desenleri

Basit görünüm temel renk dokusunu 128 × 128 piksellik geçici bir tuvale indirir. Üçgen merkezindeki UV koordinatını doku dönüşümüyle eşleyip malzeme rengiyle çarpar. Çizim sırasında tekrar piksel okumaz. Geometri ve dokular yazılım yolunda örneklemenin ardından, WebGL yolunda pencere kapatılınca bırakılır.

## Korumalı WebKit önizlemesi

Alt belgedeki dinleyiciler çalışmadığında `layerInput` önizleme ile sahne koordinatlarını eşler. Kütüphane sürüklemesi süresince olayları sahne karşılar. Sayfa bağlantıları önizlemeye özel `about:srcdoc` hedefine gider. `ResizeObserver` etkin hedefi algılar ve Studio ilgili sayfayı açar. Çerçeve değişince gözlemci ayrılır. Çıktıdaki bağlantılar değişmez.

## Tarayıcı depolama izni

Çevrimdışı Studio, Yedekler bölümünde destekleniyorsa StorageManager üzerinden adresin tahmini kullanımı ve kalıcılığını sorgular. İzin yalnızca kullanıcı eylemiyle istenir. Eksik API, ret veya hata normal saklama akışını değiştirmez. Ekip modunda bu seçenek yoktur. Kurtarma düğmesi diskteki eski kopyayı okumaz. Bellekteki çalışma alanını normal JSON yedekleyiciye verir.

## Çoklu kart taşıma

Katman seçimi geçicidir. Aynı serbest ızgaradaki doğrudan kartların dış kenarları 12 sütun üzerinde tek kutu gibi hesaplanır. Yakalama hesabına yalnız seçili olmayan kartların sınırları girer. Hareket sırasında yalnızca önizleme stilleri güncellenir. Bırakıldığında her kartın mevcut konumuna aynı fark eklenir ve tek geçmiş kaydı oluşur. Gruplar, farklı bölümler ve kilitli yerleşimler bu taşımanın dışındadır.

## Düğme simgeleri

Proje yıldızı, kapatma düğmesi, galeri okları ve ürün kalbi sabit SVG yolları kullanır. Çizim erişilebilirlik ağacından gizlenir. İsim ve durum kapsayan düğmede kalır. SVG içinde proje içeriği işlenmez ve harici simge paketi yüklenmez.

## Yoğun 3B yüzeylerin basit görünümü

WebGL 2 kapalı olduğunda 24.000 üçgen sınırını aşan modeller için normalize edilmiş koordinatlarda her ağın yakın köşeleri birleştirilir. Ayrıntı seviyesi kademeli düşer. Birleşme sonucu çöken üçgenler atılır. Uygun sonuç alınamazsa çizim durur. Proje, GLB ve glTF verisi değişmez. Bu işlem yalnız basit görünümde yapılır.

## Mobil kayıt durumu ve yatay düzen

recordStatus, canlı durum bölgesini ve Projeler ya da Ekip düğmesinin kısa metnini birlikte günceller. Dar görünümde durum erişilebilirlik ağacında kalır. 568–850 piksel genişlik ve en fazla 500 piksel yükseklikte düzen iki sütuna geçer.

## Korumalı önizlemede metin düzenleme

WebKit korumalı çerçevede olay dinleyicilerini engellediğinde Katmanlar görünümü fare konumunu üst belgeden eşler. WeakMap içinde yalnızca düzenlenebilir düğümlerin yazma işlevleri tutulur. Geçici metin alanı çerçeve yenilenince kaldırılır. Çerçeveye betik çalıştırma izni eklenmez. Düzenleme araçları yayın dosyasına girmez.

## Çalışma alanında klavye tercihi

Yerel Studio, preferences.fullKey alanında yalnızca açıkça false kaydedilmişse F kısayolunu kapatır. Eski çalışma alanlarında kısayol açıktır. Proje modeline ve yayın çıktısına ayar eklenmez. Aynı iletişim penceresinin içeriği değiştiğinde odak programlı olarak başlığa taşınır. Arama gibi daha özel bir odak hedefi tanımlayan ekranlar bu seçimi değiştirebilir.

## Logo ve favicon stüdyosu

brand.js yalnız Studio içinde çalışır. Modelde isteğe bağlı mark alanı simge, renk, çizim ve tipografi ayarlarını saklar. Dışa aktarımda yalnız doğrulanan raster logo ve favicon kullanılır. Eski projeler favicon yoksa logoyu kullanmaya devam eder.

## Tarifle site oluşturma

assistant.js yalnızca editörde yüklenir. Tarifin tamamı kaydedilmez. composeBrief kopya üzerinde çalışır ve verifyProject ile doğrular. Yeni proje ekleme ve mevcut projede tek değişiklik farklı akışlardır.

## İsteğe bağlı model sağlayıcıları

providers.js yalnız Studio’da bulunur. Anahtar form alanında, en fazla beş yanıt pencere belleğindedir. Farklı sağlayıcı ve özel adresler arasında anahtar taşınmaz. Kimlik bilgisi içeren URL, uzak HTTP, yönlendirme ve çerez gönderimi engellenir. Sonuçlar görev bazında izinli alanlarla sınırlıdır. Model betiği çalıştırılmaz. Günlük tahmini kullanım yerel depolamada UTC ile sayılır.

### Ortak asistan

Hesaplı Studio, POST /team/assistant yolunda istek kaynağını, etkin üyeliği ve seçili çalışma alanını denetler. Yönetim işlemleri yalnız oturum açmış yöneticiye aittir. Ekibin tarayıcısı sadece ayar sürümünü, işlem türünü ve onaylanan metni gönderir. accounts/assistant.mjs izin verilen sağlayıcı adresini, modeli ve çıktı sınırını sunucudan seçer. Üye kendine başka bir model veya hedef sunucu atayamaz. Yeni sürüm ve silme eski istekleri geçersiz kılar.

assistant_settings tablosundaki anahtar yalnız sunucuda çözülür. assistant_usage çalışma alanı başına UTC günü ve toplam kullanım tutar. Pay, dış istekten önce koşullu tek bir SQLite yazımıyla ayrılır. Proje şeması ve yayımlanan siteler ekip sırrını içermez. Sunucu sağlayıcı hatalarının ham içeriğini tarayıcıya iletmez.

## Tanıtım sayfası ve Studio

index.html ve home/ statik tanıtım katmanıdır. team.mjs kökte tanıtım sayfasını sunar, editör bağlantılarını /studio adresine yöneltir. /FormaStudio.html her zaman hesap betiği içermeyen taşınabilir dosyadır. PUBLIC_ORIGIN ayarlandığında paylaşım görseli ve kanonik adres bu kökten türetilir. Eski doğrulama ve sıfırlama bağlantılarındaki parçalar hesap modunda editöre aktarılır.

studio.html geliştirme girişidir. Derleme typefaces.js içindeki yerel yazıları da kapsar. engine.js kompozisyona göre stil seçer, export.js site paketinde yazı dosyalarını sayfalar arasında paylaşır. Katman tutamaçları yalnız önizleme belgesine eklenir.

## Sektör temelli görsel sistem

Yeni projelerde visualVersion değeri 1 olarak kaydedilir. Alanı olmayan veya tanınmayan değer taşıyan projelerde standart düzen için eski kurallar korunur. model.js içindeki sectorArt sektör başına üç görsel belirler. generatedStyle kilitleri uygular. seededDirections fotoğraf olmadığında farklı çizimleri öne alır. Kullanıcı fotoğrafı varsa isteğe bağlı renkler yalnız öneri oluşturulurken aktarılır. Fotoğraf ve açıklaması normal sayfa alanlarında kalır.

experience.js içindeki directionCSS standart kompozisyonda yalnız seçilen düzene ait kuralları üretir. Özel kompozisyonlar ayrı kalır. Düzenleyicide tanımlanan bölüm ve öğe biçimleri daha sonra uygulanır. Renkler ve yazı boyutları çıktı hazırlanırken hesaplanır. Yayınlanan sitede ilave bir üretim betiği gerekmez.
