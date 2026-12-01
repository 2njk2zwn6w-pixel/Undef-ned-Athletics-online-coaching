# V3 — Görsel hareket kütüphanesi

Sürüm: **3.0.0** · Sağlık yanıtı: **visual-library-v3** · 2 Aralık 2026

## Bu sürümde tamamlananlar

V2.1'deki şematik animasyonlar, 19 ayrı hareket için üretilmiş 3D tarzı sabit görsellerle değiştirildi. Grafit sporcu, koyu ekipman ve şampanya altını kas vurguları aynı görsel dili kullanır. Çoğu hareket iki pozisyonla; plank aynı tutuşun iki farklı açıdan görüntüsüyle sunulur. Animasyon motoru ve oynatma kontrolleri kaldırıldı.

Sporcu, hareket kartındaki **3D pozisyon rehberi** alanını açıp **Büyüt** ile inceleyebilir. Masaüstünde iki pozisyon yan yana, telefonda büyük paneller halinde alt alta görünür. Başlık ve kapatma düğmesi kaydırırken görünür kalır. Teknik ipuçları ve koç videosu korunur; set hedefleri ve sporcunun gerçek kilogram/tekrar kaydı bu görsellerden bağımsızdır.

Koç editöründeki **3D kütüphaneden seç**, görselli hareket kartları, kategori filtresi ve ad/Türkçe eş ad/ekipman/kas araması içerir. Bir hareketi seçmek satır kimliğini ve set/tekrar/RIR/dinlenme hedeflerini değiştirmez. Farklı bir hareket seçildiğinde eski özel görsel, video ve teknik not temizlenir; seçim ekranında bu davranış açıklanır. Aynı hareketin eş adı seçildiğinde mevcut medya ve not korunur.

**Teknik notu, görsel ve video → Özel hareket görseli (HTTPS)** alanı, koçun kendi görselini eklemesini sağlar. Özel görsel, varsa katalog görselinin önüne geçer ve **Koçun eklediği görsel** olarak gösterilir. Katalog dışındaki hareketlere ilgisiz görsel veya otomatik teknik ipucu atanmaz. Özel resim dosyası doğrudan bağlantıdan okunur; bu sürüm bağımsız dosya yükleme/depolama akışı eklemez.

## Hareket geçmişi düzeltmesi

Bir program satırının hareketi değiştiğinde, aynı satır kimliği yüzünden eski hareketin kilogram geçmişi yeni hareketin önceki performansına karışabiliyordu. Geçmiş eşleştirmesi artık hareket adına ve katalogdaki tam eş adlara göre yapılır. Bench Press kaydı Pull Up altında görünmez; Cable Row / Seated Cable Row ve tanımlı Türkçe eş adlar aynı hareket olarak tanınır. Geçmiş kayıtlar, satır kimlikleri ve devam eden seansın setleri değiştirilmez.

## V2 akışları

Premium koç/sporcu panelleri, antrenman/beslenme program stüdyosu, sporcu ekleme, set bazında gerçek kilogram/tekrar, önceki performans, **Yedim / Geri al**, haftalık check-in, form fotoğrafları ve mesajlaşma mevcut veri modelini kullanmaya devam eder. Bu sürümde kullanıcı rolü, RLS, oturum açma ve mesajlaşma katmanları değiştirilmedi. Önceki V2.1 kapsamı ve doğrulama geçmişi [V2_PREMIUM_TR.md](V2_PREMIUM_TR.md) içindedir.

## Dosyalar ve veri uyumluluğu

- 19 WebP görsel; her biri 1774 × 887 piksel. Toplam 981.456 bayt, yaklaşık 0,98 MB.
- Dosyalar `public/exercises/3d` altında uygulamayla birlikte sunulur. Görseller rehber/kütüphane açıldığında yüklenir.
- `imageUrl`, mevcut program JSON'unda ve antrenmanın `day_snapshot` alanında saklanır. Eski programlar bu alan olmadan çalışır.
- HTTPS ve URL içinde kullanıcı adı/parola bulunmaması kontrol edilir. Bozuk bağlantılarda açık hata durumu gösterilir.
- Yeni veritabanı migration'ı, ücretli görsel servisi veya çalışma zamanı paketi yoktur.
- [Katalog ve teknik kapsam](EXERCISE_GUIDES_TR.md) · [Görsel üretim komutları ve dosya özetleri](EXERCISE_IMAGE_PROMPTS.json)

## Doğrulama

- `npm test`: **51/51 geçti**; bunların 19'u teslim edilen gerçek WebP dosyalarını ayrı ayrı kontrol eder. URL doğrulaması, kimliklerin korunması ve hareket değişiminde geçmişin karışmaması regresyonları dahildir.
- `npm run build`: üretim derlemesi geçti. Üretilen yollar yalnızca `/`, `/login`, `/dashboard`, `/auth/callback`, `/api/health` ve standart hata sayfasıdır.
- TypeScript ve `git diff --check` geçti.
- Masaüstü önizlemesinde katalog açma, Türkçe **barfiks → Pull Up** araması, seçim, hedeflerin korunması ve kaydetme kontrol edildi. Yenilenen sporcu ekranında seçilen Pull Up görüldü.
- Aynı hareketin Cable Row eş adından Seated Cable Row adına seçilmesinde özel medya ve teknik not korundu. Farklı harekete geçişte eski teknik not temizlendi.
- HTTP görsel bağlantısı kaydetme sırasında reddedildi ve taslak korundu. Geçerli HTTPS görseli kaydedilip sayfa yenilendi; sporcu ekranında katalog yerine **Koçun eklediği görsel** etiketiyle yüklendi.
- Tanınmayan özel hareket için görsel/video gösterimi, teknik ipucu uydurulmaması, bozuk görsel hata durumu, `no-referrer`, masaüstü büyütme ve kapatma kontrol edildi.
- 390 px genişlikte iframe önizlemesinde görsel kütüphanesi, Bacak filtresi (5 sonuç), boş arama, Escape ve odağın seçim düğmesine dönüşü kontrol edildi. Kütüphane iletişim kutusunda içerik genişliği kutu genişliğine eşitti (366 px); dışa yatay taşma görülmedi.
- Mobil büyütmede iki ayrı pozisyon paneli ve kaydırırken sabit kapatma alanı görüldü. Görsel iletişim kutusunda içerik/kutu genişliği 351 px, kapatma düğmesi 44 px idi.
- Örnek antrenmanda **17,5 kg × 12 tekrar = 210 kg** kaydedildi; sayfa yenilenince kayıt kaldı. Seans 1/6 gerçek set üzerinden tamamlandı; eksik setler tamamlanmış sayılmadı.
- **Yedim → yenileme → Yedim · Kaydedildi → Geri al** akışı kontrol edildi. Haftalık kontrol formu ve mevcut koç değerlendirmesi bekleyen kayıt açıldı.

Tarayıcı yazma testleri yalnızca ayrı, yerel ve örnek verili test ortamında yapıldı; gerçek kullanıcı hesabında işlem yapılmadı. Bu kontroller fiziksel iPhone/Safari veya oturum açılmış üretim hesabı testi değildir. Haftalık kontrol bu sürümde açılış/veri görünümü seviyesinde yeniden kontrol edildi; önceki tam gönderim testi V2.1 sürüm notlarında kayıtlıdır. QA yolları, örnek API ve kayıt dosyaları üretim deposuna dahil edilmez.

Canlı dağıtımda `GET /api/health` yanıtının **3.0.0 / visual-library-v3** olması ve yayımlanan görsellerin erişimi ayrıca doğrulanır. Sağlık yanıtı tek başına oturumlu bütün veritabanı akışlarını doğrulamaz.

## Sabah kontrol edilecek ekranlar

1. **Koç → Antrenman → programı aç → 3D kütüphaneden seç.** Türkçe adla veya kategoriyle hareket bul ve seç.
2. **Sporcu → Antrenman → 3D pozisyon rehberi → Büyüt.** Mobilde iki pozisyonu alt alta incele.
3. **Koç → ilgili hareket → Teknik notu, görsel ve video.** Kendi HTTPS görsel bağlantısını ekle ve kaydet.
4. **Sporcu → Beslenme → Yedim** ve **Gelişim → Haftalık kontrol** üzerinden mevcut takip ekranlarını incele.

Canlı uygulama: https://undef-ned-athletics-online-coaching-production.up.railway.app/
