# UNDEFINED COACHING — mağaza hazırlık durumu (26.12.2026)
**Kapsam:** sadece staging. Yayın kimliği, production endpoint, imzalama ve mağaza gönderimi henüz yok. Kullanıcı şirket hesabını daha sonra açmayı seçti. Gerçek destek e-posta adresi henüz yok; yer tutucu adres yayımlanmayacak.

| Kontrol | Durum |
|---|---|
| Expo 57 / API 36 temel Android APK/AAB, iOS simülatör derlemesi | Geçti (GitHub run 51849607360) |
| Mobil favoriler ve sayaç bildirimleri içeren son kod TypeScript / npm audit / 7 test / iki platform bundle | Geçti (run 51850237762 validate) |
| Son native APK/AAB ve iOS simulator | Geçti; run 51850237762, staging kimlik / Android target API 36 doğrulandı |
| APK emulator smoke, iOS simulator install/launch evidence | 51852388707: Android emulator boot, APK install, native katalog, offline arama, favori ekleme ve uygulama yeniden açılınca korunma geçti. 30 sn sayaç çalıştı/süresi doldu fakat otomasyon çalışıyor durumunu zamanında yakalayamadı; 120 sn ve küçük ekran kaydırma ile 51852907223 çalışıyor. iOS çalışma testi henüz doğrulanmadı. |
| Gerçek Auth/REST + SSR staging smoke | 12/12: hatalı şifre, geçerli giriş, kimlik/profil, SSR dashboard ve silme sayfası, talep oluşturma/okuma/tekrar talep/durum sahteciliği engeli, çıkış ve refresh reddi. Geçici fixture kullanıcı/profil/talep/kimlik/oturum kalan sayıları 0. Tarayıcı dokunma testi, e-posta teslimatı ve nihai silme süreci değildir. |
| Web staging quality gate | 155 test, TypeScript, production build, npm audit 0; run 51852086084 |
| Staging responsive HTTP/browser smoke | 21/21, run 51851659986; 4 gerçek auth yönlendirme kontrolü geçti, oturum açma testi değil. |
| Public tablo RLS envanteri | 29/29 RLS etkin; RLS kapalı ve anon/authenticated okunabilir tablo 0. |
| Antrenman ve geçmiş roller arası izolasyon | 12/12 sentetik SQL kontrolü; sporcu başka sporcunun planı/oturumu/setini göremez veya değiştiremez; yetkisiz set ekleme ve rol yükseltme engellendi; atanmış koç erişimi doğrulandı; tüm fixture kayıtları geri alındı. |
| Hesap silme talebi roller arası izolasyon | 11/11 sentetik SQL yetki testi: kendi talebi, farklı kullanıcı, sahte durum, tekrar talep, güncelleme/silme ve anonim erişim; tüm fixture kayıtları rollback ile kaldırıldı. Script: scripts/qa/staging-account-deletion-rls.sql. |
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

## Canlı ortam kontrolü
26.12.2026: Railway production deployment 6b06b9f9-c929-48a3-820a-91d66d33922c SUCCESS; SHA 9a699b3c87618de392a21c83300cb4f1f450b721 değişmedi. Staging deployment 35b3be34-5fa5-4af2-b699-3f39fb0eb548 SUCCESS. Testler yalnızca staging veya geçici CI runner üzerinde; gerçek üyeler üzerinde işlem yapılmadı.


## 26.12.2026 — QA dalı ile güncellenen kanıtlar
Bu bölüm yukarıdaki ilk test tarihlerindeki durumları günceller. Testler için kullanılan kaynaklar: mobil staging `eeaacd8b3ab8b027212682709a5e183f7d02fb5b`, web staging `8d8c03e97451ffcf1ea3a0bad09196fd903bfbea`. Canlı dal `release/v1-3-integration-candidate` hâlâ `9a699b3c87618de392a21c83300cb4f1f450b721`; QA değişiklikleri production'a birleştirilmedi.

| Kanıt | Sonuç |
|---|---|
| Mobil birim testleri + Android APK/AAB + iOS simülatör derlemesi | 9/9 test, iki native derleme başarılı: [51855128055](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51855128055). Android SDK 36, iOS SDK 26.5; yayın sertifikası yok. |
| Android 15/API 35 ve Android 16/API 36 16 KB çalışma testi | İki emülatör işi başarılı, 16384 bayt sayfa boyutu, offline katalog/arama, favori kalıcılığı, sayaç ve beklenmeyen çıkış kontrolü: [51902072905](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51902072905). |
| Standart Android API 36 çalışma testi | İzin reddi/verilmesi, arka planda yerel bildirim ve reset iptali başarılı: [51855161296](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51855161296). |
| Artefakt ön kontrolü | 19/19, 5/5 dağıtım ret kuralları; 32 64-bit ELF kitaplığı, APK ZIP hizalaması ve AAB sayfa ayarları başarılı. Test APK/AAB ve simülatör uygulaması dağıtıma uygun değildir. |
| iOS simülatör açılışı | Başarılı: [51855161296](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51855161296). |
| iOS katalog etkileşimi | Katalog sekmesi ve 680 hareket görünümü doğrulandı; HID arama alanına girdi veremedi ve tam otomasyon başarısız: [51907990653](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51907990653). Arama/favori/sayaç/izin/hesap denemeleri başarılı sayılmaz. |
| iOS yerel XCUITest | Bağımsız arama/favoriler, sayaç/izin reddi, hesap kontrolleri için test kodu eklendi. İlk iş arşiv biçimini desteklemiyordu; tar.gz çıkarımı düzeltilen yeni [51912295997](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51912295997) işi macOS runner'da çalışıyor. Sonuç bekleniyor. İzin verilmesi ve teslimat ayrı doğrulanacak. |
| Android ek dayanıklılık | API 36, soğuk açılışta çevrimdışı hata, tekrar bağlanma, hesap/gizlilik/silme navigasyonu, sistem geri düğmesi ve %130 yazı boyutunda temel kontroller. [51912355541](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51912355541): çevrimdışı açılış ve arama geçti; ekran görüntüsünde klavye açık kaldığı için sonraki sekme geçişi tamamlanamadı. Tam koşu başarısız. Yeni adayda IME arama eylemi ile klavye kapatma ve tekrar test eklendi. |
| WebKit mobil/tablet/masaüstü etkileşimleri | 60/60 başarılı: 6 ekran × 10 kontrol, 320–1440 px, girişte şifre görünürlüğü, sporcu/koç/kayıt geçişi, şifre kurtarma ve geçersiz reset, gizlilik/hesap silme bağlantıları, taşma ve JS hatası kontrolü. [51912051609](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51912051609). Form gönderimi veya gerçek veri yok, yazma istekleri engellenir. Fiziksel Safari/WKWebView testi değildir. |
| Web staging kalite kapısı | Güncellenmiş 158/158 test; halka açık test sayfaları ve sentetik Auth/RLS kontrolleri production'a erişmeden yürütüldü. |
| Fotoğraf depolama | 18/18 sentetik storage testleri başarılı; anlık CDN invalidasyonu garantilenmez. |

**Yayın kararı: BEKLE.** Tam iOS etkileşimleri, fiziksel cihazlar ve gerçek WebView oturum/e-posta/kamera akışları; nihai hesap silme operatör süreci ve koç devri; onaylı gerçek gizlilik/destek bilgileri; üretim konfigürasyonu ve imzalı sürümler henüz yok. Mağaza hesabı açılmadan ve kullanıcı üretim geçişini onaylamadan yayın yapılmaz.


## Yeni staging mobil UX adayı — 26.12.2026
`a62ec7a8f0cd5fb8c480e3ff6ba45835d0172540` (release/mobile-staging-build-20261226) yalnızca mobil test kabuğunda değişiklik içerir.
- Native sekmeler ve katalog/sayaç/hesap kontrolleri için kararlı testID, açık erişilebilirlik etiketleri ve görünmeyen sekmelerin ekran okuyucudan gizlenmesi.
- Aramayı tek dokunuşla temizleme, klavyeden arama tamamlayınca kapatma, 44+ dp filtreler, hesap panelinde kaydırma ve büyük yazı desteği için düzen.
- Görsel sayaç arka planda ve sıfıra ulaştığında durdurulur; geri dönüldüğünde mutlak deadline ile hesaplanır. iOS bildirim açıklaması Android pil ayarı metninden ayrıldı.
- Aynı native hesap kısayoluna tekrar dokunulduğunda WebView hedefe yeniden yüklenir.
- [51912620157](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51912620157) TypeScript, birim testleri, bağımlılık denetimi ve iki JS bundle başarılı; Android/iOS native derlemeleri çalışıyor. Önceki cihaz/geçerlilik kanıtları eski SHA'ya aittir; yeni binary doğrudan geçti işaretlenmeyecek. Yeni cihaz smoke, bildirim ve erişilebilirlik testleri gereklidir.
- Canlı sürüm, gerçek kullanıcı kayıtları, veritabanı ve katalog eşlemesi değiştirilmedi.

- Yeni aday için otomatik testler: [Android 10 senaryo](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51912785067) ve [iOS erişilebilirlik/XCTest](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51912847985). Her ikisi de 51912620157 kaynak derlemesinin bitmesini bekler; eski binary ile karıştırılmaz. Sonuçlar henüz yoktur.
