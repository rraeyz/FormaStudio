# FormaStudio başlangıç incelemesi

Başlangıç revizyonu `e432e13`. Çalışma ağacı temizdi. Node 24.22.3 ile 375 test geçti. Taşınabilir dosya kaynaklarla eşleşti. Compose yapılandırması doğrulandı. Bu kontrol çalışan konteyner kanıtı sağlamaz.

## Bulgular

- Çalışma alanı içe aktarımı aktif kopyanın tarihini yeniliyordu. Sabit tarihli bir yedekle hem IndexedDB hem bellek testinde tekrarlandı. İlk düzeltme `fbe0865`.
- İki tarayıcı senaryosu yönetilen Chromium'un yerel dosya kısıtında duruyordu. HTTP ve doğrudan dosya açılışı ayrı sınanmalı.
- Masaüstü ve telefon görüntülerinde tuval, sekmeler ve form birlikte çalışıyor. Başlangıç sürümünde proje yönetimi bir iletişim kutusunda. Arşiv yok. Yedek işlemleri proje listesinin sonunda.
- Kayıt tek bir çalışma alanı nesnesi kullanıyor. Büyük görseller, sürüm kopyaları ve eşzamanlı sekmeler veri kaybı açısından öncelikli test konuları. Bozuk bir projenin bütün çalışma alanını geçici oturuma düşürmesi kurtarmayı zorlaştırıyor.
- Ekip hizmeti iki role ve süreli anahtarlara dayanıyor. İşletme hizmetinin talepleri ve müşteri takibi tam bir kullanıcı hesabı sağlamıyor.
- Yatay taşma testi görsel çeşitlilik, okunabilirlik veya erişilebilirlik puanı ölçmüyor. Sektör kompozisyonlarına bağımsız görsel inceleme gerekiyor.

Güncel kapsam için FEATURE_MATRIX.md, test kanıtları için TEST_REPORT.md ve devam adımları için PROGRESS.md kullanılır.

## İşletme paneli güncellemesi

Önceki panel her hizmette mağaza filtrelerini gösteriyordu ve taleplerin yalnızca son durumu saklanıyordu. Yeni sürümde bağımsız mesaj sitesi ve mağaza çıktıları sınandı. Yönetim anahtarı ortak olduğu için geçmişten işlemi yapan kişi belirlenemez. Talep sayfalaması SQLite katmanına taşındı. Stok listesi hâlâ tek yanıtta geliyor. Büyük veri kümesi performansı ölçülmedi.
