# Undefined Online Coaching / Arena — PC Final Kabul Listesi

Bu belge, kodun Railway'e dağıtılmasından **ayrı** olan gerçek kullanıcı testlerini tanımlar. Gerçek sporcu verilerini silmeyin ve üretim veritabanını test için sıfırlamayın.

## 1. Dağıtım ve oturum
- [ ] GitHub main SHA, Railway başarılı dağıtımının SHA'sıyla aynı
- [ ] Giriş / çıkış / şifre sıfırlama; yeni sekme ve sayfa yenilemede oturum
- [ ] Koç rolündeki kullanıcının yalnızca kendi sporcularını görmesi
- [ ] Sporcunun başka koçun sporcu verilerini okuyamaması
- [ ] PWA simgesi ve manifest: mobil ana ekrana ekle, başlangıç /dashboard

## 2. Koçluk işlevleri
- [ ] Koç sporcu ekle, program oluştur, program değiştir
- [ ] Sporcu programı görüntüle, kg/tekrar kaydet, seti tamamla
- [ ] Beslenme planı görüntüle, öğün tamamla, antrenman günlüğü
- [ ] Check-in, ölçüm, ilerleme fotoğrafı ve özel depolama erişim kontrolleri
- [ ] Koç-sporcu mesajlaşma, bildirimler ve telefon ekranı taşma kontrolü

## 3. Arena / karakter
- [ ] Iron Disciple, Void Runner, Crowned Ascendant seçimi ve kalıcı kayıt
- [ ] Her tamamlanan antrenman +100 karakter XP; 5 antrenmanda seviye atlama
- [ ] Sinematik portre ve kuşanım görünümü mobil ve masaüstünde okunaklı
- [ ] Kilitli eşya kuşanılamaz; köken uyuşmazlığı engellenir
- [ ] Ekipman değişikliği kaydet / yenile döngüsünde korunur

## 4. Boss ve ödül kabul senaryoları
- [ ] İki farklı gerçek test sporcusu: her birinin gerçek, tamamlanan seti farklı hasar üretir
- [ ] Aynı set ikinci kez hasar yazmaz; hasar limitleri korunur
- [ ] Liderlik, takım hasarı, can çubuğu ve %25/%50/%75/%100 eşikleri uyumlu
- [ ] Tur zaman aşımı ile boss zaferi ayrı işlenir
- [ ] Yalnızca yetkili koç kendi sporcusunun ödülünü onaylar / reddeder
- [ ] Fiziksel birincilik ödülü koç onayı olmadan teslim edilmiş sayılmaz
- [ ] Boss katılımından açılan kozmetikler ile fiziksel birincilik ödülü karıştırılmaz
- [ ] Geçmiş turlar ve geçmiş ödül kararları korunur

## 5. Güvenlik / işletim
- [ ] Supabase Security Advisor WARN kayıtları tek tek incelendi
- [ ] SECURITY DEFINER RPC'lerin auth.uid(), aktif profil ve sahiplik kontrolleri doğrulandı
- [ ] Auth sızdırılmış parola koruması yönetici tarafından değerlendirildi/etkinleştirildi
- [ ] Yedekleme ve geri yükleme prosedürü doğrulandı
- [ ] Railway ortam değişkenleri (değerleri ifşa etmeden) ve domain/HTTPS doğrulandı
- [ ] Browser konsol, Railway logları ve veritabanı hataları kontrol edildi

## Komutlar

```sh
npm ci
npm run typecheck
npm test
npm run build
```

Her komutun başarılı çıktısı ayrıca kayıt altına alınmalı. CI'da başarılı deploy görülmesi, bütün yetkili kullanıcı senaryolarının geçmesi anlamına gelmez. Üretim testinde kişisel verileri dışa aktarmayın.

## Bilinen notlar (2026-12-02)

- Railway önceki main commit'lerinde SUCCESS raporladı; her yeni commit için yeniden kontrol gerekir.
- Vercel entegrasyonlarında build-rate-limit hatası görüldü; Railway seçili üretim hedefi olarak değerlendirilmelidir.
- Supabase Security Advisor SECURITY DEFINER RPC'ler için WARN ve Auth leaked password protection disabled uyarısı bildirdi; güvenliğin tamam olduğu söylenmemeli.
- SVG ikon ve PWA manifesti oluşturuldu; iOS Safari davranışı cihaz üzerinde doğrulanmadı.
