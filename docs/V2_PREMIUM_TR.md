# V2.1 — Premium çalışma alanı

Sürüm: **2.1.0** · Sağlık yanıtı: **premium-workspace-v2** · 2 Aralık 2026

## Kullanıcıya görünen değişiklikler

### Görsel sistem

Koç ve sporcu panelleri koyu grafit yüzeyler, kırık beyaz metin ve şampanya rengi vurgularla yenilendi. Kartlar, alanlar, düğmeler, menüler ve başlıklar aynı görsel sistemi kullanır. Telefon görünümünde alt gezinme korunur. Program kaydetme alanı, alt menünün açık olduğu telefon ve tablet genişliklerinde menünün üzerinde kalır; güvenli ekran kenarı da hesaba katılır.

### Program stüdyosu

Antrenman ve beslenme yazma ekranları aranabilir program kitaplığı, taslak özeti ve bölüm gezintisiyle düzenlendi. Antrenmanda gün ve hareket kartları; beslenmede öğün, besin, porsiyon, alternatif ve makro alanları kullanılır. İsteğe bağlı teknik not ve video alanları ayrı açılır. Gerçek taslak verilerinden gün/hareket/set ve öğün/besin sayıları hesaplanır. Kaydedilmemiş değişiklik, bekleyen istek ve doğrulanmış kayıt durumları açıkça gösterilir.

### Sporcu antrenmanı ve hareket rehberleri

19 temel harekete özgün, ekipman içeren şematik SVG animasyonları eklendi. Hareket rehberleri kapalı başlar; açılan rehberde oynat/duraklat, 0,5×/1× hız ve klavyeyle de kullanılabilen konum çubuğu vardır. Aynı anda yalnızca bir rehber açık kalır. Görünmeyen rehberler ve gizli sekmeler animasyon çalıştırmaz. Hareket azaltma tercihinde pozlar elle incelenebilir.

Program hedefleri ile sporcunun gerçekleşen kilogram/tekrar kayıtları ayrıdır. Rehber açmak, koçun hedefini veya sporcunun set kaydını değiştirmez. Tanınmayan özel bir harekete farklı hareketin animasyonu atanmaz; koçun HTTPS video bağlantısı desteklenmeye devam eder.

Katalog, varyasyonlar, kaynaklar ve görsellerin kapsamı: [Hareket rehberleri](EXERCISE_GUIDES_TR.md).

### Sporcu beslenmesi

Günlük öğün ilerlemesi, öğün kartları ve makro özeti yenilendi. Sporcu bir öğünü **Yedim** ile işaretler. Başarılı kayıt yanıtından sonra **Yedim · Kaydedildi** görünür; **Geri al** işareti kaldırır. İlerleme yalnızca kaydedilmiş tamamlanmalardan hesaplanır. Eksik gram veya makrolar sıfırmış gibi gösterilmez.

### Haftalık kontrol ve form takibi

Haftalık kontrol; tarih, ölçümler, antrenman/beslenme uyumu, uyku ve not bölümlerine ayrıldı. 1–10 uyum puanları seçilebilir alanlarla girilir. Form özeti ve gerekli alan sayacı girilen gerçek cevaplardan güncellenir. Gönderilmemiş değişiklikler, koç değerlendirmesi bekleyen kayıt ve değerlendirilmiş kayıt birbirinden ayırt edilir. Form fotoğraflarında ön/yan/arka seçimi ve boş durum tasarımı yenilendi.

## Korunan davranışlar

Mevcut Supabase tabloları, kullanıcı rolleri, RLS kuralları, koç–sporcu ilişkisi ve kayıt doğrulama sorguları korunur. Bu sürüm veritabanı migration'ı, kullanıcı taşıması veya yeni servis gerektirmez. Program kimlikleri, geçmiş setler, öğün takibi, özel fotoğraf erişimi ve kontrol değerlendirmeleri mevcut veri modelini kullanır. Yeni paket veya ücretli animasyon servisi eklenmedi.

## Doğrulama

- `npm test`: **28/28 geçti.** Beslenme hesapları, eski kayıt kimlikleri, kilogram/tekrar girişi, ölçüm/kontrol doğrulaması ve 19 hareketin eşleşme/poz/oynatma kuralları kapsanır.
- `npm run build`: üretim derlemesi geçti; yalnızca uygulamanın normal yolları üretildi.
- `npm run typecheck` ve `git diff --check`: geçti.
- Ayrı, örnek verili tarayıcı önizlemesinde koç antrenman düzenleme/kaydetme, besin kütüphanesinden ekleme, gram değişikliği ve beslenme kaydı kontrol edildi.
- Aynı önizlemede **Yedim → sayfayı yenile → kayıtlı durum → Geri al**, **62,5 kg × 12 tekrar → 750 kg hacim → seansı bitir**, haftalık formu doldurup gönderme ve **koç değerlendirmesi bekliyor** sonucu görüldü.
- Bench Press, Squat ve Cable Row çizimleri görsel olarak incelendi. Oynatma, duraklatma, konum çubuğu, yarım hız ve başka rehber açılınca öncekinin kapanması denendi.
- 390 px ve 720 px genişlikte iframe önizlemeleri kullanıldı. İç içerik alanları sırasıyla 373 px ve 703 px idi; kontrol edilen editör ve beslenme ekranlarında yatay taşma görülmedi. Tablet kaydetme düğmesinin alt menüyle çakışması giderildi ve konumları yeniden doğrulandı.

Tarayıcı yazma kontrolleri yerel test verileriyle yapıldı; bunlar gerçek iPhone/Safari testi veya üretimde oturum açılmış kullanıcı testi değildir. Test önizleme yolları, sahte kullanıcı/veri katmanı ve örnek kayıtlar üretim deposuna dahil edilmez.

## Ekranlara erişim

1. Koç: **Antrenman** veya **Beslenme** → mevcut programı aç ya da yeni program oluştur.
2. Sporcu: **Antrenman** → desteklenen hareketin **Hareket rehberi** alanını aç.
3. Sporcu: **Beslenme** → ilgili öğünde **Yedim**.
4. Sporcu: **Gelişim** → **Haftalık kontrol**.
