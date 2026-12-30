# Claude Devir Teslimi — Undefined Athletics Online Coaching

Tarih: 30.12.2026

## Amaç
Bu depo mevcut web tabanlı koçluk platformunun ana kaynak kodudur. Mevcut sistemi bozmadan devral, önce kodu ve canlı konfigürasyonu incele, ardından sorunları kanıtla ve küçük, test edilebilir adımlarla ilerle. Kullanıcı teknik olmayan bir koçtur ve İngilizce seviyesi sınırlıdır; açıklamaları ve yapılacak işlemleri Türkçe, kısa ve adım adım ver.

## Kaynak depo ve teknoloji
- GitHub: https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching
- Ana dal: main
- README sürümü: V3 / 3.0.0
- Next.js 15, React 19, TypeScript, Supabase Auth/Postgres/Storage.
- README'ye göre canlı dağıtım Railway üzerinden; main güncellemeleri dağıtımı başlatır. Önce gerçek Railway proje ayarlarını doğrula; geçmiş konuşmalarda Vercel ve Supabase environment-variable sorunları da yaşandı. Eski konuşma bilgilerini güncel altyapı diye varsayma.
- Node.js >=22.
- Doğrulama: npm ci, npm run typecheck, npm test, npm run build.

## Ürün kapsamı
- Koç ve sporcu çalışma alanları, giriş/kayıt ve koç-sporcu eşleştirme.
- Koçun sporcu yönetimi, antrenman programı stüdyosu, gün/egzersiz, set/tekrar/RIR/dinlenme/not/video alanları.
- Sporcu antrenman oturumu, gerçek kg/tekrar kaydı, geçmiş performans, hacim ve süre.
- Beslenme programları, besin kütüphanesi, gram bazlı hesap, öğün takibi.
- Günlük adım/su/kardiyo/uyku, ölçümler, grafikler, haftalık check-in ve koç geri bildirimi.
- Gelişim fotoğrafları, mesajlaşma ve okunmamış sayacı.
- V3 README'ye göre 19 hareket için 3D tarzı sabit WebP görseller ve görsel hareket kütüphanesi bulunuyor. Önceki kullanıcı geri bildiriminde öğrenci hesaplarında yüklenen egzersiz animasyonlarının çalışmadığı bildirilmişti. Bunun halen açık olup olmadığını gerçek sporcu hesabı/cihazında doğrula. Sabit görselleri animasyon diye sunma; gerçek animasyon isteniyorsa mevcut varlık ve kodu inceleyip eksikliği raporla.

## Veritabanı ve güvenlik
- Aktif veritabanı Supabase. Mevcut üretim veritabanını resetleme, tabloları yeniden oluşturma veya seed çalıştırma.
- README, mevcut kurulumda `undefined_v2_workspace_completion` yükseltmesinin uygulandığını belirtiyor.
- Yeni boş kurulum için SQL sırası README'de: supabase/schema.sql, v2_tracking.sql, v2_compatibility.sql, v2_workspace.sql.
- Yeni kullanıcı varsayılan athlete rolü alır; ilk koç rolü yönetici tarafından atanır.
- Tarayıcıda yalnız public/publishable Supabase anahtarı kullanılabilir. service_role/secret, şifre veya token'ı asla client'a, commit'e, log'a veya sohbete yazma.
- Environment değişken adları: NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; eski NEXT_PUBLIC_SUPABASE_ANON_KEY uyumluluğu da README'de belirtilmiş.
- Gerçek üretim verisini, kullanıcıları veya RLS politikalarını değiştirmeden önce yedek/geri dönüş planı hazırla.

## İlk görevlerin
1. Depoyu ve son commitleri incele; gerçek çalışma ağacını, package scripts, route'ları, Supabase client kullanımını ve migrations'ı haritala.
2. README'deki mimari ve mevcut kodun uyuşup uyuşmadığını doğrula.
3. Koç ve sporcu akışlarını test et; özellikle program kaydetme, yetkilendirme/RLS, egzersiz görselleri ve mobil ekranlar.
4. Hata varsa yeniden üretim adımı, dosya yolu, kök neden, etki ve test kanıtıyla raporla.
5. Kullanıcı onayı olmadan üretime deploy etme, Supabase şeması/verisi üzerinde yıkıcı işlem yapma, gizli anahtar isteme veya mağazaya yayınlama.
6. Her değişiklikte typecheck, test ve build çalıştır; sonuçları Türkçe raporla.

## Mobil mağaza hedefi
Bu depo web platformudur. App Store ve Google Play için ayrıca bir mobil istemci/proje olup olmadığını GitHub'da ve kullanıcı tarafından sağlanan kaynaklarda doğrula. Mevcut web kodunu native uygulama diye varsayma. Kullanıcı hedefi iOS ve Android'de aynı koçluk hesabı ve Supabase verisini kullanan uygulamadır. Önce mevcut mobil proje/branch/artefact var mı belirle; yoksa PWA, Capacitor veya React Native/Expo seçeneklerini mimari ve bakım maliyetiyle karşılaştırıp öneri sun. Mevcut web uygulamasını bozma. Apple/Google geliştirici hesapları ve mağaza gönderimi kullanıcı onayı gerektirir.

## İletişim biçimi
Kullanıcı Türkçe konuşuyor, kod yazmıyor ve arayüz adımlarında zorlanıyor. Tek seferde bir uygulanabilir görev ver; buton/menü isimlerini Türkçe veya ekrandaki gerçek adıyla yaz. Varsayım yapma; bilinmeyenleri açıkça belirt.
