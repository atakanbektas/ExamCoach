# Excel incelemesi ve veri eşlemesi

Kaynak: `data/KPSS_2028_GK_Takip_V5.xlsx`. Kaynak dosya değiştirilmeden korunur.

| Seri | Video | Dakika |
| --- | ---: | ---: |
| Mehmet Celal Özyıldız | 157 | 6103,216667 |
| Ramazan Yetgin | 60 | 7601,583333 |
| Ahmet Uğur Karakuza | 29 | 1986,816667 |
| Coğrafyanın Kodları | 74 | 3331,883333 |
| Bayram Meral | 34 | 1541 |
| Erdal Kesekler | 48 | 2745,116667 |
| **Toplam** | **402** | **23309,616667** |

- Tarih: 246 video, 261,526944 saat → 261,53 saat.
- Coğrafya: 108 video, 81,214722 saat → 81,21 saat.
- Vatandaşlık: 48 video, 45,751944 saat → 45,75 saat.
- Toplam: 388,493611 saat → 388,49 saat.
- Başlangıç izlenen süre: 222,616667 dakika → 222,62 dakika.
- Genel ilerleme: %0,955042 → yaklaşık %0,96.
- 34 Meral bağlantısı YouTube aramasıdır; diğer 368 bağlantı video adresidir. Meral süreleri kaynakta yaklaşık olarak işaretlidir.

## Eşleme

Video satırları A sütununda sayısal sıra numarası olan satırlardır; özet ve toplam satırları video sayılmaz. Üç eski seride süre I, bağlantı F sütunundadır. Yetgin, Karakuza ve Meral'de süre I→F referansından, bağlantı G'den okunur. Ortak konu J→B veya J→H referanslarından çözülür. C durum, D tarih, E kişisel nottur. K izlenen süre formülü `İzlendi` durumunda tam süreyi verir; sayısal kısmi kayıtlar da desteklenir.

`HYPERLINK("url", "etiket")` formülü ve gerçek hücre hyperlink hedefi ayrı ayrı tanınır. Tarihsiz kayıtlar için sahte tarih üretilmez; izleme tarihleri İstanbul UTC+3 zamanından UTC'ye çevrilir.

Ders planlarındaki konu adları ve B sütunu açıklamaları korunur. Virgülle ayrılmış alt başlıklar alt konu kayıtlarına aktarılır. Güncel bilgiler konuları aktarılır. Türkçe ayrıca pasif eklenir. Ders planı notları StudyNote'a alınır.

Özet, Kaynaklar ve tüm dolu sekmelerin her kaynak hücresi; adres, ham değer/önbellek, formül ve hyperlink olarak WorkbookRecord tablosunda saklanır. Böylece tahmini soru ağırlıkları, kaynak URL'leri, yaklaşık eşlemeler ve kaynak açıklamaları kaybolmaz. Boş Sheet1 atlanır.

Uygulama ilerlemeyi kaynak özetlerin önbellek değerinden almaz: Video tablosundaki süreleri her istekte toplar. Genel, ders, hoca ve konu ilerlemesi `izlenen dakika / toplam dakika × 100` olur. Videosuz dersler paydaya eklenmez. Günlük hedef değiştiğinde bitiş tahmini yeniden hesaplanır.

## Tekrar aktarım

`Video.ImportKey = sekme:sıra` benzersizdir. Mevcut video kaydı atlanır; uygulamada değiştirilmiş süre, durum veya not eski Excel ile ezilmez. `WorkbookRecord.Key = sekme:satır` da benzersizdir. Aktarım tek transaction'dır; beklenen seri sayısı uyuşmazsa tamamı geri alınır. Konu ve öğretmen kayıtları yeniden kullanılmaktadır.

Ayarlar ekranı özet raporu gösterir. Oturumlu `GET /api/workbook/report` ders, öğretmen ve konu bazında sayım/süre raporunu; `GET /api/workbook/records` kaynak hücreleri verir. Kaynak düzeltmelerinin mevcut videolar üzerine otomatik yazılması özellikle yapılmaz; izleme ilerlemesini korumak için video ekranından düzenlenir.
