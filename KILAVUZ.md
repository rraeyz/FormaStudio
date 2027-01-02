# FormaStudio kullanım kılavuzu

FormaStudio, çevrimdışı çalışan bir site editörüdür. Sektör içeriklerini, sayfa düzenlerini ve stilleri bir araya getirir. Statik site ve isteğe bağlı Node.js sunucu paketi üretir. Tek kişilik editör hesap, ücretli API veya yapay zekâ modeli gerektirmez.

[Ekip çalışması, işletme paneli, stok, PayTR ve Docker kurulumu](KURULUM.md)

## Fotoğraflı örnekler

**Site oluştur** ekranından Torna, Suma veya Gök Atlası kartını seçerek düzenlenebilir tek sayfalık bir proje aç. Torna ürünleri, favorileri ve kapak galerisini öne çıkarır. Suma tam genişlikte bir kapak ve fotoğraflı menü kullanır. Gök Atlası bir gözlem gecesinin programını gösterir. Torna ve Suma’da sayfa kapağını, kart görsellerini, metinleri ve fiyatları değiştirebilirsin. Fotoğraf görünümlü örnekler yapay zekâyla üretildi. Yayına almadan önce görselleri, iletişim adresini ve ürün bilgilerini işletmen için kontrol et.

Kendi içeriğini koruyarak **Tasarım → Sayfa kompozisyonu** alanından Atölye veya Sofra seçebilirsin. Seçili düzen seçeneği önceki düzene döner. Yeni düzen veya hazır stil seçmek kompozisyonu sıfırlar. Çevrimdışı görsel setleri `photos.js` içinde yer alır. Dışa aktarılan siteler yalnız kullanılan görselleri içerir.

## Tasarım seçenekleri

Yeni site sihirbazında Modern seçili gelir. Eski projeler Mevcut düzen ile açılır. **Tasarım** panelinden Minimal, Modern, Zengin, Premium ve Deneysel arasında geçiş yapabilir, 18 görsel dilden birini yoğunluktan bağımsız seçebilirsin. Metinler ve fotoğraflar korunur.

- **Efektler ve mağaza araçları** altında her ayar otomatik, açık veya kapalı olabilir. Otomatik seçim yoğunluğu izler. Manuel seçimler, otomatik ayarlara dönene kadar korunur.
- **Duyuru** alanına kampanyayı yaz. İsteğe bağlı bitiş saati Türkiye saatidir. Kapak videosu için doğrudan HTTPS video adresi gerekir. Video oynatılınca tarayıcı ilgili sunucuya bağlanır.
- **Ürünler** için kategori, rozet ve 360° görünüm eklenebilir. Aynı ürünü çevresinden çektiğin 2–36 fotoğrafı numaralandırıp birlikte yükle. Kareler en fazla 800 piksele küçültülür. Fazla fotoğraf proje boyutunu artırır. 3B model içe aktarımı yoktur.
- **Mağaza** arama, fiyat sıralaması, kategori filtresi, hızlı görünüm ve en fazla üç ürünü karşılaştırma sunar. Favoriler tarayıcıda yerel olarak saklanır. Kalıcı bir ürün kodu kullan. Depolama kapalıysa seçimler sayfa yenilenince kaybolur.
- **Bölümler** panelinde mağaza bulunan sayfalara marka hikâyesi, müşteri değerlendirmeleri ve Instagram galerisi eklenebilir. Yorumlar, fotoğraflar ve gönderi bağlantıları elle girilir.
- Etkileşimli özellikleri canlı önizlemede veya dışa aktarılmış sitede dene. Tasarım karşılaştırma sunumu statiktir. ZIP paketinde üretilen `experience.js` dosyasını HTML dosyalarıyla birlikte yayınla.

## Çalıştırma

- [FormaStudio.html dosyasını indir](https://github.com/rraeyz/FormaStudio/raw/refs/heads/main/FormaStudio.html) ve güncel bir tarayıcıda aç. Taşınabilir sürümün tüm kaynakları bu dosyada.
- Alternatif olarak [kaynak ZIP dosyasını](https://github.com/rraeyz/FormaStudio/archive/refs/heads/main.zip) indir, klasöre çıkar ve düzenleyici için **studio.html**, tanıtım sayfası için **index.html** dosyasını aç. Bu sürümde JS ve CSS dosyalarını bir arada tut.
- Yerel dosya erişimi kısıtlı tarayıcılarda proje klasöründen `python -m http.server 8000 --bind 127.0.0.1` çalıştır ve [yerel editörü](http://127.0.0.1:8000/studio.html) aç.

## Sıfırdan başlama ve hızlı bilgi girişi

**Site → Yeni site oluştur → Boş sayfayla başla** ile örnek içeriksiz proje aç. Hiçbir alanı doldurmadan **Boş sayfayı aç** seçeneğini kullanabilirsin. Mevcut projede **Sayfalar → + Sayfa ekle → Başlangıç içeriği → Boş sayfa** yolunu izle.

- İlk bölümü eklemek için ortadaki artıya basıp kütüphanede ara. Bileşen adına dokun veya bileşeni önizlemeye sürükle. Dolu bir bölümün üst yarısı öncesini, alt yarısı sonrasını seçer. Başlığın üstüne bırakmak bölümü başlığın önüne ekler. Sıralamayı oklarla da değiştirebilirsin.
- **Kapak**, **İletişim**, **Üst bilgi** ve **Alt bilgi** isteğe bağlıdır. Bölümler listesindeki üst ve alt bilgi düğmeleri yalnız o sayfayı değiştirir. Boş alanın ekleme işareti dışa aktarılmaz. Birden fazla sayfan varsa ziyaretçilerin geçiş yapabilmesi için üst bilgiyi aç veya sayfalara bağlantı ekle.
- **Bilgileri düzenle** ile marka, telefon, e-posta, WhatsApp ve adresi tüm site için kaydet. Başlık ve kısa açıklama yalnız açık sayfayı etkiler. Kapağı veya iletişim bölümünü sonradan eklediğinde kayıtlı bilgiler kullanılır. Formun tamamını tek adımda geri alabilirsin.
- Hazır şablon için **Önce tam sayfa önizle** seçeneğini işaretle, örneği aç ve **Bilgilerimle oluştur** düğmesine bas. Şablondaki diğer örnek metinleri yayımlamadan önce kontrol et.

## İlk site

1. **Site → Yeni site oluştur** ile sektör, marka, açıklama ve iletişim bilgilerini gir. Tek sayfa veya bağlantılı üç sayfa seç. Örnek içerik gerçek işletme verisi değildir. Tüm fiyatları, tarihleri ve diğer örnekleri kontrol et.
2. **Sayfalar → + Sayfa ekle** ile sayfa adını yaz. Başlangıç içeriğini seçmeden Enter ile yalnızca kapak ve iletişim içeren bir sayfa oluşturabilirsin. Ad, ilk kapak başlığı ve menü etiketi olur. Sonrasında **Menü adı** ve **Ana başlık** ayrı değiştirilebilir. Sabit adresi boş bırakırsan dosya adı menü adından türetilir. İlk sayfa her zaman index.html olur. Düğmeyi ilk içerik bölümüne veya sonraki sayfaya bağlayabilirsin.
3. **Bölümler** ile yeni bileşen ekle. Sürükleyerek veya oklarla sırala. Başlık, açıklama ve görselleri düzenle. Desteklenen tarayıcılarda önizlemedeki bölüme tıklayarak editörünü açabilirsin.
4. **Tasarım** ile sayfa düzenini, başlık tipografisini, kapak çizimini ve rengi seç. Yeni kombinasyon düğmesi metin ve yüklenen fotoğrafları korur.
5. **Müşteri** bölümündeki proje adı, teslim durumu, müşteri ve özel notlar web sitesinde yer almaz. Sürüm kopyası, projeler listesinde bağımsız ve düzenlenebilir bir kopya oluşturur.
6. **Kontrol** ile metin ve görsel açıklaması uyarılarını incele. Sayfaları tara düğmesi 320, 360, 390, 412, 768, 1024, 1366, 1440 ve 1920 pikselde yatay taşmayı sınar. Ayrıca görsel yüklemesini ve sayfa içi bağlantıları denetler. Renk, okunabilirlik, görsel lisansları ve içerik doğruluğu için ayrıca insan kontrolü gerekir.
7. **Dışa aktar** menüsünden çıktı al.

| Çıktı | İçerik |
| --- | --- |
| Site ZIP | Birbirine bağlı HTML sayfaları, tekilleştirilmiş yerel görseller. Geçerli HTTPS site adresi girildiğinde sitemap.xml ve robots.txt eklenir. |
| Sunuculu ZIP | Node.js 24 uygulaması, site dosyaları ve KURULUM.txt. Randevu, sepet veya iletişim formu açıkken kullanılabilir. |
| Tek HTML | Aktif sayfa, gömülü görseller ve sayfa içi gezinme. Diğer sayfalar bu çıktıya dahil edilmez. |
| JSON | Düzenlenebilir proje, görseller ve özel müşteri bilgileri. Yayımlama. |

Statik ZIP paketinin içeriğini klasör yapısını koruyarak statik sunucuna taşı. Editör dosyalarını sunucuya yüklemek gerekmez. Alt dizine kurarken site adresine dizini de ekle. Robots.txt dosyası alan adı kökünde kullanılır.

## İçerik ve tasarım

Etkinlik, restoran, SaaS, portföy, dergi, kurumsal, eğitim, ürün vitrini, konaklama, emlak, kuaför, spor, bilim kulübü, mimarlık, sanat, fotoğrafçılık, klinik, hukuk, otomotiv, inşaat, seyahat, dernek, oyun stüdyosu ve kreatif ajans için hazır başlangıçlar vardır. Panorama, Dergi, Vitrin, Afiş, Sinema, Katalog, Tuval ve Stüdyo düzenleri kullanılabilir.

Kapak ve iletişim her sayfada bulunur. Takvim, menü, hizmet kartları, galeri, yazılar, ders planı, ürünler, metin ve fotoğraf, sorular, paketler, yorumlar, rakamlar ve ekip bölümleri eklenebilir. Görseller JPEG, PNG veya WebP olarak yüklenir. Dosya sınırı 12 MB, dönüştürme sırasında uzun kenar en fazla 1800 pikseldir.

### Tasarım seçenekleri

**Tasarım** sekmesinde 24 hazır stil, 10 ana düzen ve 7 menü biçimi vardır. Bir stil uygulamak düzeni, kartları, yazı tipini ve renkleri birlikte değiştirir. Fotoğraflar ve elle yerleştirilmiş serbest ızgara kartları korunur. Renk önerileri için önce logo veya sayfa kapağı yükle. Benzerlik yüzdesi diğer kayıtlarla düzen, başlık tipi, renk, kapak ve bölüm ayarları üzerinden hesaplanır. Görsel kalite puanı değildir.

- **Sofra** düzeni, dairesel bir kapak ve fiyatları ayıran menü satırları sunar. **Raf** düzeni, geniş ürün görseli ve koleksiyon kartları kullanır. Mevcut projelerde Tasarım sekmesinden düzeni veya hazır stili seçebilirsin.
- **Kart çizimi** ürün, portföy ve ekip kartlarında fotoğraf yüklenene kadar gösterilecek çizimi belirler. Çizimi öğeyle birlikte saklamak için listeden seç. Görselsiz seçeneği çizimi kapatır. Yüklediğin fotoğraf her zaman önceliklidir.
- **Tasarım → 5 alternatifi karşılaştır → Sunumu indir** ile açık sayfanın beş önerisini tek HTML dosyasında müşteriye gönder. Müşteri dosyayı tarayıcıda açıp düzeni ve telefon genişliğini seçebilir. Tercih ettiği numarayı ve adı sana iletir. Dosya seçimi sunucuya göndermez. Sunumda görünür içerikler ve iletişim bilgileri yer alır. Dış bağlantılar kapalıdır.
- **5 alternatifi karşılaştır** aynı içeriği beş farklı kapak ve menüyle gösterir. Mobil ve masaüstü önizlemeleri arasında geçiş yapabilirsin. Serbest ızgara korunur.
- **Bölümler → Bölüm adı** altında 6 yerleşim ve 8 kart stili seçilebilir. Serbest ızgarada 12 sütun bulunur. Sağa ve sola taşımak için kartın çubuğunu, boyutlandırmak için sağ kenarı kullan. Çakışan kartlar aşağı geçer. Dar ekranlarda sütunlar birleşir.
- Önizlemede ana başlık, üst bilgi, açıklama ve desteklenen kart metinlerine çift tıkla. Enter ile uygula, Escape ile vazgeç. Tarayıcı yerel dosyalardaki çerçeve erişimini engelliyorsa yan paneli kullan.
- Kartlar **Taslak** durumundayken dışa aktarılmaz. Bağlantılar için HTTPS adresi gerekir. Ödeme sağlayıcının oluşturduğu ürün bağlantısını ve düğme metnini kartta tanımlayabilirsin. FormaStudio harici bağlantıların tahsilat sonucunu doğrulamaz. PayTR sepeti ayrıca yapılandırılır.

### Müşteri düzeltmeleri

**Müşteri → İçerik paneli indir** ile sadece paylaşıma açık metinleri içeren çevrimdışı düzenleme formu oluştur. Müşterin HTML dosyasını açıp değişikliklerini JSON olarak indirir. Bu dosyayı aynı projenin **Müşteri düzeltmelerini aç** alanından yükle. Farkları inceleyip uygula. Kaynak metin değişmişse çakışan düzeltmeler kabul edilmez. Bu işlem siteyi internete yayımlamaz.

## Sunucu paketi

1. **Site → Sunucu hizmetleri** altında iletişim formu, sepet veya randevuyu seç. Sipariş için en az bir görünür ürün içeren Ürün vitrini bölümü gerekir. Randevu süresini, açık günleri, kapalı tarihleri ve aynı anda kaç kişiye hizmet vereceğini seç. Takvim Türkiye saatini kullanır.
2. **Dışa aktar → Sunuculu site** ile paketi ayrı klasöre çıkar. Node.js 24 ile o klasörde `node server.mjs` çalıştır. Ek paket kurulumu gerekmez.
3. [Yerel siteyi aç](http://127.0.0.1:3000). Formlar yalnızca çalışan sunucu paketinde bulunur. Bu klasörün tamamını herkese açık bir statik dizine yükleme. Node.js uygulaması sadece public içindeki izinli dosyaları sunar.
4. Talepleri ikinci bir terminalden veya yönetim anahtarını ayarlayarak /panel.html üzerinden yönet. Veriler requests.sqlite içinde kalır. Kayıtları veya veritabanını repoya ekleme.

| Komut | Sonuç |
| --- | --- |
| `node server.mjs list` | Özel talep listesini terminale yazdırır. |
| `node server.mjs confirm ID` | Talebi onaylar. |
| `node server.mjs cancel ID` | Talebi iptal eder ve kapasiteyi açar. |
| `node server.mjs complete ID` | Talebi kapatır. |

Misafir sepeti aynı sekmedeki sayfalar ve yenilemeler arasında sessionStorage ile korunur. Tarayıcı depolamayı engellerse yalnızca mevcut sayfada çalışır. Kabul edilen siparişten sonra sepet temizlenir. PayTR ekranının açılması ödemenin tamamlandığı anlamına gelmez. Sipariş talepleri sunucudaki ürün bilgileriyle saklanır. Müşterilere e-posta ile işletme yanıt verir. PayTR modunda sunucu imzalı sonuçları denetler. Ürün koduyla stok takibi ve yönetim panelinden stok güncellemesi yapılabilir.

İnternet yayını yapılmadı. Kendi sunucunda kullanmak için paketteki KURULUM.txt dosyasına bak. Kök alan adı, HTTPS ters vekil, PUBLIC_ORIGIN ayarı, veri saklama ve silme süreçleri, yedekleme, spam ve erişim kontrolü işletmenin sorumluluğundadır. Üretim öncesi gerçek alan adında ve cihazlarda tekrar test et.

### Talep takibi ve kargo

Sunuculu sitede **Talebimi takip et** alanına talep kodu ve e-posta girilir. Onaylanan randevular takvime eklenebilir. İşletme onaylı siparişe kargo firması ve takip kodu ekleyebilir, teslimatı işaretleyebilir. Kargo bilgileri elle güncellenir.

## Kapak, sayfa adresi ve paylaşım

- **Site → Sayfa kapağı** alanından ana fotoğrafı yükle. 680 piksel ve daha dar ekranlarda farklı bir kadraj için **Mobil kapak** seçebilirsin. Aynı konuyu gösteren iki görsel ortak açıklama kullanır. Masaüstü ve mobil odaklarını ayrı ayrı seç. Fotoğraf çerçeveye tam sığıyorsa odak değişikliği görünmeyebilir.
- **Sayfalar → Sabit adres** alanına örneğin `yaz-menusu` yazarsan menü adı değişse bile sayfa `yaz-menusu.html` olarak kalır. İlk sayfa her zaman `index.html` olur. Yinelenen veya ayrılmış adlara sayı eklenir. Yayınlamadan önce oluşan dosya adını kontrol et. Önceden yayımlanan adreslere otomatik yönlendirme oluşturulmaz.
- **Sayfalar → Arama ve paylaşım** başlık ve açıklamayı kapaktaki metinden ayrı düzenler. Boş bıraktığında kapak metinleri kullanılır. Örnek görünüm, arama motorunun göstereceği metni garanti etmez.
- Site adresi ve ana kapak fotoğrafı girilmişse statik ve sunuculu ZIP çıktıları paylaşım görseli için mutlak adres içerir. Görselleri içeren `assets` klasörünü de yayımla. Tek HTML çıktısı fotoğrafları kendi içinde taşır.

## Kayıt ve sınırlar

- **Projeler → Tüm projeleri yedekle** sekmedeki çalışmaların tamamını, görselleri ve özel notları tek JSON dosyasında saklar. İçe aktarma mevcut çalışmaların yanına kopyalar ekler. Bağlı ekip hesabı ve sunucudaki kayıt geçmişi aktarılmaz.
- Ekip ve müşteri sunucularında `backup`, `verify` ve `restore` komutları kullanılabilir. [Yedek alma ve geri yükleme](KURULUM.md#sqlite-yedeği-ve-geri-yükleme) adımlarını incele.

- Projeler bu cihazın tarayıcı profilinde IndexedDB ile saklanır. Kullanılamıyorsa yerel depolama denenir. İlk sürümün kayıtları aynı tarayıcı adresinde veya JSON aktarımıyla okunabilir.
- Depolama temizlenirse, gizli oturum kapatılırsa veya dosya adresi değişirse kayıtlar erişilemez olabilir. Düzenli olarak JSON yedeği al. Aynı projeyi birden fazla sekmede düzenleme.
- Ekip sürümü ayrı bir Node.js servisi ile elle kayıt ve sürüm geçmişi sunar. Öğrenci girişi, otomatik ödeme mutabakatı, eşzamanlı ortak yazım ve otomatik canlı dağıtım yoktur. Eğitim sayfaları tanıtım içindir.

## Geliştirme ve test

Node.js 24 ile, ek npm bağımlılığı olmadan çalıştırılabilir.

```sh
node build.mjs
node --test test.mjs tests/*.mjs
```

Kaynaklarda değişiklikten sonra tek dosyalı sürümü yeniden üret. test.mjs HTML üretimini, tests/site.mjs proje doğrulama ve dışa aktarımı, tests/editor.mjs tarayıcıdan bağımsız editör durum geçişlerini sınar.

tests/delivery.mjs hazır stilleri ve müşteri dosyalarını, tests/service.mjs yerel HTTP ve SQLite işleyişini sınar. tests/cart.mjs sayfalar arası sepeti, tests/commerce.mjs stok ve ödeme bildirimlerini yerel sağlayıcı taklidiyle, tests/team.mjs ekip yalıtımı ve sürüm çakışmalarını sınar.

Chrome veya Chromium ile Python Playwright kuruluysa `python tests/browser.py` komutu geçici bir yerel sunucuda etkileşim, tarayıcıda kayıt, dosya aktarımı ve ekran genişliği testlerini çalıştırır. Ekran görüntüleri test-output dizinine yazılır. GitHub Actions iş akışı bu testleri ve taşınabilir sürümün güncelliğini kontrol etmek üzere tanımlıdır.

## Projeler ve sürümler

**Projeler** penceresindeki kartlar ana sayfaların etkileşimsiz önizlemelerini gösterir. Son düzenleme zamanı bu sürümde başlar. Tarihi bilinmeyen eski kayıtlar listenin sonunda kalır. Yıldızla işaretle, klasör adı gir veya aynı adı kullanarak bir projeyi mevcut klasöre taşı. Tüm çalışma alanının JSON yedeği klasörleri, yıldızları ve yerel sürümleri taşır. Tek proje yedeği yalnız seçili hâli taşır.

**Müşteri → Sürüm geçmişi** üzerinden kayda ad ver. Eski hâli ayrı açabilir veya etkin projeye geri yükleyebilirsin. Geri yüklemeden hemen önceki hâl de saklanır. Büyük fotoğraflar tarayıcı kotasını doldurabilir. Ekip sunucusu kendi sürüm sistemini kullanır. Teklif, bakım, abonelik ve teslim alanları iç takip içindir. Otomatik fatura veya tahsilat oluşturmazlar.

Dişli simgesiyle tema, yan panel genişliği ve ölçeği ayarla. Metin düzenlemediğin sırada F tam ekranı açar. Esc kapatır. Ctrl veya Cmd ile Z geri alır, Shift eklersen yineler.

## Sektörler ve bileşenler

24 sektör başlangıcı bulunur. Yeni site sihirbazında **Önce 3 tasarım gör** veya Tasarım sekmesinde **Kodla 3 tasarım üret** seç. Bir kod aynı başlangıç projesiyle aynı sonucu verir. İlk aday kodla seçilir. Diğer ikisi, kalan seçenekler arasında önceki adaylara en az benzeyen düzenlerden seçilir. Bu karşılaştırma görselleri piksel düzeyinde değerlendirmez.

**Bölümler → Bileşen kütüphanesi** içindeki öğeyi önizlemeye sürükle veya tıkla. Önizlemede başlığı sürükleyerek sırayı değiştir. Bölümü kütüphaneye eklediğinde kaynak güncellemelerini izler. Sayfaya eklenen kopya bağımsızdır. Kaynak silinirse kütüphaneden de kalkar. Kilit, otomatik alternatiflerde kart yerleşimini ve stilini korur. Genel tema ve tipografi değişebilir. Ortak ayarın yanında telefon ve tablet için dikey boşluğu belirleyebilirsin.

**Gök Atlası** örneği astronomi buluşması için program ve sık sorulan sorular içerir. Kapak, 22 Aralık 2026 tarihinde bu proje için OpenAI görsel üretimiyle hazırlanmış temsili bir gözlemevidir. Gerçek bir tesis veya bilimsel gözlem kaydı değildir. WebP boyutu 129.352 bayttır. Torna ve Suma görselleri önceki sürümden gelen üretken yapay zekâ örnekleridir. Üçüncü taraf stok lisansı veya münhasırlık belgesi sağlanmaz. Yayın öncesinde müşteri görselleri ve kullanım hakları ayrıca kontrol edilmelidir. Editör örnekleri çevrimdışı kullanım için içerir. Site paketine yalnız kullanılan görseller girer.

**Dışa aktar → Kaynak paketi** ayrı CSS, gerektiğinde JS, görseller ve 404 sayfası üretir. Özel 404 sayfasını kullanmak için bir sayfaya 404 sabit adresini ver. Alt dizine yayınlarken HTTPS site adresine dizini ekle. Hosting üzerinde bulunamayan yolları 404 durum koduyla bu sayfaya yönlendir. Geçerli site adresi, sayfa ve site için Schema.org verilerini de etkinleştirir.

[Test sonuçları](TEST_REPORT.md) · [Kalan işler](TASKS.md) · [Yol haritası](ROADMAP.md)

## Proje merkezi

[Masaüstü görünümü](docs/projeler-1440.jpg) · [Telefon görünümü](docs/projeler-390.jpg)

Üst çubuktaki **Projeler** düğmesi tüm çalışma alanını açar. Kartlarda site önizlemesi, liste görünümünde daha sıkı bir düzen bulunur. Seçimin bu tarayıcıda saklanır. Arama, durum ve klasör filtrelerini favorilerinle birlikte kullanabilirsin.

**İşlemler** menüsünden proje adını değiştir, bağımsız kopya oluştur veya arşivle. Proje adı sitedeki marka adını değiştirmez. Açık projeyi arşivlediğinde başka bir proje açılır. Son açık proje için önce bir kopya oluştur. **Arşiv → Arşivden çıkar** ile projeyi tekrar kullanabilirsin.

**Yedeklere git → Tüm projeleri yedekle** arşivi ve sürümleri de kaydeder. **JSON yedeği içe aktar** mevcut kayıtları koruyarak bağımsız kopyalar ekler. Özel müşteri bilgileri içeren bu dosyaları güvenli bir yerde sakla. Ekip oturumundaki proje merkezi yalnızca sekmedeki kopyaları kapsar.

### Kayıt sorunu yaşarsan

- **Kayıt çakışması** gördüğünde o sekmeden **Projeler → Tüm projeleri yedekle** seçeneğini kullan. Sayfayı yenilediğinde diğer sekmenin son kaydı açılır. Gerekirse yedeğini kopyalar olarak içe aktar. Bu koruma aynı adreste güncel sürümle açılan IndexedDB sekmeleri için geçerlidir.
- **Kaydedilemedi** uyarısında önce yedek indir. Yeterli alan açtıktan sonra **Projeler → Kaydı tekrar dene** düğmesini kullan. Tarayıcı verilerini silmek projeleri de siler.
- **Geçici oturum** açıldığında okunabilen projeler gösterilir. Özgün kayıt değiştirilmez. **Özgün kaydı indir** ile ham veriyi, **Tüm projeleri yedekle** ile açılabilen projeleri kaydet. Sağlam yedeği temiz bir tarayıcı profilinde içe aktar ve doğrula. Geçici oturumdaki düzenlemeler sekmeyi kapattığında kaybolur.

### Şablonlar ve müşteriler

**Projeler → İşlemler → Şablon olarak kaydet** projenin bir anlık kopyasını oluşturur. Müşteri dosyasındaki özel bilgiler, iletişim ayarları ve gizli kartlar temizlenir. Ödeme ve form servisleri kapatılır. Marka, sayfa metinleri, görseller ve bağlantılar korunur. Yeni müşteriye teslimden önce içerikleri kontrol et.

**Şablonlar** bölümünde ada veya sektöre göre ara, şablonu yeniden adlandır, kaldır veya bağımsız bir proje başlat. Tüm çalışma alanını yedeklediğinde şablonlar da taşınır. Şablonu silmek mevcut projeleri etkilemez.

**Müşteriler** listesi arşiv dışındaki projeleri Müşteri sekmesinde yazdığın ada göre gruplar. Aynı adlı kişiler aynı başlıkta görünür. Projeyi seçerek bilgilerini düzenle. Bu liste müşteriye erişim yetkisi vermez.

### Yerel medya kütüphanesi

**Projeler → Medya** bölümüne JPEG, PNG, WebP veya tarayıcının desteklediği AVIF yükle. Aynı işlenmiş görsel ikinci kez eklenmez. **Düzenle** ile isim, klasör ve görsel açıklamasını kaydet. Arama üç alanı da tarar.

Kapak, mobil kapak, logo veya kart fotoğrafı alanında **Kütüphaneden seç** düğmesine bas. Ana kapak ve kart fotoğrafına kayıtlı açıklama da taşınır. Mobil kapak ana kapakla aynı açıklamayı kullanır. Projede bağımsız bir kopya saklanır. Kütüphaneden kaldırmak mevcut projeleri etkilemez.

Medya kütüphanesi yerel çalışma alanına özeldir. Tam JSON yedeğinde kullanılmamış görseller de yer alır. Yayımlanacak site paketine yalnız seçilen görseller taşınır.

### Etkinlik geçmişi

**Projeler → Etkinlik geçmişi** içinde proje ve işlem türüyle filtrele. Her proje için son 100 işlem saklanır. Ad değişikliği, çoğaltma, klasör taşıma, arşivleme, favoriler ve sürüm işlemleri burada görünür. Kayıtlar projenin güncel adıyla gösterilir. Eski adlar ve notlar geçmişe kopyalanmaz. Liste tam JSON yedeğiyle taşınır. Eski yedeklerde geçmiş boş başlar. Bu liste yerel çalışma alanına aittir.

### Ekip hesabıyla çalışma

Sunucuda hesap modu etkinse **Ekip → Ekip hesabı** bölümünü kullan. Yeni hesap için yöneticinin verdiği davet kodu gerekir. Daha önce hesap açtıysan giriş yap, gerekiyorsa yeni daveti kabul et ve çalışma alanını seç. Görünen adını ve parolanı profilinden değiştirebilirsin. Sayfayı yenilemeden veya alan değiştirmeden önce ekip çalışmalarını kaydet. Diğer cihazları kapatmak için hesap ekranında **Diğer oturumları kapat** düğmesini kullan.

### Üyeleri yönetme

Yönetici olarak giriş yaptıktan sonra alanını seç ve **Üyeleri yönet** düğmesine bas. Üye adı ve rolü seçip **Davet oluştur** ile kod üret. Kodu yalnız ilgili kişiye ilet. Gizlediğin kod tekrar gösterilmez. Kaybolan daveti iptal edip yeni davet oluşturabilirsin.

**Okuyucu** ortak projeleri ve özel müşteri notlarını görebilir. **Editör** yeni proje ve sürüm de kaydedebilir. **Yönetici** ayrıca editör ve okuyucu üyeliklerini yönetir. **Erişimi kaldır** seçilen alana erişimi keser. Daha önce indirilen kopyalar cihazlarda kalır.

[Telefonda üye yönetimi örneği](docs/uyeler-mobil.png)

## Katmanlarda birlikte düzenleme

**Bölümler → Katmanları aç** ile geçerli sayfanın bölümlerini ve öğelerini göster. Başlıklardan grupları daraltabilirsin. Kutuları işaretle veya desteklenen tarayıcılarda önizlemede Shift tuşuyla birden fazla karta tıkla. **Bölümü seç** o bölümün tüm öğelerini seçer. **Yukarı taşı** ve **Aşağı taşı** her bölümün içindeki sırayı değiştirir. **Taslağa al** seçilenleri çıktıdan gizler. **Yayımla** onları yeniden görünür yapar. Bu işlem siteyi internete göndermez. Toplu değişiklikler tek adımda geri alınır.

Aynı türden öğeleri seçip **Kopyala** veya **Kes** düğmesini kullan. **Hedef bölüm** listesinden aynı sayfadaki uygun bölümü belirle ve **Yapıştır** ile sonuna ekle. Ctrl veya ⌘ ile C, X ve V kısayolları da çalışır. Kesilen öğeler yapıştırana kadar yerinde kalır. Katman görünümünden çıkmak panoyu temizler. Ürün kopyası taslaktır. Canlıya almadan önce ayrı ürün kodu ve stok gir.

### Kartları telefona ve tablete göre biçimlendirme

**Bölümler → Katmanları aç** ile bir veya daha fazla öğe seçip **Öğe biçimi** alanını aç. Ortak değerler bütün ekranlarda geçerlidir. **Biçim aralığı** menüsünden Tablet (681–1024 px) veya Telefon (680 px ve altı) seçtiğinde önizleme o boyuta geçer. Başlık ve metin boyutlarını, iç boşluğu, köşeleri, kenarlığı, renkleri, hizalamayı veya gölgeyi değiştirip **Uygula** düğmesine bas. Aralık ya da seçim değiştirmeden önce işlemi uygula.

Boş bıraktığın sayısal alanlar ortak ayarı izler. Karışık seçimlerde **Farklı** görünen alanlar dokunulmadıkça korunur. **Aralığı sıfırla** sadece seçili öğelerin o aralıktaki özel değerlerini kaldırır. Renk kontrastı göstergesi, yazı ve zemin rengini belirttiğin kartların en düşük oranını verir. Bu değer sayfanın tümünün erişilebilirliğini ölçmez.

### Katmanları gruplama

**Bölümler → Katmanları aç** yolunu izle. Kutuları işaretle veya Chromium ve Firefox'ta kartların dışındaki boş alandan sürükle. Shift mevcut seçimi korur. Sürüklerken Esc ile vazgeçebilirsin. WebKit'te paneldeki kutuları kullan.

Aynı bölümde art arda en az iki öğe seç. **Grup oluştur** altında ızgara ya da esnek sıra seçip aralığı ayarla ve **Grupla** düğmesine bas. Grubun adına tıklayarak ayarları değiştir veya grubu çöz. Tam bir grubun yanına başka kartlar seçerek dört seviyeye kadar iç içe düzen kurabilirsin. 680 piksel ve altında tek sütun kullanılır. Mağazada ürün filtrelerini korumak için gruplama kapalıdır.

### Izgarada hizalama

Katmanlar panelinde aynı bölümdeki grup dışı kartları seç ve **Izgarada hizala** ayarlarını aç. Bir hizalama işlemi tüm bölümü 12 sütunlu düzene geçirir. Geri al ile önceki düzene dönebilirsin. **Eşit genişlik** ardışık 2, 3, 4, 6 veya 12 kartı satıra yerleştirir. **Aralığı dağıt** genişlikleri korur ve kalan sütunları aralara paylaştırır. Kılavuzlar yalnızca editörde görünür.

### Müşteriye tek sürüm gösterme

Sunuculu Studio'da önce ekip projesini kaydet. Yönetici hesabından **Üyeleri yönet → Davet rolü → Müşteri** seç. Paylaşılacak proje ile sürümü kontrol edip davet oluştur. Müşteri o sürümü yerel kopya olarak açabilir. Ekipteki diğer projeler, geçmiş, yeni kayıtlar, özel müşteri alanları, stok miktarları ve taslak kartlar paylaşılmaz. Sitenin iletişim bilgileri, bağlantıları ve görünür görselleri kopyada yer alır. Paylaşmadan önce bunları kontrol et.

Bir sonraki sürümü göstermek için üye listesini yenile ve müşteri satırındaki paylaşma düğmesine bas. Erişimi duraklatmak daha önce alınan kopyaları silmez. Aynı hesap bir çalışma alanında tek üyelik kullanabilir. **Okuyucu** rolü tüm alanı ve özel notları görebildiğinden müşteriye davet gönderirken rolü kontrol et.

### Sürüm değerlendirmesi

Ekip hesabında müşteri olarak paylaşılan sürümü incele. Ekip alanında **Düzeltme iste** için en fazla 600 karakterlik bir açıklama yaz veya **Sürümü onayla** seçeneğini kullan. Onayda açıklama isteğe bağlıdır. Gönderdiğin karar o sürüm için kesindir ve siteyi yayımlamaz.

Yönetici olarak **Üyeleri yönet** ekranında listeyi yenile. Müşteri satırında önceki değerlendirmeler ve güncel sürümün durumu bulunur. Yeni bir sürüm paylaştığında önceki onay yeni sürüme taşınmaz. Üyeliği kaldırmak bağlı kararları da siler. Geçmişi tutmak istiyorsan üyeliği duraklat.

**Öğe biçimi** içinde yazı tipi, başlık harf aralığı, kart opaklığı, görsel parlaklığı ve gri tonlama ayarları her cihaz aralığına ayrı uygulanabilir. Etkileşim için yükselme veya çerçeve seçebilirsin. Yükselme, hareket azaltma tercihini izler. Renk kontrastı hesabı opak renkleri temel alır. Saydam kartları sitenin gerçek zemini üzerinde ayrıca kontrol et.

**Öğe biçimi → Ekran sınırları** içinde telefon üst sınırını 320–960 piksel, tablet üst sınırını daha büyük bir değerle en fazla 1920 piksel olarak kaydet. Örneğin 820 ve 1120 seçilirse 820 dahil telefon, 821–1120 tablet, daha geniş ekranlarda ortak biçim geçerlidir. Sınırlar yalnızca seçilen kartların biçimlerini etkiler. **680 ve 1024 px değerlerine dön** ile biçimlerini silmeden varsayılan aralıkları geri getirebilirsin.

### Kart biçimini yeniden kullanma

Biçimlendirdiğin tek bir kartı seç. **Öğe biçimi → Kayıtlı biçimler** altında ad verip kaydet. Aynı projenin diğer sayfalarında da kullanabilirsin. Bir veya birden fazla kart seçip **Biçimi uygula** düğmesine bas. Cihaz biçimleri ve ekran sınırları birlikte kopyalanır. Başlık, açıklama ve fotoğraf korunur.

Her projede en fazla 50 biçim saklanır. Kayıtlı biçimi silmek daha önce biçimlendirdiğin kartları değiştirmez. Geri al hem uygulama hem de silme işlemlerini geri çevirir.

Serbest ızgarada kartın konum çubuğunu veya sağ kenarını sürüklerken yeşil çizgi komşu kenarla hizayı gösterir. Yakalamayı geçici olarak kapatmak için Alt tuşunu basılı tut. Ok ve genişlik düğmeleri her zaman birer sütun ilerler.

### Fotoğrafçılık

**Yeni site oluştur → Fotoğrafçılık** altında üç başlangıç bulunur. Gece günlüğü saha notları ve seçkilerle açılır. Ürün kataloğu sol menü, seri ve çekim sorularını kullanır. Yemek hikâyesinde dergi başlığı, bölünmüş kapak ve mozaik seçki bulunur. Fotoğrafları ve açıklamalarını kendi içeriğinle değiştir.

Tasarım seçeneklerinden **Portfolyo fotoğraflarını büyüt** açıldığında, indirilen sitede fotoğrafı tıklayarak veya odaktayken Enter ile büyütebilirsin. Sağ ve sol oklarla gez, Esc ile kapat. Odak ilgili görsele döner.

### Konaklama

**Yeni site oluştur → Konaklama** altında Avlu, Kıyı ve Kuzey projeleri bulunur. Açıklamaları, saatleri ve örnek iletişim adresini işletmeye göre değiştir. Tasarım seçeneklerinden **Konaklama bilgi talebi** açıldığında geçerli e-posta adresi olan sayfalarda ziyaretçi tarih ve konuk sayısını girebilir. **Talebi hazırla** gece sayısını hesaplayıp bir metin oluşturur. Ziyaretçi e-posta uygulamasını açıp taslağı kendisi gönderebilir. Bu akış müsaitlik sorgulamaz, oda ayırmaz ve ödeme almaz.

### Klinik ve randevu

**Yeni site oluştur → Sağlık ve klinik** bölümünde Ardıç (30 dakika), Odak (45 dakika) ve Adım (60 dakika) örnekleri bulunur. Yayından önce içerik, iletişim bilgileri, çalışma günleri, saatler ve gizlilik bağlantısını düzenle. Statik HTML ve ZIP bilgi sayfası sunar. Çevrimiçi randevular için **Sunuculu site · ZIP indir** paketini kullan.

Ziyaretçi **İlk uygun saati bul** ile Türkiye saatine göre bugünden başlayarak 14 günü tarar. İleri tarihleri elle seçebilir. Talep saati ayırır. Yönetici onayından sonra ziyaretçi takip kodu ve e-postasıyla takvim kaydına ulaşır. İptal edilen saat yeniden kullanılabilir. Klinik randevularında serbest metin alanı bulunmaz. Bu form tıbbi kayıt tutmak için tasarlanmadı.

### Randevu saatini değiştirme

İşletme panelindeki açık bir kayıtta **Randevuyu taşı** bölümünü aç. Tarih ve yeni saati seç, **Saati değiştir** düğmesiyle onayla. Eski saat boşalır, randevunun süresi, onay durumu ve takip kodu korunur. **Saat geçmişi** önceki saatleri gösterir. Yeni saati ilgili kişiye ayrıca bildir. Onaylı randevunun güncel takvim dosyası takip ekranından indirilebilir.

### Masa rezervasyonu
Yeni site oluştur ekranında restoran aratıp Köz, Filiz veya Sahan’ı seçin. Site ayarlarında masa rezervasyonu açıkken kapasiteyi toplam koltuk sayısı olarak girin. Süre, her grubun koltukları kaç dakika kullanacağını belirler. Sunuculu pakette ziyaretçi kişi sayısına uygun saatleri görebilir. Sistem belirli bir masa atamaz. Yayından önce örnek fiyatları, iletişim bilgilerini ve çalışma saatlerini kontrol edin.

### Sektör kataloğu
Yeni site oluştur ekranında marka veya sektör arayın. Mağaza için Sır üç ürünlü bir vitrin, Çanak üretim hikâyesiyle başlayan ikili bir koleksiyon, Çakıl ise tek ürün sayfası açar. Ürün kodlarını, stokları, fiyatları ve örnek metinleri yayından önce düzenleyin. Sipariş kaydı için sunuculu paketi kullanın. Örnek SaaS siteleri ürün tanıtım sayfalarıdır.

### Tek bölüm ekleme
Bölümler sekmesinde Bileşen kütüphanesini açın. Sektör örnekleri kategorisinde örneğin “mimarlık” arayın. Önizle ile bölümün kendi sitenizin renk ve yazı tipiyle nasıl göründüğüne bakın. Esc ile vazgeçebilir veya Bu bölümü ekle ile iletişimin önüne yerleştirebilirsiniz. Bölüm adını sürükleyerek de konum seçebilirsiniz. Mağaza kopyalarında ürünler gizlidir. Satışa açmadan önce stok ve kodları girin.

### Tasarım tercihlerini koruma
Tasarım sekmesinde Tasarım üretirken koru alanından vurgu rengini, başlık yazı tipini, menü biçimini ve varsayılan çizimi ayrı ayrı işaretleyebilirsiniz. Seçimler yeni kombinasyon, karşılaştırma, kodla üretim ve hazır stil işlemlerinde korunur. El ile düzenlemeye devam edebilirsiniz. Otomatik yazı tipi veya standart menü seçiliyken görünüm düzene bağlıdır. Sabit bir görünüm için belirli bir yazı tipi ve menü seçin.

### Tek bölümü yeniden düzenleme
Bölümler sekmesinde bir içerik bölümü seçin. Bölüm düzenlerini karşılaştır ile farklı yerleşimleri inceleyin. Mevcut düzen düğmesi başlangıç görünümünü gösterir. Seçili düzeni uygula yalnızca bu bölümün sütun, kart stili ve hizalama ayarlarını değiştirir. Esc ile değişiklik yapmadan çıkabilirsiniz. Yerleşimi kilitli bölümlerde ve serbest ızgarada öneriler kapalıdır.

### Görsel kırpma
Medya ekranında Kırp ile bir oran seçin. Görseli sürükleyin veya klavyeyle yakınlaştırma ve konum kaydırıcılarını kullanın. Kopya olarak kaydet özgün görseli saklar, klasörü ve açıklamayı kopyalar. Projedeki Kırp düğmesi yalnız o görseli değiştirir. Geri al ile önceki kadraja dönebilirsiniz. Önceki sürümü kalıcı olarak saklamak için kütüphanede kopya oluşturun. Çıktı uzun kenarda en fazla 1800 pikseldir.

### Ekipte metin düzenleme

Ekip alanında projenin altındaki **Metinleri düzenle** düğmesini açın. Sayfayı seçin, başlığa veya içerikte geçen bir kelimeye göre arayın. Birden fazla sayfayı düzenleyip **Değişiklikleri incele** ile eski ve yeni değerleri kontrol edin. **Yeni sürümü kaydet** ekipte yeni bir sürüm oluşturur. Açık editör kopyaları ve yayındaki site kendiliğinden güncellenmez. Başka biri bu arada bir sürüm kaydetmişse değişiklikleri kopyalayıp güncel sürümü açın.

İçerik yöneticileri kendilerine açılan projelerin izinli metinlerine erişebilir. Özel notlar, gizli kartlar, mağaza, fiyat ve menü bölümleri bu ekrana gelmez. Editörler ve yöneticiler de bu ekranı kullanabilir.

### Kişisel metin taslakları
Metinleri düzenle ekranında **Taslağı kaydet** ile o anki değişikliklerinizi sunucuda saklayın. Yeniden açınca aynı üyelikle kaydettiğiniz metinler gelir. Taslağınız diğer üyelerin ekranında görünmez. Değişiklikleri inceleyip yeni sürümü kaydettiğinizde taslağınız kaldırılır. Başka bir sekmenin daha yeni taslağı otomatik olarak ezilmez.

Ekip projesi değiştiyse eski taslaktaki metinleri kopyalayın. Taslağı kaldırarak güncel sürüme geçin. Kalıcı üyelik iptali ve ekip yedeğinden geri yükleme kişisel taslakları kaldırır. Uzun süre saklanması gereken içerikleri ekip sürümüne kaydedin.

### Yazı sayfası oluşturma

Bölümler içinde Yazılar bölümünü açın. Kategori, başlık ve kısa özeti doldurun. **Yazı ayrıntıları** altında tam metin girin. Paragrafları boş satırla ayırabilirsiniz. Yazar, tarih, virgülle ayrılmış etiketler ve yazı adresi isteğe bağlıdır. Tarih alanı zamanlama yapmaz. Hazır olmayan yazılar için Görünürlük alanında Taslak seçin.

Tek dosyalı HTML’de **Yazıyı oku** ile metin açılır. Site, kaynak ve sunuculu ZIP paketlerinde tam metin girilen her görünür yazı ayrı bir sayfa alır. Kalıcı bağlantı için yazı adresi alanına örneğin kis-treni girin. Dosya adı yazi-kis-treni.html olur. Çakışan adreslere numara eklenir. Site adresi girildiyse yazılar site haritasına dahil edilir.

### Sektör kataloğu
Yeni site oluştur ekranında Şablon grubu ve Şablon ara birlikte kullanılabilir. Önce tam sayfa önizle kutusunu işaretleyip bir tasarım seçin. Telefon görünümü dar ekrandaki yerleşimi gösterir. Şablonlara dön ile seçiminiz ve aramanız korunur. Bu şablonla oluştur yeni bir bağımsız proje açar. Örnek fiyatları, tarihleri ve iletişim bilgilerini yayın öncesinde güncelleyin.

### Sipariş iadesi
Hesabım sayfasında tamamlanan siparişi aç. **İade talebi oluştur** bölümünde her ürün için iade adedini gir. Başlangıçta tüm ürünler seçilidir. İade etmeyeceğin ürüne 0 yaz. Nedeni belirtip talebi gönder. Sipariş başına tek başvuru açılabildiğinden göndermeden önce tüm adetleri kontrol et. Misafir siparişleri için mağazayla iletişime geç.

Kısmi başvuruda paneldeki kayıt sınırı seçilen ürünlerin sipariş anındaki indirimli birim fiyatları üzerinden hesaplanır. Kargo bu sınıra dahil edilmez. Sipariş tutarı kaydedilmemiş eski kayıtlar için yalnızca tüm siparişi kapsayan başvuru açılabilir.

[Ürün ve adet seçimi](docs/urun-iadesi.png)

Mağaza panelinde **İade talepleri** filtresini seç. Kararının yanında müşterinin göreceği bir yanıt yaz. Kabul edilen ürün eline ulaştığında teslimi kaydet. Harici ödeme sisteminde geri ödeme yapıldıysa işlem tutarını ve referansını kaydet. Satılabilir ürünleri kontrol ettikten sonra stok miktarını ayrıca güncelle.

Kısmi geri ödemelerde her işlem için ayrı bir referans gir. Panel önceki kayıtları ilgili üst sınırdan düşer. Tüm sipariş iade ediliyorsa üst sınır indirim sonrası kargo dahil toplamdır. Kalan tutarın üstünde kayıt oluşturamazsın. Bakiye sıfırlanınca yeni kayıt girişi kapanır. Tutarı saklanmamış eski siparişlerde tek işlem referansı kaydedilebilir.

Müşteri kendi hesabında kaydedilen toplamı görür. Harici işlem referansları yalnızca siparişlere erişimi olan yönetim personeline gösterilir. Panel para göndermez.

[İki parçada geri ödeme kaydı](docs/kismi-iade.png)

### Azalan ürünleri bulma
İşletme panelinde **Stok hareketleri** bölümünden ürün adını veya kodunu ara. Adet cinsinden uyarı sınırını girip kaydet. Örneğin 7 seçtiğinde 1–7 adet kalan ürünler **Azalanlar** listesinde, stok sıfırlandığında **Tükenenler** listesinde görünür. Sınırı 0 yaparak düşük stok uyarısını kapatabilirsin. Güncel durumu görmek için paneli yenile.

### Ürün bilgileri
Bölümlerden mağaza bölümünü seç. Ürün ayrıntılarını açıp teknik özellik, bakım veya teslimat bilgisini gir. Doldurulan alanlar ürün kartında görünür. En az birini doldurduğunda tanımlı ürün kodu, renk ve boyut da listelenir. Stok miktarı bu açıklamaya eklenmez.

### Kapak ve alt bilgi kilitleri
Tasarım sekmesinde **Kapak düzeni tercihi** sayfa kompozisyonunu ve yerleşimi korur. Yazı tipi, çizim ve renk ayrı seçimlerdir. **Alt bilgi biçimi** ile bağlantı dizini, sade, teknik, ortalanmış veya koyu şerit seçebilirsin. Menüyle uyumlu seçeneğinde kilidi açtığında yeni tasarım mevcut alt bilgi biçimini sabitler. Alt bilgi dizini tek sayfada bölümlere, çok sayfalı pakette sayfalara gider. Kilitler elle düzenlemeyi engellemez.

### Site genelinde ekran sınırları
Tasarım sekmesinde **Site genelinde ekran sınırları** bölümünü aç. Telefon için 320–960 piksel, tablet için daha büyük ve en çok 1920 piksel seç. Sınır değerleri aralığa dahildir. Tüm sayfaların kart biçimleri ve bölüm boşlukları bu ayarı kullanır. Ayrı sınır tanımlı bir kartın ortak ayarlara dönmesi için Katmanlar içinde kartı seç, Öğe biçimi altında **Site sınırlarını kullan** düğmesine bas. Menü ve temel yerleşim eşikleri değişmez.

### Tuvalde kart taşıma
Bölümü serbest ızgaraya geçir. Katmanlar içinde gruba bağlı olmayan tek kart seç. 681 piksel ve üzerindeki önizlemede sol üst tutamaçtan yatay taşı, sağ üstten genişliği değiştir. Diğer kartın kenarına yaklaştığında hizalama çizgisi görünür. Alt yakalamayı geçici olarak kapatır, Esc işlemi iptal eder. Klavye için **Izgarada hizala** bölümündeki taşıma ve genişlik düğmelerini kullan. Çakışan kartlar alt satıra geçer. Telefonda tek sütun korunur.

### Mobil kapak kopyası
AVIF fotoğraflar tarayıcı destekliyorsa yerelde okunur. Normal yüklemede görsel WebP veya PNG olarak saklanır. AVIF sürümünde ayrıca AVIF kopyası üretebilirsin. Uzun kenarı 960 pikseli aşan kapakta **Kapaktan mobil kopya oluştur** düğmesiyle ikinci bir boyut oluşturabilirsin. Kopya ancak dosya boyutu küçülüyorsa eklenir. Ana görsel korunur. Önceden seçilmiş mobil görselin üzerine yazılmaz. Mobil kopya 680 piksel ve daha dar ekranlarda gösterilir. Tek HTML dosyasında iki boyut da gömülüdür. ZIP çıktısında dosyalar ayrıdır.

### İşletme panelini paylaşma
Sunuculu sitenin sahibi **Görevli erişimleri** altında kişi başına bir anahtar oluşturabilir. **Stok görevlisi** siparişleri veya müşteri bilgilerini göremez. **İşletme görevlisi** müşterilere ve tüm işletme kayıtlarına erişir. Anahtarlar 30 gün sonra sona erer. Erişimi erken sonlandırmak için ilgili kişinin **Erişimi kaldır** düğmesini kullan. Görevli girişleri Studio hesabından ayrıdır. Ayrıntılar KURULUM.md içinde.

### Panel işlem geçmişi
Site sahibinin görebildiği **Panel işlem geçmişi**, son 50 başarılı değişikliği yeniden eskiye listeler. Adın yanındaki kısa kod aynı adı taşıyan görevli kayıtlarını ayırt eder. Geçmiş anahtarın kullanımını gösterir. Anahtarların paylaşılmaması önemlidir. Tüm kayıtların arşivi olarak kullanılmamalıdır.

### Yerel site kurulumu
Sunuculu pakette Node.js 24 ile **kur.mjs** ilk kurulum için, **baslat.mjs** sonraki açılışlar için kullanılır. Adımlar ve yedek dönüşü KURULUM.md içinde. Taşınabilir editörün açılması için bu işlemler gerekmez.

### Site sahibi oturumu
Parolalı kurulum seçtiysen işletme panelindeki **Site sahibi** bölümünden giriş yap. **Parola değiştir** bölümünde mevcut parolanı ve yeni parolanı gir. Değişiklik diğer açık oturumlarını sonlandırır. Paylaşılan cihazdan ayrılırken **Çıkış** düğmesini kullan. Müşteri hesabın ve site sahibi hesabın aynı e-postayı kullansa bile erişimleri ayrıdır.

**Etkin oturumlar** bölümünde tarayıcı adı, giriş ve bitiş zamanı görünür. Başka bir cihazda açık kalan oturumu seçip **Oturumu kapat** düğmesine bas. Bu oturumu kapatmak için üstteki **Çıkış** düğmesini kullan. Tarayıcı adı yaklaşık bir tanımlayıcıdır ve fiziksel cihazı doğrulamaz.

### Yerel site sahibi parolasını unutursan
Site çalışırken aynı bilgisayarda ikinci bir terminal aç. Paket klasöründe `node baslat.mjs --parola-yenile` çalıştır. Bağlantıyı aynı bilgisayarda açıp yeni parolanı iki kez gir. Bağlantı tek kullanımlıktır ve 15 dakika sonra sona erer. Yeni bağlantı oluşturman eskisini geçersiz kılar. Bağlantıyı paylaşma. Yenileme tüm site sahibi oturumlarını kapatır, müşteri hesabını değiştirmez.

## Sunucuda yazı düzenleme

Yazılar bölümünde tam metin girip satırı görünür bırak. Sunuculu paket için başka bir hizmet açman gerekmez. Kurulan sitede panel.html üzerinden **Yazı yönetimi** bölümüne gir. Adresi seç, alanları düzenle ve **Taslağı kaydet** düğmesine bas. Ziyaretçilere açmak için **Şimdi yayımla** seçeneğini kullan veya cihazının yerel saatine göre bir tarih belirleyip **Yayın planla** düğmesine bas. Planı kaldırabilir veya yeni bir planla değiştirebilirsin. Arada başka bir taslak kaydetmek planlanan metni değiştirmez.

Son 50 sürümden birini seçip taslak olarak kaydetmek önceki içeriği geri getirir. Başka bir sekme yazıyı kaydettiyse elindeki metni kopyalayıp yazıyı yenile. Sunucu değişiklikleri Studio proje dosyana dönmez. Kapak ve adres Studio’dan gelir. Aynı adreste sunucunun kayıtlı metni önceliklidir. Yeniden kurulumda aynı adresi başka yazıya verme ve site veritabanını yedekle.

[Yazı yönetimi ekranı](docs/yazi-yonetimi.png)

**İçerik görevlisi** erişimi için site sahibi olarak Görevli erişimleri bölümünde ad ve rol seç. Bir kez gösterilen anahtarı güvenle ilet. 30 günlük bu erişimle görevli tüm yazıların eski sürümlerini okuyabilir ve taslak kaydedebilir. Site sahibi işlem geçmişinden kaydı bulup yazıyı yeniler, metni inceler ve yayımlar veya planlar. Görevlinin müşteri, stok, yayın ve erişim yönetimi yetkisi yoktur.

### İnceleme ve düzeltme

İçerik görevlisinin kaydettiği taslak otomatik olarak incelemeye girer. Site sahibi paneli yenileyerek **Yazı yönetimi** başlığındaki sayıları ve yazı listesindeki durumları görür. Açık bir yazının metnini güncellemek için **Yazıyı yenile** düğmesini kullan. Site sahibi bir taslağı yayımlayabilir, zamanlayabilir veya en fazla 1000 karakterlik notla görevliye geri gönderebilir. Görevlinin yeni kaydı yeniden incelemeye girer. Site sahibi metni kendisi değiştirip kaydederse taslak artık inceleme sırasında görünmez.

Düzeltme notları tüm içerik görevlilerine ve site sahibine görünür. İlgili sürümü seçerek eski notu okuyabilirsin. Ziyaretçiler bu notları göremez. Bir taslağı geri göndermek daha önce planlanmış ayrı bir sürümün yayınını durdurmaz.

[Telefonda düzeltme notu](docs/yazi-duzeltme.png)

### Panelden yeni yazı ekleme

En az bir görünür, tam metinli yazı içeren sunuculu paket kur. Yazı yönetiminden hedef bölümdeki bir yazıyı seç. **Yeni yazı oluştur** bölümünde başlık ve metni gir. **Yeni taslak oluştur** ile kaydet. Görevlinin eklediği yazı incelemeye girer. Site sahibi özet, yazar ve etiketleri düzenleyip kaydettikten sonra hemen yayımlayabilir veya zamanlayabilir.

İlk başlık adresi belirler. Aynı adres kullanılıyorsa sistem sonuna sayı ekler. Taslak yayımlanana kadar bağlantı açılmaz. Yayımlandığında bölümde kart görünür. Site adresi tanımlandıysa site haritasına eklenir. Paneldeki yazılar SQLite yedeğindedir. Studio paketini değiştirirken kaynak yazının adresini koru. Bölümü taşırsan panel yazıları bu adresi izler. Kaynak yazıyı çıkarırsan bağlı yazılar veritabanında saklanır ve kaynağı geri getirene kadar görünmez.

### Yazıyı yayından kaldırma

Site sahibi **Yayından kaldır** düğmesini onayladığında ziyaretçi bağlantısı 404 döndürür. Kart ve site haritası kaydı kaldırılır, varsa ileri tarihli plan iptal edilir. Yazı sürümleri saklanır. **Şimdi yayımla** en son kaydı açar. Eski bir sürümü yayımlamak için önce geçmişten seçip taslak olarak kaydet. Daha önce indirilmiş dosyalar, paylaşılan görseller ve bağımsız statik kopyalar bu işlemle silinmez.

### Kartlara özel alan ekleme

Bölümler sekmesinde bir kart bölümünü seçip **Koleksiyon alanları** başlığını aç. Alan adı ve türünü seçip **Alan ekle** düğmesine bas. Örneğin gezi yazılarına sayı türünde Mesafe (km) ve tarih türünde Yolculuk ekleyebilirsin. Her öğedeki değerleri ayrı doldur. Bir bölümde en fazla 24 alan tanımlanabilir.

**Yalnızca projede** seçili alanlar proje yedeğine dahildir. Site ziyaretçileri bunları göremez. Yedeği paylaşmadan önce iç bilgileri kontrol et. **Kartta göster** seçersen dolu değerler görünür kartlarda yayımlanır. Alan adını güncellemek değerleri korur. Alanı silmek bütün öğelerdeki karşılıklarını kaldırır. Geri alma ile geri getirebilirsin.

[Telefonda özel alanlı yazı kartı](docs/koleksiyon-karti.png)

### Koleksiyonda arama ve filtreleme

**Koleksiyon alanları** içinde **Kartlarda arama** ayarını aç. Ziyaretçiler bölümdeki başlıkları, açıklamaları ve yayımlanmış özel alan değerlerini arayabilir. Türkçe karakterler için örneğin “doğuya” veya “doguya” yazılabilir. Birden fazla kelime yazıldığında kartın her kelimeyle eşleşmesi gerekir.

İki ile otuz arasında farklı değeri bulunan ve her değeri en çok 64 karakter olan açık alanlar seçim kutusu olarak sunulur. Aynı anda birkaç filtre seçilebilir. **Temizle** tüm sonuçları geri getirir. Ürün vitrini kendi mağaza filtrelerini kullanır.

[Mobil arama görünümü](docs/koleksiyon-arama.png)

### Kartların ayrıntı sayfaları

Örneğin proje galerisi, etkinlik takvimi veya ekip bölümündeki bir kartta **Kayıt ayrıntıları** başlığını aç. Ayrıntı metnini gir. Paragrafları boş satırla ayır. Bir bağlantıyı uzun süre kullanacaksan isteğe bağlı kayıt adresini de belirle. Örneğin “Kıyı Atlası” için kayit-kiyi-atlasi.html üretilir. Adres doluysa sonuna sayı gelir.

Tek HTML dosyasında metin kartın içinde açılır. Statik, kaynak ve sunuculu paketlerde görünür kayıt için ayrı HTML sayfası oluşur. Bu sayfada kartın fotoğrafı, özeti ve açık özel alanları bulunur. Site adresi girildiyse bağlantı site haritasına eklenir. Sunuculu pakette bu kayıtlar Studio’dan güncellenir. Yazı ve ürün bölümlerinde kendi ayrıntıları kullanılır.

[Telefonda kayıt sayfası](docs/kayit-detay.png)

### Aynı koleksiyonu iki sayfada gösterme

Önce Sayfalar sekmesinde ikinci sayfayı oluştur. Kaynak kartların olduğu bölümü açıp **Başka sayfada göster** seçeneğinden hedef sayfayı seç. **Bağlı bölüm ekle** düğmesi yeni görünümü açar. Burada başlığı, yerleşimi, kart stilini ve arama ayarını değiştirebilirsin.

**Kaynak kayıtları düzenle** düğmesiyle öğeleri, görselleri ve özel alanları değiştir. Taslak durumları ve kayıt sıralaması bütün bağlı bölümlere yansır. ZIP içindeki kartlar aynı ayrıntı adresini kullanır. Ayrıntıdaki geri dönüş bağlantısı kaynak listeyi açar.

**Bağımsız kopyaya dönüştür** ile o anki içerikten ayrı bir bölüm oluşturabilirsin. Kaynak sayfayı veya bölümü kaldırdığında onay verirsen kalan bağlı görünümler de bağımsız kopyaya dönüşür. Bağlı bölümü kaldırmak kaynak kayıtları etkilemez. Bağlantı aynı proje içindeki kart bölümlerinde kullanılabilir. Ürün vitrini ve yazılar kendi veri akışlarını kullanır.

[Bağlı bölüm ayarları](docs/bagli-koleksiyon.png)

### Mobil menü

**Tasarım → Menü davranışı** altında bağlantıları sürekli gösterebilir, her zaman açılır menü kullanabilir veya **Dar ekranda açılır** seçeneğini seçebilirsin. Bu seçenek ilk kez açıldığında üst sınır 768 pikseldir. 320 ile 1440 arasında tam sayı girip **Menü sınırını uygula** düğmesine bas. Sınır dahil daha dar ekranlarda Menü düğmesi, geniş ekranlarda bağlantılar görünür. Bu ayar kart ve bölüm sınırlarından bağımsızdır.

Menü düğmesinde Enter veya boşluk tuşuyla bağlantıları aç. Tab ile bağlantılara geç. Escape menüyü kapatır ve odağı düğmeye döndürür. Tek sayfa içinde bağlantıyı izlediğinde odak ilgili bölüme geçer. Dar ekran modunda JavaScript kapalıyken bağlantılar açık kalır.

[Telefonda açık menü ve klavye odağı](docs/mobil-menu.png)

### Geniş menü

**Tasarım → Menü davranışı → Geniş menü** seçildiğinde her sayfanın altında bölüm başlıkları listelenir. Tek sayfalı çıktıda bölümün ilk beş uygun kartına kısayol eklenir. Arama, varyant ve sekmelerde gizlenebilen kartlara doğrudan bağlantı verilmez. JavaScript kapalıysa ana bağlantılar kullanılabilir.

[Bilgisayar görünümü](docs/genis-menu-1280.png) · [Telefon görünümü](docs/genis-menu-390.png)

### Siteye yönetici davet etme

Parolalı site sahibi olarak `/panel.html` sayfasında **Yönetici hesapları** bölümünü aç. Önce **Hesap rolü** alanından gereken en dar yetkiyi seç. Adı ve e-posta adresini girip **Davet bağlantısı oluştur** düğmesine bas. Bağlantıyı güvenli bir kanaldan yalnızca ilgili kişiye ilet ve gizle. Sistem e-posta göndermez. Yerel kurulum bağlantısı aynı bilgisayarda açılır. Davet edilen kişi 15 dakika içinde bağlantıyı bir kez kullanarak kendi parolasını belirler ve giriş yapar.

Yönetici müşteri verilerini görebilir, işletme kayıtlarını değiştirebilir ve yazı yayımlayabilir. Yazı hazırlayan kişiye **İçerik görevlisi** rolünü ver. Bu kişi tüm yazı sürümlerini görebilir ve taslak kaydedebilir. Yayın, müşteri verileri ve stok yönetimi kapalıdır. Davetli hesabın erişimi kapatılana kadar sürer. Süreli erişim için görevli anahtarı kullan. Yönetici hesaplarını, görevli anahtarlarını ve panel işlem geçmişini yalnızca site sahibi görebilir. Her kullanıcı kendi oturumlarını yönetir.

**Yeni bağlantı oluştur** önceki bağlantıyı ve açık oturumları iptal eder. **Erişimi kapat** hesabı devre dışı bırakır. Tekrar erişim için **Yeniden davet et** seçeneğini kullan. İşlem geçmişindeki kısa kod aynı adlı hesapları ayırt eder.

[Telefonda yönetici hesapları](docs/yonetici-hesaplari.png)

### Yayından önce kontrol

Parolalı paneli kendi Linux sunucunda kullanacaksan paket içindeki KURULUM.txt belgesinin HTTPS bölümünü izle. Ayarları hazırladıktan sonra paket klasöründe `node --env-file=.env.yayin denetle.mjs` çalıştır. Başarılı sonuç yalnızca yerel ayarları kapsar.

### Panelde kişisel görevli hesabı seçme

**Yönetici hesapları** bölümünde roller sitenin etkin hizmetlerine göre listelenir.

| Hesap rolü | Kullanabileceği özellikler |
| --- | --- |
| Stok görevlisi | Stok izlenen ürünlerde adet ve düşük stok sınırı. Müşteri kayıtlarını göremez. |
| İşletme görevlisi | Açık hizmetlerde müşteri kayıtları, siparişler, randevular, iletiler ve stok işlemleri. |
| İçerik görevlisi | İzin verilen blog sürümlerini inceleme ve taslak hazırlama. |
| Yayıncı | İzin verilen yazıları düzenleme, yayımlama, planlama ve yayından kaldırma. |
| Yönetici | İşletme ve stok işlemleri, blog düzenleme ve yayınlama. |

Sadece site sahibi davet verebilir, görevli anahtarı oluşturabilir ve panel işlem geçmişini okuyabilir. Rolün bağlı olduğu hizmeti paketten kaldırırsan o rol kullanılamaz. Erişimi kalıcı olarak kaldırmak için **Erişimi kapat** düğmesini kullan.

### Davetli hesabın rolünü değiştirme

**Yönetici hesapları** listesindeki kişinin adını ve e-postasını kontrol et. **Rolü değiştir** bölümünde yeni rolü seç. **Rolü değiştir ve davet et** düğmesiyle onayladığında açık oturumlar ve önceki davet iptal edilir. Kişiye yeni bağlantıyı güvenli bir kanaldan ilet. Yeni parolayı belirleyene kadar panele giremez. İşlem geçmişinde eski ve yeni roller birlikte görünür.

Başka bir oturumda hesabın durumu veya rolü değiştiyse **Hesapları yenile** düğmesini kullan. Bu işlemle site sahibi atanamaz.

### Yayıncı daveti

Blog içeren sunuculu pakette site sahibi **Yönetici hesapları → Yayıncı** seçerek kişisel davet oluşturabilir. **Yazı erişimi** alanında tek yazı seçersen yayıncı sadece o yazıyı yönetebilir. Tüm yazılar seçimi yeni yazı oluşturma yetkisini de içerir. Yayıncı müşteri kayıtlarına, stoklara, hesap yönetimine veya işlem geçmişine erişemez.

![Yayıncı hesabında yazı yönetimi](docs/yayinci.png)

### Tek yazı için içerik görevlisi

**Yönetici hesapları** bölümünde **İçerik görevlisi** seçince **Yazı erişimi** alanı açılır. Varsayılan seçim tüm yazıları ve yeni yazı oluşturmayı kapsar. Tek bir metin üzerinde çalışılacaksa listeden ilgili yazının adresini seç. Kişi yalnızca o yazının taslaklarını, geçmişini ve düzeltme notlarını görebilir. Yeni yazı oluşturamaz ve yayın yapamaz. Yayındaki diğer yazıları ziyaretçiler gibi okuyabilir.

Kapsamı değiştirmek için **Rolü değiştir** bölümünde yine **İçerik görevlisi** seç ve yazıyı değiştir. Yeni davet gerekir. Yalnızca **Yeni bağlantı oluştur** seçersen kapsam korunur. Yazı listede yoksa önce **Hesapları yenile** düğmesini kullan. Aynı adresi başka yazıya vermeden önce bağlı erişimleri kapat. Bu kısıtlama kişisel panel hesapları içindir. Süreli içerik anahtarı tüm yazıları kapsar.

### Kartın genişliği ve yüksekliği

**Bölümler → Katmanları aç → Öğe biçimi** içinde bir veya daha fazla öğeye ortak, tablet ya da telefon ayarı ver. **En fazla genişlik** kartın bulunduğu alanın yüzde 40–100'ünü kullanır. **Kart konumu** kartı bu alanda başa, ortaya veya sona yerleştirir. **Hizalama** ise kartın içindeki metinleri hizalar.

**En az yükseklik** 0–1200 piksel arasında ayarlanır. Metin uzadığında kart büyüyebilir. Örneğin masaüstünde 280, telefonda 0 seçerek kısa metinlerin altındaki boşluğu azaltabilirsin. **Başlık satır aralığı** yüzde 100–200 arasında başlık boyutuna göre hesaplanır.

### Biçimi kaydetmeden deneme

**Öğe biçimi** içindeki geçerli değişiklikler seçili kartlarda hemen görünür. Geçersiz bir ölçü girersen tuval son geçerli biçimde kalır. **Vazgeç** ile kayıtlı biçime dön veya **Uygula** ile değişiklikleri tek işlemde kaydet. Öğe, sekme ya da biçim aralığını değiştirmeden önce korumak istediğin değişiklikleri uygula. Önizlemedeki geçici değerler dışa aktarılmaz.

### Kart kenarları ve klavye odağı

**Öğe biçimi** bölümünden **Kenar çizgisi** seç. Çift çizginin iki parçasını da görmek için kenar kalınlığını en az 3 piksel yap. Tablet veya telefonda yalnızca kalınlığı değiştirirsen ortak çizgi biçimi korunur. Sıfır piksel kenarı gizler.

**Klavye odağı** karttaki bağlantı, düğme ve diğer etkileşimli öğelere Tab tuşuyla gelindiğinde görünür. Düz ve kesikli halkalar metin rengini izler. Açık ve koyu zeminler bir aradaysa **İki renkli** seçeneğini dene. Bir karttaki tüm kontrolleri indirilen HTML üzerinde Tab ile dolaşarak kontrol et.

[Tablette iki renkli odak halkası](docs/kart-odagi.png)

### Bir biçimi birden fazla karta bağlama

**Öğe biçimi → Kayıtlı biçimler** bölümünde istediğin biçimi seç. **Bağlı uygula** seçili kartları bu biçime bağlar. **Biçimi uygula** aynı görünümü bağımsız olarak kopyalar. Her iki işlemde de kartların kendi metinleri ve görselleri korunur.

Bir örnek kartın görünümünü düzenleyip **Uygula** düğmesine bas. O kartı tek başına seç, kayıtlı biçimi seç ve **Biçimi güncelle** düğmesine bas. Onay kutusunda etkilenecek kart sayısını kontrol et. Projenin diğer sayfalarındaki bağlı kartlar da güncellenir. **Geri al** tümünü tek adımda eski durumuna döndürür.

**Bağı ayır** görünümü korur. Bağlı kartın biçimini ya da ekran sınırlarını elle değiştirmek de bağlantıyı ayırır. Biçimi silersen kartlar son görünümlerini korur. Bağlantılar yalnızca aynı proje içinde çalışır.

[Kayıtlı biçimler paneli](docs/bagli-bicimler.png)

### Kart fotoğrafını telefon için küçültme

**Bölümler** menüsünde bir kartın bulunduğu bölümü aç. Fotoğraf ekledikten sonra **Kart için mobil kopya oluştur** düğmesini kullan. Uzun kenarı 960 pikseli geçen görsellerden daha küçük bir dosya üretilebilirse kopya kaydedilir. Karttaki açıklama ve odak iki boyutta da kullanılır. Telefon sınırı kartın ekran ayarından, yoksa sitenin ayarından gelir. Varsayılan sınır 680 pikseldir.

**Mobil kopyayı kaldır** ile yalnızca ek boyutu silersin. Ana fotoğrafı değiştirmek veya kırpmak önceki mobil kopyayı kaldırır. Yeni fotoğraf için kopyayı tekrar oluşturabilirsin. Tek HTML iki boyutu da içerir. Ayrı görsel dosyalarının ekran genişliğine göre yüklenmesi için ZIP çıktısını kullan.

### Müşteri hesabıyla alışverişe devam etme

Hesaplar açık olan mağazada giriş yaptıktan sonra ürün ekle veya miktarını değiştir. **Sepet hesabına kaydedildi** mesajını bekle. Başka bir cihazda aynı hesaba girip mağazayı açtığında sepetin yüklenir. Misafir sepeti ayrı kalır. Çıkış yaptıktan sonra aynı sekmede misafir sepetine dönebilirsin.

İki cihazda aynı anda işlem yaparsan eski değişiklik reddedilir ve güncel sepet gösterilir. Ürünleri kontrol edip işlemi yeniden yap. Bağlantı kesilirse **Sepeti yeniden yükle** ile sunucudaki son kayda dön. Sipariş gönderilene kadar stok ayrılmaz. Fiyatı veya adı değişen ürünlerin yeniden eklenmesi gerekebilir.

[İki cihazdan değişiklik yapıldığında sepet](docs/hesap-sepeti.png)

### Aynı kartta renk ve beden seçimi

Mağaza bölümünde ürüne bir SKU verip **Varyant kopyası ekle** düğmesini kullan. Kopya taslak olarak başlar. Her seçeneğe farklı SKU ver. Rengini, bedenini, fotoğrafını, fiyatını ve ilk stok adedini düzenleyip **Yayında** durumuna getir.

Aynı bölümde aynı **Varyant grubu** adına sahip en az iki yayımlanmış ürün tek kartta görünür. Mevcut ürünlere aynı grup adını elle yazabilirsin. Bir ürünü ayırmak için grup adını temizle. JavaScript kapalıysa seçenekler ayrı kartlarda görünür. Stok takibi sunuculu mağazada SKU başına yapılır.

[Telefonda ürün seçimi](docs/urun-varyanti.png)

### Sunuculu mağazada indirim kodları

Site sahibi veya yönetici hesabıyla **İndirim kodları** bölümünü aç. Örneğin BAHAR15 ve 15 girip **Kod oluştur** düğmesine bas. 3–24 karakterlik kodda Latin harfleri, rakam, kısa çizgi veya alt çizgi kullan. Oran 1 ile 99 arasında bir tam sayı olmalı. Etkin ve planlanan kodlar birlikte en fazla 100 olabilir.

Başlangıç ve bitiş için Türkiye saatini kullan. Başlangıç dakikası dahildir. Bitiş dakikasına gelindiğinde kod kapanır. Tarihleri boş bırakırsan kod hemen başlar ve elle kapatana kadar geçerlidir. Alt sınır, kargo ve indirim öncesi ürün toplamına uygulanır. Örneğin 250,50 TL alt sınırında 250,50 TL tutan ürünler indirime uygundur. Sipariş gönderilirken kod tekrar kontrol edilir. Paneli yenileyerek güncel durumu görebilirsin.

[Planlanmış kampanya](docs/kampanya.png)

Kod geçerli olduğu sürece birden fazla siparişte kullanılabilir. **Kodu kapat** kalıcıdır. Eski siparişin tutarı korunur. Farklı bir oran için yeni kod oluştur.

Müşteri sepette tek kod uygulayabilir. Tüm ürünlerin geçerli TL fiyatı olmalı. İndirim her birim için en yakın kuruşa yuvarlanır. Birim fiyat 1 kuruşun altına düşmez. İndirim toplamı sıfırsa kod uygulanmaz. Ürün veya miktar değişirse kodu yeniden uygula. Kodsuz devam etmek için alanı temizle.

[Mobil sepet ve indirim](docs/indirim-kodu.png)

### Kargo ücreti ve ücretsiz kargo eşiği

Sunuculu mağazada site sahibi veya yönetici **Kargo ücreti** bölümünden sipariş başına sabit tutar belirleyebilir. Tüm ürünlerin geçerli TL fiyatı olmalı. Tutarları 49,90 veya 49.90 biçiminde gir. Eşiği 0 bırakırsan ücret her siparişte uygulanır. İki değeri de 0 yaparak özelliği kapatabilirsin.

Eşik, indirimden sonraki ürün toplamına uygulanır. Örneğin 1.300 TL eşikte tam 1.300 TL tutan sepette kargo ücretsizdir. %15 indirimle ürünler 1.105 TL olur. 49,90 TL sabit kargo eklenince toplam 1.154,90 TL olur. Sepet ücretsiz kargoya kalan 195 TL'yi gösterir.

Ücret değişirse müşteri güncel toplamı kontrol edip varsa kodunu tekrar uygulamalıdır. Eski siparişin bedeli değişmez. Bu ayar taşıyıcıdan fiyat almaz ve gönderi oluşturmaz.

[Mobil kargo hesabı](docs/kargo.png)

### Fiyata dahil KDV dökümü

Bu seçenek fiyatları KDV dahil belirleyen sunuculu mağazalar içindir. Site sahibi veya yönetici **KDV dökümü** bölümünde ürün ve kargo için ayrı oranlar girebilir. İkisi de 0 ile 100 arasında tam sayı olmalı. 0 geçerli bir orandır. Dökümü kapatmak için iki alanı da temizle ve kaydet.

**Ürüne özel KDV oranları** bölümünde ürünün adını veya kalıcı kodunu ara. Genel orandan farklı bir değer gir ve KDV ayarını kaydet. 0, sıfır oranını uygular. Boş alan genel oranı kullanır. En fazla 100 ürün için istisna tanımlanabilir. KDV dökümünü kapatırken özel oranları kaldırmak için onay istenir.

Sepette ürünlerin indirimli toplamı ile kargo ücretinin içindeki vergi ayrı ayrı gösterilir. Ödenecek toplam değişmez. Geçmiş siparişlerde sipariş anındaki oranlar korunur. İşletmene uygun oranları kendin belirle. Bu döküm fatura düzenlemez ve beyanname oluşturmaz.

[Mobil KDV dökümü](docs/kdv.png)


### AVIF kopyası oluşturma

[AVIF sürümünü indir](https://github.com/rraeyz/FormaStudio/raw/main/indir/FormaStudio-AVIF.zip). ZIP dosyasını açıp FormaStudio-AVIF.html dosyasını güncel bir tarayıcıda çalıştır. Dönüşüm için internet veya sunucu gerekmez. Farklı dosyalar ayrı depolama alanı kullanabileceğinden geçiş öncesinde tüm projeleri JSON olarak yedekle.

**Projeler → Medya** altında bir görsel yükle. **AVIF kopyası oluştur** ile seçilen kütüphane görselinin ayrı bir kopyasını hazırla. Görsel açıklaması ve klasörü korunur. Boyut karşılaştırmasını incele. Her dosya küçülmeyebilir. Dönüştürme sırasında kütüphaneyi açık bırak.

Kapak veya kart görselini seçerken yeni .avif dosyasını kullan. Standart güncel editör de bu kopyayı içeren yedekleri açabilir. AVIF görselleri eski editör sürümleri veya AVIF desteği olmayan ziyaretçi tarayıcıları için uygun değildir.

### Kart zemini, dış boşluk ve katman sırası

Bölümler içinde **Katmanları aç** düğmesini kullan. Bir veya daha çok kart seçip **Öğe biçimi** bölümünü aç. **Zemin türü** alanında doğrusal degrade seçersen zemin ve bitiş renklerini belirle. Varsayılan açı 135 derecedir. Telefonda düz renk seçerek degradeyi yalnızca o aralıkta kaldırabilirsin. Kontrast uyarısı iki uç rengi ölçer. Ara tonları ve saydamlığı ayrıca incele.

Üst ve alt dış boşluğu ayrı ayarla. Katman sırası aynı yığılma bağlamında üst üste gelen kartların önde görünmesini sağlar. Etkileşim süresi yükselme geçişini milisaniye olarak belirler. Hareket azaltma tercihinde yükselme devre dışıdır. Önizlemeden sonra **Uygula** ile kaydet.

### Sekmeler ve zaman çizelgesi

Bölümler → Bileşen kütüphanesi → İçerik yolundan önizle ve ekle. Sekmelerde her kartın başlığı bir düğmeye dönüşür. Sağ ve sol oklarla sekme değiştir. Home ilk, End son sekmeyi açar. Tab tuşu açık içeriğe geçer. Betikler kapalıysa bütün metinler sırayla görünür. Tek görünür kartta düğme oluşmaz. Zaman çizelgesinde tarih veya aşamayı etikete yaz ve kartları istediğin sıraya getir.

### Katman işlemleri

Bölümler → Katmanları aç yolunu izle. Tuvalde karta veya listede adına sağ tıkla. Klavyede katmanın seçim kutusuna gelip Shift+F10 kullan. Dokunmatik ekranda kartları seçip İşlemler düğmesine dokun. Ok tuşlarıyla gez, Enter ile uygula, Esc ile kapat.

Çoğalt seçili kartları aynı bölümün sonuna ekler. Ürün kopyaları stok ve ürün kodu olmadan taslağa alınır. Başka bir bölüme kopyalamak için Kopyala komutunu seç ve uyumlu hedefte bir karta sağ tıklayıp Bu bölüme yapıştır komutunu kullan. Boş bir bölüm için yan paneldeki Hedef bölüm listesini kullan.

### Taslak yazarı

Ekip üyelerinde bir kişiyi Taslak yazarı olarak davet et. Yazar, Metinleri düzenle ekranında değişiklikleri karşılaştırabilir, kendi taslağını saklayabilir veya kaldırabilir. Diğer üyeler kişisel taslağı göremez. Ortak sürüme aktarma yetkisi vermek istersen aynı üyeyi İçerik yöneticisi yap. Üye ekip alanına dönüp metinleri yeniden açtığında taslağı korunur. Güncel sürüm değiştiyse eski taslak otomatik uygulanmaz. Ekip sürümü oluşturmak internette yayın yapmaz.

### Bir üyeye proje atama

Ekip alanı → Üyeleri yönet → Proje erişimi listesinden tek proje seç veya **Birden fazla proje** seçeneğiyle 2–32 proje işaretleyip davet oluştur. Üyelik rolü seçilen projelerin varsayılanıdır. Özel yetki için üyeyi açıp **Proje rolleri** bölümünde projeyi bul. Okuyucu, Tasarımcı, Editör, Taslak yazarı veya İçerik yöneticisi seç ve **Rolü kaydet** düğmesine bas. Üyelik rolünü değiştirirsen tüm özel roller sıfırlanır. Proje listesini değiştirirsen listede kalanların rolleri korunur. Aynı adlı projeleri ayırmak için adın yanında kimliğin ilk sekiz karakteri gösterilir. Mevcut bir üyenin kartından da seçim yapıp Erişimi güncelle düğmesine basabilirsin. Tüm projeler seçimi sonradan oluşturulan projeleri de kapsar.

Sınırlı editör önce atanmış bir projeyi açıp yeni sürüm kaydedebilir. Başka proje oluşturamaz. Okuyucu ve editör atanmış projenin geçmişini ve özel notlarını görebilir. Yalnızca metin düzenlemek için İçerik yöneticisi veya Taslak yazarı seç. Müşteriye sabit bir sürüm göndermek için Müşteri rolünü kullan. Erişim değişikliği daha önce cihaza alınmış kopyaları silmez.

### Tuvali ölçme ve kaydırma

Bölümler → Katmanları aç → Cetveller ile sayfadaki konumları CSS pikseli cinsinden gör. X alanına soldan uzaklığı, Y alanına üstten uzaklığı yaz. Turkuaz çizgiler sayfaya göre sabit kalır. **+ X** veya **+ Y** ile her eksende 16 adede kadar çizgi ekleyebilirsin. Yanındaki × düğmesi tek çizgiyi siler. **Kılavuzları temizle** tüm çizgileri kaldırır. Cetvelleri kapatıp açtığında konumlar korunur.

![Telefon görünümünde dört kılavuz](docs/coklu-kilavuz.png)

El aracı açıkken önizlemeyi sürükle veya araç düğmesi odaktayken ok tuşlarını kullan. Esc ile kart seçimine dön. Cetvel ve kılavuzlar katman görünümünden ayrılınca sıfırlanır. Yayın çıktısına girmez.

### Kart döndürme

Katmanlarda bir veya daha fazla kart seç. Öğe biçimi → Biçim aralığı altında Ortak, Tablet veya Telefon seçip Döndürme açısı alanına −180 ile 180 arasında bir tam sayı yaz. Uygula ile kaydet. Küçük ekranda düz görünmesi için Telefon aralığına 0 yaz. Alanı silmek ortak ayarı devralır.

Serbest ızgarada tek kart seçiliyken 680 pikselden geniş önizlemelerde üst ortadaki tutamacı sürükleyebilirsin. Shift açıyı 15 derecelik adımlara yuvarlar. Esc sürüklemeyi iptal eder. Açı, tuvalin o anki genişliğine karşılık gelen aralığa uygulanır. Kartın ızgaradaki yeri değişmediğinden çevresindeki boşluğu kontrol et. Elle biçim değişikliği kartın kayıtlı biçimle bağlantısını kaldırır.

### Tasarım favorileri

Tasarım menüsünden Kodla 3 tasarım üret veya 5 alternatifi karşılaştır seçeneğini aç. Beğendiğin kartın altındaki Favorilere ekle düğmesini kullan. Görünümün başka bir projedeki halini görmek için o projeyi açıp Tasarım → Tasarım favorileri yolunu izle. Kartı seçtiğinde görünüm tüm sayfalara uygulanır. Geri al ile önceki tasarıma dönebilirsin.

En fazla 12 görünüm saklanır. Mevcut metinler, yüklenen görseller, kilitli tercihler ve serbest yerleşimler korunur. Varsayılan çizim değişebilir. Favoriler yerel editörde cihaz tercihidir. Geçici oturumda ve ekip sunucusunda sekme kapanınca kaybolur. Proje yedeği ve site çıktısı favorileri içermez.

### Seçili ürünlere kampanya

Sunuculu mağazada yönetim panelinden İndirim kodları bölümünü aç. Yalnızca seçili ürünler kutusunu işaretle. Ürün adı veya koduyla ara ve 1–100 ürün seç. Arama değişince önceden işaretlediğin ürünler seçili kalır. Seçenekler yalnızca kalıcı ürün kodu ve geçerli TL fiyatı olan ürünleri içerir. Varyantların her biri ayrı seçilebilir. Yeni bir ürüne daha önce kullanılmış bir kod atama.

Alt sınır yalnızca kampanyadaki ürünlerin indirim öncesi toplamına uygulanır. Örneğin uygun ürünler 650 TL, diğer ürünler 100 TL ise yüzde 10 indirim 65 TL olur. Kargo öncesi toplam 685 TL'dir. Alt sınır 700 TL ise aynı sepet kampanyaya girmez. Kutu işaretlenmezse önceki tüm sepet davranışı sürer. Eski indirim kodlarının kapsamı değişmez.

### İl bazında kargo

Sunuculu mağazada Kargo ücreti bölümünde genel tarifenin altındaki ücret ve ücretsiz kargo eşiğini belirle. İl seç listesinden bir il seçip İl ekle düğmesine bas. O il için geçerli olacak tutarları gir ve Kargoyu kaydet. Ücretsiz teslimat için iki tutarı da sıfır yap. Eşik sıfır ve ücret pozitifse ücret her siparişte alınır. Kaldır ile sildiğin tarifeler kaydedildiğinde o il yeniden genel tarifeye döner.

En az bir il tarifesi varsa müşterinin Türkiye’deki teslimat ilini seçmesi gerekir. Eşik, indirimli ürün toplamına uygulanır. İl değişirse kupon yeniden uygulanır. Teslimat ili müşterinin beyanıdır. Göndermeden önce siparişteki il ve adresin uyumunu kontrol et.

### Birlikte keşfet

Bölümler üzerinden mağazayı aç. Önerilecek her ürüne benzersiz kalıcı ürün kodu ver. Kaynak kartta **İlgili ürünler** altında aynı bölümden en çok dört ürün işaretle. Varyantlar ayrı seçilir. Kartların sırasını değiştirebilirsin. Kodu değişen veya gizlenen hedef yayımlanmaz. Eski seçimi kaldırıp yeni kodu seç. Ziyaretçi **Birlikte keşfet** bağlantısına gittiğinde hedefi engelleyen filtreler varsa filtreler temizlenir.

![Mağaza kartında ilgili ürün](docs/ilgili-urunler.png)

### Hesabımda sipariş bildirimleri

Müşteri hesabıyla verilen siparişlerin son 20 durum değişikliği **Hesabım → Sipariş bildirimleri** bölümünde görünür. Sayfayı yenileyerek yeni kayıtları al. **Tümünü okundu işaretle** yeni sayacını sıfırlar. Bildirimleri kapattığında sipariş geçmişin korunur. Tekrar açtığında önceki hareketler okunmuş görünür. Bu tercih yalnızca hesap içindeki listeyi etkiler. E-posta, SMS veya tarayıcı bildirimi gönderilmez.

![İki durum değişikliği bulunan deneme hesabı](docs/siparis-bildirimleri.png)

### Ürün yorumları

Sunuculu mağazada müşteri hesaplarını aç ve ürünlere kalıcı, benzersiz kod ver. Müşteri **Hesabım** içindeki tamamlanmış siparişinden her ürün için bir kez 1–5 puan ve en çok 500 karakterlik yorum gönderebilir. Misafir siparişinde bu özellik yoktur.

Site sahibi veya yönetici olarak panelde **Yorum bekleyen siparişler** seçeneğini aç. Yorumda kişisel bilgi bulunmadığını kontrol et. **Yorumu yayımla** ile onayla veya **Yorumu gizle** ile yayını engelle. Kararı değiştirmek için tüm siparişler içinden ilgili kaydı bul. Ziyaretçiler ürün kartında **Ürün yorumları** bölümünü açtığında en son gönderilen 20 onaylı yorum yüklenir. Ürün kodlarını başka ürünlerde yeniden kullanma.

![Vitrinde onaylı ürün yorumu](docs/urun-yorumu.png)

![Üç projeden ikisine erişim verilen örnek üyelik](docs/coklu-proje.png)

![İki farklı projede farklı yetkiler](docs/proje-rolleri.png)

### Sunucuda yer kalmazsa

SQLite kapasitesi dolduğunda ekip kaydı, sipariş veya panel işlemi HTTP 507 ile uyarı verebilir. Ekip projesini yerel yedek olarak indir. Sunucuda yer açtıktan sonra son kayıtlı sürümü, mağazada sipariş listesini kontrol et. Başarısız işlemi yeniden dene. Veritabanı veya günlük dosyalarını elle silme.

### Tasarımcıyla çalışma

**Ekip → Üyeleri yönet** bölümünde Tasarımcı rolü ver. Üye, **Görünümü düzenle** ile ekip projesinin güncel sayfalarını önizleyebilir. Vurgu rengi, başlık yazı tipi, düzen, kompozisyon, menü, alt bilgi ve varsayılan çizimi değiştirebilir. Kapak kilidi düzen ve kompozisyonu birlikte korur. **Görünümü kaydet** seçilen değişiklikleri bütün sayfalara uygular ve yeni bir ekip sürümü oluşturur. Ekranı kaydetmeden kapatırsan değişiklikler kaybolur. Başka biri yeni bir sürüm oluşturduysa önizlemeyi yeniden aç.

![Tasarımcı ekranında canlı önizleme](docs/tasarimci.png)

### Bölüm biçimi

**Bölümler** içinde bir içerik bölümünü seç. **Bölüm biçimi** ile bölümün başlığını, zeminini, kenarlığını, gölgesini, konumunu, kartlar arasındaki boşluğu ve diğer ölçülerini düzenleyebilirsin. İki zemin rengi seçip zemin türünü doğrusal degrade yap. Değişiklikler doğrudan önizlemeye uygulanır.

Ortak ayarlar bütün genişlikleri kapsar. **Tablet** ve **Telefon** alanlarını boş bırakırsan ortak ayar kullanılır. **Bölüm aralığını sıfırla** yalnızca seçili genişliğin biçimini temizler. Geri al ve yinele kullanılabilir. Bağlı koleksiyonda bölümün görünümünü bağımsız değiştirebilirsin. Kapak ve iletişim bölümleri kendi ayarlarını kullanır.

![Bölüm biçimlendirme ekranı](docs/bolum-bicimi.png)

### Bölüm görünümünü yeniden kullanma

Bölümler sekmesinde bir içerik bölümünü aç. **Bölüm varyantları** düğmesiyle mevcut görünüme ad ver ve kaydet. Projede aynı türdeki başka bir bölümde bu adı seçerek yeni içeriğin nasıl görüneceğini inceleyebilirsin. **Varyantı uygula** yerleşimi ve tüm ekran aralıklarının biçimini birlikte değiştirir. İçerik ve kartlar korunur. Yerleşim kilitliyse önce kilidi aç.

Bir varyantı güncellemek veya silmek önceki uygulamaları değiştirmez. Proje başına 50 görünüm saklanabilir. Aynı bölüm türünde benzersiz, en fazla 60 karakterlik adlar kullan. Serbest yerleşim bu işlemi desteklemez. Varyantları başka cihaza taşımak için proje JSON yedeğini kullan.

![Varyant seçimi ve bölüm önizlemesi](docs/bolum-varyantlari.png)

### Kapak ve iletişim görünümü

Bölümler sekmesinden **Kapak** veya **İletişim** bölümüne geç. **Bölüm biçimi** altında ortak ayarları belirle, ardından telefon ya da tablet için yalnız değiştirmek istediğin alanları doldur. Öğeler arası boşluk, esnek veya ızgaralı yerleşimde komşu öğeler arasındaki mesafeyi ayarlar. İletişim bilgileri site genelinde ortaktır. Bölüm biçimi sayfaya özeldir.

![Kapak varyantı önizlemesi](docs/kapak-varyanti.png)

### Kapak düğmesi

**Bölümler → Kapak → Kapak düğmesi biçimi** altında yazı, zemin, degrade, kenar ve gölge ayarlarını yapabilirsin. Klavye odağında düz, kesikli veya çift renkli gösterge seçebilirsin. Üzerine gelince yükselme efekti, ziyaretçi hareket azaltmayı seçtiğinde devre dışı kalır. Telefon ve tablet ayarları ayrı saklanır. Kapak varyantını kaydettiğinde düğmenin biçimi de kaydedilir.

![Özelleştirilmiş kapak düğmesi](docs/kapak-dugmesi.png)

### Kapak ve iletişim öğeleri

**Bölümler → Kapak** altında üst yazıyı, görseli, açıklamayı ve düğmeyi ayrı ayrı düzenleyebilirsin. Görsel için parlaklık, gri ton, opaklık, kenar, köşe ve gölge ayarları bulunur. Açıklamanın satır aralığı veya genişliği başlıktan bağımsızdır.

**Bölümler → İletişim** altında adres metni ve bağlantılar için ayrı bölümler var. E-posta, telefon ve randevu bağlantıları aynı yazı ve klavye odağı tercihlerini kullanır.

Önce **Ortak** değerleri belirle. Ardından telefon veya tablet aralığında yalnız farklı olmasını istediğin alanları doldur. Bir aralığı sıfırladığında diğer aralıklar korunur. **Bölüm varyantları** ile bu ayarları başka bir kapak veya iletişim bölümüne taşıyabilirsin.

![Kapak açıklamasının düzenlenmesi](docs/kapak-aciklama.png)

### Sunuculu sitede sayfa ve menü yönetimi

Site sahibi veya yönetici olarak **panel.html → Sayfalar ve menü** bölümünü aç. Sayfayı seç, kapak metinlerini ve arama sonuçlarıyla sosyal paylaşımlarda kullanılacak bilgileri düzenle. **Değişiklikleri yayımla** seçili sayfayı hemen günceller. **Yayındaki sayfayı aç** bağlantısından kontrol edebilirsin.

Çok sayfalı sitede menü adını ve sırasını ayarlayabilirsin. Küçük sıra numaraları önce gelir. **Menüde göster** işaretini kaldırırsan sayfa doğrudan adresiyle açılmaya devam eder. Bu ayar erişimi kısıtlamaz. Tek sayfalı sitelerde bölüm bağlantıları korunur.

Aynı adresi kullanarak paketi yenilediğinde panel değişiklikleri korunur. Bu nedenle farklı bir sayfa için eski adresi kullanmadan önce ayarlarını kontrol et. **Paket ayarlarına dön** seçili sayfanın panel değişikliklerini kaldırır. Başka bir yönetici aynı sayfayı değiştirmişse kendi metnini kopyalayıp **Güncel ayarları yükle** ile yeni sürümü incele.

![Sayfalar ve menü](docs/sayfa-ayarlari.png)

Paket içinde görsel varsa **Kapak görselleri** bölümünden ana kapağı ve isteğe bağlı telefon kapağını önizleyebilirsin. Telefon kapağı 680 piksel ve altında kullanılır. İki görselin anlamını anlatan ortak bir alternatif metin gir. Sitenin adresi tanımlıysa ana kapak sosyal paylaşımlara da yansır. Yeni paket eski seçimi içermiyorsa paket varsayılanı gösterilir.

### Site panelinde medya kütüphanesi

Site sahibi veya yönetici olarak **Medya kütüphanesi** bölümüne gir. Görsele bir ad ver, dosyayı seç ve **Görseli yükle** düğmesine bas. Yükleme tamamlandığında görsel bağlantısını bilen herkes görüntüleyebilir. Özel belge yükleme. Dosyayı kapakta kullanmak için **Sayfalar ve menü → Kapak görselleri** alanından adıyla seçip alternatif metni gir ve değişiklikleri yayımla.

Tarayıcı en fazla 12 MiB boyutundaki JPEG, PNG, WebP ve destekliyorsa AVIF dosyalarını okur. Görsel en fazla 1600 piksel kenar ve 1,6 milyon piksele ölçeklenir. Sunucu pikselleri PNG olarak saklar. Fotoğraflar kaynak dosyadan daha büyük olabilir. Hareketli görseller tek kareye dönüşür.

Yüklemeler adla aranabilir. Aynı piksel verisi iki kez saklanmaz. En fazla 100 yükleme ve 100 MiB toplam görsel verisi tutulur. Bir görseli silmeden önce onu kullanan sayfaların kapağını değiştir. Silme kalıcıdır. Paket dosyaları bu listeden silinmez. Yüklemeler sunucunun site veritabanı yedeğine dahildir.

![Panelde medya kütüphanesi](docs/site-medya.png)

### Mağaza panelinde ürün metinleri

Sipariş özelliği açık ve kalıcı ürün kodu olan bir mağazada site sahibi veya yönetici olarak **Ürün bilgileri ve fiyatlar** bölümüne gir. Ad ya da ürün koduyla ara, ürünü seç, açıklama, teknik özellikler, kullanım ve bakım veya hazırlık ve teslimat alanlarını düzenle. Her alanda en fazla 1000 karakter kullanabilirsin. **Ürün bilgilerini yayımla** değişikliği mağazada görünür kılar.

Her varyant kendi ürün kodunu kullanır. Aynı kodla yeni bir paket yüklediğinde panelde değiştirdiğin alanlar korunur. **Ürünün paket değerlerine dön** seçili ürünün güncel paket değerlerini yeniden yayımlar. Sıfırlama fiyatı ve görselleri de kapsar. Stok ayrı yönetilir.

![Ürün metni düzenleme](docs/urun-metinleri.png)

### Mağaza fiyatını değiştirme

**Ürün bilgileri ve fiyatlar** bölümündeki **Satış fiyatı (TL)**, kalıcı ürün kodu ve sayısal TL fiyatı olan ürünlerde görünür. Örneğin 735,25 yaz, ürün bilgilerini yayımla ve fiyat değişikliğini onayla. Her ürün seçeneğinin fiyatını ayrı düzenleyebilirsin.

Sepetteki ürünün fiyatı sonradan değişirse eski fiyatla gönderilen sipariş reddedilir. Alıcı güncel tutarı kontrol edip siparişi tekrar gönderebilir. Varsa indirim kodu yeniden uygulanır. Önceden verilen siparişler kendi kayıtlı tutarlarını korur.

**Ürün bilgileri ve fiyatlar → Ürün görselleri** bölümünde paket ve kütüphane görsellerini seçebilirsin. Telefon için isteğe bağlı ikinci bir görsel ve her iki boyutta kullanılacak açıklamayı gir. **Paket görünümü** seçimi ürünün paket görseline veya çizimine döner. Ürün fiyatını ve metinlerini korumak için yalnız görseli değiştirmek istediğinde bu seçeneği kullan.

### Kurulumda SQLite yedeğini seçme

Aynı sitenin sunuculu paketini boş bir klasöre aç. Node.js 24 ile `node kur.mjs` çalıştırıp verilen yerel bağlantıyı aç. **Yedek dosyası seç** düğmesinden kendi sitene ait güvendiğin SQLite yedeğini seç. Dosya yanlışsa **Seçimi kaldır** düğmesini kullan. 256 MiB üzerindeki yedekler için KURULUM.md dosyasındaki klasör yöntemini kullan.

Seçtiğin dosya yalnız bu bilgisayarda işlenir. Kurulum eski oturumları ve görevli anahtarlarını geri açmaz. Yeni erişim bilgilerini sakla, siteyi başlat ve kayıtlarını kontrol et. Projeler menüsündeki JSON yedeği Studio içindir.

![Yerel kurulumda yedek seçimi](docs/yedek-sec.png)

### Panelden yerel site yedeği alma

`node baslat.mjs` ile açtığın sitede site sahibi olarak **Yerel site yedeği → Yedek oluştur** düğmesine bas. Doğrulama tamamlanınca panelde dosya adını ve boyutunu görürsün. Veritabanı aynı bilgisayardaki `yerel-veri/yedekler` klasörüne ayrı bir SQLite dosyası olarak yazılır. Önceki yedekler otomatik silinmez. Boş alanı takip et.

Bu yedek site veritabanını içerir. Site paketini, yapılandırmanı ve ayrı yönetici hesap veritabanını ayrıca güvenli yerde sakla. Kopyada kişisel veriler bulunabilir. Yeni bir yerel kurulumda **Yedek dosyası seç** ile bu SQLite dosyasını açabilirsin.

![Panelde yerel yedek sonucu](docs/panel-yedek.png)

## Sunuculu siteye içerik sayfası ekleme

Site sahibi veya yönetici olarak sayfa ayarlarını açın. Yeni sayfa formuna menü adını ve adresin kısa kısmını yazın. Örneğin `ziyaret` ile `sayfa.ziyaret.html` oluşturulur. Adres daha sonra değiştirilemez. Panelde taslaklar dahil en fazla 100 ek sayfa saklanır.

Başlığı, kapak metnini, görseli ve sekme başlığını düzenleyin. İçeriğe en fazla 4000 karakter düz metin yazın. Paragrafları boş satırla ayırın. **Taslağı kaydet** ile devam edebilir veya sayfayı yayımlayabilirsiniz. Menüden gizlenen yayımlanmış sayfaya bağlantıyla erişilebilir. **Yayından kaldır** işlemi metni taslakta saklar ve herkese açık adresi kapatır.

[Bilgisayarda örnek](docs/yeni-sayfa-1280.png) · [Telefonda örnek](docs/yeni-sayfa-390.png)

## Site panelinden ürün ekleme

Siparişe açık mağazada en az bir ürüne Studio üzerinden kalıcı kod verin. Sunuculu pakette site sahibi veya yönetici olarak **Ürün bilgileri ve fiyatlar → Yeni ürün ekle** bölümünü açın. Ürün adını, benzersiz kodu, TL fiyatını, başlangıç stokunu ve açıklamayı girip yayını onaylayın. **Vitrin ve önceki ürün** listesinden sayfayı, bölümü ve örnek kartı seçin. Yeni kart bu kartın ardından görünür. Aynı konuma eklenen ürünler oluşturma sırasına göre dizilir. **Sıfır stoklu kart da görünür**, ancak satın alınamaz.

Yeni ürün otomatik seçilir. Görselleri ve teknik özellikleri düzenleyip yayımlayın. Stok değişiklikleri stok bölümünden yapılır. İlk değerlere dönmek stok hareketlerini geri almaz. Ürün adı ve kodu sabittir. Panelden en fazla 500 ürün eklenebilir. Yeni paket hazırlarken paneldeki kodları başka ürünlere vermeyin. Sunucudaki ürünler için site veritabanını yedekleyin.

[Ürün ekleme formu](docs/yeni-urun.png) · [Örnek vitrin](docs/yeni-urun-vitrin.png)

### Ürünü arşivleme

**Ürün bilgileri ve fiyatlar** bölümünde panelden oluşturduğunuz ürünü seçin. **Ürünü arşivle** işlemi kartı vitrinden kaldırır. Açık sepetten satış yapılamaz. Stok ve önceki siparişler korunur. Bir sipariş iptal edilirse stok arşivde de güncellenir. Ürünü tekrar göstermek için listede **Arşiv** etiketiyle bulun ve **Ürünü yeniden yayımla** düğmesini kullanın. Studio paketindeki kartlar Studio üzerinden yönetilir.

## Ayrıntı penceresi ve yan çekmece

**Bölümler → Bileşen kütüphanesi → İçerik** bölümünde **Ayrıntı penceresi** veya **Yan çekmece** seç. Her kartın üst bilgisini, başlığını ve metnini değiştir. İstersen fotoğraf ve bağlantı ekle. Pencere ekranın ortasında açılır. Çekmece sağ kenarda yer alır ve dar ekranda genişliğin tamamını kullanır.

Yayımlanan sitede **Ayrıntıları aç** düğmesiyle içeriği görüntüleyebilirsin. Esc veya **Kapat** odağı ilgili karta geri taşır. JavaScript kapalıysa metin doğrudan kartta görünür.

[Bilgisayarda pencere](docs/modal.png) · [Telefonda çekmece](docs/drawer.png)

## Bülten kayıt ve ayrılma talepleri

**Bölümler → Bileşen kütüphanesi → İçerik → Bülten formu** ile gönderim sıklığı, bülten adı ve açıklama ekleyebilirsin. Site ayarlarında iletişim adresini ve gizlilik bağlantısını kontrol et.

- Tek HTML, statik ZIP ve kaynak paketinde ziyaretçi bir e-posta taslağı oluşturur. Talebin ulaşması için e-posta uygulamasında gönderimi tamamlaması gerekir.
- Sunuculu ZIP içinde **İletişim formu** açıksa talep işletme panelindeki mesajlara düşer. Ziyaretçi takip kodu alır. İletişim formu kapalıysa e-posta taslağı kullanılır.
- Kayıt talebi açık onay gerektirir. Ayrılma için onay istenmez. Bu bölüm talepleri toplar. Adres sahipliğini doğrulama, gönderim listesini güncelleme ve toplu e-posta dağıtımı işletmeye aittir.

[Bilgisayarda bülten formu](docs/bulten-1280.png) · [Telefon görünümü](docs/bulten-390.png)

## P4 · Sunuculu koleksiyon kayıtları

Studio’da kartlara görünür alan ekleyip sunuculu ZIP oluşturun. Yönetim panelinde Koleksiyon kayıtları bölümünden kartı seçin. Alanları yayımla ile değişiklikleri ziyaretçilere açın. Güncel değerleri yükle kaydedilmemiş düzenlemeyi bırakır. Paket değerlerine dön seçili kaydın alanlarını ilk değerlerine çevirir. Statik dosyalar ve Studio projesi değişmez.

## P4 · Panelden alan yönetimi

Koleksiyon kayıtları altında Koleksiyon alanlarını yönet bölümüne girin. Yeni alan için ad ve tür seçin. Toplam 24 alan sınırı vardır. Eklenen alan tüm kartlarda boş başlar. Kartı seçip değerini yayımlayın. Alanı gizle tüm kartlardaki değerleri yayından kaldırır ve sunucuda korur. Alanı göster ile tekrar yayımlayabilirsiniz. Gizlemeyi hassas bilgi saklamak için kullanmayın.

## P4 · Koleksiyon kartı oluşturma

Koleksiyon kayıtları içinde Yeni kart oluştur bölümünden hedefi seçip başlık girin. Taslak oluştur ile açılan kartta etiket, açıklama ve diğer değerleri doldurun. Taslağı kaydet ziyaretçilere göstermez. Kartı yayımla kartı listenin sonuna ekler. Yayından kaldır ve kaydet değerleri saklar. Her koleksiyona en fazla 100 kart eklenir. Sekmeler, pencere, çekmece ve bülten türlerinde yeni kart oluşturulamaz. Yeni kartlara özel ayrıntı adresi verilmez.

## P4 · Rezervasyon başına kişi sınırı

Site bölümünde Randevu takvimi ve Masa rezervasyonu açıkken önce salon kapasitesini, ardından Rezervasyon başına en fazla kişi değerini seçin. Salon kapasitesi seçeneği toplam sınırı takip eder. Birden fazla rezervasyon aynı saati toplam kapasite dolana kadar paylaşabilir. Masa numarası atanmaz.

## P4 · Gecelik oda rezervasyonu

Site bölümünde Oda rezervasyonu seçeneğini açın. Aynı tip oda sayısını ve oda başına konuk sınırını belirleyip sunuculu ZIP indirin. Ziyaretçi 365 gün içinde giriş ve 1–30 gece seçebilir. Sorgu oda ayırmaz. Talep kabul edildiğinde oda kapasiteden düşer. Panelin Konaklama filtresinden onaylayın veya iptal edin. İptal odayı serbest bırakır. Çıkış günü yeni giriş yapılabilir. Tarihler Türkiye saatine göredir. Ödeme ve oda numarası ataması yoktur. Statik sitede isteğe bağlı e-posta taslağı kullanılabilir.

## Yerel 3B ürün modeli

1. Bölümler içinde ürün vitrinini açın. Ürün kartındaki **3B ürün modeli** alanından en fazla 8 MiB boyutunda bir GLB veya glTF 2.0 dosyası seçin. Tamponları ve dokuları dosyaya gömün. Harici adresler, Draco, Meshopt ve KTX2 sıkıştırması desteklenmiyor.
2. Yayımlama hakkınız olan dosyaları kullanın. Modelin tamamı, içindeki adlar ve açıklamalarla birlikte ziyaretçiye gider. Yüklemeden önce özel bilgileri çıkarın. Erişilebilir bir alternatif için ürün fotoğrafını, açıklamasını ve teknik özellikleri de ekleyin.
3. **3B incele** ile pencereyi açın. Modeli sürükleyin veya Döndür, Eğim ve Yakınlık denetimlerini ok tuşlarıyla değiştirin. Başa dön ilk bakış açısını getirir. Escape pencereyi kapatır.
4. Dosyayı değiştirmek için yeniden seçin veya **3B modeli kaldır** düğmesini kullanın. Yedekler model dosyasını da içerir. Çok sayıda model yerel depolama alanını doldurabilir.

WebGL 2 kullanılamıyorsa basit görünüm açılır. 24 bin üçgeni aşan modellerde birbirine yakın köşeler birleştirilerek önizleme sadeleştirilir. Yeterince sadeleştirilemeyen modeller için WebGL 2 gerekir. Özgün dosya değişmez. Gömülü ana renk dokusu varsa her üçgenin ortasından renk alınır. Küçük yazılar ve ince desenler kaybolabilir. WebKit’in korumalı editör önizlemesinde kaydırıcıları kullanın. Animasyon oynatılmaz. Görüntüleyici modeli pencere açılınca işler.

### Hareketi azaltma

Ziyaretçi sistem ayarlarından hareketi azaltmayı açarsa sayfayı yenilemeden giriş animasyonu, paralaks ve kart eğimi durur. Menü ve tema düğmesi çalışmaya devam eder.

## Emlak ilanlarını düzenleme

Yaka ve Kat şablonlarında Bölümler üzerinden Satılık daireler veya Boş ofisler bölümünü açın. Karttaki koleksiyon alanlarını, ayrıntı metnini ve adresi düzenleyin. Şablondaki fiyat ve ilan bilgileri örnektir. Yayımlamadan önce kendi bilgilerinizle değiştirin. Ziyaretçiler oda düzeni veya kişi kapasitesi, net alan ve fiyat üzerinden arama yapabilir. Tek HTML ayrıntıları kart içinde açar. ZIP'te ilanlara ayrı sayfalar oluşturulur. Sunuculu pakette yöneticiler Koleksiyon kayıtları bölümünden fiyatları güncelleyebilir.

## P0 · Özel koleksiyon alanları

Müşteri paylaşımı ve tasarımcı görünümü yalnızca görünen koleksiyon alanlarını içerir. Tam proje ve çalışma alanı yedekleri özel değerleri de saklar. Önceden dışarıya verilmiş kopyalar değişmez. Hassas veri paylaştıysanız alıcılarla eski kopyaları ayrıca gözden geçirin.

## P1 · Ekip proje merkezi

Ekip ekranında **Bu sekme** ile yerel kopyalara, **Ekip alanı** ile sunucu kayıtlarına geç. Tam proje özel müşteri notlarını içerir. Kaydetmeden önce doğru ekibi seç. Çakışma görürsen **Yedeklere git** ile çalışmanı indir ve güncel sürümü aç. Sekmeyi yenilemek kaydedilmemiş çalışmayı siler.

## P4 · Panelden ayrıntı sayfası

Sunuculu site panelinde **Koleksiyon kayıtları** altında panelden eklediğin kartı seç. **Ayrıntı metni** alanını doldurup **Kartı yayımla** düğmesine bas. Boş satır yeni paragraf oluşturur. **Ayrıntı sayfasını aç** ile incele. Metni silip yayımlarsan kart listede kalır ve ayrıntı adresi kapanır. Yayından kaldırdığında ikisi de gizlenir.

## P4 · Oda bakım takvimi

Konaklama sitesinde **Oda bakım takvimi** bölümünde geceyi seç ve o gece kullanılamayacak toplam oda sayısını kaydet. Listeden tarihi seçerek sayıyı değiştirebilirsin. Sıfır bakım kısıtını kaldırır. Mevcut taleplerle çakışan kapatma reddedilir.

## P4 · Oda tipleri

**Site → Sunucu hizmetleri → Oda rezervasyonu** içinde **+ Oda tipi ekle** ile ad, oda sayısı ve konuk sınırı belirle. Her talep seçilen tipten bir oda ayırır. Bakım takviminde önce tipi seç. Adı değiştirmek önceki talebin görünen adını korur. Aynı tip için silip yeniden ekleme yeni kimlik üretir. Gelecek rezervasyonları kontrol etmeden oda tipi kaldırma veya kapasite düşürme.

## P2 · İşaretçi ve klavye renkleri

**Kapak düğmesi** veya **İletişim bağlantıları** biçimlerinde üzerine gelince ve odakta yazı ile zemin renklerini belirle. Alanı temizlemek ortak ayarı devralır. Açıkça seçilmiş düz renklerde 4,5:1 altındaki kontrast uyarı verir. Fotoğraf, degrade ve tema üzerinde görünürlüğü ayrıca kontrol et.

## P3 · Hazır şablonların kapakları ve alt bilgileri

**Site → Alt bilgi biçimi → Marka imzası** seçeneği marka adını büyük puntoda gösterir. **Bağlantı dizini** sayfalara veya tek sayfa içindeki bölümlere ulaşmayı sağlar. Menü biçimini bağımsız değiştirebilirsin.

## P5 · Düzene göre stil çıktısı

Düzen değiştirildiğinde stil kuralları otomatik seçilir. Mevcut siteni yeni boyutla yeniden almak için projeyi aç ve tekrar dışa aktar.

## P5 · 3B görüntüleyicinin açılış maliyeti

3B ürün içeren klasörlü siteyi kopyalarken product-loader.js ve product-view.js dosyalarını birlikte taşı. Görüntüleyici yüklenemezse dosyaları kontrol et ve pencereyi kapatıp yeniden aç.

## P5 · Aynı sayfadaki ortak 3B veri

Aynı modeli farklı ürünlere eklersen her ürün kendi ismiyle açılır. Aynı sayfadaki dosya verisi dışa aktarılırken paylaşılır. Ayrı sayfalar ve düzenlenebilir proje yedekleri kendi kopyalarını saklar.

## P0 · Kompakt çalışma alanı yedeği

Projeler → Yedekler → Kompakt yedek indir. Aynı içeriği sık kullanıyorsan dosya küçülebilir. Tekil medya ağırlıklı yedeklerde boyut artabilir. Açılmış medya toplamı 256 MiB sınırını aşarsa veya eski sürüm kullanacaksan Tüm projeleri yedekle seçeneğini kullan. Her iki dosya da özel notları içerir. JSON yedeği içe aktar ile mevcut projelerin yanına ekleyebilirsin.

## P4 · E-posta onaylı bülten

Bülten formu ve mesaj kutusu olan bir sunucu paketi oluştur. Ayar yapmazsan talepler mesaj kutusuna gelir. Doğrulanmış abonelik için `PUBLIC_ORIGIN` ile `FORMA_NEWSLETTER_MODE` tanımla. Yerelde `local` ve yalnız sana açık mutlak `FORMA_MAIL_DIR` dizini, HTTPS üzerinde `smtp` ve paketin KURULUM.txt dosyasındaki posta ayarları kullanılır. Ziyaretçi kaydı ve ayrılmayı e-posta bağlantısındaki düğmeyle onaylar. Panel → Onaylı bülten aboneleri altında etkin listeyi indirebilirsin. Arama yalnız görünümü süzer. İndirilen dosya kişisel veri içerir. Toplu gönderim yoktur.

## P4 · Görselli koleksiyonlar ve sektör testleri

Site panelinde Koleksiyon kayıtları bölümünden bir kart oluştur. Kart görseli listesinden seçim yaptığında alternatif metin gir. Ayrıntı metnini doldurup kartı yayımla. Görseli kütüphaneden kaldırmadan önce kullanan kartlarda Görsel yok seçeneğini kaydet.

## P2 · Etkileşimli bileşenlerin biçimleri

Bölümler içinden Sekmeler, Bülten, Ayrıntı penceresi veya Yan çekmece bölümünü seç. Alt öğenin biçimi altında Ortak, Tablet veya Telefon aralığını değiştir. Seçili sekme ve diğer sekmeler bağımsızdır. Görünümü Bölüm varyantları ile saklayıp aynı türdeki başka bir bölümde kullanabilirsin.

## P5 · İlk incelemede model verisi

Klasörlü siteyi taşırken `assets/model-*.js` dosyalarını da kopyala. Modeli açmak için 3B incele düğmesini kullan. Ağ hatası olursa pencereyi kapatıp tekrar aç. Tek dosyalı site model ve görüntüleyiciyi içinde taşır.

## Site paneli · Sunucuda yedek yönetimi

Site sahibi olarak Sunucu yedekleri bölümünü aç. Yedek oluştur ile yeni bir kopya al. Son 30 yedeği listele ile dosya adını ve boyutunu gör. Doğrula ile seçili kopyanın bütünlüğünü tekrar kontrol et. Aynı diskteki kopya disk kaybına karşı koruma sağlamaz. Kurulum ayarlarını, site paketini ve kopyaları ayrı bir güvenli ortamda da sakla.

## P5 · Klavye erişimi ve sunuculu ölçümler

Editörü açtığında Tab tuşuyla Ayar paneline geç, bir kez daha Tab ile Önizleme araçlarına geç seçeneklerine ulaşabilirsin. Enter ile seç. F ile tam ekranı aç, Esc ile geri dön. Klavye odağı önceki denetime döner.

## Onaylı sürüm teslimi ve eski projeler

Ekipte müşteri olarak paylaşılan sürümü inceleyip onayla. **Onaylı sürümü indir · ZIP** düğmesi o sürümün statik dosyalarını indirir. Arşivi aç ve `index.html` dosyasını görüntüle. Sunucu, sipariş kayıtları ve veritabanı bu pakete girmez. Yeni sürüm paylaşıldığında listeyi yenile ve yeni sürümü ayrıca incele. Kopyayı açarak yaptığın yerel değişiklikler teslimi etkilemez.

## Korumalı WebKit önizlemesi

WebKit’te bölüm adını kütüphaneden önizlemeye sürükle. Çizgi belirdiğinde bırak. Yeni bölüm çizginin olduğu yere eklenir. Fare kullanmıyorsan aynı düğmeyi klavyeyle etkinleştirip bölüm sırasını panelden değiştir.

## Cihazda saklama ve kurtarma

**Projeler → Yedeklere git** bölümünden bu adresin tarayıcıdaki tahmini alan kullanımına bak. Bu değer aynı adresteki başka verileri de içerebilir. Alanın en az %90’ı kullanılıyorsa uyarı görünür.

Tarayıcı destekliyorsa **Kalıcı depolama iste** seçeneğini kullanabilirsin. Kararı tarayıcı verir. İzin, alan daraldığında otomatik temizlemeye karşı koruma sağlar. Elle silmeye veya cihaz kaybına karşı düzenli olarak ayrı bir JSON yedeği sakla.

Kayıt başarısız olduysa sekmeyi kapatmadan **Projeler → Tüm projeleri indir · JSON** düğmesine dokun. Dosya kaydedilemeyen güncel çalışmayı ve özel notlarını da içerir. İndirmeyi doğrula. Yer açtıktan sonra **Kaydı tekrar dene** düğmesini kullan. Başka sekmeyle çakışma varsa önce yedek al, güncel sürümü yeniden aç ve gerekirse yedeği içe aktar.

## Kartları aralıklarını koruyarak taşıma

**Bölümler → Katmanları aç** ekranında aynı serbest ızgaranın iki veya daha fazla kartını seç. **Izgarada hizala** altında **Seçimi sola taşı** veya **Seçimi sağa taşı** düğmesiyle kartları birer sütun kaydır. Seçim 12 sütunun tamamını kapsıyorsa önce bir kartı seçimden çıkar.

680 pikselden geniş önizlemede seçili kartın sol üst tutamacını sürükleyebilirsin. Komşu kenarlara yakalama seçimin dış sınırlarını kullanır. Alt tuşuyla yakalamayı kapatabilir, Esc ile hareketi iptal edebilirsin. Tek bir geri alma tüm seçimi eski konumuna getirir. Dar ekranda görünüm tek sütun kalır.

İç içe gruplar kendi yerleşimini kullanır. Bu hareket serbest ızgaranın doğrudan altındaki kartlar içindir.

## Favori düğmeleri

Proje kartının altındaki yıldız projeyi favorilere ekler veya çıkarır. Vitrindeki kalp yalnızca ilgili ürünün seçimini değiştirir. **Favoriler** düğmesi seçili ürünleri süzer. Galerinin önceki ve sonraki düğmeleri görsel sırasını da bildirir.

## Mobil kayıt durumu ve yatay düzen

Telefonda Projeler altında Kayıt hatası veya Çakışma görürsen sayfayı kapatmadan Projeler’e dokun ve yedeğini indir. Ekip altında Bekliyor yazısı sunucuya kaydetmen gereken değişiklik olduğunu gösterir. Telefonu yatay çevirdiğinde ayar ve önizlemeyi yan yana kullanabilirsin.

## Korumalı önizlemede metin düzenleme

Önizlemede başlığı değiştirmek için çift tıkla. WebKit kullanıyorsan önce **Bölümler → Katmanları aç** yolunu izle. Fareyle başlığa çift tıkla. Enter değişikliği kaydeder, Esc iptal eder. Dokunmatik cihazda başlık için ayar panelindeki metin alanını kullanabilirsin.

## Klavye ve koyu görünüm

**Çalışma alanı → F ile tam ekran → Kapalı** seçimi, özellikle konuşarak metin girerken yanlışlıkla tam ekrana geçmeyi önler. Yerel Studio seçimini yeniden açılışta hatırlar. **Tam ekran** düğmesini ve çıkmak için **Esc** tuşunu kullanabilirsin.

Projeler içinde Etkinlik geçmişini açınca odak başlığa gider. Tab ile Projelere dön düğmesine geçebilirsin. Arama sunan Şablonlar ve Müşteriler doğrudan arama alanına odaklanır. Seçili panelin ve ekran genişliğinin altında çizgi bulunur.

[Kısayol ayarı](https://github.com/rraeyz/FormaStudio/blob/main/docs/kisayol.png) · [Koyu tema](https://github.com/rraeyz/FormaStudio/blob/main/docs/koyu-studio.png)

## Logo ve favicon stüdyosu

Site → Ortak bilgiler → Logo ve favicon tasarla ekranında bir simge seç veya Simge → Çizim ile karelere dokun. Siteye uygula, başlıktaki simgeyi, marka adını ve ayrı sekme simgesini kaydeder. Özel logonu ve faviconunu ayrı da yükleyebilirsin. Marka paketini indir ile yatay SVG ve PNG, tarayıcı destekliyorsa WebP, açık ve koyu zemin sürümleri, favicon, Apple ve mobil simgeler ile görsel PDF elde edersin. Yazı ailesi ve aralık yatay logoya aittir. Kullanılan sistem fontu cihazlar arasında değişebilir.

## Tarifle site oluşturma

Site → Tarifle oluştur veya düzenle seçeneğini aç. Yeni projede adını ya da markanı yaz, örneğin “Düğün fotoğrafçılığı, sinematik portfolyo, logo ve WhatsApp” tarifini gir. Gerekirse sektörü ve telefonunu ekle. Üç seçeneği önizle. Düzenleme modunda “Fiyat paketleri ve sık sorulan sorular ekle” veya “Başlık: Yaz buluşmaları” gibi komutlar ver. Yerel mod sözcük eşleştirir. Yalnızca listelenen değişiklikler uygulanır. Başlangıçtaki örnek bilgileri yayınlamadan önce değiştir. Marka ZIP dosyasında 1200×630 paylaşım görseli de bulunur.

## İsteğe bağlı model sağlayıcıları

Taşınabilir Studio’da **Tarifle oluştur veya düzenle → Model ve kullanım sınırları** bölümünden bir sağlayıcı seç. Varsayılan yerel mod ağ kullanmaz. Ekip sunucusunun dış bağlantı kısıtlaması korunur.

- Ollama için localhost:11434 üzerindeki servisi ve kurulu model adını kullan. OpenRouter, OpenAI ve Gemini için kendi anahtarını ve metin üretebilen model kimliğini yaz. Uyumlu hizmetlerde tam HTTPS sohbet adresini gir. Tarayıcı bağlantısı sağlayıcının CORS desteğine bağlıdır.
- Model işlemi kapak ve SEO metni, kapak çevirisi veya simge önerisi olabilir. Ekonomik simge önerisi renk ve simge numarası döndürür. OpenRouter görsel modunda tek bir raster logo veya kapak alınır. OpenRouter fiyat sorgusu yalnız model kimliğini kullanır. Sabit görsel fiyatı bulunamazsa kendi tahminini gir. Gerçek ücret farklı olabilir.
- Önizle komutuyla gönderilecek metni ve hedefi incele. Onay vermek ücret doğurabilir. Kişisel bilgi yazma. Anahtar pencere kapandığında temizlenir. Tarife ek olarak çeviri ve SEO işlemlerinde kapak başlığı, açıklaması ve düğme metni gönderilir. Proje bütünü gönderilmez.
- Yanıt sınırı varsayılan 240 token. Tarayıcı, metin isteklerinde istemin UTF-8 bayt sayısına 64 ve yanıt sınırını ekleyerek günlük pay ayırır. Bu bir tahmindir. Başarısız çağrıların payı da korunur. Depolama temizlenirse sayaç sıfırlanır. Görsel ücretleri ayrı hesaplanır. Sağlayıcı hesabında ayrıca harcama sınırı ayarla. Penceredeki son beş yanıt aynı istek için yeniden kullanılır.

## Düğün fotoğrafçılığı için üç tasarım

Tarifte düğün fotoğrafçılığını belirt. Kıyı, yüzük ve çiçek çizimli üç seçenek gelir. Kendi kapak fotoğrafını seçersen görselin çizim yerine kullanılır. Kıyıda nikâh, İki yüzük ve Çiçek baskısı diğer projelerde de seçilebilir.

## Bağımsız sayfalar için zamanlı yayın

Sunuculu sitenin yönetim panelinde yeni oluşturduğun taslağı seç. Cihazının yerel saatine göre gelecek 366 gün içinde bir tarih belirle ve **Yayını zamanla** düğmesine bas. Saati güncelleyebilir, hemen yayımlayabilir veya planı iptal edip taslakta tutabilirsin. Ziyaretçiler yayın anından sonra sayfayı yenilediklerinde bağlantıyı görür. Sunucu saatinin doğruluğunu kontrol et.

## Açık sayfayı tarifle düzenleme

**Site bilgileri** başlığının yanındaki **+ Yeni site oluştur** ayrı proje başlatır. Mevcut sayfan için **Tarifle oluştur veya düzenle** düğmesine bas. İşlemi **Açık sayfayı düzenle** olarak bırak. Örneğin “Fiyat paketleri ve sık sorulan sorular ekle” yaz. Önizlemeyi incele, ardından değişiklikleri uygula. Geri al düğmesi bu işlemi tek adımda geri çevirir.

SEO değiştiğinde arama önizlemesinde başlığı ve açıklamayı kontrol et. Modelin verdiği adları, tarihleri ve diğer iddiaları doğrula. Arama motorları farklı bir özet gösterebilir.

Kendi bilgisayarında çalışan llama.cpp için **Model ve kullanım sınırları** altında **OpenAI uyumlu sunucu** seç. Örneğin sunucu 18417 bağlantı noktasında dinliyorsa sohbet uç noktası `http://127.0.0.1:18417/v1/chat/completions` olur. Sunucudaki model adını gir. İsteği onaylamadan önce adresi ve metni incele. Yerel sunucuya en fazla iki dakika tanınır. Tarayıcı bağlantıyı engellerse sunucunun yalnız kullandığın Studio adresine izin verdiğini kontrol et.

**Arama metnini düzenle** bölümünde başlığı ve açıklamayı değiştirebilirsin. Bu düzenleme ek model çağrısı yapmaz. Düzenleme seçtiğin tasarıma aittir. Yeni bir tarifle önizleme oluşturduğunda önceki taslak değişir.

## Tarif sırasında koruma

Açık sayfayı düzenlerken “Kapağı koru, SEO hazırla” yazarsan asistan kapak metnini, üst bilgisini, fotoğrafını ve yerleşimini korur. Renk ve yazı tipi gibi site genelindeki tercihler ayrı yönetilir. “Logoyu koru” ifadesi logo ve favicon üretimini durdurur. İfadeler o tarif için geçerlidir. Çelişen model işlemi seçtiğinde istek gönderilmez. SEO için **SEO metinleri** işlemini seç.

Proje merkezi geniş ekranda tek etkin sonuç kaldığında sitenin önizlemesini büyütür. Arama ve filtreler de bu görünümü kullanır. Liste tercihi ve arşiv görünümü korunur.

## Çizim alanında klavye kullanımı

**Logo ve favicon tasarla** penceresinde **Simge** listesinden **Çizim** seç. Tab ile 8 × 8 çizim alanına gir. Ok tuşlarıyla kare seç, Enter veya boşluk tuşuyla dolu ve boş durumları arasında geçiş yap. Home ve End satırın başına ve sonuna, Ctrl ile birlikte kullanıldığında çizimin ilk ve son karesine gider. Tab çizimden çıkar. Shift + Tab ile geri döndüğünde son seçtiğin karede devam edersin.

## Model bütçesini izleme

**Model ve kullanım sınırları** bölümünde metin modeli seçtiğinde bugüne kadar ayrılan tahmini payı ve kalan token sayısını görebilirsin. **Token sınırlarını bu tarayıcıda sakla** düğmesi yalnız iki sayıyı kaydeder. Sağlayıcı seçimi ve API anahtarı kaydedilmez. Asistan yeniden açıldığında yerel kurallarla başlar. Sınırları değiştirmek daha önce ayrılan payı silmez.

Aynı pencerenin önbelleğindeki yanıt, günlük pay tükendiğinde de kullanılabilir. Yeni metin isteği kalan sınırı aşıyorsa sağlayıcıya gitmeden durur. İstek onayında yeni çağrıdan sonra kalacak tahmini pay gösterilir. Birden fazla sekme kullanıyorsan bu değer diğer sekmedeki işlemlerle değişebilir. Web Locks destekleyen tarayıcılarda pay ayrılmadan önce sınır tekrar kontrol edilir. Hesap düzeyinde kesin bir sınır için sağlayıcının ayarlarını kullan.

## Asistanı klavyeyle kullanma

Önizlemeyi oluşturduktan sonra Tab ile **Site önizlemesini geç** düğmesine ulaşabilirsin. Yeni proje hazırlıyorsan önce üç tasarım düğmesi gelir. Enter ile örnek sitenin içindeki bağlantıları geçip arama metni düzenleyicisine veya onay düğmesine ilerle. Bu adım taslağı uygulamaz. Önizlemenin içine girmek için geçiş düğmesinin üzerinde yeniden Tab tuşuna bas. Esc ile pencereyi kapatabilirsin.

### Ayrı WhatsApp hattı

Site ayarlarında veya İletişim bölümünde WhatsApp alanına ülke koduyla numaranı yaz. Türkiye için 05 ile başlayan 11 haneli cep numarası da kullanabilirsin. Asistana “WhatsApp ekle” yazarsan numarayı ayrı alana gir. İşletme telefonu ve randevu adresi korunur. Geçersiz numara taslakta kalır, yayımlanan sitede bağlantı oluşturmaz. Bağlantıyı kaldırmak için alanı boşalt. Eski projelerde randevu adresine yazılmış WhatsApp bağlantısı ayrıca korunur.

### Asistana kendi metnini verme

Açık sayfayı düzenlerken aşağıdaki örneği tarif kutusuna yazabilirsin. Her satırda tek metin kullan. Alanları noktalı virgülle de ayırabilirsin.

```text
Başlık: Işığın izinde
Açıklama: Kapadokya’da gün doğumundan son ışığa kadar birlikte çekim yapıyoruz.
Düğme: Galeriyi gez
SEO başlığı: Kapadokya’da çift fotoğrafları
SEO açıklaması: Vadi yürüyüşü ve gün doğumu çekimlerinin ayrıntılarını incele.
Fiyat ekleme, sık sorulan sorular ekle
```

“Galeriyi gez” yalnızca düğme yazısını değiştirir. Düğme hedefini ayrıca kontrol et. “Fiyat ekleme” mevcut fiyat bölümünü silmez. “Kapağı koru” yazarsan açık sayfanın kapak metinleri korunur.

Etiketli metinler yerelde uygulanır. Çeviri için başlık, açıklama ve düğmeyi kendi çevirinle doldurduysan model çağrılmaz. Yalnız başlığı verdiysen diğer iki alan çevrilir. SEO işlemi mevcut sayfanın kapak metnini bağlam olarak kullanır. Uzak hizmette gönderilecek metni onay ekranında incele.

### Kapak metinlerinin dili

Kapak ayarlarında **Kapak metinlerinin dili** bölümünü aç. Başlık, açıklama ve düğme için ayrı dil seçebilirsin. Örneğin başlık Arapça, açıklama İngilizce ve düğme Türkçe olabilir. Dil seçmek yazıyı değiştirmez. Ekran okuyucu uygun ses yüklüyse metnin diline geçebilir. Yabancı dil seçilen alanlarda yazı yönünü tarayıcı metinden belirler.

Asistanda **Kapak metnini çevir** işlemini seçtiğinde hedef dili listeden seçebilir veya iki harfli dil kodunu yazabilirsin. Tanınan dil yalnızca verilen ya da çevrilen metinlere uygulanır. Listedeki dillerin dışında serbest metinle hedef dil yazabilirsin, ancak dil etiketi otomatik değişmez. Sayfanın ana dili ve diğer bölümler Türkçe kalır. Sunuculu site panelinde kapak yazısını düzenlemek mevcut dil seçimini korur.

## Ekip üyelerine ortak asistan açma

Hesaplı Studio sunucusunda **Ekip → Ekip hesabı** yoluyla oturum açıp yönetici olduğun çalışma alanını seç. **Ortak asistan ayarları** düğmesiyle OpenRouter, OpenAI veya Gemini hesabının API anahtarını ve metin modelini kaydet. Aynı sağlayıcının modelini veya sınırlarını değiştirirken anahtar alanını boş bırakabilirsin. Kaydedilen anahtar tekrar gösterilmez.

- Günlük sınır tüm ekip tarafından paylaşılır. Varsayılan değer 10.000 tahmini tokendir. Her metin yanıtına en fazla 240 token ayrılır. OpenRouter görsellerini açmak istersen görsel sayısını sıfırın üzerine çıkar ve görsel modelini seç. Logo ve kapak aynı görsel kotasını kullanır.
- Üyeler **Ekip → Ortak projeleri yenile** sonrasında **Tarifle oluştur veya düzenle → Sağlayıcı → Ekip** seçeneğini kullanır. Kişisel sağlayıcı hesabı veya API anahtarı gerekmez. Önizlemeden önce gönderilecek metin ve ekip kullanımı için onay istenir.
- Sağlayıcının ücreti yöneticinin bağladığı hesaba yansır. Günlük tahmin bir para sınırı değildir. Sağlayıcı panelinde de harcama sınırı belirle. Kaydetme sırasında ücretli deneme isteği gönderilmez.
- **Ortak anahtarı sil** yeni çağrıları durdurur. Sağlayıcıya ulaşmış istekler iptal edilmez. Çevrimdışı kurallar kullanılmaya devam eder.

Bu ayar Studio ekibine aittir. Üretilen sitenin ziyaretçilerine, mağaza müşterilerine ve yalnız teslim için davet edilmiş müşteri hesaplarına açılmaz. Tek dosyalı Studio'da kişisel sağlayıcı kullanımı isteğe bağlıdır.

## Ana sayfadan hızlı başlangıç

Şablon seçkisindeki bir siteyi açıp **Telefon görünümü** ile dar ekranı incele. **Bu şablonla oluştur** ayrı bir proje açar. Önizlemeden çıkarsan proje eklenmez. Kendi metninden başlamak için **Aklımdaki siteyi tarif et** bağlantısını kullan.

**Site → Kartları sürükleyerek sırala** ilk uygun kartı seçer. Sol üstteki noktalı tutamacı aynı bölümdeki başka bir kartın üzerine bırak. Başka bir kartı önce seçip sonra taşıyabilirsin. Esc işlemi iptal eder. Klavye için **Katmanlar** içindeki **Yukarı taşı** ve **Aşağı taşı** düğmelerini kullan. Kilitli bölümlerde ve iç içe gruplarda bu kısayol gösterilmez. Serbest ızgarada konum, genişlik ve döndürme tutamaçları ayrı çalışır.

Fotoğrafçılık ve kişisel portföy örneklerinin kapaklarını **Tasarım → Sayfa kompozisyonu** alanından da uygulayabilirsin. Görsel, renk ve yazıları kendi içeriğinle değiştir.

## Kendi fotoğrafınla üç tasarım dene

**Yeni site oluştur → Kendi siteni oluştur** yolunda sektörünü seç. **Kapak fotoğrafı** alanına en fazla 12 MB bir JPEG, PNG, WebP veya desteklenen AVIF dosyası ekleyebilirsin. Görselin içeriğini fotoğraf açıklamasına yaz. Fotoğraf tarayıcıda işlenir. Önerilen renkleri kullanmak istemiyorsan kutuyu kapat.

**Önce 3 tasarım gör** aynı kapak ve metinle üç yerleşim sunar. Birini seçtiğinde yeni proje açılır. Fotoğraf eklemediğinde öneriler sektör çizimlerini kullanır. **Tasarım → Görsel sistem** ile standart düzende önceki görünüm ve sektöre uyumlu görünüm arasında geçiş yapabilirsin. Özel kompozisyonlar kendi kapak düzenlerini kullanır.

## Sektöre göre site üretimi

**Site → Yeni site oluştur → Kendi siteni oluştur** yolunda sektörü seç. **Örnek görseller** alanında sektörün fotoğraf ve çizimlerini birlikte kullanabilir veya yalnız çizimleri seçebilirsin. Kendi kapak fotoğrafın iki seçimde de önceliklidir. Gömülü görseller çevrimdışı çalışır. Bunlar temsili tasarım örnekleridir. Özellikle ilan, ürün, sağlık ve konaklama sayfalarında yayımlamadan önce gerçek görseller ve doğru açıklamalar kullan.

**Bağlantılı üç sayfa** ana sayfaya bir seçki ve sektörüne göre süreç, kısa öykü ya da sorular ekler. **Üç sayfa · kısa ana sayfa** seçkiyi tutup ek bölümü atlar. **Tek sayfa** içeriği aynı sayfada toplar. Varsayılan seçki bağımsızdır. Uygun sektörlerde **Ana sayfa içeriği** listesinden kaynak sayfayı seçersen tüm kartlar o sayfadaki değişiklikleri izler. Fiyat sayfası olan sektörlerde ücretleri de ana sayfaya bağlayabilirsin. Takvim kartlarındaki tarih ve saatler metindir. Rezervasyon kapasitesini ayrıca ayarla. Mağaza seçkisi stok ve sipariş oluşturmaz.

İletişim bölümünü seçip **İletişim başlığı** alanını düzenleyebilirsin. İletişim bilgilerini, örnek metinleri ve görselleri yayımlamadan önce doğrula. Önceki projelerin içeriği açılışta yeni örneklerle değiştirilmez.

### Sektöre uygun kapak seçimi

Her sektörde sihirbazın önerdiği başlangıç ve üç hazır tasarım farklı kapaklarla açılır. Bunları internet bağlantısı olmadan da görebilirsin. Örnek görseller temsilidir. Yayından önce kendi ürününün veya mekânının fotoğrafını yükle ve alternatif metni değiştir. Kapakların örnek sürümleri tek dosyayı küçük tutmak için sıkıştırıldı. Tam genişlikte kapaklar için mümkünse en az 1600 piksel genişliğinde bir fotoğraf seç.

### Üst çubuk ve gündüz / gece görünümü

**Tasarım → Üst çubuk zemini** ile menü yerleşimini değiştirmeden zemin seçebilirsin. Otomatik ayar yeni panoramik ve sinematik kapaklarda koyu bir şerit kullanır. Kapağa uyumlu seçeneği düzenin kapak paletini izler. Fotoğrafın piksellerini analiz etmez. Tam bir renk eşleşmesi için Özel renk seçip rengi belirle. Yazı rengi zeminin açıklığına göre seçilir.

**Tasarım → Gündüz / gece düğmesi → Göster** ile üst çubuğa tema düğmesi eklenir. İlk ziyaret görünümünde tasarımın özgün renklerini, cihaz tercihini, gündüzü veya geceyi seçebilirsin. Düğmeyi gizlersen sitenin özgün tasarımı kullanılır. Üst çubuksuz boş sayfalarda düğme görünmez.

Ziyaretçinin seçimi aynı marka ve tarayıcı kökeninde saklanır. Tarayıcı depolamayı engelliyorsa düğme o sayfada çalışır ancak seçim sonraki açılışta kaybolabilir. Aynı kökendeki aynı adlı örnekler tercih paylaşır. Cihaz tercihi ziyaretçinin elle yaptığı seçime kadar izlenir.

### Fotoğrafla uyumlu üst çubuk ve logo

Kapak fotoğrafını yükledikten sonra **Tasarım → Kapaktan üst çubuk rengi seç** düğmesini kullan. Tarayıcı fotoğrafın üst beşte birinden en fazla beş renk çıkarır. Her örnekteki Aa yazısı o zemindeki metin rengini gösterir. Seçtiğin renk bütün sayfalarda özel renk olarak saklanır. Fotoğrafı değiştirirsen renkleri tekrar seçebilirsin. Bu işlem çevrimdışı çalışır.

**Site → Marka logosu** alanına görsel ekleyince açık ve koyu zeminli iki örnek görünür. Marka adı logonun içinde yazıyorsa **Başlıkta marka → Yalnız logo** seç. Ekran okuyucular bağlantının adını okumaya devam eder. Yatay logolar için geniş boyutu seçebilirsin. Şeffaf logonun ayrıntıları kayboluyorsa açık, koyu veya özel bir logo zemini kullan. Bu zemin ziyaretçinin seçtiği temadan bağımsızdır.

**Tasarım → Gündüz / gece düğmesi → Göster** altında iki görünümün zeminlerini ayrı seçebilirsin. İlk açılışta bu renkleri kullanmak için ilk ziyaret görünümünü Gündüz, Gece veya Cihaz tercihi yap. Tasarımın renkleri seçeneği ilk açılışta özgün tasarımı korur. Özel kart renklerini her iki görünümde kontrol et.

### Hızlı kurulum ve sayfa görünümü

**Yeni site oluştur** penceresinin başında sektörünü seç, markanı yaz ve **Önerilen siteyi hazırla** düğmesine bas. Bir ana sayfa, bir seçki veya hizmet sayfası ve bir bilgi sayfası açılır. Alanları boş bırakırsan örnek bilgiler kullanılır. Adresleri, hizmetleri, fiyatları, görselleri ve iletişim bilgilerini yayımdan önce kontrol et. Tek sayfa veya özel yerleşim için aynı penceredeki **Kendi siteni oluştur** bölümüne geç.

**Sayfalar → Sayfa kapak düzeni** altında dört seçenek vardır.

- **Site düzeni** genel tasarımın kapağını kullanır.
- **Kısa başlık bandı** içeriği yukarı alır. Fotoğraf yoksa varsayılan çizimi tekrarlamaz. Kapak videosu için görsel alan korunur.
- **Yatay sergi** başlık ve açıklamanın altında geniş fotoğraf gösterir.
- **Çerçeveli portre** metin ve görseli masaüstünde yan yana, küçük ekranda alt alta yerleştirir.

**Sayfalar → Bu sayfanın görünümü** içinden üst çubuğun rengini her sayfa için ayrı seçebilirsin. **Tasarım → Gündüz / gece düğmesi → Göster** açıksa sayfanın ilk görünümü ile gündüz ve gece zeminleri de ayrı ayarlanabilir. Ziyaretçinin son seçimi ilk görünümden önceliklidir. **Siteyle aynı** yerel ayarı kaldırır.

Telefonu dik tutarken önizleme ile sekmeler arasındaki tutamacı sürükle. Ok tuşları yüksekliği beşer puan değiştirir. Home ve End uçlara taşır. Enter veya çift tıklama başlangıç yüksekliğine döner. Yükseklik tarayıcıda hatırlanır, indirilen siteye taşınmaz.

Konaklama, dağ evi, mimarlık ve yürüyüş örneklerinin büyük kapakları için ZIP ve sunuculu dışa aktarmada 680 piksele kadar ekranlara 768 piksel genişliğinde bir görsel de sunulur. Kendi mobil kapağını seçtiysen o kullanılır. Taşınabilir yedekte ve tek HTML çıktısında ikinci bir otomatik kopya tutulmaz.

### Kapak fotoğrafı bulanık görünüyorsa

**Kontrol → Sayfaları tara** ile dokuz ekran genişliğini kontrol et. Editör, bir kapak fotoğrafını bir kenarda en az %25 büyütmek zorunda kaldığında sayfa adını, fotoğrafın boyutunu ve aynı oranda önerilen kaynak boyutunu gösterir. Önerilen ölçüyü karşılayan bir orijinal fotoğraf seç. Küçük dosyanın piksel sayısını sonradan artırmak kaybolan ayrıntıları geri getirmez.

Mobil kapağı ayrıca yüklediysen ana ve mobil fotoğraflar ayrı değerlendirilir. Her fotoğraf için en fazla büyütüldüğü ekran örnek alınır. Ölçüm CSS piksellerini kullanır. Yüksek piksel yoğunluklu telefonlar için önizlemeyi cihazda da incele. Bu uyarı dışa aktarımı engellemez.

### Hayalimi anlatarak oluştur

**Yeni site oluştur → Hayalimi anlatarak oluştur** yolunu izle. Yerel modda bağlantı veya API anahtarı gerekmez. Örneğin şu tarifi deneyebilirsin.

```text
Marka: Nar Avlu
Şehir: Alaçatı
Butik otelim için sade bir site. Oda fotoğrafları, fiyatlar ve sık sorulan sorular olsun.
Logo ve WhatsApp istemiyorum.
Başlık: Avluda bir sabah
Düğme: Odaları gör
```

Sektör önerisi yazdıkça güncellenir. Uymuyorsa **Çalışma alanı veya sektör** listesinden düzelt. Elle yazılan marka ve şehir ayrı satırlardaki değerlerden önce gelir. Yerel mod tanıdığı ifadeleri ve hazır sektör içeriklerini kullanır. Anlaşılmayan bir isteği otomatik olarak uygulayamayabilir.

**Önizle** ile üç tasarımı karşılaştır. Birini seçip **Bu tasarımla proje oluştur** düğmesine basana kadar taslaklar kaydedilmez. Gerçek fiyatları, ekip bilgilerini, hizmetleri ve iletişim adresini yayından önce gir. Örnek içerikler işletmenin doğrulanmış bilgileri değildir. Sepet ve randevu işlemleri için sunuculu paketi kur. Açık sayfayı düzenlerken bir bölümü istemediğini yazmak mevcut içeriği silmez.

#### Kendi ürünlerini, fiyatlarını ve ekibini yaz

Her ayrıntıyı ayrı satıra yazabilirsin. Aşağıdaki örnekte iki ürünün adı, fiyatı ve başlangıç stoku üç tasarımda da aynı kalır.

```text
Marka: Sır
Şehir: Urla
El yapımı seramik kupalarımı satmak istiyorum.
Başlık: Sabahın ilk fincanı.
Ürün: Deniz kupa 325,50 TL | kod: DK1 | stok: 12 | kategori: Seramik | Mavi sır, 250 ml
Ürün: Kum fincan 240 TL | stok: 0
E-posta: atolye@example.org
Adres: Atölye Sokak 2, Urla
Çalışma saatleri: Salı – Pazar 10.00–18.00
```

**Önizle → Tariften alınan bilgiler** altında eşleşmeleri kontrol et. Yalnızca yayımlamak istediğin bilgileri yaz. Telefonu `Telefon`, ülke kodlu mesajlaşma numarasını `WhatsApp` etiketiyle ekleyebilirsin. Tanınan liste ve iletişim satırları yerelde işlenir. Serbest metin, seçtiğin harici sağlayıcıya gidebilir.

- Kafede `Menü: Latte 125,50 TL, Espresso 90 TL`, otelde `Odalar: Avlu 2500 TL` yaz. Odalar tanıtım kartı oluşturur. Rezervasyon sistemindeki müsaitlik ve ücret tarifesini ayrıca ayarla.
- Hizmetler için `Hizmetler: Keşif, Projelendirme`, ücretler için `Paketler: İlk görüşme 750 TL`, kişiler için `Ekip: Ayşe Ak - Mimar, Can Öz - Tasarımcı` kullan. Bu işlem üyelik açmaz.
- Tek tutarı TL olarak belirt. `1.250,50 TL` kabul edilir. `1.250 TL` gibi belirsiz tutarları `1250 TL` yaz. Fiyat yoksa adın sonundaki tam sayı model adı olarak kalabilir. Stok ve ürün kodu yalnız mağaza kartlarında geçerlidir.
- Açık projede **Tarifle oluştur veya düzenle** alanına `Ürün: Deniz kupa 349 TL` yazarsan aynı adlı kartın fiyatı değişir. Adı da değiştirmek için önceki kodu ekle. Farklı adla ve kodsuz yazılan ürün yeni kart olur. Eklenmeyen satırlar silinmez. Değişiklikleri tek adımda geri alabilirsin.

Tek paragrafla da başlayabilirsin. Örneğin “Markam Kıyı Kahve, şehrim İzmir. Sade bir kafe sitesi istiyorum. Menümde Espresso 90 TL ve Latte 125,50 TL.” yazıp **Önizle** düğmesine bas. Tarifte tanınmayan bilgileri ayrı etiketli satırlara taşı.

Açık sayfada aynı türde birden fazla bölüm varsa tarif alanının altında hedefi seç. Kilitli ve bağlı bölümler listede gösterilir. Bağlı bir bölümün içeriğini kaynak sayfadan değiştir.

### Tek ürün bağlantısı paylaşma

Mağazada **Hızlı bak** özelliğini aç ve her varyanta benzersiz bir **Kalıcı ürün kodu (SKU)** ver. Site HTTP veya HTTPS üzerinden açıldığında **Hızlı bak → Ürün bağlantısını kopyala** ile o seçeneğin adresini alabilirsin. Tarayıcı panoya izin vermezse seçili adresi elle kopyala. Bağlantı sayfa adresini ve örneğin `#urun-kupa-2` bölümünü içerir. Sorgu parametreleri paylaşılmaz.

Bağlantı aynı sayfada ilgili seçeneği açar. Ürün kodu veya sayfa yolu değişirse bağlantıyı yeniden paylaş. Paylaşım düğmesi editörde ve doğrudan dosyadan açılan sayfada gösterilmez. Siparişe açık sunuculu sitede hızlı görünümdeki **Sepete ekle** düğmesi ilgili seçeneğin stok durumunu izler.

### Yazı kategorisini güncelleme

Sunuculu sitede **Yazı yönetimi** içinden bir yazıyı seç. **Kategori** alanına örneğin “Gezi ve kültür” yaz. Kategori tek satırdır ve en fazla 120 karakter alır. Etiketler ayrıca virgülle ayrılır. Kategoriyi temizlemek için alanı boş bırak. Yeni bir yazı açarken de kategori girebilirsin.

**Taslağı kaydet** sonrasında ziyaretçiler son yayımlanmış kategoriyi görür. Yayına yetkili kişi onaylayıp yayımladığında kart, yazı ve yapılandırılmış veri birlikte değişir. Eski sürümü açarsan o tarihteki kategori gelir. Sürümü geri getirmek için taslak olarak kaydet ve yayımla.

### Renk ve bedenleri toplu ekleme

Bölümler içindeki ürün kartına benzersiz bir SKU gir. **Renk ve bedenleri çoğalt** ile renkleri ve boyutları virgülle ayır. Örneğin Kum, Siyah ve S, M ile dört seçenek oluşur. Listede zaten olan çiftler atlanır. Her yeni ürüne ayrı kod verilir. Tek seferde en fazla 36 taslak eklenir. İlk stok varsayılan olarak sıfırdır. Fiyatı, fotoğrafı ve stoğu denetleyip görünürlüğü aç. Geri al tüm grubu tek adımda geri çeker.

### Ortak modelin maliyeti

Ekip yöneticisi **Ortak asistan ayarları** içinde tahmini harcama sınırını açabilir. Günlük bütçeyi, bir milyon giriş ve çıkış tokenının ayrı fiyatlarını ve etkinse görsel başına bedeli USD olarak gir. Model değişince fiyatları güncelle. Sistem istek gönderilmeden önce metnin UTF-8 bayt uzunluğu, 64 ek token ve en fazla 240 çıkış tokenı üzerinden tahmini pay ayırır. Görseller adet başına hesaplanır. Başarısız isteklerin payı da UTC gün sonuna kadar saklanır. Fiyat girmeden önceki istekler geriye dönük hesaplanmaz. Gerçek fatura sağlayıcının tarifesine bağlıdır. Sağlayıcı hesabında da harcama sınırı kullan.

### Tüm sitede arama ve işletme metinleri

Site sekmesindeki **Site genelinde arama** seçeneğini aç. Ziyaretçiler üst menünün altından arama yapabilir. Tek HTML ve editör önizlemesi açık sayfayı tarar. Statik ZIP ve kaynak paketi dizini çevrimdışı kullanır. Sunuculu sürüm arama sırasında menüdeki yayımlanmış sayfaları ve bağlı blog yazılarını okur. Arama kelimeleri sunucuya gönderilmez. Büyük sitelerde sayfaları okuma süresi artabilir.

**Yasal bilgiler** altında yalnızca yayımlamak istediğin işletme metinlerini gir. Girilen alanlar sayfa sonunda açılabilir. Sipariş, rezervasyon ve mesaj formları bu alana bağlantı verir. Örnekleri [ticari yayın dosyasında](docs/ticari-yayin.md) bulabilirsin. Alanlar tek başına sözleşme kabulü veya pazarlama izni kaydetmez.
