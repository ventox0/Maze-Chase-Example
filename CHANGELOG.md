# Güncelleme notları

## Hazırlanan güncelleme

### Karakterler ve görünüm

- Hayalet modunda kaçan karakterin adı **Yellow Boy**, pembe hayaletin adı **Haze** oldu. Eski Pinky kayıtları Haze kimliğine taşınır.
- Multiplayer lobisinde Yellow, Blue, Green ve Red Boy renkleri seçilebilir; aynı renk bir odada yalnızca bir oyuncuya atanır. Oyun ve lobi önizlemesinde giysili karakterin görünen gövdesi de seçilen renge uyarlanır. Yüzü kapalı özel giysiler (Kabak, Siber Zırh, Koruyucu Tulum, Güreşçi ve İskelet) özgün görünümlerini korur.
- Başlık koleksiyonuna 15 ürün eklendi: Kırmızı Fes, Tavşan Kulakları, Pilot Başlığı, Sparta Miğferi, Kasket, Gaz Maskesi, Siber Vizör, Balıkçı Şapkası, Çiçek Tacı, Uşanka, Korsan Bandanası, Polis Şapkası, İtfaiyeci Kaskı, Kışlık Bere ve Şnorkel Maskesi. Toplam 35 başlık ve 79 dükkân ürünü bulunuyor.

### Hayalet modu

- Tek oyunculuda yapay zekâ Yellow Boy’a karşı, multiplayer’da ise bir oyuncuya veya yapay zekâya karşı hayalet avı oynanabilir. Maç öncesi sekiz hayaletten seçim yapılır; sahada en fazla üç hayalet bulunur.
- WASD veya ok tuşlarıyla hareket, 1/2/3 ile maçtaki hayaletler arasında geçiş ve Q ile seçili hayaletin yeteneği kullanılır. Geçişin bekleme süresi 3 saniyedir; LAN’da 0 ile kontrol yapay zekâya bırakılabilir.
- Sekiz hayaletin kendine özgü yeteneği ve bekleme süresi vardır; güç yemi hayaletlerin yeteneklerini geçici olarak durdurur. Yetenekler için özel görsel efektler, mobil kontroller ve azaltılmış hareket desteği bulunur.
- Yellow Boy’un üç canını bitiren hayaletler kazanır; bütün yemler toplanırsa Yellow Boy kazanır. Tamamlanan maçta kalan küçük yemler 10, güç yemleri 50 puan olarak hayalet oyuncularına yazılır. Tek oyunculuda kalan yem ödülü bakiyeye eklenir; multiplayer’da oyuncunun final skorunun %50’si bakiyeye aktarılır. Her ödül yalnızca bir kez işlenir.
- Multiplayer lobisinde seçilen hayalet diğer oyunculara kapatılır; seçim yapılmazsa boş karakter otomatik atanır. Kontrol edilmeyen hayaletler ve bağlantısı kesilen Yellow Boy yapay zekâyla devam eder.

## alpha.0.1.1 · Gardırop güncellemesi — 12 Ekim 2026

### Eklenenler

- **Özelleştirme** ekranı puan dükkânının yanına eklendi. Yalnızca sahip olunan parçaları gösterir; Giysiler, Başlıklar ve Tam Giysi filtreleri bulunur.
- Seçimler karakter önizlemesinde denenir. **Uygula** görünümü kaydeder; uygulamadan kapatmak mevcut görünümü korur. Parçaları ayrı ayrı veya tümünü çıkarma desteklenir.
- **24 yeni tam giysi**: Firavun, Samuray, İskoç, Sultan, Güreşçi, Roma, Palyaço, Koruyucu Tulum, Gladyatör, Mafya, Ninja, Steampunk, Polis, Doktor, İnşaatçı, Mahkum, İskelet, Noel Baba, Korsan Kaptan, Sari, Matador, Orman Elfi, Cyberpunk ve Budist Keşiş.
- Koleksiyon **28 tam giysi, 16 diğer giysi ve 20 başlık** ile toplam **64 ürüne** ulaştı. Tam Giysi dükkânda ayrı bir kategoriye taşındı.
- Yeni gardırop ve oyun içi güncelleme notları Türkçe/İngilizce desteklidir.

### Değişenler

- Dükkân satın alma ve ürün önizlemesine, Özelleştirme ise görünüm seçip kaydetmeye ayrıldı. Satın alınan ürün artık otomatik takılmıyor.
- Yeni tam giysiler ana karakterin yuvarlak, kolsuz ve bacaksız biçimine uyarlandı. Uyumlu giysi/başlık birlikte veya ayrı kullanılabilir; tam giysi ayrı başlıkla birleştirilemez.
- Tüm tam giysilerin fiyatları **3 ile çarpıldı**; mevcut aralık **16.500–66.000 puan**. Diğer giysi ve başlık fiyatları aynı.
- **Steampunk Giysisi** adı korundu, **Mahkum Giysisi** yazımı normal “u” ile düzenlendi.
- Multiplayer gardırop bağlantısı doğrudan Özelleştirmeyi açar; kaydedilen görünüm “Seçtiğim görünümü kullan” ile odaya aktarılır.
- Mobil ekranda dükkân/Özelleştirme düğmeleri ve gardırop düzeni iyileştirildi.

### Kayıt ve uyumluluk

- Satın alma sırasında ödenen fiyat kaydedilir. Fiyat artışı önceki satın alımları yeniden ücretlendirmez; sahip olunan ürünler ve bakiye korunur.
- Görünüm kaydedilemezse mevcut seçim ve bakiye korunur. Gardırop açıkken tek oyunculu oyun ve süreler durur; dükkân ile gardırop arasında geçiş bu durumu korur.
- Mevcut hesap, cüzdan, görev ve bölüm kayıtları kullanılmaya devam eder. Görev ödülü kostümleri için altyapı hazırdır; bu sürümdeki yeni giysiler puanla satılır.

## Önceki güncellemelerden bu sürüme taşınan özellikler

Bu bölüm ürünün mevcut kapsamını özetler; aşağıdakiler alpha.0.1.1 ile yeni eklenmiş özellikler değildir.

- **Tek oyunculu:** 1.000 prosedürel bölüm, bölüm seçimi, manuel kayıt ve her 5 bölümde otomatik kayıt; sekiz hayalet türü, tek oyunculuda en fazla dört hayalet.
- **Yetenekler:** Q/E için duvar atlayışı, mıknatıs, hız artışı ve hasar görmezlik seçimi; güç yemi ve hayalet yeme aksiyon sahneleri.
- **Bölüm sonu:** hayaletler kalkar, merkezde can yemi belirir; +1 can veya canlar doluysa +500 puan.
- **Challenge ve görevler:** rastgele labirentler ve 10 farklı kural; ayrı görev ekranında 100 kalıcı görev ve puan ödülleri.
- **Multiplayer:** 2–4 oyunculu iş birliği ve puan yarışı, 41×35 büyük haritalar, altı hayalet, oda kodu/şifre, izleyici ve yeniden bağlanma desteği. Aynı sunucu adresinden farklı ağlardan oynanabilir.
- **Multiplayer ödülleri:** iş birliğinde bölüm sonu takım toplamının %50’si her oyuncuya; yarışta kişisel toplamın %50’si. Aynı ödül ikinci kez ödenmez.
- **Oyun hissi:** hareket ve aksiyon animasyonları, ses/efekt ayarları, yerel hareket tahmini, bağlantı kalitesi göstergesi, yakın kamera ve elenen oyuncular için izleme.
- **Profil:** kullanıcı adı/şifre hesapları, toplam puan ve harcanabilir bakiye, kalıcı alışverişler; Türkçe/İngilizce arayüz ve **Natifex Interactive** markası.
