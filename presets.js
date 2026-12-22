// Each brief supplies its own navigation, call to action and editable rows.
const briefs = [
  ['Etkinlik & organizasyon','Yörünge','Erzurum  /  14 Ağustos 2027','Geceyi keşfet.','Palandöken’de yıldızların altında bir gece. Teleskop gözlemleri, gökyüzü yürüyüşü ve astrofotoğrafçılık atölyesi.','Programı incele','Gece programı','20.00|Gün batımında buluşma|Dağ istasyonunda tanışma ve ekipman hazırlığı.\n21.30|Teleskop başında|Çift yıldızlar ve derin uzay cisimleri.\n23.00|Samanyolu atölyesi|Uzun pozlama ile ilk gece fotoğrafın.','Panorama','#ffb476','space'],
  ['Restoran & kafe','Suma','Antakya  •  Mevsim mutfağı','Aynı sofrada.','Taş fırından çıkan ekmek, bahçeden taze otlar ve nesillerdir paylaştığımız Hatay tarifleri.','Menüyü gör','Mevsim menüsü','180 ₺|Muhammara|Ceviz, biber, nar ekşisi\n260 ₺|Zahter salatası|Kırma zeytin, domates, taze zahter\n320 ₺|Tepsi kebabı|Taş fırında, köz biber eşliğinde','Sofra','#ac391e','citrus'],
  ['SaaS & girişim','Akış','Proje yönetimi','Ekibin aynı ritimde.','İşleri paylaş, teslim tarihlerini takip et ve kararları tek bir yerde tut.','Özellikleri keşfet','Özellikler','01|Planla|Haftanı takvimde düzenle.\n02|Paylaş|Herkes güncel taslağı görsün.\n03|Ölç|Teslim sürelerini karşılaştır.','Vitrin','#6246eb','form'],
  ['Portföy & kişisel','Ada Deniz','Bağımsız tasarımcı','Biçim ve boşluk.','Kitap kapakları, marka kimlikleri ve mekânlar için görsel sistemler tasarlıyorum.','İşleri gör','Seçili işler','2026|Katman|Sergi kimliği\n2025|Doku|Sanat kitabı\n2024|Eşik|Mekânsal grafik','Afiş','#d5ff47','form'],
  ['Dergi & blog','Eksen','Sayı 01  /  Gökyüzü','Ufkun ötesi.','Gökyüzüne, yaşadığımız kentlere ve aralarındaki görünmez bağlara dair kısa okumalar.','Okumaya başla','Kısa yazılar','Gözlem|Karanlığa alışmak|Gözlemden önce parlak ışıkları kapat. Bir süre sonra gökyüzündeki sönük yıldızları da seçmeye başlarsın.\nOptik|Işığın izi|Bir yıldızın ışığı tayfa ayrıldığında görünen çizgiler, atmosferinin bileşimini ele verir.','Dergi','#395ec4','space'],
  ['Kurumsal','Kavis','Mimarlık  /  İstanbul','Yaşayan yapılar.','Konut ve kültür yapılarında doğal ışığı, malzemeyi ve çevreyi birlikte ele alıyoruz.','Hizmetlerimiz','Uzmanlık alanları','01|Mimari proje|Arazi analizinden uygulama çizimine.\n02|İç mimari|Malzeme seçimi ve detay çözümleri.','Vitrin','#135950','arch'],
  ['Eğitim','Spektrum','Uygulamalı astronomi','Işığı okumayı öğren.','İlk ölçümünden kendi ışık eğrini oluşturmaya uzanan uygulamalı eğitim serisi.','Dersleri keşfet','Ders planı','Hafta 1|Gözlem|Hedef seçimi ve gözlem planı.\nHafta 2|Fotometri|Karşılaştırma yıldızı ve parlaklık ölçümü.\nHafta 3|Analiz|Ölçümlerden ışık eğrisi üretimi.','Panorama','#92dbff','space'],
  ['E-ticaret vitrini','Torna','El yapımı seramik','Topraktan sofraya.','Küçük partiler hâlinde üretilen taş çamuru seramikler. Sipariş için bize ulaş.','Koleksiyonu gör','Koleksiyon','650 ₺|Kum kupa|Mat sır, 280 ml\n840 ₺|Dalga tabak|Kobalt mavi, 22 cm\n970 ₺|Çakıl kâse|Alacalı sır, 18 cm','Raf','#954326','clay']
];
const layouts = ['Panorama','Dergi','Vitrin','Afiş','Sinema','Katalog','Tuval','Stüdyo','Sofra','Raf'];
const arts = {space:'Tutulma', sun:'Gün batımı', form:'Kinetik çizgiler', citrus:'Narenciye', clay:'Seramik', arch:'Kemer'};
function preset(i) {
  const [sector,brand,tag,title,description,cta,section,items,layout,color,art] = briefs[i];
  return {sector,brand,tag,title,description,cta,section,items,layout,color,art,
    contact:'iletisim@example.com', image:'', alt:'', order:['intro','list','contact']};
}

briefs.push(
  ['Konaklama','Avlu','Taş evler · Urla','Biraz yavaşla.','Bağların arasında sessiz bir avlu, taş duvarlar ve uzun kahvaltılar.','Odaları gör','Odalar','2 kişi|Avlu odası|Bahçeye açılan özel teras.\n3 kişi|Çatı süiti|Gün batımına bakan çatı katı.','Sinema','#efbe85','arch'],
  ['Emlak','Eşik','Satılık ve kiralık','Yeni bir adres.','Mahalle, plan ve kullanım önceliklerine göre seçilmiş yaşam alanları.','İlanlara bak','Güncel ilanlar','2+1|Bahçeli daire|95 m² · Giriş katı\n3+1|Çatı dubleksi|150 m² · Teraslı','Katalog','#214539','arch'],
  ['Kuaför & bakım','Lüle','Saç stüdyosu','Tarzını bul.','Kesim, renk ve bakım için birlikte karar verdiğimiz kişisel bir deneyim.','Hizmetleri gör','Uygulamalar','45 dk|Kesim|Yüz şekline göre kesim ve şekillendirme.\n90 dk|Renk|Ton seçimi ve uygulama.','Tuval','#d2a287','form'],
  ['Spor & fitness','Tempo','Hareket stüdyosu','Ritmini yakala.','Küçük gruplarla ekipmanlı antrenman, kuvvet ve hareketlilik dersleri.','Dersleri incele','Haftalık program','Salı 18.00|Kuvvet|Başlangıç grubu.\nCuma 19.00|Esneklik|Mat çalışması.','Afiş','#cefc45','form'],
  ['Bilim & kulüp','Gök Atlası','Gözlem topluluğu','Göğe birlikte bak.','Açık gözlem gecelerinde teleskop başında buluşuyoruz.','Takvime bak','Buluşmalar','19.00|Tanışma|Kampüs meydanı.\n20.00|Ay gözlemi|Gözlem terası.','Panorama','#96ceff','space'],
  ['Mimarlık','Kesit','Tasarım ofisi','Mekânın hafızası.','Gün ışığı, doku ve ölçek üzerinden şekillenen konut ve kamusal alan projeleri.','Projeleri incele','Yapılar','Konut|Taş ev|Kırsal yerleşim.\nKamusal|Kitaplık|Mahalle kütüphanesi.','Dergi','#386452','arch'],
  ['Sanat & sergi','Tayf','Güncel sanat','Rengin izi.','Atölyeden sergi salonuna uzanan yeni işlerle tanış.','Sergiyi gez','Eserler','2026|Dönüş|Dijital baskı.\n2025|Denge|Tuval üzerine akrilik.','Stüdyo','#a7beee','form']
);
