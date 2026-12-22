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
