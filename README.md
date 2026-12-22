# FormaStudio

Türkçe, çevrimdışı çalışan statik web sitesi stüdyosu. Jeneratör, sektör içeriklerini ve sayfa düzenlerini belirlenmiş kurallarla birleştirir. Hesap, ücretli API veya yapay zekâ modeli gerektirmez.

## Çalıştırma

- [FormaStudio.html dosyasını indir](https://github.com/rraeyz/FormaStudio/raw/refs/heads/main/FormaStudio.html) ve güncel bir tarayıcıda aç. Taşınabilir sürümün tüm kaynakları bu dosyada.
- Alternatif olarak [kaynak ZIP dosyasını](https://github.com/rraeyz/FormaStudio/archive/refs/heads/main.zip) indir, klasöre çıkar ve **index.html** dosyasını aç. Bu sürümde JS ve CSS dosyalarını bir arada tut.
- Yerel dosya erişimi kısıtlı tarayıcılarda proje klasöründen `python -m http.server 8000 --bind 127.0.0.1` çalıştır ve [yerel editörü](http://127.0.0.1:8000) aç.

## İlk site

1. **Site → Yeni site oluştur** ile sektör, marka, açıklama ve iletişim bilgilerini gir. Tek sayfa veya bağlantılı üç sayfa seç. Örnek içerik gerçek işletme verisi değildir. Tüm fiyatları, tarihleri ve diğer örnekleri kontrol et.
2. **Sayfalar** ile menü adlarını ve sayfa sırasını düzenle. İlk sayfa her zaman index.html olur. Düğmeyi ilk içerik bölümüne veya sonraki sayfaya bağlayabilirsin.
3. **Bölümler** ile yeni bileşen ekle. Sürükleyerek veya oklarla sırala. Başlık, açıklama ve görselleri düzenle. Desteklenen tarayıcılarda önizlemedeki bölüme tıklayarak editörünü açabilirsin.
4. **Tasarım** ile sayfa düzenini, başlık tipografisini, kapak çizimini ve rengi seç. Yeni kombinasyon düğmesi metin ve yüklenen fotoğrafları korur.
5. **Müşteri** bölümündeki proje adı, teslim durumu, müşteri ve özel notlar web sitesinde yer almaz. Sürüm kopyası, projeler listesinde bağımsız ve düzenlenebilir bir kopya oluşturur.
6. **Kontrol** ile metin ve görsel açıklaması uyarılarını incele. Sayfaları tara düğmesi 360, 768 ve 1440 pikselde yatay taşmayı ve görsel yüklemesini sınar. Renk, okunabilirlik, görsel lisansları ve içerik doğruluğu için ayrıca insan kontrolü gerekir.
7. **Dışa aktar** menüsünden çıktı al.

| Çıktı | İçerik |
| --- | --- |
| Site ZIP | Birbirine bağlı HTML sayfaları, tekilleştirilmiş yerel görseller. Geçerli HTTPS site adresi girildiğinde sitemap.xml ve robots.txt eklenir. |
| Tek HTML | Aktif sayfa, gömülü görseller ve sayfa içi gezinme. Diğer sayfalara gerek kalmaz. |
| JSON | Düzenlenebilir proje, görseller ve özel müşteri bilgileri. Yayımlama. |

ZIP paketinin içeriğini klasör yapısını koruyarak statik sunucuna taşı. Editör dosyalarını sunucuya yüklemek gerekmez. Alt dizine kurarken site adresine dizini de ekle. Robots.txt dosyası alan adı kökünde kullanılır.

## İçerik ve tasarım

Etkinlik, restoran, SaaS, portföy, dergi, kurumsal, eğitim ve ürün vitrini için hazır başlangıçlar vardır. Panorama, Dergi, Vitrin, Afiş, Sinema, Katalog, Tuval ve Stüdyo düzenleri kullanılabilir.

Kapak ve iletişim her sayfada bulunur. Takvim, menü, hizmet kartları, galeri, yazılar, ders planı, ürünler, metin ve fotoğraf, sorular, paketler, yorumlar, rakamlar ve ekip bölümleri eklenebilir. Görseller JPEG, PNG veya WebP olarak yüklenir. Dosya sınırı 12 MB, dönüştürme sırasında uzun kenar en fazla 1800 pikseldir.

## Kayıt ve sınırlar

- Projeler bu cihazın tarayıcı profilinde IndexedDB ile saklanır. Kullanılamıyorsa yerel depolama denenir. İlk sürümün kayıtları aynı tarayıcı adresinde veya JSON aktarımıyla okunabilir.
- Depolama temizlenirse, gizli oturum kapatılırsa veya dosya adresi değişirse kayıtlar erişilemez olabilir. Düzenli olarak JSON yedeği al. Aynı projeyi birden fazla sekmede düzenleme.
- Ödeme, randevu, öğrenci girişi, sunucu tarafı form, çok kullanıcılı hesaplar, bulut eşitleme ve otomatik dağıtım yoktur. Ürün ve eğitim sayfaları tanıtım içindir. İletişim bağlantıları ziyaretçinin kendi e-posta veya telefon uygulamasını kullanır.

## Geliştirme ve test

Node.js 22 ile, ek npm bağımlılığı olmadan çalıştırılabilir.

```sh
node build.mjs
node --test test.mjs tests/*.mjs
```

Kaynaklarda değişiklikten sonra tek dosyalı sürümü yeniden üret. test.mjs HTML üretimini, tests/site.mjs proje doğrulama ve dışa aktarımı, tests/editor.mjs tarayıcıdan bağımsız editör durum geçişlerini sınar.

Chrome veya Chromium ile Python Playwright kuruluysa `python tests/browser.py` komutu geçici bir yerel sunucuda etkileşim, tarayıcıda kayıt, dosya aktarımı ve ekran genişliği testlerini çalıştırır. Ekran görüntüleri test-output dizinine yazılır. GitHub Actions iş akışı bu testleri ve taşınabilir sürümün güncelliğini kontrol etmek üzere tanımlıdır.
