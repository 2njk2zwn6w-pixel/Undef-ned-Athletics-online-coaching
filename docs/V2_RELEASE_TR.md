# Undefined V2 · Sürüm ve doğrulama notları

## Tamamlanan akışlar

Koç paneli artık ayrı genel bakış, sporcular, antrenman, beslenme, gelişim, mesajlar ve profil ekranlarından oluşur. Sporcu tarafında Bugün, Antrenman, Beslenme, Gelişim ve Profil alt menüsü; üst alanda mesajlar bulunur.

Koç kayıtlı bir sporcuyu e-posta ile bağlar. Profilini ve günlük hedeflerini düzenler; görsel editörde antrenman ve beslenme programını hazırlar. Gün, egzersiz, öğün ve besin satırları eklenebilir, kaldırılabilir ve sıralanabilir. Programlar kopyalanabilir, başka sporcuya atanabilir, arşivlenebilir veya yeniden aktifleştirilebilir. Farklı sporcu/tür taslakları panel içinde korunur.

Koçun belirlediği set/tekrar/RIR hedefleriyle sporcunun gerçekleşen kg/tekrar kayıtları ayrı tutulur. Antrenman başlatılır, sunucuda saklanan oturum kaldığı yerden devam ettirilir, setler kaydedilir ve seans bitirilir. Plan değişse bile başlayan seansın program anlık görüntüsü korunur. Veritabanı bitiş zamanını, tamamlanan set sayısını ve toplam hacmi kendi kayıtlarından hesaplar. Tamamlanan seanslara yeni set eklenemez.

Besin değerleri koçun girdiği etiket veya kaynağa dayanır. Ürünler koça özel kalıcı besin kütüphanesinde saklanır. Gramlar ve alternatifler kalori/makroları otomatik hesaplar. Eksik değerler sıfırmış gibi gösterilmez. Eski metin porsiyonlu programlar ve manuel günlük hedefler kullanılmaya devam eder. Sporcu öğünlerini tamamlar ve alternatif seçimini kaydeder.

Ölçümler ve haftalık kontrol birbirinden bağımsızdır. Kilo/bel/göğüs/kol/bacak ölçümleri, uyum ve uyku bilgileri, notlar ve koç değerlendirmesi saklanır. Fotoğraflar ön/yan/arka açıyla özel depoya yüklenir; süreli bağlantılarla gösterilir ve karşılaştırılır. Koç-sporcu mesajları, okunmamış sayıları ve okundu bilgisi veritabanına bağlıdır.

## Verilerin korunması

Mevcut hesaplar, koç-sporcu bağlantıları, antrenman ve beslenme programları korunur. Eski `ua_v2_logs` kayıtları okunmaya devam eder. Yeni kayıtlar için `workout_sessions`, `workout_sets` ve `food_library` eklenmiştir. Daha önceki gelişim tablolarının eksik uygulama yazma izinleri düzeltilmiştir.

Profil rolü istemciden değiştirilemez. Sporcu koç değerlendirmesi alanlarını, koç da sporcunun haftalık ölçüm yanıtlarını değiştiremez. Mesaj güncellemelerinde yalnızca alıcının okundu alanına izin verilir. Fotoğraflar public değildir; sporcu ve bağlı koçu dışında erişim engellenir. Yeni tablolarda satır düzeyi güvenlik etkindir.

## Çalıştırılan kontroller

- `npm run typecheck`: başarılı.
- `npm test`: 23/23 model testi başarılı.
- `npm run build`: optimize üretim derlemesi başarılı.
- `tests/database-access.sql`: 17/17 yetki ve özel fotoğraf erişimi kontrolü başarılı.
- `tests/workout-access.sql`: 20/20 antrenman oturumu ve set kontrolü başarılı.
- SQL testleri `ROLLBACK` ile tamamlandı; ayrı sorgu test kullanıcılarının ve test kayıtlarının kalmadığını doğruladı.
- Mevcut 2 profil, 1 koç-sporcu bağlantısı ve 1 antrenman programı korunmuş durumda.

Model testleri besin hesaplamasını, alternatiflerin yalnızca seçilen porsiyonu saymasını, eksik makroları, eski veri biçimlerini, kopyalanmış program kimliklerini, set hacmini, gün değişimini, sayısal sınırları ve dosya doğrulamasını kapsar. SQL testleri başka hesabın verisine erişimi, rol yükseltmeyi, kayıt kimliği değiştirmeyi, tamamlanan seansa yazmayı ve hatalı istemci hacmini sınar.

## Tarayıcıda doğrulanan akışlar

Gerçek arayüz bileşenlerinin ayrı test kopyası, örnek hesap ve HTTP yanıtlarıyla kullanıldı. Bu kontroller üretim hesaplarına veri yazmadı.

- Koç mevcut antrenmanı kopyaladı, adını değiştirdi ve ayrı bir program olarak kaydetti.
- Besin kütüphanesinden seçim yapıldı; 160 g için 622,4 kcal, 27 g protein, 106,1 g karbonhidrat ve 11 g yağ hesaplandı. Kaydedilen beslenme programı sporcu ekranında göründü.
- Sporcunun öğün tamamlama kaydı sayfa yenilendikten sonra korundu.
- Bench Press için gerçek 60 kg × 12 tekrar kaydedildi; toplam 720 kg, 1/6 set ve %17 ilerleme gösterildi. Koçun belirlediği 90 saniyelik dinlenme sayacı başladı.
- Sayfa yenilendiğinde aktif antrenman ve kayıtlı set geri geldi. Seans notla bitirildi; geçmişte set, not ve hacim görüntülendi.
- Masaüstü görünümünde yatay taşma görülmedi. Dar mobil tarayıcıda ve gerçek iPhone üzerinde etkileşim testi bu oturumda yapılmadı.

## Teknik notlar

- Next.js 15.5.29 ve bağımlılıklar kesin sürümlerle kilitlendi; lockfile depoya eklendi.
- Aktif veri kaynağı Supabase'dir. Railway PostgreSQL'e geçiş yapılmadı.
- Mesajlar açık konuşmada 15 saniyede, üst menü okunmamış sayısı 30 saniyede yenilenir.
- Özel fotoğraf bağlantıları 10 dakikalıktır ve fotoğraf ekranı açıkken yenilenir.
- `GET /api/health` yalnızca uygulamanın sürüm/çalışma durumunu gösterir.
- Gerçek koç/sporcu şifreleri kullanılarak üretimde giriş, mesaj gönderimi veya fotoğraf yüklemesi yapılmadı. Arayüz kontrolleri üretim kodunun ayrı test kopyasında örnek veriyle yürütüldü; bu kopyanın test rotaları ve sahte servisleri üretim deposuna dahil değildir.
