# Geliştirme listesi

Her teslimde veri kalıcılığı, klavye kullanımı, küçük ekran, eski projeler ve bağımsız çıktı kontrol edilir. Doğrulanmış sonuçlar TEST_REPORT.md içine işlenir.

İlerlemeyi görmek için Node.js 24 ile `node ilerleme.mjs` çalıştır. `node ilerleme.mjs HEAD` son kaydı, `node ilerleme.mjs 58aeca8` belirtilen geçmiş kaydı sayar. P0–P5 içindeki her kutu eşit ağırlıktadır. Yeni maddeler eklendikçe payda değişebilir. İşin tamamlanması için aşağıdaki kapsam tablosunun açık kabul kontrolleri de ayrıca doğrulanmalıdır.

## P0 · Temel
- [x] Müşteri, tasarımcı ve yeniden kullanılabilir şablon kopyalarında gizli alanların ayrılması.
- [x] Yerel site sahibi panelinden yedek oluşturma ve yeni kurulumda açma.
- [x] Yardımcıda SQLite yedeğini tarayıcıdan seçme, bozuk kopyayı reddetme ve önceki erişimi kapatma.
- [x] Başlangıç testleri, editör görüntüleri ve çıktı incelemesi.
- [x] Çalışma alanı yedeğinde tarih, favori ve klasör koruması.
- [x] HTTP ile dosya testlerini ayırma, üç motor seçeneği.
- [x] Benzetilmiş kota hatası, bozuk kayıt kurtarma ve IndexedDB sekme çakışmaları.
- [x] İki tarayıcı profilinde büyük medya yedeği ve içerik karşılaştırması.
- [x] Chromium üzerinde gerçek IndexedDB kota reddi ve kurtarma.
- [x] Yalıtılmış Docker tmpfs doluluğu, SQLite kapasite sınırı ve Chromium kotası ayrı doğrulandı.
- [ ] Fiziksel mobil cihazda depolama ve kurtarma testi.
- [x] Firefox ile doğrudan dosya açılışı ve yeni Docker birimlerinde Studio ile sunuculu site doğrulaması.

## P1 · Platform
- [x] Sekme çalışmaları ve ekip projeleri için ortak merkez, sürüm çakışması ve rol filtreleri.
- [x] Panelde hedef vitrin seçimi ve ürün ekleme, stok takibi ve sepetle satış.
- [x] Site panelinde taslak içerik sayfası oluşturma, yayımlama, yayından kaldırma ve menü eşitleme.
- [x] Panelde ürün başına ana ve mobil görsel, açıklama ve paket görünümüne dönüş.
- [x] Kalıcı ürün kodlu mağazada TL satış fiyatı ve eski sepet denetimi.
- [x] Site panelinde ürün koduyla bağımsız açıklama, özellik, bakım ve teslimat bilgisi yönetimi.
- [x] Panelden medya yükleme, arama, yinelenen görsel denetimi, kapakta kullanım ve silme.
- [x] Paket görselleriyle ana ve mobil kapak, alternatif metin ve paylaşım görseli yönetimi.
- [x] Sunuculu panelde mevcut sayfaların kapak metinleri, arama, paylaşım ve çok sayfalı ana menü ayarları.
- [x] Site sahibinin diğer oturumları görmesi ve tek tek sonlandırması.
- [x] İşletme panelinde site sahibine özel işlem geçmişi.
- [x] Yerel proje merkezi, arşiv, yedekler ve görünüm tercihleri.
- [x] Yeniden kullanılabilir yerel şablonlar ve müşteri dizini.
- [x] Yerel medya dizini.
- [x] Proje ve işlem türüyle filtrelenen yerel etkinlik geçmişi.
- [x] Kimlik kitaplığı karşılaştırması, SQLite geçişi, davetli kayıt, oturum ve iki rol.
- [x] Yönetici rolü, davet paneli ve ekip üyeliklerini düzenleme.
- [x] Hesap kurtarma ve e-posta doğrulaması (yerel teslimat).
- [x] İsteğe bağlı iki aşamalı giriş ve kurtarma kodları.
- [x] Alan bazında üyelik duraklatma ve yeniden açma.
- [x] Müşteri rolüyle tek proje sürümüne erişim ve yeni sürümü elle paylaşma.
- [x] Sunucu işletmecisi için hesap genelinde durdurma ve yeniden açma.
- [x] İçerik yöneticisi, sınırlı metin ekranı ve değişiklik karşılaştırması.
- [x] Taslak yazarını ortak sürüm oluşturabilen içerik yöneticisinden ayır.
- [x] Ekip davetlerini ve anahtarlarını 1–32 projeyle sınırlama, yetki değişiminde kapsamı koruma.
- [x] Üyeye özel metin taslakları ve eşzamanlı değişiklik denetimi.
- [x] Parolalı içerik görevlisi daveti ve taslak yetkisi.
- [x] Stok ve işletme görevlerine özel kişisel panel hesapları.
- [x] Davetli panel hesaplarında oturum iptaliyle rol değişimi ve işlem kaydı.
- [x] Davetli içerik görevlisini tek yazıyla sınırlama ve sürüm erişimini doğrulama.
- [x] Proje bazlı roller, sınırlı tasarım ve metin erişimi ile site yayıncısı.
- [x] İşletme panelinde hizmetlere göre özet, arama, filtreleme ve durum geçmişi.
- [x] SQLite arama, sıralama ve talep sayfalaması.
- [x] Mağaza hesabı, profil, misafir alışverişi ve kişisel sipariş geçmişi.
- [x] Müşteri adres defteri ve siparişte kayıtlı adres seçimi.
- [x] Kalıcı ürün kodlarıyla müşteri favorileri.
- [x] Mağaza parolası kurtarma ve e-posta doğrulama.
- [x] İşletme paneli için kişiye özel ve süreli stok ve işletme anahtarları.
- [x] Yerel site sahibi hesabı, oturum ve parola değişimi.
- [x] Yerel site sahibi için süreli parola yenileme bağlantısı.
- [x] Parolalı site panelinde yönetici daveti, erişim iptali ve hesap geçmişi.

## P2 · Editör
- [x] Kapak ve iletişim eylemlerinde işaretçi ve klavye renklerini cihaz aralığına göre doğrula.
- [x] Kapak üst yazısı, görsel, açıklama, iletişim adresi ve bağlantıları için bağımsız ekran ayarları.
- [x] Serbest kartlarda döndürme tutamacı ve ekran aralığına göre açı ayarları.
- [x] Tuvalde piksel cetvelleri, X ve Y kılavuzları ve el aracı.

- [x] Katmanlarda bağlam menüsü ve seçimi aynı bölüme çoğaltma.
- [x] Sayfa, bölüm ve öğe kimlikleri, bölüm ağacı, öğelerde çoklu seçim, toplu görünürlük ve taşıma.
- [x] Katman panelinde aynı sayfa içinde kesme, kopyalama ve yapıştırma.
- [x] İç içe Grid ve Flexbox düzeni.
- [x] Chromium ve Firefox üzerinde seçim dikdörtgeni.
- [x] WebKit korumalı tuvalde fareyle seçim ve sürükleyerek dikdörtgen çizme.
- [x] Kart biçimi, cihaz bazlı değerler ve seçilen renklerin kontrast uyarısı.
- [x] Serbest ızgarada yatay hizalama, dağıtma ve sütun kılavuzları.
- [x] Kart tipografisi, saydamlık, görsel filtreleri ve hareket tercihini izleyen etkileşim.
- [x] Kart başına telefon ve tablet sınırları.
- [x] Projede yeniden kullanılabilir kart biçimleri.
- [x] Serbest ızgara çubuğunda kenar yakalama.
- [x] Kart ve bölüm boşlukları için site genelinde ekran sınırları.
- [x] Tuvalde tek ve çoklu serbest kart taşıma, genişlik ve kenar yakalama.
- [x] Site genelinde mobil menü sınırı, klavye kullanımı ve odak dönüşü.
- [x] Cihaz başına kart boyutları, konumu ve başlık satır aralığı.
- [x] Çoklu seçimde geçici biçim önizlemesi, uygulama ve iptal.
- [x] Cihaz bazlı kart kenar çizgisi ve klavye odağı.
- [x] Proje genelinde bağlı kart biçimleri, ayırma ve toplu güncelleme.
- [x] Kart dış boşlukları, katman sırası, iki renkli degrade ve geçiş süresi.
- [x] İçerik bölümlerinde proje çapında adlandırılmış görünüm varyantları.
- [x] Özellik denetçisi ve bileşen varyantları. Sekme, açma düğmeleri ve bülten alt öğeleri dahil.
- [x] Geri alma, içe aktarma ve tüm çıktı türlerinde eşdeğerlik. Dört türde iç içe düzen, cihaz sınırları ve alt öğe biçimleri doğrulandı.

## P3 · Tasarım
- [x] İlanlarda filtreler, sabit adresler, panel fiyat güncellemeleri ve sektöre özgü kapaklar.
- [x] İçerikten bağımsız tasarım favorileri ve kilitleri koruyan önizleme.

- [x] Sekmeler, zaman çizelgesi, ayrıntı penceresi ve yan çekmece için klavye ve dışa aktarım.
- [x] Fotoğrafçılık için üç kompozisyon ve klavye destekli galeri.
- [x] Konaklama için üç başlangıç ve e-posta taslağı.
- [x] Klinik için üç başlangıç ve sunuculu randevu akışı.
- [x] Restoran için üç kompozisyon ve kişi sayısına göre rezervasyon.
- [x] Mağaza, mimarlık, emlak, ajans, SaaS ve portfolyo için üçer özgün kompozisyon.
- [x] Arama, kategori ve önizlemeli bileşen kütüphanesi.
- [x] Üretilen tasarımlarda renk, yazı tipi, menü ve çizim tercihlerinin ayrı kilitlenmesi.
- [x] Tek bölümde önizlemeli yerleşim karşılaştırması ve geri alma.
- [x] Medya ve proje görsellerinde çevrimdışı kırpma ve bağımsız kopya.
- [x] 24 sektörde üçer başlangıç, grup filtresi ve telefon önizlemesi.
- [x] Bağımsız kapak ve alt bilgi kilitleri.
- [x] AVIF fotoğraf içe aktarma ve küçük mobil kapak oluşturma.
- [x] Kart fotoğraflarında isteğe bağlı mobil kopya ve ekran sınırına göre kaynak seçimi.
- [x] İsteğe bağlı taşınabilir sürümde çevrimdışı AVIF kodlama.

## P4 · İşletme
- [x] Oda tipi bazında konuk sayısı, müsaitlik, takip ve bakım kapasitesi.
- [x] Tek gecelik bakımda rezervasyonları koru ve açık kapasiteyi güncelle.
- [x] Panel kartına kalıcı ayrıntı adresi ver. Yayından kaldırıldığında adrese ve site haritasına erişimi sınayarak doğrula.

- [x] Konaklama talebinde gecelik kapasite aşılamasın ve iptal odayı tekrar açsın.

- [x] Tek masa talebi ve toplam eşzamanlı kişi sınırı ayrı uygulansın.

- [x] Panelde oluşturulan kartlar bağlı sayfalarda birlikte yayımlansın ve taslaklara geri alınabilsin.

- [x] Koleksiyonun ortak alanları panelden değiştirilebilsin ve saklı değerler korunabilsin.

- [x] Yönetici kart alanlarını güncelleyebilsin ve bağlı sayfalarda aynı değerleri görebilsin.
- [x] Ürün kartında teknik bilgiler, bakım ve teslimat.
- [x] Stok sınırı, ürün araması ve azalan ürün filtresi.
- [x] Hesaplı müşterinin tam sipariş iadesi, mağaza kararı, ürün teslimi ve harici geri ödeme kaydı.
- [x] Randevu taşıma ve saat değişikliklerinin geçmişi.
- [x] Studio müşteri paylaşımında sürüm başına onay ve düzeltme isteği.
- [x] Yazı detay sayfaları, yazar, tarih, etiket ve site haritası.
- [x] Kurulu blogda taslak, sürümler, geri alma, zamanlama ve anında yayın.
- [x] İçerik görevlisi taslak kaydı ve sahip veya yönetici onayıyla yayın.
- [x] Blog taslaklarında inceleme, düzeltme notu ve sahibin yayını.
- [x] Panelden yeni yazı, çakışmasız adres, liste kartı ve site haritası.
- [x] Site sahibinin yazıyı yayından kaldırması ve yeniden yayımlaması.
- [x] Sunucu paketi yenilenince panel yazılarını kaynak bölüme bağla.
- [x] Bölüm tabanlı koleksiyonlar için özel metin, sayı ve tarih alanları.
- [x] Kart araması ve yayımlanan özel alanlara göre süzme.
- [x] Kartlardan ayrıntı sayfaları, benzersiz adresler ve site haritası üretme.
- [x] Aynı proje içindeki kart bölümleri için ortak kaynak, bağlantıyı ayırma ve tek ayrıntı adresi.
- [x] Sunucu tabanlı dinamik koleksiyonlar ve sektör modülleri. Panelde yayın ve rezervasyon eşzamanlı sınandı.
- [x] Hesaba bağlı sepet, cihazlar arası sürüm kontrolü, misafir ayrımı ve ödeme kesintisinden dönüş.
- [x] Ürün ayrıntıları, tek kartta varyant seçimi ve SKU bazında stok.
- [x] Yüzdelik indirim kodları, yönetim yetkileri ve sipariş fiyat geçmişi.
- [x] Sabit kargo ve indirim sonrası ücretsiz kargo eşiği.
- [x] KDV dahil fiyatlarda ürün ve kargo oranlarını ayrı gösterme.
- [x] Harici kısmi geri ödeme kayıtları ve sipariş bakiyesi.
- [x] İade talebinde ürün ve adet seçimi.
- [x] Kampanya takvimi ve sepet alt sınırı.
- [x] Ürün kodlarına göre kampanya, karma sepette alt sınır ve yerel ödeme benzetimi.
- [x] Türkiye için il bazında ücret ve ücretsiz teslimat eşiği.
- [x] KDV dahil fiyatlarda ürün koduna özel oran, karma sepet ve sipariş dökümü.

## P5 · Teslim
- [x] Yerel GLB ve glTF ürün modeli, çevrimdışı gösterim ve koşullu paketleme.
- [x] Medya ve bağımlılık optimizasyonu. Düzen CSS boyutları ve büyük görsel ile GLB içeren Torna mağazasının açılış maliyeti ölçüldü.
- [x] Kullanılan hareket modüllerini paketle ve sistem tercihi değiştiğinde durdur.
- [x] Altı örnek statik sitede Lighthouse mobil ölçümü ve kategori başına 90 hedefi.
- [ ] WCAG 2.2 AA elle incelemesi ve gerçek cihaz kontrolü.
- [x] Yerel sihirbaz, ilk site sahibi anahtarı, temiz kurulum ve yedekten başlatma.
- [x] Yerel sihirbazda parolalı ilk yönetici hesabı.
- [x] Parolalı panel için Node.js üretim rehberi ve yerel ayar denetimi.

## İlk ürün talebiyle kapsam karşılaştırması

İlk 22 bölümdeki ürün hedefleri aşağıdaki kabul kontrolleriyle izlenir. Üstteki maddelerin sayısı, ürünün tamamlanma oranını göstermez. Açık maddeler geliştirme veya ek doğrulama gerektirir. Ayrıntılı kanıtlar FEATURE_MATRIX.md ve TEST_REPORT.md içindedir.

| Bölüm | Mevcut dayanak | Açık kabul kontrolleri |
|---|---|---|
| 1–5 · Temel ve mimari | Yerel proje, SQLite, klasik ve kompakt çalışma alanı yedeği, ekip ve bağımsız çıktı testleri | İki tarihî sürümün 16 örnek kaydı güncel üç motorda açıldı. Yerel depolama çakışmaları, izin durumları, mobil kayıt uyarısı ve yatay ekranda kurtarma üç motorda sınandı. Eski tarayıcılar ve fiziksel cihazda depolama sınırı açık. |
| 6 · Studio merkezi | Proje işlemleri, yerel arşiv, ortak ekip merkezi, şablon, müşteri, medya ve etkinlik | Onaylı statik ZIP teslimi, yetki ve sürüm kontrolleri üç motorda geçti. |
| 7 · Kimlik | Davet, oturum, roller, içerik kısıtlamaları, proje başına farklı roller, Studio tasarımcısı ve site yayıncısı | Rol geçişleri, davet, oturum ve geri yükleme üç motorda geçti. |
| 8 · Editör | Katmanlar, seçim, ızgara, cetvel, çoklu kılavuzlar, kaydırma, kart döndürme, bağlam menüsü, kart, kapak ve iletişim biçimleri, bölüm varyantları ve ayrık ekran değerleri | WebKit önizlemesinde bölüm ekleme, sayfa geçişi ve Katmanlar üzerinden satır içi metin düzenleme düzeltildi. Alt öğe biçimleri ve iç içe düzen dört çıktıda doğrulandı. Sunucu işlevleri yalnız sunuculu pakette çalışır. |
| 9 · Tasarım | 24 sektör, üçer başlangıç, kapak incelemesi, tasarım favorileri, üçer menü ve alt bilgi biçimi | 72 tam sayfa mobil ve masaüstünde küçük görseller üzerinden incelendi. Başlık, açıklama ve alt bağlantı taşma kontrolleri üç motorda geçti. |
| 10 · Kütüphane | Arama, kategori, önizleme, sürükleme, sekmeler, zaman çizelgesi, pencere, çekmece, geniş menü ve bülten formu, çift onay ve yetkili liste yönetimi | Gerçek posta altyapısı denenmedi |
| 11 · Site paneli | Talepler, stok, blog, hesap, kampanya, sayfa metni, ana menü, bağımsız içerik sayfaları, kapak medyası, yeni ürün, arşiv ve ürün metinleri ve sunucuda site sahibine özel yedek yönetimi | Yerel HTTPS ters vekiliyle doğrulandı. Canlı sunucuya dağıtım yapılmadı. |
| 12–13 · Hesap ve mağaza | Hesap, sepet, sipariş, iade, indirim, kargo, ilgili ürünler, hesap içi bildirim tercihleri ve onaylı ürün yorumları | Mağaza, müşteri ve iade senaryoları üç motorda geçti. Gerçek ödeme alınmadı. |
| 14 · CMS | Panelde yeni kart ve ayrıntı adresi, şema ve alan değerleri, bölüm kaynağı, ayrıntı sayfası, zamanlanmış blog, rezervasyon başına kişi sınırı, oda tipi bazında gecelik takip ve bakım, görselli kartlar | Dört sektörde yayın ve rezervasyon regresyonu geçti. Emlak ve portfolyo ayrıca sınandı. |
| 15 · Medya ve hareket | Görsel kopyalama, kırpma, AVIF, mevcut efektler, GLB ve glTF ürün modelleri, ilk tıklamada görüntüleyici yükleme ve sayfalar arasında isteğe bağlı 3B veri paylaşımı | Dokulu GLB ve glTF üç motorda, 38.400 üçgenli modelin sadeleştirilmiş görünümü Firefox ve Chromium’da doğrulandı. Fiziksel cihaz denemesi açık. |
| 16 · SEO ve erişim | Site haritası, sayfa üst verileri, düzene göre CSS seçimi, örnek Lighthouse ölçümleri | Beş sunuculu örnek ölçüldü. Klavye tercihi, odak sırası ve koyu tema dahil 26 görünüm üç motorda tarandı. Ekran okuyucu ve fiziksel telefonda WCAG 2.2 AA incelemesi açık. |
| 17 · Teslim | HTML, ZIP, Node, Docker ve kurulum yardımcısı | Temiz kurulum ve geri yükleme güncel pakette doğrulandı. YunoHost ileri aşamada |
| 18–22 · Kalite ve süreklilik | Otomatik testler, ekran görüntüleri, sürüm kayıtları | [Tarayıcı matrisi](QA_MATRISI.md) tamamlandı. Fiziksel cihaz, ekran okuyucu ve elle erişilebilirlik incelemesi açık. |

## Yeni teslim kapsamı

İlk planın yüzdesi bu ek kapsamın tamamlanmasını göstermez. Sıra ve ilerleme aşağıda ayrıca izlenir.

- [x] Yerel simge motoru, çizim, ayrı favicon, marka ZIP ve PDF, yedek ve çıktılar.
- [x] GitHub tasarım araştırması ve iki Türkçe proje becerisi.
- [x] Doğal dille yerel oluşturma, eksik bilgileri sorma, üç önizleme, düzenleme, marka ve sosyal paylaşım görseli.
- [x] İsteğe bağlı Ollama, OpenRouter, OpenAI, Gemini ve uyumlu hizmetler. Bütçe, önbellek ve veri denetimi.
- [x] Metin, çeviri, SEO, logo talimatı ve kullanıcı onaylı isteğe bağlı görsel üretimi.
- [x] Şablon, editör ve panel görsel iyileştirmeleri ve ilk 22 bölümün kapsam karşılaştırması. Düğün tasarımları, açık ve koyu editör ve tek proje görünümü incelendi. Diğer sektörlere ilişkin kabul kapsamı üstteki tabloda.
- [x] Gerçek yerel Qwen modeliyle SEO önerisini ve hatalı yanıtın elenmesini dene. Uzak sağlayıcı kontrolü aşağıda ayrı izleniyor.

### Editör ve model doğrulama ayrıntıları

- [x] Açık ve koyu editör, proje merkeziyle uyumlu vurgu rengi ve mobil bölüm seçimi.
- [x] Arama başlığı ve açıklamasını uygulamadan önce düzenleyebilme.
- [x] OpenAI uyumlu yerel sunucuda gerçek Qwen yanıtı ve önbellek deneyi.
- [x] Yerel Ollama ve Qwen ile gerçek tarayıcı deneyi.
- [ ] Uzak sağlayıcıların kendi sunucularında doğrulama. Ücretli istek yapılmayacak.
- [x] Çevrilmiş kapak metinlerine ayrı dil ve yön bilgisi ekle. Türkçe varsayılanı ve eski çıktıyı koru.

### Ortak sağlayıcı hesabı

- [x] Ekip yöneticisinin anahtar eklemesi, değiştirmesi ve silmesi.
- [x] Aktif ekip üyelerinin kişisel anahtar olmadan ve paylaşım onayıyla model kullanması.
- [x] Sabit sağlayıcı adresleri, şifreli kayıt, sunucu kotası ve anahtarsız yedek.

### İlk kullanım ve yayın kalitesi

- [x] Ürün ana sayfasından düzenlenebilir şablona ve tarife doğrudan erişim.
- [x] Altı fotoğraf ve portföy kompozisyonu, yerel Sora ve Fraunces.
- [x] Izgaraya dönüştürmeden kart sırası değişimi, Esc, geri alma, yeniden açma.
- [x] Mimarlık ve otel sektörlerinde görsel içerik, tipografi ve mobil kırpma incelemesi.

- [x] 24 sektöre ait görsel seçimleri ve 10 düzenin başlık ölçekleri.
- [x] Kişisel kapak ve yerel palet ile site kurulumunu karşılaştırma ekranına bağlama.

## Editöre hızlı başlangıç
- [x] Boş sayfada sıfır bölümle kaydetme ve eski proje doğrulamasını koruma.
- [x] Boş alana ve hedef bölümün iki tarafına bırakma, tıklayarak ekleme, üst ve alt bilgiyi açma.
- [x] Şablon, yeni proje ve açık sayfa için ortak bilgi formu.
- [ ] Dokunmatik cihazda uzun basıp sürüklemeyi fiziksel cihazla sınama.

## Sektör üretimi
- [x] 24 sektörün ana sayfa seçkisini, ek bölümünü ve farklı varsayılan kapaklarını doğrula.
- [x] 72 hazır tasarımda ortak bölüm düzenini ve örnek görselleri güncelle.
- [x] Seçkide kaynak verilerini takip etmek isteyenler için mevcut bağlı koleksiyon desteğini fiyat ve takvim alanlarına genişlet.

- [x] 24 sektörün sihirbaz ve katalog kapaklarını birbirinden ayır, tekrarları otomatik testle denetle.

- [x] Üst çubuğun rengini menü biçiminden ayır ve ziyaretçiye isteğe bağlı kalıcı gündüz/gece seçimi sun.

- [x] Üst çubuk için fotoğraftan renk seçimi, logo sunumu ve iki görünümün bağımsız zeminlerini ekle.

- [x] Sektöre göre iç sayfa üretimi, üç kapak seçeneği, bağımsız sayfa renkleri, dört yüksek çözünürlüklü görsel, hızlı kurulum ve mobil önizleme tutamacı.
- [x] Klinik, otomotiv, kuaför, hukuk ve spor kapaklarını yenile, mobil kopyaları ve paket boyutunu kontrol et.
- [ ] Gerçek kullanıcılarla görev tamamlama sürelerini ölç.

## Tarifle oluşturma ve kabul denetimi

- [x] Sektör ile fotoğraf isteğini ayır, anahtar kelimeleri işletme adından bağımsız incele.
- [x] Sekiz tarifte içerik, marka, sektör önceliği, üç seçenek ve üç ekran genişliğini tara.
- [x] Üç sunuculu çıktıda ana sayfanın eşzamanlı okumalarda aynı kaldığını doğrula.
- [x] Tarifte özel ürün listesi, ekip üyeleri ve gerçek fiyatları yapılandırılmış girdiyle eşleştir.
- [ ] Mevcut şablonlardan ayrı olarak tarifle üretilen tüm alt sektörleri gerçek katılımcılarla değerlendir.
