# Fiziksel cihazda kabul kontrolü

Bu kayıt boş bir deneme profili içindir. Gerçek müşteri projesi veya kişisel veri kullanma. Tarayıcının depolamasını temizleme ve cihaz diskini doldurma. Gerçek cihaz, işletim sistemi, tarayıcı, sürüm, ekran okuyucu, test tarihi ve Git sürümünü kaydet. Bir denetim için koşul oluşturulamıyorsa sonucu **denenmedi** olarak bırak.

## Kayıt ve kurtarma

1. Boş profilde Studio’yu aç. **Projeler → Yedeklere git** içinde tarayıcının bildirdiği saklama durumunu not et. Koruma isteği düğmesi varsa yalnızca test profili için dene. Başarı, ret ve erişilemeyen bilgi açıkça ayrılmalı.
2. Görselli bir deneme projesi oluştur. Marka adını değiştir ve **Bu cihazda kayıtlı** iletisini bekle. Uygulamayı arka plana al, geri dön ve sayfayı yeniden aç. Marka ve görsel aynı kalmalı.
3. Aynı adreste ikinci sekmeyi aç. Birincide markayı değiştirip kaydet. İkinci sekmede başka bir ad yaz. Çakışma uyarısı ikinci sekmenin kaydını durdurmalı. Birinci sekmedeki veri korunmalı.
4. İkinci sekmede **Projeler → Tüm projeleri indir · JSON** ile yedek al. Dosyayı ayrı ve boş bir deneme profilinde içe aktar. Sekmeyi yeniden aç. İkinci ad ve görsel korunmalı. İlk profil ilk sekmedeki adı tutmalı.
5. Bir deneme cihazında sistemin desteklediği site kotası varsa sadece test adresine düşük kota uygula. Kayıt reddedildiğinde önceki kaydın açılmasını ve bekleyen değişikliğin indirilebilmesini denetle. Kotayı eski değerine getir, **Kaydı tekrar dene** düğmesine dokun. Yeniden açınca bekleyen değişiklik görünmeli. Uygun kota denetimi yoksa bu adımı doğrulanmış sayma.

## Erişilebilirlik ve gezinme

Deneme projesini, Studio’yu ve bağımsız siteyi ayrı değerlendir. Aşağıdaki örnekler tam WCAG denetiminin yalnızca bir parçasıdır.

| Denetim | Beklenen davranış |
|---|---|
| VoiceOver veya TalkBack | Başlıklar sırayla okunur. Düğmelerin adı ve durumu, uyarılar ve hata iletileri anlaşılır. |
| Klavye ve odak | Panel geçişi, menüler, açılır pencereler ve geri dönüş çalışır. Odak görünür kalır, sabit başlık altında kaybolmaz. |
| Dokunma | 24 CSS piksel hedef veya yeterli aralık sağlanır. Sürükleme gereken işlemler düğmelerle de tamamlanır. |
| Büyütme ve yön | 320 CSS piksel, büyük yazı, yatay ve dikey yönlerde kontroller erişilebilir. Form alanları sanal klavye altında kalmaz. |
| Hareket ve renk | Hareket azaltma açıkken içerik açılır. Renk dışında metin veya simge ile durum belirtilir. Metin, kontrol ve odak kontrastını ayrı ölç. |
| Örnek site | Menü, galeri, 3B ürün, sepet, hatalı form ve düzeltme akışları denenir. Ödeme için yalnızca yerel benzetim kullan. |

Her bulguya ekran adı, adımlar, beklenen ve gözlenen sonuç, kişisel verisiz kanıt ve düzeltme sonrası tekrar sonucu ekle. Fiziksel cihaz doğrulamasını otomasyon raporundan ayrı tut.
