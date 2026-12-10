# KPSS 2028 – Kişisel Çalışma ve Soru Bankası Uygulaması

Benim için sade, modern, hızlı, mobil uyumlu ve kişisel kullanıma yönelik bir KPSS hazırlık web uygulaması geliştir.

Uygulamanın adı **KPSS 2028** olsun. Uygulamayı ileride kpss.atakanbektas.com adresinde yayınlayacağım.

Uygulamanın temel amacı eğitim videolarındaki ilerlememi takip etmek, kendi soru bankamı oluşturmak, test çözmek, yanlış yaptığım soruları tekrar etmek ve KPSS hazırlık sürecimi istatistiksel olarak yönetmektir.

## 1. Teknoloji

- Backend: ASP.NET Core .NET 10 Web API
- Frontend: React, TypeScript, Vite
- UI: Material UI
- Veritabanı: PostgreSQL
- ORM: Entity Framework Core
- Excel işlemleri: ClosedXML veya uygun bir kütüphane
- Docker ve Docker Compose
- Kalıcı görsel depolama
- Türkçe arayüz
- Europe/Istanbul saat dilimi

Bu tek kullanıcılı kişisel bir uygulamadır. Mikroservis, RabbitMQ, Redis, Kubernetes gibi gereksiz mimari karmaşıklıklar oluşturma. Basit ve sürdürülebilir bir monolitik mimari kullan.

## 2. Giriş sistemi

Uygulamaya giriş yapılmadan hiçbir kişisel veriye erişilemesin.

Başlangıç kullanıcı bilgileri:

- Kullanıcı adı: atakan
- Şifre: 1234

Kayıt olma ekranı bulunmasın. Tek bir kullanıcı yeterlidir.

Şifreyi veritabanında hash'lenmiş olarak sakla. Güvenli oturum yönetimi, giriş denemesi sınırlaması ve şifre değiştirme özelliği ekle. Başlangıç şifresinin yalnızca geliştirme ortamında kullanılmasına izin ver, canlı ortamda güvenli şifre belirlenmesini zorunlu tut.

## 3. Excel dosyasının uygulamaya aktarılması

Projeye eklediğim KPSS_2028_GK_Takip_V5.xlsx dosyasını detaylı olarak incele.

Bu dosyada mevcut KPSS çalışma planım, eğitim videolarım, hocalarım, konularım, video sürelerim, izleme durumlarım, izleme tarihlerim ve bağlantılarım bulunuyor.

Bu verilerin tamamını veritabanına aktar.

Dosyadaki sekmeler:

- Özet
- Tarih
- Tarih videolar
- Yetgin videolar
- Karakuza videolar
- Coğrafya
- Coğrafya videolar
- Meral videolar
- Vatandaşlık
- Vatandaşlık videolar
- Güncel bilgiler
- Kaynaklar

Boş Sheet1 sekmesini dikkate alma.

Excel'deki formülleri uygulamanın hesaplama mantığına dönüştür. Sadece Excel'in son hesaplanan değerlerini sabit olarak kaydetme.

Videoların gerçek hyperlink adreslerini ve varsa HYPERLINK formüllerini de oku. Bağlantıların doğrudan video bağlantısı mı, YouTube arama bağlantısı mı olduğunu koru.

Mevcut izleme durumlarını, tarihleri ve notları kesinlikle kaybetme.

Excel aktarımı tekrar çalıştırılırsa mükerrer kayıt oluşturma.

Aktarım sonunda derslere, hocalara, konulara ve videolara göre doğrulama raporu oluştur.

Mevcut Excel kontrol değerleri:

- Tarih: 246 video, 261,53 saat
- Coğrafya: 108 video, 81,21 saat
- Vatandaşlık: 48 video, 45,75 saat
- Toplam: 402 video, 388,49 saat
- İzlenen toplam: 222,62 dakika
- Genel ilerleme: yaklaşık %0,96
- Günlük genel kültür çalışma hedefi: 120 dakika
- Günlük genel yetenek soru hedefi: 40 soru

Aktarımdaki sonuçları bu değerlerle karşılaştır.

## 4. Ana menü

Sol tarafta sade bir navigasyon menüsü bulunmalı:

- Ana Sayfa
- Derslerim
- Eğitim Videoları
- Testler
- Soru Bankası
- Soru Ekle
- Tekrar Merkezi
- İstatistikler
- Ayarlar

Mobil cihazlarda menü açılır kapanır şekilde çalışmalı.

## 5. Ders ve konu hiyerarşisi

Dersler, konular ve alt konular şeklinde hiyerarşik bir yapı oluştur.

Soru eklerken ders, konu ve varsa alt konu seçilebilmeli.

Başlangıçta Excel dosyamdaki konu sınıflandırmasını kullan.

### Tarih

- Giriş
- İslamiyet öncesi Türk tarihi
- Türk İslam devletleri
- Türkiye tarihi
- Osmanlı kültür ve uygarlık
- Osmanlı kuruluş
- Osmanlı yükselme
- Osmanlı duraklama
- Osmanlı gerileme
- Osmanlı dağılma
-

  20. yüzyıl Osmanlı
- Milli Mücadele hazırlık
- TBMM ve Kurtuluş Savaşı
- Genel tekrar kampı
- Lozan ve savaş değerlendirme
- Cumhuriyet ve siyasi gelişmeler
- Atatürk ilkeleri ve inkılapları
- Atatürk dönemi dış politika
- Çağdaş Türk ve dünya tarihi
- Deneme çözümü

### Coğrafya

- Giriş
- Jeolojik zamanlar ve iç kuvvetler
- Dış kuvvetler
- Yer şekilleri
- İklim
- Sular
- Toprak ve bitki örtüsü
- Afet ve çevre
- Nüfus
- Göç ve yerleşme
- Tarım
- Hayvancılık
- Madenler ve enerji
- Sanayi
- Ulaşım, ticaret, turizm
- Bölgeler
- Coğrafi konum
- Genel tekrar ve yol haritası

### Vatandaşlık

- Giriş
- Temel hukuk kavramları
- Anayasa tarihi
- 1982 Anayasası genel hükümler
- Temel hak ve hürriyetler
- Yasama
- Yürütme
- Yargı
- İdare hukuku
- İnsan hakları

### Güncel bilgiler

- Türkiye gündemi
- Uluslararası kuruluşlar
- Bilim ve teknoloji
- Kültür ve sanat
- Spor
- Dünya gündemi

### Türkçe (isteğe bağlı)

- Sözcükte anlam
- Cümlede anlam
- Paragraf
- Sözel mantık
- Ses bilgisi
- Sözcükte yapı
- Sözcük türleri
- Cümlenin ögeleri
- Cümle türleri
- Yazım kuralları
- Noktalama işaretleri
- Anlatım bozuklukları

Türkçe başlangıçta pasif ders olarak tanımlansın. Ayarlardan aktif edebileyim.

Excel'deki alt başlıkları da koru. Sonradan yeni ders, konu ve alt konu ekleyebileyim, düzenleyebileyim veya pasife alabilelim.

## 6. Eğitim videosu takip sistemi

Excel'deki altı eğitim serisini eksiksiz olarak aktar.

| Ders        | Hoca                  | Video sayısı |
| ----------- | --------------------- | -----------: |
| Tarih       | Mehmet Celal Özyıldız |          157 |
| Tarih       | Ramazan Yetgin        |           60 |
| Tarih       | Ahmet Uğur Karakuza   |           29 |
| Coğrafya    | Coğrafyanın Kodları   |           74 |
| Coğrafya    | Bayram Meral          |           34 |
| Vatandaşlık | Erdal Kesekler        |           48 |

Her video için şu bilgiler bulunsun:

- Ders
- Hoca
- Konu
- Video sıra numarası
- Video başlığı veya Excel'deki konu grubu
- Video süresi
- Video bağlantısı
- İzleme durumu
- İzlenen süre
- İzleme tarihi
- Kişisel not

Video durumları:

- Bekliyor
- İzleniyor
- İzlendi
- Tekrar izlenecek

Videoya tıklayarak YouTube bağlantısını açabileyim.

İstersem tek tuşla izlendi olarak işaretleyebileyim. Yarım bıraktığım videolarda izlediğim dakika miktarını girebileyim.

### İlerleme hesaplaması

Bu kısım çok önemlidir.

Hiçbir hoca ana seri olarak kabul edilmeyecek. Tüm hocaların eğitimleri eşit kapsamda çalışma planına dahildir.

İlerlemeler video sayısına göre değil, izlenen süreye göre hesaplanacak.

Formül:

İlerleme = Toplam izlenen dakika / Toplam video dakikası × 100

Örneğin yalnızca Mehmet Celal Özyıldız'ın tüm videolarını bitirdiğimde tarih dersi %100 olmamalıdır. Diğer iki tarih hocasının videoları da hesaba katılmalıdır.

Bu hesaplama genel ilerleme, ders ilerlemesi, konu ilerlemesi ve hoca ilerlemesi için ayrı ayrı çalışmalıdır.

Güncel bilgiler gibi video içermeyen dersler video ilerleme yüzdesini etkilememelidir.

Günlük çalışma hedefime göre tahmini bitiş tarihimi dinamik olarak hesapla.

## 7. Soru bankası

Kendi KPSS soru bankamı oluşturabileceğim bir alan geliştir.

Soru bankasını klasör mantığında görüntüleyebilmeliyim.

Örnek:

Tarih
→ İslamiyet öncesi Türk tarihi
→ Göktürkler
→ Uygurlar
→ Kültür ve medeniyet

Her klasörün yanında toplam soru, bildiğim soru ve bilemediğim soru sayısı gösterilsin.

Soru bankasında arama, filtreleme, düzenleme, silme ve toplu işlem özellikleri bulunsun.

Soruların isteğe bağlı olarak zorluk seviyesini, kaynağını ve etiketlerini belirleyebileyim.

Bir soruyu başka konuya taşıyabileyim.

## 8. Tekli soru ekleme

Soru ekleme ekranı olabildiğince hızlı ve pratik olsun.

Alanlar:

- Ders
- Konu
- Alt konu (isteğe bağlı)
- Soru metni
- Doğru cevap
- Yanlış cevap 1
- Yanlış cevap 2
- Yanlış cevap 3
- Yanlış cevap 4
- Cevap açıklaması (isteğe bağlı)
- Soru görseli (isteğe bağlı)
- Açıklama görseli (isteğe bağlı)
- Kaynak (isteğe bağlı)
- Zorluk seviyesi (isteğe bağlı)

Doğru cevabı ve dört yanlış cevabı ayrı ayrı gireceğim. A, B, C, D, E sıralamasını uygulama otomatik oluşturmalı.

Her testte cevap seçenekleri varsayılan olarak karıştırılmalı. Sıralamaya bağlı sorular için şıkları karıştırma özelliği soru bazında kapatılabilmeli.

Roma rakamlı ve öncüllü soru formatlarını destekle:

I. Birinci ifade

II. İkinci ifade

III. Üçüncü ifade

Yukarıdakilerden hangileri doğrudur?

Soru metninde satır sonları ve temel metin biçimlendirmeleri korunmalı.

Kaydet ve Yeni Soru Ekle butonu bulunmalı. Bu butona bastığımda ders ve konu seçimim korunmalı, diğer alanlar temizlenmeli.

Böylece art arda onlarca soru girebilmeliyim.

## 9. Görselli soru sistemi

Özellikle coğrafya dersinde Türkiye haritaları, grafikler, tablolar ve şekiller içeren sorular yükleyebilmeliyim.

Soruya görsel eklemek için üç yöntem sun:

- Bilgisayardan veya telefondan dosya seçmek
- Görseli sürükleyip bırakmak
- Ctrl+V ile panodan doğrudan yapıştırmak

PNG, JPEG ve WebP formatlarını destekle.

Bir soruya birden fazla görsel eklenebilmesi mümkün olsun.

Görseller test ekranında okunabilir boyutta gösterilsin. Tıkladığımda tam ekran açabilmeli ve yakınlaştırabilmeliyim.

İki farklı soru giriş biçimi destekle:

1. Yazılı soru ve destekleyici harita/görsel.
2. Soru kökünün ve seçeneklerin tamamen görsel içerisinde yer aldığı soru.

İkinci yöntemde A, B, C, D, E seçeneklerinden doğru olanı belirlemem yeterli olsun. Bu sorularda şık sıralaması karıştırılmasın.

Görseldeki bir haritanın üzerine tıklayarak işaretleme yapılması ilk sürümde gerekli değildir.

Yüklenen dosyaları Docker volume üzerinde kalıcı olarak sakla. Dosya türü ve boyut kontrolü yap. Görseller yalnızca oturum açmış kullanıcı tarafından erişilebilir olsun.

## 10. Excel ile toplu soru yükleme

Çok sayıda soruyu tek seferde uygulamaya aktarabilmek istiyorum.

İndirilebilir bir Excel soru yükleme şablonu oluştur.

Şablon sütunları:

- Ders
- Konu
- AltKonu
- Soru
- DogruCevap
- YanlisCevap1
- YanlisCevap2
- YanlisCevap3
- YanlisCevap4
- Aciklama
- Kaynak
- Zorluk
- GorselDosya
- SiklariKaristir
- SoruTipi
- DogruSik

İki örnek soru içeren bir şablon hazırla.

SoruTipi alanı Metin veya Gorsel olabilsin. Metin sorularında doğru cevap ve dört yanlış cevap zorunlu olsun. Görsel sorularında görsel dosyası ve A-E arasında DogruSik zorunlu olsun.

Excel yüklediğimde doğrudan veritabanına kayıt yapma.

Önce bir ön izleme ekranı göster.

- Toplam soru sayısı
- Geçerli soru sayısı
- Hatalı soru sayısı
- Tekrar eden soru sayısı
- Tanınmayan ders veya konu bilgileri

Hatalı satırları satır numarasıyla göster.

Onay verdiğimde geçerli sorular veritabanına aktarılsın.

Ayrıca Excel ve görselleri aynı ZIP dosyası içinde yükleyerek toplu görselli soru aktarımı yapabileyim. GorselDosya sütunundaki dosya adlarına göre eşleştirme yapılsın.

Aynı soru tekrar yüklenirse uyarı ver.

Soru bankamı istediğim zaman Excel olarak dışarı aktarabileyim. Görselleri de içeren ZIP yedeği alabilmeliyim.

## 11. Soru durumları

Her sorunun aşağıdaki dört durumdan biri olsun:

### Yeni

Henüz cevaplamadığım sorular.

### Bildim

Son cevaplamamda doğru yaptığım sorular.

### Bilemedim

Son cevaplamamda yanlış yaptığım veya boş bıraktığım sorular.

### Saçma soru

Gereksiz, hatalı, kalitesiz veya sınavla ilgisiz olduğunu düşündüğüm sorular.

Saçma olarak işaretlediğim soru normal testlerde ve tekrar ekranlarında bir daha kesinlikle karşıma çıkmasın.

Sadece Soru Bankası içerisindeki Saçma Sorular filtresinden ulaşabileyim.

Durumunu manuel olarak değiştirdiğimde yeniden aktif hale gelsin.

Saçma işaretleme sırasında istersem nedenini not olarak girebileyim.

Bu dört durum renklerle gösterilsin:

- Yeni: Gri veya mavi
- Bildim: Yeşil
- Bilemedim: Kırmızı
- Saçma soru: Turuncu

Sorunun güncel durumuyla geçmiş cevaplama kayıtlarını birbirinden ayrı sakla. Eski cevap geçmişini silme.

## 12. Test oluşturma ve çözme

Testler ekranından aşağıdaki seçeneklerle test oluşturabileyim:

- *Ders* seçimi
- Bir veya birden fazla konu seçimi
- Soru sayısı
- Tüm sorular
- Sadece yeni sorular
- Sadece bildiğim sorular
- Sadece bilemediğim sorular
- Yeni ve bilemediğim sorular
- Karışık sorular

Saçma soruları hiçbir normal test seçimine dahil etme.

Hazır soru sayısı seçenekleri: 10, 20, 30, 50, 100 ve özel sayı.

İki farklı test modu oluştur:

### Öğrenme modu

Cevabı seçtiğimde anında doğru veya yanlış olduğunu göster.

Doğru cevabı ve varsa açıklamasını göster.

Sonraki soruya geçebilmeliyim.

### Sınav modu

Test tamamlanana kadar doğru cevapları gösterme.

Süre tut.

Test sonunda sonuçları ve yanlış cevapları göster.

KPSS formatına uygun olarak net hesabı yap:

Net = Doğru sayısı - Yanlış sayısı / 4

Test ekranında şu özellikler bulunsun:

- Önceki ve sonraki soru
- Soruyu boş bırakma
- Saçma soru olarak işaretleme
- Soruyu favorilere ekleme
- Soruyu düzenleme
- Soru numarası ve ilerleme
- Testi yarıda bırakıp daha sonra devam etme

Bilgisayarda 1-5 veya A-E tuşları ile şık seçebileyim. Öğrenme modunda Enter ile sonraki soruya geçebileyim.

Test sonuçları veritabanına kaydedilsin.

## 13. Tekrar merkezi

Uygulamanın en önemli özelliklerinden biri yanlış yaptığım soruların sürekli karşıma çıkmasıdır.

Ana sayfada Bilemediğim Sorular başlıklı aktif bir soru alanı oluştur.

Burada yanlış yaptığım sorulardan bir tanesi otomatik gösterilsin.

Soruyu cevapladıktan sonra doğru cevabı ve açıklamasını göreyim. Sonraki butonuna bastığımda başka bir yanlış soru gelsin.

Soru tekrar doğru cevaplanırsa Bildim durumuna geçsin.

Tekrar yanlış cevaplanırsa Bilemedim durumunda kalmaya devam etsin.

Aynı oturumda bir sorunun arka arkaya gösterilmesini engelle.

Sürekli yanlış yaptığım sorulara öncelik ver.

Her soru için aşağıdaki bilgileri tut:

- Toplam cevaplama sayısı
- Doğru cevaplama sayısı
- Yanlış cevaplama sayısı
- Üst üste doğru cevaplama sayısı
- İlk cevaplama tarihi
- Son cevaplama tarihi
- Son cevap durumu
- Sonraki tekrar tarihi

İsteğe bağlı bir aralıklı tekrar sistemi oluştur.

Varsayılan tekrar aralıkları:

- Yanlış cevap: 10 dakika
- İlk doğru cevap: 1 gün
- İkinci ardışık doğru cevap: 3 gün
- Üçüncü ardışık doğru cevap: 7 gün
- Sonraki doğru cevaplar: 15, 30, 90, 180 gün

Yanlış cevapta tekrar aralığı sıfırlansın.

Ana sayfadaki yanlış soru akışı ile zamanı gelmiş aralıklı tekrar sorularını ayrı alanlar olarak göster.

Tekrar aralıkları ayarlardan değiştirilebilsin veya tamamen kapatılabilsin.

## 14. Ana sayfa

Uygulamaya girdiğimde çalışma durumumu tek ekrandan görmek istiyorum.

Üst bölümde:

- KPSS 2028 hedefi
- Genel eğitim ilerlemesi
- Toplam izlenen saat
- Kalan eğitim saati
- Tahmini eğitim bitiş tarihi
- Bugünkü çalışma süresi

Ders bazında ilerleme kartları:

- Tarih
- Coğrafya
- Vatandaşlık
- Güncel bilgiler
- Türkçe (aktif edilmişse)

Her ders için:

- Eğitim ilerleme yüzdesi
- İzlenen süre
- Kalan süre
- Toplam soru sayısı
- Bildiğim soru sayısı
- Bilemediğim soru sayısı
- Başarı oranı

Soru bankası özetinde:

- Toplam soru
- Yeni sorular
- Bildiğim sorular
- Bilemediğim sorular
- Saçma sorular
- Bugün çözülen soru

Ana sayfanın en görünür bölümlerinden birinde yanlış soru tekrar akışı yer alsın.

Ayrıca hızlı işlem butonları oluştur:

- Soru ekle
- Karışık test çöz
- Yanlışları tekrar et
- Kaldığım videoya devam et
- Excel'den soru yükle

## 15. İstatistikler

Detaylı ama anlaşılır istatistik ekranı oluştur.

Gösterilecek istatistikler:

- Günlük, haftalık, aylık çözülen soru sayısı
- Doğru ve yanlış cevap sayıları
- Başarı oranının zaman içerisindeki değişimi
- Ders bazında başarı oranı
- Konu bazında başarı oranı
- En çok yanlış yaptığım 10 konu
- En çok yanlış yaptığım 20 soru
- Günlük izlenen video süresi
- Haftalık eğitim ilerlemesi
- Hoca bazında eğitim ilerlemesi
- Toplam çözülen test sayısı
- Test geçmişi
- Günlük hedef gerçekleştirme oranı

Konu bazında başarı oranlarını renkli bir ısı haritasıyla göster.

Hiç soru çözmediğim konular %0 başarı şeklinde değil, henüz ölçülmedi olarak gösterilsin.

Saçma soruları aktif soru bankası başarı oranından hariç tut.

Geçmiş cevapların başarı oranı ile mevcut Bildim/Bilemedim dağılımını birbirinden ayır.

## 16. Hedef sistemi

Derslere göre toplam soru çözme hedefleri belirleyebileyim.

Başlangıçta hedefleri düzenlenebilir şekilde oluştur:

- Tarih: 15.000 soru
- Coğrafya: 10.000 soru
- Vatandaşlık: 5.000 soru
- Güncel bilgiler: 2.000 soru
- Türkçe: Ayarlardan belirlenebilir

Hem benzersiz soru sayısını hem tekrarlar dahil toplam çözülen soru sayısını ayrı ayrı göster.

Günlük video izleme hedefi başlangıçta 120 dakika olsun.

Günlük soru hedefi ders bazında veya toplam olarak ayarlanabilsin.

Günlük, haftalık ve aylık çalışma hedefleri belirleyebileyim.

## 17. Not ve ders materyalleri

Her konuya kişisel ders notu ekleyebileceğim basit bir alan oluştur.

Ayrıca daha önce hazırladığım konu anlatımı PDF'lerini yükleyebileyim.

Örneğin:

Tarih → İslamiyet öncesi Türk tarihi

Bu konu altında:

- Eğitim videoları
- Soru bankası
- Konu testleri
- Kişisel notlar
- PDF ders notları
- İlerleme istatistikleri

aynı sayfadan erişilebilir olsun.

Böylelikle eğitim videolarını izledikten sonra ilgili PDF'i okuyup aynı konunun testini çözebileyim.

## 18. Veritabanı tasarımı

En azından aşağıdaki varlıkları oluştur:

- User
- Subject
- Topic
- Teacher
- Video
- VideoWatchLog
- Question
- QuestionOption
- QuestionImage
- QuestionAttempt
- TestSession
- TestSessionQuestion
- StudyGoal
- StudyNote
- StudyMaterial
- ReviewSchedule
- AppSetting

Topic yapısı ParentTopicId ile alt konuları desteklesin.

Soru seçeneklerinde doğru cevap işaretlemesi metin karşılaştırmasına değil, seçenek kimliğine dayalı olsun.

Cevaplama geçmişini soru durumundan ayrı sakla.

Yarım kalan testler ve test sırasındaki seçenek dizilimleri kalıcı olarak kaydedilsin.

İlişkileri, index'leri, veri bütünlüğü kurallarını ve silme davranışlarını doğru tasarla.

## 19. Tasarım beklentileri

Sade, ferah ve profesyonel bir arayüz istiyorum.

- Beyaz ve açık gri ağırlıklı tasarım
- Koyu mavi veya lacivert ana renk
- Yeşil başarı göstergeleri
- Kırmızı yanlış cevap göstergeleri
- Açık ve koyu tema desteği
- Okunaklı tipografi
- Gereksiz animasyonlardan kaçın
- Masaüstü, tablet ve telefon uyumluluğu
- Büyük ve rahat tıklanabilir cevap seçenekleri
- Sade tablolar
- Minimal grafikler
- Türkçe tarih ve sayı formatları

Özellikle mobilde soru çözerken gereksiz alanlar bulunmasın.

Uygulama PWA olarak kurulabilir olsun. Telefonun ana ekranına ekleyebileyim ve uygulama görünümünde kullanabileyim. İlk sürümde çevrimdışı çalışma zorunlu değildir.

## 20. Yayınlama ve yedekleme

Uygulama Docker Compose ile tek komutla ayağa kalkabilmeli.

- Frontend
- Backend
- PostgreSQL
- Kalıcı veri ve görsel volume'leri

Gizli bilgileri environment variable üzerinden yönet.

.env.example oluştur.

Veritabanı migration'ları oluştur.

kpss.atakanbektas.com alt domaininde HTTPS ile yayınlanmaya uygun reverse proxy yapılandırma örneği hazırla.

Yedekleme ve geri yükleme mekanizması oluştur.

Sorularımı, cevap geçmişimi, izleme ilerlememi ve görsellerimi kaybetmek istemiyorum.

README dosyasında yerel çalıştırma, Docker, Excel aktarımı, sunucuya kurulum, domain yapılandırması ve yedekleme adımlarını Türkçe açıkla.

## 21. Geliştirme ve teslimat kuralları

Sadece bir proje planı veya statik ekran tasarımı oluşturup bırakma. Gerçekten çalışan bir uygulama geliştir.

Önce Excel dosyasını incele, ardından veritabanı ve uygulama yapısını oluştur.

Mevcut Excel verilerinin tamamını aktar.

Tüm ekranları gerçek API ve veritabanına bağla.

Sahte istatistikler veya çalışmayan butonlar kullanma.

Soru ekleme, Excel aktarımı, görsel yükleme, test çözme, soru durumları ve tekrar sistemi için otomatik testler yaz.

Özellikle aşağıdaki senaryoları doğrula:

- Excel'deki 402 videonun doğru aktarılması
- Süre bazlı ilerleme hesaplamalarının doğruluğu
- Cevap seçenekleri karıştırıldığında doğru cevabın korunması
- Yanlış cevaplanan sorunun tekrar merkezine düşmesi
- Doğru cevaplanan sorunun Bildim durumuna geçmesi
- Saçma soruların tüm normal testlerden hariç tutulması
- Görselli soruların mobilde doğru görüntülenmesi
- Tekrarlanan Excel yüklemelerinde mükerrer kayıt oluşmaması
- Yarım bırakılan teste devam edilebilmesi
- Verilerin uygulama yeniden başlatıldığında korunması
- Giriş yapılmadan API ve görsellere erişilememesi

Uygulamayı gereksiz yere karmaşıklaştırma. Önceliğimiz hızlı soru eklemek, rahat test çözmek, eğitimleri takip etmek ve yanlışları kalıcı olarak öğrenmektir.

Geliştirmeyi tamamladığında projeyi çalıştır, testleri çalıştır, hataları gider ve kullanım talimatlarını hazırla.
