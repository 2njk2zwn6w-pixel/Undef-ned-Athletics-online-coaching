# UNDEFINED COACHING — mağaza hazırlık durumu (26.12.2026)
**Kapsam:** sadece staging. Yayın kimliği, production endpoint, imzalama ve mağaza gönderimi henüz yok. Kullanıcı şirket hesabını daha sonra açmayı seçti. Gerçek destek e-posta adresi henüz yok; yer tutucu adres yayımlanmayacak.

| Kontrol | Durum |
|---|---|
| Expo 57 / API 36 temel Android APK/AAB, iOS simülatör derlemesi | Geçti (GitHub run 51849607360) |
| Mobil favoriler ve sayaç bildirimleri içeren son kod TypeScript / npm audit / 7 test / iki platform bundle | Geçti (run 51850237762 validate) |
| Son native APK/AAB ve iOS simulator | Sonuç bekliyor; run 51850237762 |
| APK emulator smoke, iOS simulator install/launch evidence | Ayrı workflow, sonuç bekliyor; run 51851034301 |
| Gizlilik/hesap silme talebi staging, RLS sahiplik | Talep mevcut, RLS kuralları ve önceki sentetik test doğrulandı |
| 32 tablo / 24 risk kontrolü | Staging salt okunur sorgu başarılı |
| Hedef sporcu silme/başka üyenin plan ve geçmişini koruma | Sentetik SQL transaction başarılı; geri alındı |
| Gerçek hesap silme, storage ve token revocation | Blok: operatör süreci, hukuki saklama kararları, koç devri |
| Fiziksel iOS/Android, bildirim teslimatı/izin reddi, giriş/e-posta confirmation, kamera ve form fotoğrafı | Bekliyor |
| App Store / Play Console hesapları, dağıtım anahtarları ve imzalı production IPA/AAB | Kullanıcı şirket hesabını sonra açacak |
| Yasal yayıncı adı, doğrulanmış destek e-postası ve nihai KVKK/gizlilik politikası | Bekliyor |
| Mağaza veri beyanları, Health apps declaration, inceleme hesabı ve ekran görüntüleri | Taslak var; gerçek veri akışına ve cihaz testlerine göre tamamlanacak |
| Apple minimum işlevsellik incelemesi, Google Play üretim erişimi | Mağaza değerlendirmesi beklenir; onay garanti değil |

**Not:** İlk APK cihaz test paketi, AAB debug anahtarlı staging ve iOS simulator imzasızdır. Hiçbiri mağazaya gönderilemez. 680 hareket, native favoriler/sayaç yerel özelliklerdir; koçluk paneli halihazırda web üzerinden çalışır. Gerçek uzaktan push altyapısı henüz etkin değil; yerel uyarı ile karıştırılmamalıdır.

## Mağaza kapıları
- Apple App Review minimum functionality (4.2), hesap silme, App Privacy; gerçek destek URL'si, inceleme için sentetik hesap.
- Google Play hesap silme, Data safety, Health apps declaration, API 36; uygulamanın fitness amaçlı olduğu ve gerçek veri akışının eksiksiz beyan edilmesi.
- Nihai yayın şirket hesabı, yasal veri sorumlusu adı, gerçek iletişim adresi ve hukuki saklama politikası ile. Kullanıcı yayın onayı vermeden production'a bağlanma.

Resmî kaynaklar:
https://developer.apple.com/app-store/review/guidelines/
https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
https://support.google.com/googleplay/android-developer/answer/13327111
https://support.google.com/googleplay/android-developer/answer/16679511
