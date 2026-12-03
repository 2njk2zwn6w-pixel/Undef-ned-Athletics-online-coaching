# Undefined Athletics — Güvenlik Denetimi (03.12.2026)

Bu belge üretim ortamındaki erişim kontrolllerinin ve uygulanmış düzeltmenin özetidir.
Gerçek kullanıcı şifreleri, e-posta adresleri, tokenlar ve öğrenci verileri bu rapora eklenmemiştir.

## Uygulanan düzeltme
- PostgreSQL `anon` ve `authenticated` rollerinin `TRUNCATE`, `TRIGGER`, `REFERENCES` tablo izinleri kaldırıldı. `TRUNCATE` RLS korumasına tabi değildir; mevcut izinlerin verilmesi risk oluşturuyordu.
- `athlete_coaches` tablosuna doğrudan istemci `INSERT` yetkisi kaldırıldı.
- `coach_add_athlete_by_email(text)` SECURITY DEFINER işlevi anonim/oturumlu kullanıcılara kapatıldı. Bu RPC kayıtlı e-posta ile öğrenci onayı olmadan ilişki kurabiliyordu.
- V2 ve eski koç panelinde öğrenciyi e-posta ile doğrudan bağlayan arayüz kaldırıldı; tek kullanımlık, süreli `create_coach_invite` ve sporcunun giriş yaptıktan sonra onayladığı `accept_coach_invite` yolu korunuyor.
- Kurucunun doğrulanmış koçluk ödeme onayı, mevcut ilişkiler ve mevcut veriler değiştirilmedi.

SQL: [supabase/security_hardening_20261203.sql](../supabase/security_hardening_20261203.sql).

## Veritabanı doğrulaması
- Tüm `public` tablolarında RLS aktif; anonim kullanıcılar için açık SELECT yok.
- `public` şemasında `anon` tarafından çalıştırılabilen fonksiyon yok.
- `internal` şema tabloları `anon` / `authenticated` rollerine doğrudan verilmemiş.
- `progress-photos` depolama kovası private; dosya tipi JPEG/PNG/WebP, üst sınır 5 MB; sahiplik/atanmış-koç politikaları tanımlı.
- `authenticated` ve `anon` için TRUNCATE izni kalan `public` tablosu: **0**.
- Doğrudan öğrenci bağlantı insert yetkisi: **kapalı**.
- E-posta bazlı öğrenci bağlantı RPC'si: **kapalı**.
- Öğrenci onaylı `accept_coach_invite`: **çalıştırılabilir**.
- Kurucu `ua_admin_review_student_coaching` işlemi: **çalıştırılabilir**.
- Uygulamadan habersiz öğrenci kimliğiyle yürütülen, sonu ROLLBACK olan okumalar: başka öğrencinin günlük kayıtları, antrenman/beslenme planı, ilerleme fotoğrafları, başvuruları ve mesajları **görünmedi**.
- Yetkisiz öğrenci, yönetici ödeme/başvuru kuyruklarının SECURITY DEFINER RPC'lerini çağırırken **reddedildi**.
- Var olan koç–öğrenci ilişkilerinden hiçbirisi silinmedi.
- GitHub Code quality ve Exercise library checks başarılı.

## Açık kalan kontrol başlıkları
1. **20 adet** `authenticated_security_definer_function_executable` WARN raporu mevcut. Bunların bazıları kullanıcıların rol sınırları içinde uygulamanın gereği olarak çağırdığı fonksiyonlar; tümünün kod/işlem testi bitmeden güvenlik onayı verilmemeli. Uyarı tek başına kanıtlanmış açık değildir.
2. Supabase Auth **Leaked Password Protection** etkin değil. Supabase Dashboard > Authentication > Settings > Password Security üzerinden hesap yöneticisince açılmalı ve test edilmeli.
3. RLS enabled/no policy INFO: `public.coach_invites` ve iki `internal` teslim tablosu. Bu tablolarda istemcinin doğrudan okuma izni olmaması beklenen tasarımla uyumlu; politika eklemeyi sırf lint gidermek için önermiyoruz.
4. Fiziksel cihaz testleri kullanıcı tarafından başarılı bildirildi, ancak bağımsız olarak doğrulanmadı.
5. Railway üzerinde dağıtım SHA'sı ile GitHub `main` SHA'sının eşitliği ve sunucu ortam değişkenleri bu denetimde doğrulanmadı.
6. Bu denetim tam penetrasyon testi, güvenlik uzmanı incelemesi, SOC 2/KVKK sertifikası değildir.

## Uygulama güvenliği ilkeleri
- `service_role` yalnızca gizli sunucu ortamında, hiçbir `NEXT_PUBLIC_` değişkeninde değil.
- Yetkili işlemler için RLS ve SECURITY DEFINER içinde `auth.uid()` / sahiplik kontrolü.
- Davet edilen öğrenci onay vermeden koç–öğrenci bağı kurulmaz.
- Ödeme onayları yalnızca platform yönetici bağlamında yapılır.
- Gelecek migration'larda yeni tablolar için RLS ve açık rol izinleri birlikte gözden geçirilmeli.

Supabase denetimi: https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable
Parola koruması: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection
