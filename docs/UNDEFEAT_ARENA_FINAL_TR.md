# UNDEFEAT — Arena Evreni / Final Oyun Tasarımı

## Evrenin yemini
**Yenilmez olmak değil, yenilgiyi reddetmek.** Undefeat, bir sporcunun disiplinle kendini yeniden inşa ettiği siyah-obsidyen-altın bir mitolojidir. Her set, gerçek dünyada tamamlanan emek ve kayıtla var olur. Oyun karakteri sporcunun dijital yansımasıdır; savaş disiplini simgeler, daha riskli antrenmanı teşvik etmez.

## Üç başlangıç kökeni
- **Iron Disciple:** Gücünü tutarlılıktan alan demir öğrenci. Ağır zırh ve mat çelik.
- **Void Runner:** Sessiz, çevik ve karanlık enerjiye dokunan koşucu. Koyu mor-siyah.
- **Crowned Ascendant:** Zaferi ayrıcalık değil emek sonucu sayan yükselen şampiyon. Siyah ve metalik altın.

Kökenin oyun hasarı, gerçek set değeri veya XP üzerinde etkisi yoktur. Sporcu kökenini sonradan değiştirebilir; başka kökene özgü kozmetik otomatik çıkarılır.

## Beş boss ve koleksiyon hikâyeleri
- **Obsidian Guard:** Taş gibi iradenin nöbetçisi. Obsidian Guard Pauldrons, Stonebreaker, Obsidian Pulse, Stonebreaker unvanı.
- **Iron Reign:** Acıyı demire döven hükümdar. Iron Reign Plate, Crownsplitter, The Reforged.
- **Void Hunter:** Şüphe ve karanlığın iz sürücüsü. Void Hunter Suit, Voidstep Boots, Shadow of Undefeat.
- **Titan Discipline:** İstikrar sınavı. Titan Discipline Greaves, Titan Grip, Titanborn.
- **Undefined King:** Zirvedeki irade. Undefined King Crown, Undefined King Regalia, Gold Ascension, The Unbroken.

## Karakter oluşturma ve envanter
Sporcu köken, görünür ten tonu, saç ve vücut silüetini seçer. Slotlar: başlık, omuz, göğüs, eldiven, bacak, bot, silah, aura, unvan. Başlangıç ve antrenman sayısı kozmetikleri aşamalı açılır. Boss kozmetiklerinin kilidi yalnızca **yenilmiş bir raid'de doğrulanmış pozitif hasar katkısı** olan sporcuda açılır. Kazananın fiziksel hediyesi ayrı koç onay sürecidir; bu kozmetik envanter ödülü farklıdır.

## Görsel dil
Mat siyah ve obsidyen zemin, grafit çelik, şampanya altını çizgiler. Kökenlerde yardımcı koyu mor, soğuk mavi ve kızıl vurgu kullanılabilir. Karakter stüdyosundaki CSS silüeti ilk işlevsel önizlemedir; tam 3D iskelet ve animasyon henüz oluşturulmamıştır.

## Oynanış sınırları
- Set ve tekrar doğrulaması ile boss hasar hesaplaması mevcut raid backend'inde kalır.
- Eşyaların hiçbiri hasar/XP katsayısı içermez; pay-to-win yoktur.
- Hasarı artırmak için ek yüklenme veya riskli efor önerilmez.
- Kişisel envanter yalnızca oturum sahibine açıktır; kaydetme sunucu tarafında açılma koşullarını yeniden doğrular.
- Mevcut salon çekilişi/fiziksel ödül akışı değiştirilmez.
- Oyun tarafı için bu içerik son büyük planlanan kapsamdır; bundan sonrası hata düzeltme, test ve stabilizasyondur.

## Entegrasyon
UI: `app/dashboard/v2/character.tsx`, `character.module.css` ve `gamification.tsx`.
Supabase: `public.arena_items`, `public.arena_characters`, `public.arena_inventory()`, `public.arena_save_character(...)`.
Raid: `raid_private` korunur, mevcut sporcu setleri ve diğer program kayıtları değiştirilmez.

## Canlı doğrulama kontrolü
Üç kökeni ayrı ayrı kaydet; kozmetiği giy/çıkar; çıkış/girişte kaydı kontrol et; farklı köken eşyasını zorla gönderip reddi gör; kilitli boss eşyasını zorla gönderip reddi gör; raid hasarı ve XP değerlerinin ekipmanla değişmediğini kontrol et; 375 px ekranda yatay taşma olmadığını doğrula. Oturumlu canlı uçtan uca tarayıcı testi henüz yapılmış sayılmaz.
