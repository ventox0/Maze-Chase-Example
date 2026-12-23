# Son Işık · hikâye modu

Ana oyunun yanında duran, yaklaşık 3 saatlik tek sonlu hikâye modu. Yeni oyuncuda ilk girişte açılır, her an atlanabilir.
İlk yarı neşeli ama tedirgin, ikinci yarı karanlık ve duygusal, son umutlu.

## Dünya

**Parıltı**, ışıkların hiç sönmediği neon labirent şehir. Küçük yemler şehrin ışığıdır. Güç yemleri ise **Kıvılcım**'ın parçaları: her yenen güç yemi şehrin ışığını Kıvılcım'a taşır, o büyür, şehir kararır (Karartma). Hayaletler şehrin koruyucularıdır. Güç yemi yenince korktukları için değil, oyuncunun içindeki şeyden kaçarlar.

## Karakterler

| Karakter | Rolü |
| --- | --- |
| Yellow Boy | Oyuncu. Meraklı, saf. Neredeyse hiç konuşmaz, kısa düşünce baloncukları vardır. |
| Kıvılcım | Kötü karakter. Sevimli, şakacı bir güç yemi; rehber gibi davranır. Ses tonu sonuna kadar sıcak kalır. |
| Blue Boy | Sakin, gözlemci. Güç yemlerinden ilk şüphelenen. |
| Green Boy | Yardımsever, çekingen. Hayaletlerle ilk konuşan. |
| Red Boy | Aceleci, güce düşkün. Kıvılcım'ın taşıyıcısı olur. |
| Haze | Üzgün, sabırlı. Yellow Boy'a ulaşmaya çalışır. |
| Shade | En yaşlı hayalet. Hırsız gibi görünür, güç yemlerini şehri korumak için saklar. |
| Blaze, Glitch, Cinder, Moss, Rush, Dozer | Sert nöbetçi · kaçamak · sabırsız · bilge · telaşlı · koruyucu |

## Bölümler

Kutay'ın kararıyla (2026-12-23) altı bölümlük plan, prologdan sonra **15 bölüme** açıldı. Olay örgüsü aynı kaldı.

| # | Bölüm | Yeni | Olay |
| --- | --- | --- | --- |
| 0 | İlk Işık (prolog) | Hareket, güç yemi | Kıvılcım'la tanışma |
| 1 | Neon Sokaklar | Duvar atlayışı, fener | Blue Boy bulunur. Sonunda Blaze onu götürür; aslında Kıvılcım'dan korumaktadır |
| 2 | Mavi Defter | Gizlenme | Blue Boy'un notları: "Işıklar güç yemi yenince sönüyor." Haze ilk kez yol gösterir |
| 3 | Kavşaklar | Mıknatıs | Moss'un sorusu, duvarların ardından gelen yeşil ses |
| 4 | Yeşil Fısıltı | Kilit çekme | Green Boy kurtarılır. Hayaletlerle konuşmuştur, onları aramaya gider |
| 5 | Gölge Hırsızı | Kovalayan sensin | Shade güç yemlerini çalar, ama onun sokakları daha parlaktır |
| 6 | Sönen Işıklar | Boost, süreli fener, yayılan karanlık | Her güç yemi şehri kalıcı karartır |
| 7 | Kırmızı Hırs | Yarış | Red Boy bulunur, güç yemlerine doyamaz, Çekirdek'e koşar |
| 8 | Dozer'in Kapısı | Sıralı fener | Haze: "Dur. Anlamıyorsun." ve Yellow Boy'u yakalar |
| 9 | Öbür Taraf | Haze olarak oynanır | Eski Çarşı bu kez Haze'in gözünden. Gerçek ortaya çıkar, Blue Boy güvendedir |
| 10 | Taşıyıcı | Red Boy'dan kaçış | Haze, Yellow Boy'a ulaşır ve barışırlar |
| 11 | Karanlık Şehir | Güç yemi artık tuzak | Kıvılcım kendini gösterir. Boy'lar ve hayaletler birleşir |
| 12 | Bozulmuşlar | Arındırma | Bozulan hayaletler mıknatısla kurtarılır |
| 13 | Shade'in Kalkanı | Kalkan | "Ben senin yerine uzun süre karanlıkta kaldım. Şimdi sıra sende." |
| 14 | Çekirdek | Taşıyıcıyla dövüş | Red Boy, içindeki kıvılcımlar çekilerek kurtarılır |
| 15 | Son Işık | Hepsi | Kıvılcım'dan kaçış, son ışık, kapanış ve jenerik sonrası |

Kapanış: arınmış kıvılcımlar yeni güç yemleri olur. Hayaletler artık oyun olsun diye kaçar. Jenerik sonrası tek karanlık kıvılcım: "Ye beni..."

**Kovalamaca gerilimi:** ilk yarıda hayaletler içtenlikle kovalar. İkinci yarıda bozulmuş hayaletler, Red Boy ve karanlık kovalar.

## Prolog: İlk Işık

Kurallar: oyun bitti ekranı yok, can bitince son kontrol noktasından devam. Q/E yetenekleri kapalı. "Hikâyeyi atla" hep görünür. "Sahneyi geç" yalnız oynanan kısmı geçer; oyun sırasında söylenecek sözler sıradaki konuşmaya eklenir.
Hikâye; cüzdana, görevlere, rekora ve bölüm kayıtlarına dokunmaz. İlerleme `maze-chaser-story-v1` anahtarında tutulur.

| Sahne | Kimlik | Ne olur |
| --- | --- | --- |
| Karanlık | `dark` | Siyah ekranda giriş yazıları ve isim |
| Uyanış | `wake` | Yılan koridor, her yem kalıcı ışık bırakır, son yem lambayı yakıp yolu açar |
| İzleyen Göz + "Beni Ye!" | `room` | Blaze izler, sonra kovalar. Kıvılcım ortaya çıkar |
| Eski Çarşı | `market` | Tam labirent, Blaze + Haze, iki güç yemi. Haze bir kez durup bakar |
| Kapanış | `ending` | Şehir manzarası; uzakta bir ışık söner, kimse bahsetmez |

İpuçları (oyuncuya söylenmez): Kıvılcım ancak Blaze gelince ortaya çıkar. Onu yiyince ekran kenarı kararır. Haze'in bakışı. Sönen uzak ışık.

## Bölüm 1–15: nasıl kurulu

- Sahneler ve sıraları: `src/data/story-chapters.js` (66 sahne). Bütün konuşmalar, Türkçe ve İngilizce: `src/i18n/story-lines.js`.
- Her sahnenin bir amacı vardır: sokağı aydınlat, fener/sayfa/mühür/anı bul, kilit çek, kapılara kaç, dayan, dokun, takip et, arındır.
- Bölüm sonunda "devam et / menüye dön" seçimi çıkar. Açılan bölümler menüden seçilip baştan oynanır.
- Canlar bitince oyun bitmez: sahnenin son çeyreğinden devam edilir ve kovalayanlar biraz yavaşlar.

İpuçları (oyuncuya söylenmez): Kıvılcım, Blue Boy'un adını o söylemeden bilir (1). Blue ve Green güç yemi yemez (1, 4). Haze kapıya kadar yol gösterir (2). Shade'in sokağı en aydınlık yerdir (5). Kıvılcım "neredeyse tamamım" der (7).

## Kod

- `src/data/story-prologue.js` prolog, `src/data/story-chapters.js` Bölüm 1–15, `src/data/story-actors.js` hayalet olmayan rakipler
- `src/story/story-beats.js` sahnelerin ortak oyun parçaları, `src/story/story-maps.js` sabit tohumlu haritalar
- `src/story/StoryMode.js` yaşam döngüsü, fener, dost, yayılan karanlık, kontrol noktası, ilerleme
- `src/story/StoryDirector.js` senaryo adımları, `StoryLighting.js` ışık, `StoryArt.js` görseller, `StoryUI.js` konuşma kutusu ve bölüm seçimi
- `tests/story-check.mjs` prolog ve metinler, `tests/story-chapters-check.mjs` 15 bölümü sonuna kadar oynayan deneme oyuncusu

## Görseller (Codex)

Dosyalar yerine konunca kendiliğinden kullanılır; yoksa oyun kodla çizilmiş yer tutucuyu gösterir.

| Dosya | Boyut | İçerik |
| --- | --- | --- |
| `assets/story/kivilcim-portraits.png` | 1536×1024, saydam, 3×2 hücre | neşeli, heyecanlı, telaşlı / gururlu, şefkatli, düşünceli |
| `assets/story/kivilcim-pellet.png` | 384×384, saydam | Labirentteki Kıvılcım |
| `assets/story/parilti-dark.png` | 1920×1080 | Sol alttaki semt karanlık, sağ üstte tek ışık yanıyor |
| `assets/story/parilti-lit.png` | 1920×1080 | Aynı kadraj; sol alt parlak, sağ üstteki ışık sönük |

**İkinci parti (Bölüm 1–15).** Bunlar gelince koda bağlanacak; şimdilik renkli sprite'lar ve kodla çizilmiş yer tutucular kullanılıyor. Portreler saydam zeminli, 3×2 hücre, 1536×1024.

| Dosya | İçerik |
| --- | --- |
| `kivilcim-dark-portraits.png` | Karanlık Kıvılcım: gülümseyen, alaycı, öfkeli / aç, korkmuş, huzurlu |
| `blue-portraits.png`, `green-portraits.png`, `red-portraits.png`, `yellow-portraits.png` | Her Boy için: sakin, mutlu, endişeli / korkmuş, kararlı, üzgün |
| `red-carrier.png` (384×384) | Taşıyıcı Red Boy, içinden mor ışık sızıyor |
| `ghost-portraits.png` (4×2 hücre, 2048×1024) | Blaze, Haze, Glitch, Cinder / Rush, Moss, Dozer, Shade |
| `spark-giant.png` (768×768) | Finaldeki dev Kıvılcım |
| `shadow.png` (384×384) | Gölge yaratık |
| `beacons.png` (5 hücre, 1920×384) | Fener, defter sayfası, yeşil kilit, mühür, anı |
| `parilti-dawn.png` (1920×1080) | Diğer şehir görselleriyle aynı kadraj, bütün ışıklar yanıyor, şafak |
