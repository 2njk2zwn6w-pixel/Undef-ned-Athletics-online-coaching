# Undefined Online Coaching · V2.1

Undefined Athletics için koç ve sporcu çalışma alanı. Next.js 15, React 19, TypeScript ve Supabase Auth/Postgres/Storage kullanır. Canlı uygulama Railway üzerinde çalışır; GitHub `main` güncellemeleri Railway dağıtımını başlatır.

## V2.1 görsel güncelleme

Grafit ve şampanya altını tasarım sistemi; yeni program stüdyosu, form check-in ve öğün takip ekranları. Sporcu öğünlerini **Yedim** düğmesiyle kaydeder. Desteklenen hareketlerde oynat/duraklat kontrollü şematik animasyon rehberi bulunur.

[V2.1 sürüm notları ve doğrulama](docs/V2_PREMIUM_TR.md) · [19 hareketin kapsamı ve kaynakları](docs/EXERCISE_GUIDES_TR.md)

## V2 kapsamı

- Siyah, grafit ve şampanya altını tasarım; masaüstü yan menü ve mobil alt menü.
- Kayıtlı sporcuyu e-posta ile bağlama, arama, profil ve günlük hedef düzenleme.
- Görsel antrenman editörü: gün/egzersiz ekleme, sıralama, set/tekrar/RIR, dinlenme, not ve video bağlantısı.
- Program düzenleme, sporcular arasında kopyalama, arşivleme ve yeniden aktifleştirme; tür ve sporcu başına korunan taslaklar.
- Sporcu antrenmanı: başlat/devam et/bitir, her set için gerçek kg ve tekrar, önceki performans, set ağırlık rekoru, dinlenme sayacı, toplam hacim ve süre.
- Beslenme: koçun etiket veya kaynaktan girdiği 100 g besin değerleri, kalıcı besin kütüphanesi, gram üzerinden otomatik hesaplama, alternatifler, öğün tamamlanması.
- Günlük adım/su/kardiyo/uyku kaydı; ölçümler ve grafikler; haftalık kontrol ve koç geri bildirimi.
- Özel fotoğraf deposunda ön/yan/arka gelişim fotoğrafları, süreli erişim bağlantıları ve karşılaştırma.
- Koç-sporcu mesajları, okunmamış sayacı ve okundu bilgisi. Konuşma açıkken 15 saniyede yenilenir.
- Mevcut JSON programları ve `ua_v2_logs` kayıtları korunur. Yeni programlarda kalıcı gün/egzersiz/öğün kimlikleri kullanılır.

## Yerelde çalıştırma

Node.js 22 veya daha yeni bir sürüm kullanın. Paket sürümleri ve `package-lock.json` birlikte sabitlenmiştir.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Gerekli değişkenler:

```text
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
```

Eski `NEXT_PUBLIC_SUPABASE_ANON_KEY` adı uyumluluk için desteklenir. Secret/service_role anahtarı tarayıcıya, GitHub'a veya `NEXT_PUBLIC_` değişkenlerine konulmaz.

## Veritabanı

Mevcut proje için `undefined_v2_workspace_completion` yükseltmesi uygulanmıştır. Mevcut kurulumda hesapları veya tabloları yeniden oluşturmayın.

Yeni, boş Supabase kurulumu için SQL dosyaları aşağıdaki sırada uygulanır:

1. `supabase/schema.sql` — temel tablolar, hesap oluşturma tetikleyicisi ve koç-sporcu ilişkileri.
2. `supabase/v2_tracking.sql` — eski V2 takip kayıtlarıyla uyumluluk.
3. `supabase/v2_compatibility.sql` — daha önce eklenen profil, günlük takip, ölçüm, fotoğraf ve haftalık kontrol yapıları ve alan koruması.
4. `supabase/v2_workspace.sql` — antrenman oturumları, setler, besin kütüphanesi, uygulama izinleri ve özel fotoğraf deposu.

Yeni kayıtlar `athlete` rolü alır. İlk koç hesabının rolü proje yöneticisi tarafından atanır; kullanıcılar rollerini uygulamadan değiştiremez. Sporcu, kendi hesabını açtıktan sonra koçun **Sporcularım → Sporcu ekle** ekranından bağlanır.

Supabase Auth Site URL değerini canlı HTTPS adresine, izin verilen dönüş adresini `/auth/callback` yoluna ayarlayın. Bu uygulama Railway'de ayrı olarak oluşturulmuş PostgreSQL servisine bağlı değildir; aktif Auth ve uygulama verileri Supabase'dedir.

## Doğrulama

```sh
npm run typecheck
npm test
npm run build
```

Model testleri: besin gram hesaplamaları ve alternatifler, eski kayıtlar ve sabit kimlikler, set doğrulaması/hacmi, ölçüm doğrulaması, tarih ve fotoğraf dosya sınırları, hareket rehberi eşleşmeleri/pozları ve oynatma kuralları.

`tests/database-access.sql` ve `tests/workout-access.sql` SQL Editor üzerinden çalıştırılabilen, sonunda **ROLLBACK** yapan yetkilendirme testleridir. Bağlı bir koç ve sporcu gerektirir. Test verileri kalıcı olmaz. Üretimde test amacıyla gerçek mesaj veya fotoğraf gönderilmez.

## Dağıtım

Railway build: `npm ci && npm run build`. Start: `npm run start`. Railway, `PORT` ortam değişkenini sağlar. Supabase'in iki public değişkeni hem derleme hem çalışma ortamında bulunmalıdır.

`GET /api/health` yanıtı sürümü gösterir: `{"status":"ok","version":"2.1.0","release":"premium-workspace-v2"}`. Bu yol uygulamanın çalıştığını gösterir; veritabanı bağlantısını veya oturumlu bütün akışları tek başına doğrulamaz.

Detaylı sürüm notları ve doğrulama sınırları: `docs/V2_RELEASE_TR.md`.
