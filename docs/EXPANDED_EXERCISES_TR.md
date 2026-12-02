# Undefined Athletics · Genişletilmiş hareket kataloğu (Aralık 2026)

## Kapsam

Orijinal V3 kütüphanesindeki 19 benzersiz WebP hareket korunur. 154 ek hareket varyasyonuyla toplam **173 benzersiz hareket** tanımlanır.

| Bölge | Eklenen |
|---|---:|
| Göğüs | 20 |
| Sırt | 23 |
| Omuz | 18 |
| Kol | 25 |
| Bacak | 30 |
| Kalça | 10 |
| Baldır | 6 |
| Merkez | 18 |
| Ön kol | 4 |
| **Toplam** | **154** |

Yeni eklenen hareketler, `lib/coaching/exercise-catalog-extra.ts` içinde benzersiz ID ve hareket-varyasyonlarıyla tanımlanır. `lib/coaching/exercise-guides.ts` orijinal katalogla birleştirir; koç editörünün hareket seçim alanı, serbest metin önerileri ve sporcu hareket rehberi aynı kataloğu kullanır. Türkçe adlar ve ekipman araması desteklenir; farklı varyasyonlar yanlışlıkla tek hareket gibi eşleştirilmez.

## Görsel türü ve sınırları

19 eski hareketin kendi 3D tarzı WebP çizimleri değişmez. 154 yeni hareketin her biri için `npm run exercises:generate` tarafından **kendine ait iki pozisyonlu, markalı SVG dosyası** üretilir (`public/exercises/diagrams/<id>.svg`); aynı hareket ailesinin figür pozu ortaktır. Bunlar gerçekçi 3D modeller, filme alınmış animasyonlar veya kişiye özel biyomekanik talimatlar değildir. İki paneldeki başlangıç-bitiş pozları **şematik** amaçlıdır, egzersizin detaylı tekniğini tam olarak göstermez. Kütüphane görseli doğru varyasyon adına bağlanır ancak hareket tekniği/görsel doğruluğu bireysel denetim gerektirir.

Bu SVG yaklaşımı harici medya API'si, yeni veritabanı tablosu veya ücretli görsel servis gerektirmez. `npm run dev`, `npm run build` ve `npm test` öncesinde üretim otomatik başlar; her çalışmada 154 dosya yeniden yazılarak güncel tutulur. `GET /api/exercise-art/<id>` eski bağlantılar için çalışmaya devam eder, ancak uygulamanın görsel yolları artık statik dosyalardır. Mevcut sporcu kayıtları, antrenman setleri ve 19 WebP dosyası değişmez.

## Doğrulama

- Özgün hareket ID'si ve isim çakışmaları kontrol edilir.
- `tests/exercise-guides.test.ts` toplam 173 hareketi, ilk 19 WebP'nin boyut/içerik doğrulamalarını ve yeni 154 gerçek SVG dosyasının varlığını kontrol eder.
- Canlı Railway derlemesi ve gerçek iPhone/Safari görsel testi **bu çalışmada doğrulanmadı**.
- Tam hareket-bazlı anatomik doğruluk ve akıcı animasyon, SVG şemalarından bağımsız görsel üretim/QA çalışması gerektirir.
