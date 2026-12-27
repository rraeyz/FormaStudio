# FormaStudio

Bir sektör seç, tasarım alternatiflerini karşılaştır ve siteni tarayıcıda düzenle. FormaStudio, **çevrimdışı çalışan bir web sitesi editörüdür**. Tek kişilik kullanım için hesap, yapay zekâ API’si, Node.js veya Docker gerekmez.

[**Tek dosyayı indir**](https://github.com/rraeyz/FormaStudio/raw/refs/heads/main/FormaStudio.html) · [Kaynak ZIP](https://github.com/rraeyz/FormaStudio/archive/refs/heads/main.zip) · [Kullanım kılavuzu](KILAVUZ.md) · [Sunucu kurulumu](KURULUM.md) · [AVIF kodlayıcılı sürüm](https://github.com/rraeyz/FormaStudio/raw/main/indir/FormaStudio-AVIF.zip)

![FormaStudio tasarım panelinde Gök Atlası sitesinin canlı önizlemesi](docs/editor.jpg)

## Hemen aç

**Windows, macOS veya Linux** üzerinde `FormaStudio.html` dosyasını indir ve güncel bir tarayıcıda aç. Dosyayı tutacağın klasöre ilk açılıştan önce taşı. Kaynak ZIP indirdiysen önce arşivi çıkar.

### Linux uygulama menüsüne ekle

Projeyi daha önce klonladıysan repo klasöründe şu komutu bir kez çalıştır.

```bash
python3 kur.py
```

İlk kez kuruyorsan Git ve Python 3 bulunan bir terminalde şu komutları çalıştır.

```bash
git clone https://github.com/rraeyz/FormaStudio.git "$HOME/Projeler/FormaStudio"
cd "$HOME/Projeler/FormaStudio"
python3 kur.py
```

Uygulama menüsünde **FormaStudio** ara. Kısayol sırayla Brave, Chromium ve Google Chrome’u kontrol eder. İlk bulduğunda editörü ayrı bir pencere olarak açar. Üçü de yoksa varsayılan HTML uygulamasını kullanır. Kısayol yalnızca kendi kullanıcı hesabına eklenir. Yönetici yetkisi gerekmez.

| İşlem | Repo klasöründe çalıştır |
| --- | --- |
| Varsayılan HTML uygulamasını kullan | `python3 kur.py --tarayici` |
| Git ile güncelle | `git pull --ff-only` |
| Klasörü taşıdıktan sonra kısayolu yenile | `python3 kur.py` |
| Yalnızca menü kısayolunu kaldır | `python3 kur.py --kaldir` |

Güncellemeden önce yedek al. Güncelleme bitince açık editörü kapatıp tekrar aç. Masaüstü kısayolu doğrudan klasördeki `FormaStudio.html` dosyasını kullanır.

## İlk siteni oluştur

1. **Site → + Yeni site oluştur** ile Torna mağazasını, Suma restoranını veya Gök Atlası astronomi örneğini aç. Kendi markan için 24 sektör başlangıcından birini seçebilirsin.
2. **Tasarım → Kodla 3 tasarım üret** ile alternatiflere bak. Aynı başlangıç ve aynı tasarım kodu aynı seçenekleri verir.
3. **Bölümler → Bileşen kütüphanesi** içinden bir bölüm sürükle. Metinleri ve örnek görselleri değiştir.
4. **Kontrol → Sayfaları tara** ile dokuz ekran genişliğinde taşmaları ve eksik görselleri kontrol et.
5. **Dışa aktar** menüsünden ihtiyacına uygun dosyayı seç.

| Amaç | Çıktı |
| --- | --- |
| Tek sayfayı çevrimdışı göstermek | Bu sayfa · HTML |
| Birden fazla sayfayı statik olarak yayımlamak | Tüm site · ZIP |
| HTML, CSS ve kullanılan JS dosyalarını ayrı düzenlemek | Kaynak paketi · ZIP |
| İletişim mesajı, randevu veya sipariş almak | [Sunuculu site · ZIP](KURULUM.md) ve Node.js 24 |
| Projeyi yeniden düzenlemek veya başka cihaza taşımak | Düzenlenebilir JSON yedeği |

## Kayıtlar nerede?

Projeler tarayıcı profiline kaydedilir. **Projeler → Tüm projeleri yedekle** ile klasörleri, favorileri ve yerel sürümleri tek JSON dosyasında sakla. JSON özel müşteri notları içerebilir. Yalnızca site çıktısını yayımla.

- **Projeler görünmüyorsa** önce aynı tarayıcı, profil ve dosya yolunu kullandığını kontrol et. Gizli penceredeki kayıtlar oturum sonunda kaybolabilir.
- **Tarayıcı yerel dosyayı kısıtlıyorsa** repo klasöründe `python3 -m http.server 8000 --bind 127.0.0.1` çalıştır ve [yerel editörü](http://127.0.0.1:8000/) aç. Ctrl+C sunucuyu durdurur. Bu adres ayrı bir kayıt alanı kullanır. Önce JSON yedeğini alıp yeni adreste **Projeler** menüsünden içe aktar.
- **Satış veya rezervasyon için** sunuculu paketi kullan. Statik paket kendi başına sipariş kaydetmez. Gerçek ödeme ve canlı yayın ayrıca yapılandırılmalıdır.

## Proje belgeleri

[Kullanım kılavuzu](KILAVUZ.md) · [Ekip ve müşteri sunucusu](KURULUM.md) · [Test raporu](TEST_REPORT.md) · [Yapılacaklar](TASKS.md) · [Yol haritası](ROADMAP.md) · [Değişiklikler](CHANGELOG.md)

Kaynakları düzenliyorsan taşınabilir sürümü `node build.mjs` ile yeniden oluştur. [Geliştirici testleri](KURULUM.md#geliştirici-doğrulaması) için Node.js 24 ve Python Playwright kullanılır.
