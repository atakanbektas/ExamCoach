# Claude için devir notu

## Güncelleme: 11 Aralık 2026, Windows yerel kurulum

- `a6238ce` üzerinden standart `compose.yaml` ve Microsoft .NET 10 imajlarıyla backend/frontend derlendi; Docker Desktop üzerinde uygulama 127.0.0.1:8080'de çalıştırıldı. Cloud compose veya `/workspace` yolları kullanılmadı.
- Önceden yerel ExamCoach `.env`, container veya adlandırılmış veri volume'ü bulunmadı. Git dışında Development `.env` oluşturuldu; veritabanına kriptografik rastgele şifre, yeni geliştirme kullanıcısına `atakan / 1234` atandı.
- Tarayıcı girişi ve sağlık kontrolü geçti. Kaynak Excel'in 402 videosu, 388,49 saat toplamı ve 222,62 dakika (%0,955042) izleme ilerlemesi doğrulandı. Kişisel Compose servisleri yeniden başlatıldığında video kayıtları ve rapor birebir korundu.
- Ayrı `examcoach-test` Compose projesi, `examcoach_test` veritabanı ve ayrı DB/dosya volume'leri üzerinde 13/13 Playwright testi geçti; başarısız, atlanan veya kararsız test yok. Soru ekleme, test çözme, yanlış tekrar akışı, Excel aktarımı ve masaüstü/mobil UI kapsandı.
- Ayrı test projesi yeniden başlatıldı; soru, yarım test, seçilen cevap, şık sırası, video ilerlemesi ve görsel SHA-256 değerleri korundu. Kişisel veritabanında otomatik test çalıştırılmadı.
- Testlerde sabit `/tmp` yolları işletim sistemi geçici klasörüne dönüştürüldü; Windows Python seçimi düzeltildi. Tekrarlanabilir ayrı test ortamı için `compose.test.yaml` ve PowerShell talimatları eklendi.
- Cloud veritabanının yedeği yerel klasörde bulunmadığından Cloud'daki Excel dışı kişisel kayıtların taşındığı doğrulanmadı. Yerel başlangıç verileri depodaki Excel'den gelir. Veri volume'leri silinmedi; GitHub'a gönderim ve canlı domain yayını yapılmadı.

10 Aralık 2026. Kullanıcı mevcut geliştirmeyi GitHub üzerinden başka bir asistana devretmek istedi. Bu commit, çalışan geliştirme sürümünün ve henüz tamamlanmamış doğrulamaların teslimidir; üretime hazır olduğuna dair nihai onay değildir.

## Güncelleme: 11 Aralık 2026, Docker ve geri yükleme doğrulaması (Codex)

- Cloud için `compose.cloud.yaml` ve `scripts/build-cloud-images.sh` eklendi. Microsoft registry CDN izni beklenmeden, kurulu resmi .NET 10 SDK/çalışma zamanı ile yerelde derlenmiş çıktı Debian Bookworm imajına alınır; frontend üretim çıktısı Nginx'e alınır. Ana `compose.yaml` ve Microsoft tabanlı standart Dockerfile'lar korunur. TLS veya paket imza doğrulaması kapatılmadı.
- Bu Cloud derleme scripti restore, publish, npm ci, Vite build ve iki Docker imajı üretimini başarıyla tamamladı. Runtime dosya izinleri root olmayan API kullanıcısı için düzeltildi.
- `examcoach-cloud` Compose projesi Nginx, API ve PostgreSQL ile çalışıyor. 8080'de health ve giriş doğrulandı; kaynak Excel 402 videoyla yüklendi. Gerçek çalışma verisine test soruları eklenmedi.
- Ayrı `examcoach-verify` Compose projesinde, **Docker üzerindeki 13 testin tamamı geçti (16,6 saniye)**. Test adresi artık `EXAMCOACH_TEST_URL` ile değiştirilebilir.
- Test projesinde gerçek `scripts/backup.sh` ve `scripts/restore.sh` çalıştırıldı. PostgreSQL dump ve dosya arşivi checksum'ları doğrulandı. Yeniden başlatma ve geri yükleme sonrasında soru, yarım test, cevap/şık sırası, video ilerlemesi ve yüklenen görsellerin SHA-256 değerleri aynı kaldı.
- Yedek: `/workspace/examcoach-backups/docker-verification` (Git dışı). Özel Cloud ayarları `.env.cloud` (Git dışı); tekrar başlatma `scripts/start-cloud.sh` ile yapılır. Çalışan proseslere güvenilmez; Docker restart politikaları ve startup talimatları kullanılır.
- Önceki “Docker ve geri yükleme henüz doğrulanmadı” notları bu **Cloud alternatif derleme yolu** için artık geçerli değildir. Standart Microsoft registry imaj yolunu ve canlı domain/DNS/HTTPS yayını bu ortamda doğruladığımız anlamına gelmez.
- HTTP preview portu bu ortamda henüz tanımlı değil. Uygulama Cloud içinde çalışmaktadır; kullanıcıya erişilebilir barındırılan URL üretmek için platformun HTTP Previews ayarı gereklidir.

## Güncelleme: 10 Aralık 2026, ZIP/patch entegrasyonu (Codex)

- Kullanıcının gönderdiği `ExamCoach.zip` ile üç commit içeren patch paketi karşılaştırıldı: patch'ler önceki `ce4a0ca` commit'ine uygulandığında ZIP içeriğiyle dosya dosya aynı sonuç oluştu. Üç Claude commit'i yazar bilgisi korunarak uygulandı.
- Güncel backend yeniden derlendi: **0 hata, 0 uyarı**. Frontend TypeScript + Vite üretim derlemesi geçti.
- API güncel binary ile yeniden başlatıldı. Ayrı `examcoach_test` PostgreSQL veritabanında **13/13 Playwright testi geçti (50,4 saniye)**. Bu koşu önceki notta bekleyen `UploadSafety` değişikliklerini içeren kodu da kullandı.
- Kalıcılık testi bu ortamda da iki aşamalı çalıştırıldı: test API yeniden başlatıldıktan sonra soru, yarım test, seçilen cevap, şık sırası ve video ilerlemesi birebir korundu.
- `docs/TEST_ETME.md` eklendi. Playwright'ın Cloud'a özel sabit tarayıcı yolu kaldırıldı; `CHROMIUM_PATH`, sistem Chromium'u veya Playwright tarafından kurulan tarayıcı kullanılabilir.
- Docker Compose uçtan uca ve tam yedek/geri yükleme tatbikatı bu entegrasyonda yapılmadı; aşağıdaki önceki ortam kısıtları hâlâ doğrulama sınırıdır. Üretime yayın yapılmadı.

## Güncelleme: 10 Aralık 2026, ikinci oturum (Claude)

- Codex'in teslim ettiği sürüm yeni ortamda kuruldu (apt `dotnet-sdk-10.0`, PostgreSQL 16). 11 Playwright testinin hepsi geçti; yeniden başlatma kalıcılık testi (`check-persistence.mjs before/after`) **geçti**.
- Kod okunur hale getirildi: backend CSharpier ile biçimlendirildi (davranış değişmedi). `frontend/src/main.tsx` sayfalara bölündü: `src/pages/*`, `src/components/*`.
- Eğitim Videoları: hocaya göre katlanabilir gruplar, grup ilerlemesi, "Kaldığın yer" kartı, mobil uyumlu satırlar. Ana sayfada sıradaki video ve doğrudan YouTube bağlantısı; eksik "Yanlışları tekrar et" hızlı butonu eklendi.
- Soru Bankası: sunucu taraflı sayfalama (`page`, `pageSize` → `{items,total,ids}`; parametresiz istek eski dizi yanıtını korur), bekletmeli ve büyük/küçük harf duyarsız arama (ILIKE), filtredeki tüm soruları seçme.
- Test kurulumu fixture'ları kendisi üretir; Chromium yolu `CHROMIUM_PATH`. Toplam **13 test geçti**.
- Hâlâ doğrulanmadı: Docker Compose uçtan uca ve yedek/geri yükleme tatbikatı. Bu ortamda Docker daemon yok.

## Önce okunacaklar

1. `docs/GEREKSINIMLER.md`: kullanıcının tam talebi; kapsamın asıl kaynağı.
2. `README.md`: yerel/Docker çalıştırma, kullanım, domain ve yedekleme.
3. `docs/EXCEL_AKTARIMI.md`: gerçek Excel incelemesi ve kontrol değerleri.

## Yapılanlar

- .NET 10 Web API, EF Core/Npgsql/PostgreSQL; iki migration ve NuGet kilit dosyası.
- React, TypeScript, Vite, Material UI; Türkçe, duyarlı açık/koyu arayüz, PWA manifest/ikonları.
- Tek kullanıcı, hash'li şifre, cookie oturumu, giriş sınırlaması, şifre değiştirme ve eski oturumların iptali. `atakan/1234` yalnız geliştirme içindir; canlıda güvenli başlangıç şifresi zorunludur.
- Excel'deki 402 video, altı hoca serisi, mevcut izleme tarihleri/dakikaları, notlar ve bağlantılar PostgreSQL'e aktarıldı. Meral'in 34 arama bağlantısı korunur. Ders/konu/alt konu hiyerarşisi, kaynak hücre/formül kayıtları, idempotent aktarım ve rapor.
- Ana sayfa, dersler, videolar, soru bankası/ekleme/düzenleme, testler, tekrar merkezi, istatistikler, ayarlar gerçek API ile çalışır.
- Soru seçenekleri kimlik ile değerlendirilir; test sırasında seçenek sırası saklanır. Öğrenme/sınav, yarım teste devam, net hesabı, sonuç snapshot'ları, favori ve saçma soru durumları.
- Dosya seçme/sürükleme/pano görselleri; korunan dosya API'si, görsel büyütme, PDF materyalleri ve Markdown notlar.
- Soru XLSX şablonu, ZIP görselleri, ön izleme/onay, hata/tekrar raporu, dışa aktarma.
- Yanlış akışı ve aralıklı tekrar; cevap geçmişi ve güncel durum ayrı. Süre bazlı ilerleme, ders/hoca/konu istatistikleri ve hedefler.
- Compose, Dockerfile'lar, Nginx, örnek Caddy HTTPS yapılandırması, yedekleme/geri yükleme scriptleri.

## Doğrulanmış sonuçlar

- Gerçek PostgreSQL üzerinde kaynak aktarımı: 402 video, 23309,616667 dakika (388,49 saat), 222,616667 dakika izlenmiş, %0,955042 ilerleme.
- API yerelde 5080 portunda, Vite 5173 portunda çalıştırıldı. Ayrı test DB/API/Vite: `examcoach_test`, 5081, 5174.
- `dotnet build backend`: son tamamlanan derlemede 0 hata, 0 uyarı. NuGet'teki eski Pkcs bağımlılığı uyarısı doğrudan 10.0.16 referansıyla giderildi.
- `npm --prefix frontend run build`: geçti; son üretim çıktısı React/MUI/Markdown parçalarına bölündü.
- `npm --prefix frontend run test:e2e`: **11 test geçti (52,8 saniye)**. Excel sayımları/idempotent aktarım, oturumsuz API/dosya erişimi ve CSRF, soru doğrulama/mükerrer/görsel türü, tekrar geçmişi, karışık şıkların doğruluğu, sınavda cevap gizleme, teste devam, sonuç snapshot'ları, XLSX/ZIP ön izleme/onay, video dakika hesabı, ekranlar, 390px mobil görsel ve soru formu test edildi.
- Bu test koşusu çalışan API binary'sini kullandı. Koşu devam ederken eklenen son `UploadSafety` XLSX boyut denetimi ve formül satırı kontrolleri için **yeniden derleme + API yeniden başlatma + test tekrarı** gerekir. Son commit kaynakları ayrıca `dotnet build backend --no-restore` ile doğrulandı: **0 hata, 0 uyarı**. Son yükleme güvenliği değişiklikleri için API yeniden başlatma ve test tekrarı yine bekliyor.

## Kalan işler / bilinen sınırlar

1. **Docker Compose uçtan uca çalıştırması henüz geçmedi.** .NET Docker imajı indirmesi ortam ağ politikasında `centralus.data.mcr.microsoft.com` 403 engeline takıldı. İzin Cloud taslağına kaydedildi ama canlı ortama uygulanmış olduğu doğrulanmadı. Frontend Docker build ise npm indirmesinde `SELF_SIGNED_CERT_IN_CHAIN` verdi; Cloud oturumunun CA'sını BuildKit secret ile doğru şekilde kullanmak gerekiyor. TLS doğrulaması kapatılmadı. Docker dışı .NET/npm kurulumları ve uygulama çalıştı.
2. ~~Yeniden başlatma kalıcılık testi tamamlanmadı.~~ İkinci oturumda geçti. `node scripts/check-persistence.mjs before` ayrı test DB'de baseline oluşturdu. Test API'si yeniden başlatıldıktan sonra `after` aşaması çalıştırılmalı. `/tmp` baseline yeni makineye taşınmaz; yeni ortamda iki aşamayı tekrar çalıştırın.
3. **Backup/restore scriptlerinin gerçek geri yükleme tatbikatı henüz yapılmadı.** Kullanıcı veritabanında denemeyin; ayrı DB/volume'lerle doğrulayın.
4. Tüm 21 bölüm gereksinimiyle son kapsam denetimi ve üretim güvenlik/UX incelemesi henüz yapılmadı. Mevcut testler tüm özelliklerin eksiksiz kabul testi değildir. Şifre değiştirme/rate-limit, PDF, klavye, sürükleme/pano, ileri konu hiyerarşisi ve çoklu görsel ZIP round-trip için ek uçtan uca testler yararlı.
5. ZIP dışa aktarımındaki Excel tek `GorselDosya` sütununda ilk soru görselini taşır; diğer görseller/ilişkiler `soru-verileri.json` içinde ve ZIP'te korunur. UI içe aktarıcı bu JSON manifestini geri yüklemez. Tam geçmiş+görsel+PDF geri yüklemesi DB/dosya yedeğiyle yapılır.
6. Ders planındaki bütün hücreler denetim kayıtlarında korunur; tüm Excel özet alanları için ayrı düzenleme ekranı yoktur. Konu açıklamaları ve yaklaşık eşlemeler kaynaktaki gibi korunur.
7. ~~Frontend tek dosya~~: bölündü (ikinci oturum). Backend endpoint'leri hâlâ büyük ölçüde `Program.cs` içinde; ileride gruplara ayrılabilir.
8. Cloud kurulum taslağındaki eski `start_skill`, uygulama kodundan önceki Excel bekleme durumunu anlatıyor olabilir; yeni çalışan komutlarla güncellenmeli. GitHub kaynakları bu taslaktan bağımsızdır.
9. Domain/DNS/HTTPS canlı yayın yapılmadı. Secret, gerçek DB şifresi, session cookie/anahtarları veya kullanıcı yükleme alanı Git'e dahil edilmedi.

## Önemli kaynaklar

- `backend/Program.cs`: auth, katalog, video, soru, tekrar, ayarlar/not endpoint'leri; başlangıç migration/seed.
- `backend/Models.cs`, `Migrations/`: ilişkiler, index'ler, kayıt modeli.
- `backend/WorkbookImport.cs`: takip Excel'i ve doğrulama raporu.
- `backend/QuestionExcel.cs`: soru Excel/ZIP ön izleme ve onay.
- `backend/TestApi.cs`, `Study.cs`: test, cevap, tekrar ve snapshot mantığı.
- `backend/FileApi.cs`, `UploadSafety.cs`: korunan dosyalar ve yükleme doğrulaması.
- `backend/StatisticsApi.cs`: gerçek verilerden hesaplama.
- `frontend/tests`: Playwright API ve UI testleri; `scripts/test-fixtures.py` XLSX/PNG örneklerini oluşturur.

## Ortama özel bilgiler

Cloud'da SDK `/workspace/tools/dotnet` ve `DOTNET_CLI_HOME=/workspace/.dotnet-home`, `NUGET_PACKAGES=/workspace/.nuget/packages` kullanıldı. `.NET` mutex/ilk çalıştırma dosyaları sandbox dışında komut çalıştırmayı gerektirdi. Docker daemon managed `/var/run/docker.sock` üzerinden çalışır. PostgreSQL container'ı `examcoach-db`, volume `examcoach_pgdata`.

`scripts/dev-api.py` Cloud'a özeldir ve Git dışında tutulan `/workspace/examcoach-local.env` dosyasını bekler. Yeni ortamda bu dosya mevcut olmayacak; README'deki standart environment variable yöntemi veya Compose kullanılabilir. Yerel DB'ler/container'lar ve `/tmp` test çıktıları GitHub'a taşınmaz; kaynak Excel ve migration'lar depodadır.
