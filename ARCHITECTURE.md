# Mimari

## Ürün sınırları

- Yerel Studio, index.html içindeki sıralı betiklerle veya bunların tek dosyaya gömülmüş eşdeğeriyle çalışır. Kullanıcı hesabı gerekmez. build.mjs kaynakları okuyarak FormaStudio.html üretir.
- Ekip Studio, team.mjs ile aynı taşınabilir editörü ekip kipinde sunar. SQLite çalışma alanı, üye ve revizyonları ayırır. Ekip kipinde yerel projeler kendiliğinden aktarılmaz.
- İşletme yönetimi ve ziyaretçi uygulaması üretilen sunuculu pakette çalışır. service.js sunucu kaynaklarını oluşturur. Yönetici ve müşteri verileri Studio üyeliklerinden ayrıdır.
- engine.js ve experience.js yayın görünümünü, export.js statik ve kaynak paketlerini hazırlar. Proje yedeği özel içerik taşır ve yayın çıktısı olarak dağıtılmaz.

## Veri akışı

Proje şeması sürüm 2. model.js eski sürümü dönüştürür ve desteklenen alanları doğrular. Yerel kayıtta IndexedDB içindeki forma-studio / workspace / v2 kullanılır. IndexedDB açılamadığında localStorage kullanılır. Projeler ile üst veriler aynı dizin sırasındadır. Ekran filtreleri bu sıralamayı değiştirmemelidir.

Çalışma alanı JSON türü forma-workspace-1. İçe aktarma mevcut projelere kopyalar ekler. Düzenlenme zamanı yalnızca içerik değişikliğinde yenilenir. Geri alma zinciri aktif projeyle sınırlıdır. Adlandırılmış sürümler yerel üst veridedir. Kalıcı kimliklere geçmeden önce eski JSON örnekleriyle dönüşüm testi eklenmelidir.

## Kararlar

Tarayıcı API'leri ve mevcut derleyici korunur. Yeni çalışma zamanı bağımlılığı eklemeden önce lisans, paket boyutu, çevrimdışı çalışabilirlik ve bakım yükü belgelenir. Ekip veya müşteri hesaplarına geçiş mevcut anahtarların otomatik olarak yönetici yetkisi kazanmasına yol açmamalıdır.

## Yerel kayıt tutarlılığı

IndexedDB çalışma alanında v2 kaydıyla aynı işlem içinde ayrı bir revision sayacı tutulur. Eski kayıtlarda sayaç sıfır kabul edilir. Yazma işlemi okunan sayacı en son açılış veya başarılı yazma değeriyle karşılaştırır. Çakışmada sekme geçici çalışmaya geçer. Başarı yalnız işlem tamamlandığında gösterilir. localStorage yedek yolunda bu atomik karşılaştırma yoktur.

Normal içe aktarma bir bozuk proje varsa tüm dosyayı reddeder. Açılışta kurtarma ayrı bir akıştır. Sağlam projeler ve onlara ait üst veriler özgün sıra ilişkisiyle alınır, geçici oturum otomatik kayıt yapmaz.

## Yerel şablonlar

Çalışma alanındaki isteğe bağlı templates dizisi ad ve doğrulanmış proje kopyalarından oluşur. Eksik dizi boş kabul edilir. Yeni şablon, içe alınan şablon ve şablondan üretilen her proje aynı temizleme işleminden geçer. Müşteri dizini mevcut projelerdeki müşteri adlarından türetilir. Hesap veya izin kaydı oluşturmaz.

## Medya

Çalışma alanındaki isteğe bağlı media dizisi ad, klasör, alternatif metin ve yerel görsel verisi içerir. model.js yalnız desteklenen gömülü resim biçimlerini kabul eder. Birleştirmede aynı veri için önceki kayıt korunur. Kullanıcı bir resmi seçince proje kendi kopyasını alır. Kütüphane proje yayın verisinin parçası değildir. Bu tasarım eski tek dosya biçimini korur, büyük arşivlerde depolama maliyeti ölçülmelidir.

## Proje etkinlikleri

Üst verideki activity dizisi son 100 işlem türü ve zaman damgasını içerir. Bilinmeyen işlem türleri, geçersiz tarihler ve fazladan alanlar içe alınmaz. Adlar gösterim sırasında projenin güncel verisinden okunur. Proje JSON dosyasına veya yayımlanan sayfalara katılmaz. Bir çalışma alanı kopyalandığında özgün etkinlik dizisi korunur.
