# UNDEFINED COACHING — mağaza hazırlık taslağı (26.12.2026)
Bu belge yayın onayı veya nihai gizlilik beyanı değildir. Tüm teknik kontroller bağımsız staging ortamında, sentetik hesaplarla yapılır.

## Mağaza metni
- Uygulama adı: UNDEFINED COACHING (geçici)
- Alt başlık: Antrenman ve koçluk takibi
- Kısa açıklama: Koçunun programını takip et, gelişimini kaydet ve hareketleri keşfet.
- Açıklama: UNDEFINED COACHING, antrenör ve sporcu arasındaki koçluk sürecini tek bir yerde yönetmeyi amaçlar. Öğrenciler kendilerine atanan antrenman ve beslenme programlarını görüntüleyebilir, antrenmanlarını kaydedebilir ve form kontrollerini koçlarına gönderebilir. Hareket kütüphanesi ve dinlenme sayacı antrenman sırasında hızlı erişim sunar.
- Anahtar kelime taslağı: fitness,antrenman,koçluk,spor,egzersiz,program,takip
- Ekran görüntüsü planı: öğrenci ana paneli, program, hareket arama, dinlenme sayacı, gelişim ve form kontrolü, koç paneli. Yalnızca sentetik veriler; gerçek öğrenci fotoğrafları ve özel mesajları kullanılmaz.

## Test kapıları
1. Expo 57 / React Native 0.86; npm audit, TypeScript, güvenli gezinme/katalog/sayaç testleri ve iki platform JS export.
2. Android API 36 hedefli test APK ve test AAB, debug sertifikalı; Google Play için ayrıca üretim kimliği ve imzalama anahtarı gerekir. SDK 58'in gerektirdiği compile SDK 37 CI altyapısında bulunamadığı için SDK 57 tercih edildi. Test cihazında uygulama yükleme, izinler, geri düğmesi, klavye, düşük ağ hızı, animasyon, giriş ve çıkış testleri.
3. iOS Xcode 26.4+ imzasız simülatör derlemesi; fiziksel iPhone, TestFlight, dağıtım imzası ve App Store Connect doğrulamaları hesap açıldıktan sonra yapılır.
4. Hem koç hem öğrenci rolünü sentetik hesaplarla test et: doğru yetki; diğer üyelerin verilerine erişim olmaması; plan/sürüm/geçmiş değişmezliği; çevrimdışı hareket kataloğu/sayaç; bağlantı geri geldiğinde tutarlı UI.
5. WebView dış adres/ödeme engellemesi, giriş e-posta doğrulama/şifre sıfırlama, form fotoğrafı yükleme, erişilebilirlik, tablet ve çentikli ekran kontrolü. Yerel bildirim ve derin bağlantı henüz doğrulanmadı.
6. Uygulama içi hesap silme talebi staging'de mevcut; silme talebinin işlenmesi, yasal saklama ve veri silme akışı tamamlanmadan yayın olmaz.
7. Mağaza inceleme hesapları sadece sentetik, destek ve gizlilik bağlantıları, hukuki yayıncı adı, iletişim, veri saklama ve silme koşulları kesinleştirilecek. App Privacy / Data safety formları gerçek veri akışları ve SDK envanterine göre doldurulacak.
8. Apple minimum işlevsellik, ödeme kuralları, Google Play sağlık/fitness ve veri güvenliği kuralları incelemesi; mağaza onayı garanti edilemez. Proje APK, iOS simülatör ve cihaz testi kapılarından geçmeden yayın adayı değildir.

## Veri sınıfları — doğrulama listesi
Hesap kimliği/iletişim, antrenman/beslenme, ölçümler ve form fotoğrafları, mesajlar, cihaz/diagnostik, bildirim izinleri. Gerçekte işlenen ve paylaşılan sınıfları kod ve ağ akışına göre teyit et; bu liste mağaza formunda otomatik olarak işaretlenmez.

## Ortam ayrımı
Mobil bundle ID: com.undefinedathletics.coaching.staging. Staging origin dışında gezinme yasak. Canlı sunucu ve veri tabanı kapsam dışı. Üretim bundle ID, endpoint ve yayın anahtarı ileride ayrı kontrollü sürümde tanımlanır; staging APK mağazaya gönderilmez.

## Yerel favori verisi (26.12.2026)
Hareket favorisi olarak yalnızca 680 kişisel olmayan katalog kimliklerinden seçilen kimlikler cihazdaki AsyncStorage'da saklanır; sunucuya gönderilmez ve üyelik hesabıyla eşlenmez. Cihaz paylaşımında favori listesinin cihaz genelinde olduğunu kullanıcıya göster. Gerçek cihazda yeniden açma, favoriden kaldırma, Türkçe kas etiketi arama, tüm 22 kas grubu, çevrimdışı filtre ve depolama hata davranışı doğrulanmalıdır. AsyncStorage'da oturum anahtarı, üye fotoğrafı, mesaj, ölçüm veya plan saklanmaz.

## Yerel dinlenme bitiş bildirimi (26.12.2026)
İsteğe bağlı bildirim izninden sonra sadece telefon üzerinde sayaç bitiş uyarısı planlanır. Yeniden başlatma/sıfırlama eski uyarıyı iptal eder. Android pil politikaları nedeniyle teslimat gecikebilir; uzaktan push, FCM/APNs token kaydı ve koç mesajı bildirimleri bu sürümde etkin değildir. iOS APNs yetkisi kaldırılır, Android exact-alarm izinleri ve Firebase otomatik kayıt engellenir. Fiziksel cihazda izin reddi, ekran kilitli, yeniden başlatma, sıfırlama, uygulama kapalı/açık ve bildirim teslimatı kontrolü yayın öncesi gereklidir. Sayaç süresi uygulama işleminin tamamen kapanması halinde ekranda yeniden yüklenmez; önceki planlanan yerel uyarı süresi dolunca gelebilir.
