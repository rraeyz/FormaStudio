# FormaStudio

Türkçe, çevrimdışı çalışan tek sayfalık site editörü. Yapay zekâ, hesap, ücretli API ve derleme gerektirmez. İlk sürüm deneysel aşamadadır.

## Başlangıç

1. [Kaynak kodunu ZIP olarak indir](https://github.com/rraeyz/FormaStudio/archive/refs/heads/main.zip) ve klasöre çıkar.
2. Klasördeki **index.html** dosyasını güncel bir masaüstü tarayıcısında aç. JavaScript ve CSS dosyalarını aynı klasörde tut.
3. İçerik sekmesinden bir sektör seç. Örnek marka, tarih, fiyat ve e-posta değerlerini güncelle. Her içerik satırını `etiket | başlık | açıklama` biçiminde yaz.
4. Tasarım sekmesinde sayfa düzenini, kapak çizimini, vurgu rengini ve bölüm sırasını değiştir. Kendi JPEG, WebP veya PNG kapağını da yükleyebilirsin.
5. Önizlemeleri ve Kontrol sekmesini incele. **HTML indir** ile sitenin tek dosyalık çıktısını al. Editör klasörünün dışında sakla.
6. Yayınlamak için yalnızca çıktıdaki index.html dosyasını statik sunucuna kopyala. Editör dosyalarını veya müşteri yedeklerini yayımlama.

Tarayıcı dosya adresinde depolamayı engelliyorsa klasörde `python -m http.server 8000 --bind 127.0.0.1` çalıştır ve [yerel editörü](http://127.0.0.1:8000) aç. Aynı adres ve tarayıcı profilini kullan.

## Projeler

Tarayıcı verilerini temizlemek kayıtları silebilir. Projeler menüsünden düzenli olarak **JSON indir** ile yedek al. JSON dosyası görseli ve iletişim bilgilerini de içerir. Yedekten açmak ayrı bir proje oluşturur. HTML çıktısı düzenleme yedeği yerine geçmez.

## İlk sürümün kapsamı

- Restoran, SaaS, portföy, dergi, kurumsal, eğitim, etkinlik ve ürün vitrini için sekiz örnek içerik seti.
- Panorama, Dergi, Vitrin ve Afiş düzenleri. Tekrarlanabilir SVG kapakları ve gömülü fotoğraf desteği.
- Sabit üç bölüm, sıralama, geri alma, yineleme, tarayıcıda kayıt, telefon ve tablet genişliğinde önizleme.
- Temel metin kontrolleri, sayfa başlığı ve açıklaması. İletişim bağlantısı e-posta uygulamasını açar.

Eğitim ve mağaza örnekleri tanıtım amaçlıdır. Ödeme, rezervasyon, üyelik, çok sayfalı site, sunucu dağıtımı ve müşteri paneli yoktur. Görsel uyum ve erişilebilirlik yayımdan önce ayrıca kontrol edilmelidir.

## Geliştirme

Node.js 20+ ile `node --test test.mjs` çalıştır. Uygulamanın kendisi Node gerektirmez.

- presets.js örnek verileri, art.js çizimleri, engine.js HTML çıktısını, editor.js tarayıcı etkileşimlerini yönetir.
- İlk test hedefi 32 sektör ve düzen eşleşmesinde HTML üretimidir. Tarayıcıda görsel regresyon ve cihaz testleri ayrıca gereklidir.

## Sıradaki çalışmalar

1. Farklı ekranlarda taşma, kapak kırpma ve uzun metin kontrolleri. İçe aktarma ve çıktı için tarayıcı testleri.
2. Restoran menüsü, proje galerisi ve etkinlik takvimi için ayrı bölüm editörleri.
3. Bölüm ekleme, sürükleyerek sıralama, sayfa ağacı ve bağlantılı çok sayfalı ZIP çıktısı.
4. Müşteri bazlı sürüm geçmişi ve isteğe bağlı YunoHost dağıtımı.
