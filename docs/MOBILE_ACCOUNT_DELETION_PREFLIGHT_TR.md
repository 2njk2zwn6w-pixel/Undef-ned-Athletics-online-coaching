# Hesap silme — güvenli operatör kontrolü (26.12.2026)
## Durum ve kapsam
Staging üzerinde talep oluşturma (oturum + açık onay) ve kendi talebini görme çalışır. Operatörün gerçek silme uygulaması henüz etkin değildir. Kullanıcıya tamamlanmamış işlem için silindi denmeyecektir. Canlı ortamda hiçbir değişiklik yapılmaz.

29 public tablo incelendi: 27 doğrudan kullanıcı bağlantılı tablo, 2 ortak katalog (arena_items, ua_exercise_library). Bu ortak kataloglar hesap silmenin hedefi değildir. Ayrıca internal ve raid_private şemalarında 6 tablo incelendi: 5 kullanıcı bağlantılı, 1 ortak boss kataloğu. Storage'da özel progress-photos ve exercise-videos bucket'ları vardır. RLS tüm public tablolarda açık; bu tek başına tüm politikaların doğruluğunu kanıtlamaz. Silme talebi tablosunda authenticated kullanıcı sadece kendi pending talebini ekleyebilir ve kendi talebini okuyabilir.

## Operatör ön kontrolü
`scripts/mobile-account-deletion-preflight.sql` yetkili operatörün STAGING bağlantısında, doğrulanmış bir hedef UUID ile çalıştıracağı **salt okunur** SQL'dir. 32 tablo için aynı kullanıcıya işaret eden satır sayıları ve 24 özel risk kontrolü üretir; kimlik, e-posta, mesaj, fotoğraf yolu veya üye içeriği döndürmez. Sonuç her zaman manuel inceleme gerektirir; hiçbir silme, güncelleme veya oturum iptali yapmaz. Rastgele ve var olmayan sentetik UUID ile staging üzerinde SELECT doğrulandı: kullanıcı yok, 32+24 sayım sıfır, silme yapılmadı. Pozitif sentetik veritabanı fixture testi başarılı; cihaz üzerinden başvuru, operatörün gerçek iş akışı ve Storage/Auth API testleri yayın öncesi bekliyor.

## Yayın engelleri
- Koç profili silinirse FK CASCADE yüzünden diğer üyelerin training_plans, nutrition_plans, check_ins ve coach_notes satırları silinebilir. Koç devri ve üyelerin geçmişini koruyan sahiplik modeline geçiş ayrı onaylanmalıdır. Koç silmeyi otomatikleştirme.
- workout_sessions.plan_id -> training_plans.id RESTRICT. Kendi hesabının geçmişi ile başka üyelerin verisini ayırmadan zincirleme silme yapma.
- ua_announcements.author_id, ödeme/koçluk inceleyen reviewed_by, PT created_by, enrollment coach_id ve last_request_id ilişkileri ek engeller oluşturabilir. Retention/anonimleştirme kararı olmadan bunları değiştirme. Talep satırı auth.users ile CASCADE; çözüm kayıtları için kişisel veri içermeyen uygun denetim kaydı tasarla.
- Fotoğraf veritabanı satırını silmek storage nesnesini silmez. Supabase Storage API ile yalnızca doğrulanmış kapsam, özel bucket sahipliği ve gerçek referanslar üzerinden işlem yap. Hizmet hesabı tarafından yüklenen nesnelerde owner_id her zaman yeterli değildir; referanssız dosyaları ayrıca doğrula. Ortak exercise-videos nesneleri otomatik silinmez.
- Auth silme mevcut JWT erişim jetonunu anında geçersiz kılmaz. Token süresi ve session doğrulamasını incele; yeni oturum/refresh engeli ve silme akışını sentetik hesapla doğrula.
- Hukuki yayıncı, destek kanalı, saklama gereklilikleri ve süreleri kesinleşmeli. Ürün ekibi ve hukuk/mahremiyet sorumlusu kararından sonra kullanıcıya anlaşılır süreç ve sonuç bildirimi sağlanmalı.
- Talepleri beklemede bırakmak nihai mağaza uyumluluğu değildir. Gerçek silme veya hukuken tutulması gereken ayrık kayıtların gerekçeli saklama süreci tamamlanmadan bu aşamayı geçti olarak işaretleme.

## Sentetik kabul senaryoları
Yalnızca staging, birbirinden bağımsız iki sentetik sporcu ve bir sentetik koç. Hedef olmayan kullanıcıların plan/set/fotoğraf/mesaj satırlarına ilişkin değişmezlik kontrolleri. Hesap yok, talep yok, birden fazla talep, kullanıcı rolü, başka üyeleri etkileyen coach cascade/restrict, Storage referans/sahiplik, hata sonrası tekrar deneme. Her senaryoda önce salt okunur preflight; gerçek silme işlevi bu dokümanın kapsamı dışındadır. Canlı sistem ve gerçek üyeler kullanılmaz.

## Resmî kaynaklar
- Apple: https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
- Google: https://support.google.com/googleplay/android-developer/answer/13327111
- Supabase: https://supabase.com/docs/guides/auth/managing-user-data

## 26.12.2026 — pozitif sentetik veritabanı testi
Staging üzerinde `scripts/qa/staging-account-deletion-synthetic.sql` çalıştırıldı. Test üç üyesiz sentetik auth/profil, iki plan, iki oturum ve iki set oluşturup yalnızca ürettiği UUID'lerle çalıştı. Başka bir sporcunun antrenman geçmişi olan koç hesabının doğrudan silinmesi FK tarafından reddedildi. Hedef sentetik sporcunun seansları önce kaldırıldı, ardından auth satırı silindi; hedef profil, plan, set ve talep satırları temizlendi. Korunan sentetik sporcunun plan, oturum ve setlerinin tüm satır içerikleri önce/sonra birebir eşleşti. Tüm geçici değişiklikler bir alt transaction ile geri alındı; auth/profil/plan/oturum/set kalan sayıları 0. Gerçek kayıt, gerçek storage nesnesi ya da gerçek hesap silinmedi. Bu test yalnızca SQL ilişki davranışını kanıtlar; nihai silme işlemi henüz açılmaz. Arena private tablolarının FK/reviewer/winner ve yetkili kullanıcı riskleri salt okunur kontrole eklendi.
