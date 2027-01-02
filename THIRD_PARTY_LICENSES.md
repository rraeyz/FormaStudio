# Üçüncü taraf kaynaklar

Taşınabilir editör ve statik siteler hesap sunucusunun bağımlılıklarını içermez. Müşteri hesabı seçilen sunuculu mağazada Better Auth 1.7.32 (MIT) ve Nodemailer 11.1.0 (MIT-0) npm ile kurulur. Lisans metni aşağıdadır. Tarayıcı testleri geliştirme ortamında çalışır. Test araçları ve tarayıcı ikilileri üretilen site paketlerine dahil edilmez.

| Araç | Kullanım | Lisans kaynağı |
|---|---|---|
| axe-core 4.14.1 | Yalnız yerel test ve CI, uygulama ve çıktılara eklenmez | [MPL-2.0](https://github.com/dequelabs/axe-core/blob/v4.14.1/LICENSE) |
| Lighthouse 13.9.1 | İsteğe bağlı yerel ölçüm, çıktıya eklenmez | [Apache-2.0](https://github.com/GoogleChrome/lighthouse/blob/v13.9.1/LICENSE) |
| Playwright Python | Tarayıcı testleri | [Apache-2.0](https://github.com/microsoft/playwright-python/blob/v1.52.0/LICENSE) |
| Node.js 24 | Derleme, test, isteğe bağlı sunucu | [Node.js lisansı ve bileşen bildirimleri](https://github.com/nodejs/node/blob/v24.x/LICENSE) |

Mevcut gömülü görsellerin kaynakları ve yeniden dağıtım koşulları ayrıca doğrulanmalıdır. Yeni kaynaklar için köken, sürüm, lisans metni, atıf zorunluluğu ve dağıtıldığı paket kaydedilir.

## İsteğe bağlı ekip hesabı sunucusu

Better Auth 1.7.32 ve bağımlılıkları yalnızca hesap modu için kurulur. Sürüm ve paket bütünlük bilgileri accounts/package-lock.json içindedir. MIT bildirimleri kurulan paketler içinde dağıtılır.

| Paket | Sürüm | Lisans |
|---|---|---|
| @better-auth/core | 1.7.32 | MIT |
| @better-auth/drizzle-adapter | 1.7.32 | MIT |
| @better-auth/kysely-adapter | 1.7.32 | MIT |
| @better-auth/memory-adapter | 1.7.32 | MIT |
| @better-auth/mongo-adapter | 1.7.32 | MIT |
| @better-auth/prisma-adapter | 1.7.32 | MIT |
| @better-auth/telemetry | 1.7.32 | MIT |
| @better-auth/utils | 0.5.3 | MIT |
| @better-fetch/fetch | 1.3.3 | MIT |
| @noble/ciphers | 2.5.0 | MIT |
| @noble/hashes | 2.5.1 | MIT |
| @standard-schema/spec | 1.1.0 | MIT |
| better-auth | 1.7.32 | MIT |
| better-call | 1.4.6 | MIT |
| defu | 6.1.7 | MIT |
| jose | 6.3.1 | MIT |
| kysely | 0.29.10 | MIT |
| nanostores | 1.5.5 | MIT |
| rou3 | 0.9.2 | MIT |
| set-cookie-parser | 3.2.3 | MIT |
| zod | 4.6.7 | MIT |

### Better Auth lisans metni

The MIT License (MIT)
Copyright (c) 2024 - present, Bereket Engida

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the “Software”), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.

## Nodemailer 11.1.0 · MIT-0

Bülten formu ve mesaj kutusu bulunan sunuculu çıktılarda SMTP doğrulaması aynı sürümü kullanır. Yerel posta denemesi Node.js dosya sistemini kullanır.

İsteğe bağlı Studio ve müşteri hesabı sunucularında SMTP teslimatı için kullanılır.

Copyright (c) 2011-2023 Andris Reinman

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## İsteğe bağlı AVIF sürümü

- [@jsquash/avif 2.1.1](https://www.npmjs.com/package/@jsquash/avif/v/2.1.1) paketindeki LICENSE dosyası Apache-2.0. Derleyici yalnızca tek iş parçacıklı avif_enc.js ve avif_enc.wasm kodlayıcısını ve varsayılan ayarları kullanır. Apache lisansı ve bildirimler HTML içinde avif-notices öğesindedir.
- [libavif 1.0.1](https://github.com/AOMediaCodec/libavif/blob/v1.0.1/LICENSE) ve içerdiği bileşenler için [lisanslar](avif/notices/libavif.txt), AOM için [BSD lisansı](avif/notices/libaom.txt) ve [patent koşulları](avif/notices/libaom-patents.txt) pakete eklenir.
- wasm-feature-detect 1.10.1 (Apache-2.0) npm bağımlılığıdır. Çıktıya eklenmez.
- Standart FormaStudio.html ve dışa aktarılan siteler bu kodlayıcıyı içermez. avif/package-lock.json sürüm ve bütünlük değerlerini sabitler.

## Yerel 3B ürün görüntüleyicisi

[Three.js 0.188.0](https://www.npmjs.com/package/three/v/0.188.0) ve aynı paketteki GLTFLoader MIT lisansıyla dağıtılır. Bildirim, modelviewer.js ve 3B model kullanan ziyaretçi paketlerinde bulunur. Doğrulanan kaynak viewer/node_modules/three/LICENSE dosyasıdır. [esbuild 0.28.2](https://www.npmjs.com/package/esbuild/v/0.28.2) sadece görüntüleyiciyi derler. Sürümler ve bütünlük değerleri viewer/package-lock.json dosyasındadır. Test vazosunun geometrisini tests/product_models.py oluşturur.

### Three.js

The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

### esbuild

MIT License

Copyright (c) 2020 Evan Wallace

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Tasarım araştırması

GitHub üzerindeki anthropics/skills frontend-design (Apache-2.0), pbakaus/impeccable (Apache-2.0) ve vercel-labs/agent-skills web-design-guidelines (lisans aktarımı yapılmadı) yaklaşımları incelendi. .agents/skills içindeki Türkçe beceriler özgün metinlerdir. Harici betik, beceri dosyası veya görsel dağıtılmıyor.

## Yerel model deneyi

[llama.cpp b13837](https://github.com/ggml-org/llama.cpp/blob/b13837/LICENSE) (MIT) ve [Qwen2.5-0.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) (Apache-2.0, Q4_K_M) yalnız yerel bağlantı testinde kullanıldı. Çalıştırıcı ve model ağırlıkları proje veya teslim paketlerine eklenmedi.

[Ollama v0.40.26](https://github.com/ollama/ollama/blob/v0.40.26/LICENSE) (MIT) yerel bağlantı sınamasında kullanıldı. Dağıtıma dahil edilmedi.

## Yerel yazı tipleri ve tasarım rehberleri

- [Sora](https://github.com/sora-xor/sora-font), Copyright 2019 The Sora Project Authors. Fontsource Variable 6.0.2, Latin ve Latin Extended, SIL OFL 1.1. Ana sayfa kopyasının lisansı home/Sora-OFL.txt içindedir.
- [Fraunces](https://github.com/undercasetype/Fraunces), Copyright 2018 The Fraunces Project Authors. Fontsource Variable 6.0.3, Latin ve Latin Extended, SIL OFL 1.1.
- typefaces.js içindeki iki ailenin özgün lisansları ilgili CSS ile yayımlanır. Yazı dosyaları değiştirilmedi.
- [Taste Skill](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca), MIT, Copyright 2026 Leonxlnx. Seçilen kaynaklar ve Türkçe yönerge .agents/skills/design-taste-frontend dizinindedir.
- [Impeccable](https://github.com/pbakaus/impeccable/tree/98b3a9d307d5e2477bac5fba66b557c8728bf3ad), Apache-2.0. Seçilen rehberler, lisans, bildirimler ve Türkçe yönerge .agents/skills/impeccable-layout dizinindedir. İki rehber de yalnız geliştirmede kullanılır.

## Sektör örnekleri

`photos.js` içinde `photoSets.editorial` grubundaki 87 WebP (42 mevcut görsel ve 45 yeni kapak) bu sürümün temsili örnekleri olarak üretildi. Dış stok servisi veya indirme bağlantısı kullanılmadı. Bu görüntüler belirli bir işletme, hizmet, mülk ya da ürün hakkında kanıt olarak kullanılmamalıdır. `art.js` içindeki çalışma takvimleri yerel SVG çizimleridir. Önceden eklenen görsellerin kaynak kayıtları bu grubun dışındadır.

Otel avlusu, karlı dağ evi, beton saçaklı konut ve dağ yürüyüşü için dört temsili kapak yeniden üretildi. Her biri 1536 × 1024 piksel WebP olarak çevrimdışı pakete gömüldü. Önceki dört görselin yerini aldılar. Bu örnekler gerçek işletmelerin fotoğrafları değildir.

Bu dört kapağın 768 × 512 piksel mobil kopyaları aynı görsellerden yerel olarak küçültülmüş WebP dosyalarıdır.

İncir ağacı altında kahvaltı, Boğaz manzaralı salon ve siyah beyaz portre bu sürüm için üretilen temsili fotoğraflardır. Eski üç örneğin yerini aldı. Her birinin 1536 × 1024 ve 768 × 512 piksel WebP kopyaları photos.js içinde yer alır. Dış stok hizmetine bağlanılmaz.

Kıyı hattı ve seyahat örneğindeki yelkenli fotoğrafı bu sürüm için yeniden üretildi. photos.js içindeki 1536 × 1024 ve 768 × 512 WebP kopyaları aynı kaynaktan gelir.

Betonarme şantiye, kırmızı galeri enstalasyonu, teleskoplu grup ve kabartmalı ambalaj bu sürüm için üretildi. photos.js içinde önceki dört örneğin yerine 1536 × 1024 ve 768 × 512 boyutlarında WebP sürümleri bulunuyor.

Tarifle oluşturulan kahve dükkânı, takı ve giyim mağazası için üç temsili görsel üretildi. Çömlekçi, gezegen illüstrasyonu ve baskı masası kapakları da yenilendi. photos.js içinde kahve 1536 × 1024 ve 768 × 512, diğer beş görsel 1248 × 832 ve 720 × 480 WebP olarak saklanıyor. Harici görsel bağlantısı gerekmiyor.

### Sektör kapakları

Klinik, otomotiv, kuaför, hukuk ve spor için bu sürüme özel temsili görseller üretildi. İlk dört WebP 766 × 510, pist görseli 1536 × 1024 pikseldir. Küçük sürümler aynı görsellerin yerel türevleridir. Gerçek işletme veya kişi referansı olarak kullanılmamalıdır.

Yerel SEO denemesinde [node-llama-cpp 3.22.5](https://www.npmjs.com/package/node-llama-cpp/v/3.22.5) ve aynı sürümde @node-llama-cpp/linux-x64 (MIT) geçici dizinde çalıştırıldı. Dağıtımda bu bağımlılıklar yoktur.

## Kilitli paket denetimi

accounts, viewer ve avif altında kurulu 26 zorunlu npm paketinin lisans dosyaları [paket bildirimlerinde](docs/paket-lisanslari.txt) birleştirildi. Üç dizinde kilit dosyasına göre kurulumdan sonra `node tools/licenses.mjs --check` sürüm, lisans beyanı ve yerel bildirim metinlerini karşılaştırır. `node --test tests/licenses.mjs` kilit dosyalarındaki paketlerin lisanslarını ve bütünlük alanlarının varlığını denetler. İsteğe bağlı esbuild platform derleyicileri editörle dağıtılmaz. Mevcut örnek görseller, marka, kişi ve işletme hakları bu npm denetimine dahil değildir. Ticari teslimde hak kaydı bulunmayan örneklerin yerine müşterinin yetkili görsellerini kullanın.
