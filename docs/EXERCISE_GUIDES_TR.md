# Hareket rehberleri

## Uygulama ve görseller

Rehberler bu proje için yazılan özgün SVG çizimleri ve eklem koordinatlarından oluşur. Gerçek eğitmen videosu, fotoğraf, GIF ya da hareket yakalama kaydı değildir; arayüzde **Hareket rehberi · Şematik animasyon** olarak tanımlanır. Üçüncü tarafların çizimleri, fotoğrafları, animasyon dosyaları veya kodları kopyalanmamıştır. Harici medya servisi, yeni paket, API anahtarı veya ağ isteği gerekmez.

Şemalar, temel hareket yönünü ve kullanılan ekipmanı gösterir. Kamerada kısalma ve sadeleştirme uygulanır; ekrandaki eklem açıları veya döngü süresi sporcuya özel bir hareket açıklığı ya da tempo reçetesi değildir. Set, tekrar, RIR ve dinlenme hedeflerini koçun programı belirlemeye devam eder. Sporcunun gerçek kilogram ve tekrar kayıtları bu görsellerden bağımsızdır.

Bench press, row, squat, kalça menteşesi, kol izolasyonları ve makine hareketleri ayrı pozlara sahiptir. Leg curl yüzüstü; leg extension oturarak; shoulder press sırt destekli oturarak; leg press eğimli kızakta gösterilir. Plank gövdesi hareket etmez: yalnızca nefes göstergesi değişir.

## Kapsam ve kaynaklar

Aşağıdaki bağlantılar resmî ACE veya NASM yayınlarında bulunan hareket açıklamalarını doğrulamak için kullanılmıştır. Kısa Türkçe ipuçları özgün biçimde özetlenmiştir. Bağlantılar, bir medya lisansı veya bu kurumların projeyi onayladığı anlamına gelmez. Kaynak kontrol tarihi: **2 Aralık 2026**.

| Program adı | Gösterilen varyasyon | Doğrulanan birincil kaynak |
| --- | --- | --- |
| Bench Press | Düz sehpada halter | [NASM – Barbell Bench Press](https://www.nasm.org/resource-center/exercise-library/barbell-bench-press) |
| Incline Dumbbell Press | Eğimli sehpada çift dambıl | [ACE – Incline Chest Press](https://www.acefitness.org/resources/everyone/exercise-library/25/incline-chest-press/) |
| Cable Fly | Ayakta, göğüs hizasında çift kablo | [NASM resmî kanal – Two Arm Standing Cable Fly](https://www.youtube.com/watch?v=XNf6TBErGys) |
| Shoulder Press | Sırt destekli oturarak çift dambıl | [ACE – Seated Overhead Press](https://www.acefitness.org/resources/everyone/exercise-library/45/seated-overhead-press/) |
| Lateral Raise | Ayakta dambıl yana açış | [ACE – Lateral Raise](https://www.acefitness.org/resources/everyone/exercise-library/26/lateral-raise/) |
| Lat Pulldown | Oturarak, barı göğsün önüne çekiş | [ACE – Seated Lat Pulldown](https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/) |
| Pull Up | Üstten tutuş barfiks | [NASM – Pull-Up](https://www.nasm.org/resource-center/exercise-library/pull-up) |
| Barbell Row | Kalçadan eğilerek halter row | [ACE – Bent-over Row](https://www.acefitness.org/resources/everyone/exercise-library/12/bent-over-row/) |
| Seated Cable Row | Oturarak dar tutuş kablo row | [NASM – Seated Machine Row: Close Grip](https://www.nasm.org/resource-center/exercise-library/seated-machine-row-close-grip) |
| Squat | Sırtta halter ile squat | [ACE – Back Squat](https://www.acefitness.org/resources/everyone/exercise-library/11/back-squat/) |
| Leg Press | Sırt destekli, eğimli kızak | [NASM – Leg Press](https://www.nasm.org/resource-center/exercise-library/leg-press) |
| Romanian Deadlift | Halter ile kalça menteşesi | [NASM – Romanian Deadlift (Barbell)](https://www.nasm.org/resource-center/exercise-library/romanian-deadlift-barbell) |
| Leg Extension | Oturarak diz açış | [ACE – Seated Leg Extension](https://www.acefitness.org/resources/everyone/exercise-library/183/seated-leg-extension/) |
| Leg Curl | Yüzüstü yatarak diz büküş | [NASM – Lying Leg Curl](https://www.nasm.org/resource-center/exercise-library/lying-leg-curl) |
| Hip Thrust | Sehpa destekli halter hip thrust | [ACE – Understanding the Barbell Hip Thrust](https://www.acefitness.org/continuing-education/certified/november-2019/7403/understanding-the-barbell-hip-thrust/) |
| Calf Raise | Ayakta çift bacak, vücut ağırlığı | [ACE – Standing Calf Raises: Wall](https://www.acefitness.org/resources/everyone/exercise-library/73/standing-calf-raises-wall/) |
| Biceps Curl | Ayakta çift dambıl curl | [ACE – 4 Upper-body Movements for Beginners, Biceps Curl bölümü](https://www.acefitness.org/resources/everyone/blog/5241/4-upper-body-movements-for-beginners/?authorScope=31) |
| Triceps Pushdown | Üst makara ve kısa bar | [ACE – Triceps Pushdowns](https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pushdowns/) |
| Plank | Ön kol plank, izometrik tutuş | [NASM – Plank](https://www.nasm.org/resource-center/exercise-library/plank) |

Calf raise kaynağı denge için duvar desteği kullanır. Uygulamadaki şema aynı topuk yükseltme/alçaltma hareketini duvar çizmeden gösterir; makine veya tek bacak varyasyonlarıyla eşleştirilmez.

## İsim eşleştirme ve koç videosu

`EXERCISE_GUIDES` koçun egzersiz seçicisinin de kullandığı 19 öğelik katalogdur. `findExerciseGuide` yalnızca katalog adları ve açıkça tanımlanmış Türkçe/İngilizce eş adları eşleştirir. Büyük/küçük harf, Türkçe işaretler, fazla boşluk ve kısa çizgi farklılıkları normalize edilir. Adın bir bölümünü içeriyor olması yeterli değildir.

Örneğin **Seated Leg Curl**, **Dumbbell Bench Press**, **Front Squat** ve **Hammer Curl** farklı hareketlerdir; mevcut rehberlerden biri bunların yerine gösterilmez. Koç serbest isim yazabilir. Tanınmayan harekette yanlış şema gösterilmez; koçun eklediği geçerli HTTPS videosu kullanılabilir. Tanınan harekette de koç videosu rehberin içinde korunur.

## Oynatma ve erişilebilirlik

- Her rehber kapalı başlar. Bir rehber açılınca diğeri kapanır; bütün program eş zamanlı animasyon döngüsü çalıştırmaz.
- Oynat/duraklat gerçek `requestAnimationFrame` döngüsünü denetler. Hız 1× veya 0,5× seçilebilir.
- Konum çubuğu pozu doğrudan değiştirir ve oynatmayı duraklatır. Klavye ile de kullanılabilir.
- Rehber ekran dışında veya sekme gizliyken döngü durur.
- `prefers-reduced-motion: reduce` etkinse otomatik oynatma ve oynat düğmesi devre dışıdır; konum çubuğu ile sabit pozlar incelenebilir.
- SVG açıklaması hareketi, varyasyonu, görünüm yönünü ve o anki fazı belirtir. Kontrollerin erişilebilir adları vardır.

## Kontrol

Model testleri: `node --import tsx --test tests/exercise-guides.test.ts`

Testler 19 hareketin ve eş adlarının doğru eşleşmesini, bilinmeyen varyasyonların reddini, tüm hareket döngüsü boyunca sonlu ve tuval içinde kalan koordinatları, hareketli eklemleri, plank pozunun sabitliğini ve hareket azaltma/görünürlük kurallarını denetler. Canlı arayüzde Bench Press, Squat ve Seated Cable Row için açma, oynatma, duraklatma ve sürükleme ayrıca kontrol edilmelidir.
