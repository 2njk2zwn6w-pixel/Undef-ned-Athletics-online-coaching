# E-posta doğrulaması — üretim yapılandırması

Uygulama: Undefined Online Coaching. Üretim alan adı:
`https://undef-ned-athletics-online-coaching-production.up.railway.app`

## Kodda desteklenen iki doğrulama akışı

1. **PKCE kod döndürme:** `/auth/callback?code=...` sunucuda `exchangeCodeForSession` çağırır. Geçerli bağlantı dashboard'a yönlendirir.
2. **Token hash şablonu:** `/auth/confirm?token_hash=...&type=email` sunucuda `verifyOtp` çağırır. Giriş ekranındaki hata mesajları ve yeniden gönderme seçeneği ile desteklenir.

Her iki yol da kodda mevcut; gerçek e-posta teslimi Supabase Auth posta altyapısına bağlıdır.

## Supabase Dashboard kontrolü

1. **Authentication → URL Configuration**: Site URL olarak gerçekten kullanılan **HTTPS Railway ana adresini** ayarlayın.
2. Redirect URLs içinde bu adresin `/auth/callback` ve `/auth/confirm` yollarının izinli olduğundan emin olun. Üretim adresini yanlışlıkla Vercel/Netlify adresiyle değiştirmeyin.
3. **Authentication → Providers → Email**: E-posta doğrulamasının açık olup olmadığını doğrulayın.
4. **Authentication → Email Templates → Confirm signup**: Varsayılan `{{ .ConfirmationURL }}` bağlantısını kullanıyorsanız `/auth/callback` PKCE yolunu test edin. Alternatif olarak **yalnızca site URL doğru yapılandırıldıktan sonra**, token-hash şablonunu kullanın:

```html
<h2>Undefined Athletics hesabını doğrula</h2>
<p>Kayıt işlemini tamamlamak için bağlantıya dokun:</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">E-posta adresimi doğrula</a></p>
```

5. **Authentication → SMTP Settings**: Gerçek kullanıcılar için onaylı bir özel SMTP göndericisi ve doğrulanmış gönderen alan adı yapılandırın. Supabase'in yerleşik e-posta gönderiminin adres sınırlamaları ve hız limitleri olabilir.
6. Önce yeni, size ait bir test adresiyle kayıt olun. Gelen Kutusu / Spam / Tanıtımlar'ı kontrol edin. Ardından bağlantıya basıp dashboard'da oturumun açıldığını doğrulayın. Başka kullanıcı adına test e-postası göndermeyin.
7. İletim başarısızsa **Authentication → Logs** içinden SMTP hata kodunu ve mail hizmetinizin teslimat kayıtlarını inceleyin. Kullanıcı e-postasını ve oturum tokenlarını halka açık issue/loglara yapıştırmayın.

## Bilinen durum — 2026-12-02

- `/auth/confirm` server-side token hash doğrulaması, hata mesajları ve yeniden gönderme görünümü GitHub'a aktarıldı.
- Auth kullanıcı tablosunda kontrol sırasında 2 kullanıcı vardı ve 2 e-posta adresi de doğrulanmış görünüyordu. Bu, **yeni kayıtlara e-postanın ulaşacağını kanıtlamaz**.
- Supabase Dashboard üzerinden SMTP ve URL Configuration ayarlarının gerçek durumu bu otomasyon ile düzenlenemedi.
- Son commit için Railway/CI durumunu ayrıca doğrulayın.
