# Undefined Arena — V3.1 canlı geçiş kaydı

## Uygulanan

- Ortak boss için 72 saatlik sayaç, HP ve hasar sıralaması mevcut altyapıdan okunur.
- Sporcu katkı oranı, toplam takım hasarı ve liderlik tablosu için oransal çubuklar eklendi.
- Koç ekranında yalnızca kazananın atanmış koçu tarafından görülebilen **Ödül onayı** listesi açılır.
- Onay / ret sunucu tarafında kullanıcı kimliği, aktif koç rolü, koç-sporcu ilişkisi ve bekleyen sonuç kontrolüyle uygulanır.
- Ödül kararlarında `reviewed_by` ve `reviewed_at` saklanır.
- Eski boolean `raid_review_award` çağrısı yeni, denetlenebilir onay prosedürüne yönlendirilir.

## Veritabanı

Canlı Supabase projesinde şu migration'lar uygulanmıştır:

- `raid_coach_award_review_v31`
- `raid_coach_award_legacy_audit_v31`

Üretimde bulunan sporcu, antrenman veya öğün verileri sıfırlanmadı. Fiziksel ödülün teslimi otomatik olarak gerçekleşmez; onay yalnızca raid ödül inceleme kararıdır.

## Güvenlik / doğrulama

- `anon` rolü yeni ödül RPC çağrılarını çalıştıramaz.
- Oturumsuz `raid_review_queue()` boş sonuç verir.
- Oturumsuz ödül onayı **Oturum gerekli** hatası verir.
- Canlı tur ve boss kayıtlarının varlığı SQL üzerinden doğrulanmıştır.
- Gerçek kullanıcı oturumuyla UI, iOS Safari ve gerçek tamamlanmış setin hasar üretmesi henüz uçtan uca doğrulanmadı. Gerçek sporcu verisi üzerinde yapay antrenman seti üretilmedi.

## Görsel varlıklar

Beş özgün sinematik boss WebP görseli ayrı teslim paketi olarak hazırlandı. Henüz GitHub `public/` dizinine aktarılmadı. Uygulamanın mevcut güvenli SVG boss portresi kullanılmaya devam eder. Görsellerin dosyalar yüklenmeden aktifmiş gibi tanıtılmaması gerekir.

## Railway doğrulama

GitHub commit status içindeki Railway kontrolü başarılı olduğunda bu dağıtımın sağlıklı olduğuna dair sinyal alınır; bunun **kullanıcı oturumlu uygulama testinin yerine geçmediği** unutulmamalıdır.
