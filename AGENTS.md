# FormaStudio geliştirme rehberi

- Türkçe arayüzü, çevrimdışı çalışmayı ve eski proje dosyalarını koru. Yeni alanları model.js doğrulamasından geçir.
- Tek dosyalı editörü doğrudan değiştirme. Kaynakları düzenleyip node build.mjs ile yeniden üret.
- Özel müşteri notları, teklif ve çalışma alanı bilgilerini yayın çıktılarından uzak tut. Gerçek anahtarları, SQLite kayıtlarını veya müşteri yedeklerini Git'e ekleme.
- Node.js 24 ile node --test test.mjs tests/*.mjs çalıştır. Tarayıcı için tests/browser.py ve tests/layouts.py komutlarını KURULUM.md içinde bulabilirsin.
- Ödeme denemelerinde yerel sahte verileri kullan. YunoHost entegrasyonu ve gerçek dağıtım bu aşamanın dışında.
- Doğrulanan ilerlemeyi CHANGELOG.md, TASKS.md ve TEST_REPORT.md içinde güncelle. Test edilmemiş akışları açıkça ayır.
