# UNDEFINED — yedekleme ve hata izleme kontrol listesi

## Uygulanan
- `.github/workflows/health-monitor.yml`: GitHub Actions, 30 dakikada bir HTTPS sağlık kontrolü. Repo değişkeni `APP_HEALTHCHECK_URL` tanımlanana kadar job çalışmaz. Uygulamanın `/api/health` adresi hedeflenmelidir.
- İş akışı yalnızca `status: "ok"` JSON yanıtını doğrular; veritabanı, kuyruklar veya push bildirimlerinin sağlığını **kanıtlamaz**.
- GitHub Actions başarısızlık bildirimleri repo bildirim ayarlarına bağlıdır; harici alarm kurulmuş değildir.

## Canlıya alma öncesi zorunlu kontroller
1. Production ve staging için yedekleme kapsamını, tutulma süresini ve Supabase planına göre PITR kullanılabilirliğini dashboard üzerinden doğrula.
2. **Storage fotoğrafları veritabanı yedeğiyle aynı şey değildir.** Özel `progress-photos` bucket için ayrı, şifreli, erişim kontrollü yedek stratejisi oluştur.
3. Kişisel ölçüm/fotoğraf verilerinin yedeklerde de KVKK saklama/silme kurallarına tabi olduğunu kontrol et.
4. Yetkili test hesabıyla, izole ortamda veritabanı ve fotoğraf geri yükleme tatbikatı gerçekleştir; ölçülen RTO/RPO kaydet.
5. Railway logları ve uygulama hataları için kişisel veri maskeleme, alarm kanalı, hata eşiği ve olay çözüm prosedürü tanımla.
6. GitHub repo Variables bölümünde `APP_HEALTHCHECK_URL` değerini kesin doğrulanmış HTTPS `/api/health` adresine ayarla; manuel `workflow_dispatch` ile test et.

## Durum
Bu dosya yedekleme yapıldığını veya geri yükleme testinin geçtiğini **iddia etmez**. İlgili sistemlerde bu doğrulamalar tamamlanmadan aşama 2 kapatılmamalıdır.
