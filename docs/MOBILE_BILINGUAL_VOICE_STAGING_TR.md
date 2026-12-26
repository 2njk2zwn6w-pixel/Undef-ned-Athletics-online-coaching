# UNDEFINED COACHING — Türkçe / English ve sesli komut staging adayı
26.12.2026 · Yalnızca test dalı. Canlı uygulama veya üyelik verileri değişmez.

## Mobil uygulama
- Varsayılan Türkçe, üst çubuktaki TR/EN düğmesi ile dil değişimi. Tercih yalnızca cihazda AsyncStorage'da saklanır. Native ekranlar, alt navigasyon, katalog kas isimleri, sayaç/bildirim ve hesap kısayolları iki dilli.
- Katalogdaki 680 orijinal hareket adı ve kimliği korunur. Türkçe kas grubu veya orijinal İngilizce hareket adıyla aranabilir. Kullanıcı içerikleri çevrilmez.
- Ses / Voice düğmesi: isteğe bağlı kısa (en fazla 10 saniye) cihaz içi konuşma tanıma. Sonuç metin alanında incelemeye sunulur; kullanıcı Komutu çalıştır / Run command düğmesine basmadan eylem olmaz. Cihaz içi model yoksa yazılı komut veya işletim sisteminin klavye diktesi kullanılabilir. Uygulama kendi sunucusuna audio yüklemez. Native izin reddi ve cihaz desteği ayrıca doğrulanmalıdır.
- Android API 31+ yerel SpeechRecognizer; iOS SFSpeechRecognizer supportsOnDeviceRecognition + requiresOnDeviceRecognition. Çevrimiçi tanıma fallback yok. Yerel tanıma Türkçe modelinin her cihazda bulunduğu varsayılmaz.
- Android mikrofon izni eklendi; Android WebView audio capture istekleri pinli WebView bağımlılığının prebuild izin işleyicisinde reddedilir; iOS WKWebView media capture deny. Kamera/form fotoğrafı dosya seçme davranışı ayrıca tekrar test edilmeli. Sürekli veya arka plan dinleme yok. Mağaza gizlilik beyanları ve cihaz testleri tamamlanmadan yayın yok.

| Türkçe | English |
|---|---|
| Hareketleri aç | Open exercises |
| Hareket ara Barbell Squat | Search for Barbell Squat |
| Favorilerimi aç | Open favorites |
| 60 saniye başlat | Start 60 seconds |
| Sayacı sıfırla | Reset timer |
| Antrenmanımı aç | Open workout |

Komutlar yalnızca izinli navigasyon, yerel arama ve yerel sayaçla sınırlıdır. Hesap silme, ödeme, mesaj gönderme, program veya üye verisi değiştirme gibi işlemler sesle yapılamaz.

## Web
Dil sağlayıcısı ve Türkçe/English seçimi, giriş/kayıt, şifre kurtarma ve sıfırlama, gizlilik ve hesap silme talebi sayfalarında eklendi. Silme talebi yetkilendirmesi, RLS ve mevcut tam onay ifadesi değişmedi. Web tarayıcısı dil tercihini kendi yerel depolamasında saklar. Henüz native dil seçimiyle web seçimi senkronize edilmedi; dashboard içindeki koç ve sporcu modüllerinin tam çevirisi, web sesli komut ve fiziksel cihaz testleri sonraki aşamada. İngilizce native kabuk, mevcut Türkçe web panelini tam çevrilmiş gibi göstermez.

## Doğrulama
- Yerel TypeScript ve 13/13 birim test başarılı. Android prebuild başarılı, RECORD_AUDIO, Android Speech Recognition Service query ve WebView audio deny işleyicisi doğrulandı. Her iki JS bundle üretildi. Bu sonuç fiziksel microphone recognition testi değildir.
- [Native Android/iOS build](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51913361399) çalıştırıldı; native modül link ve izin kontrolleri bekleniyor.
- [Bilingual web QA](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51913611657) yalnızca geçici yerel Next sunucusu, sahte public key ve gerçek kullanıcı bulunmayan browser kontrolleri için başladı.
- Testte gerçek üye/giriş verisi, ses kaydı veya canlı sunucu değişikliği kullanılmadı; branch production'a birleştirilmez.
