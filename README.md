# KPSS 2028

İlk kez denemek için: **[Adım adım yerel test rehberi](docs/TEST_ETME.md)**.

Tek kullanıcılı KPSS çalışma alanı: video ilerlemesi, kişisel soru bankası, öğrenme/sınav modu, yanlış soru akışı, aralıklı tekrar ve çalışma istatistikleri.

ASP.NET Core .NET 10 + EF Core + PostgreSQL; React/TypeScript/Vite + Material UI. Basit monolit API ve ayrı frontend. Arayüz Türkçe, gün sınırları Europe/Istanbul. Sahte soru veya istatistik eklenmez. Kaynak Excel'in 402 videosu başlangıçta gerçek verilerle aktarılır.

## Docker ile çalıştırma

Gereksinimler: Docker Engine ve Compose v2.

1. `.env.example` dosyasını `.env` olarak kopyalayın.
2. `POSTGRES_PASSWORD` için uzun, rastgele bir değer; `INITIAL_PASSWORD` için en az 12 karakterlik kişisel şifre belirleyin. Gerçek değerleri Git'e eklemeyin.
3. `docker compose up -d --build` çalıştırın.
4. HTTPS reverse proxy üzerinden açın. Kullanıcı adı `atakan`; şifre `.env` içindeki başlangıç şifresidir. Kayıt ekranı yoktur.

Yerel HTTP geliştirmesi için `.env` içinde `APP_ENVIRONMENT=Development` ve `INITIAL_PASSWORD=1234` kullanılabilir; frontend 127.0.0.1:8080 portundadır. `1234` canlı ortamda kullanılamaz. Üretimde güvenli cookie kullanılır; HTTP üzerinden giriş çalışmaz. Daha önce geliştirmede oluşturulan kullanıcı da canlıya geçmeden önce Ayarlar'dan şifresini değiştirmelidir.

Şifre kurtarma e-postası için `PASSWORD_RESET_EMAIL` ve SMTP alanlarını `.env` içinde ayarlayın. Gmail için `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USERNAME` olarak Gmail adresi, `SMTP_PASSWORD` olarak Google App Password kullanılır. Google hesap şifresini SMTP ayarına koymayın; SMTP değerlerini Git'e eklemeyin. Sıfırlama bağlantısı tek kullanımlıktır ve 30 dakika içinde geçerliliğini yitirir.

API ve PostgreSQL host portu açmaz. PostgreSQL `database`, dosyalar ve cookie anahtarları `files` volume'ünde kalır. `docker compose down` veriyi korur; **`down -v` verileri siler**. Migration'lar başlangıçta uygulanır. Kaynak Excel yeniden çalıştırmada ilerlemeyi ezmeden eksik kayıtları ekler.

`docker compose logs --tail 100 api` başlangıç hatalarını gösterir. `GET /api/health` veritabanı bağlantısını doğrular. Girişsiz sağlık yanıtı kişisel veri içermez.

## Yerel geliştirme

.NET 10 SDK, Node.js 24, npm ve PostgreSQL 17 gerekir.

```bash
# Repo kökü
export ConnectionStrings__Default='Host=127.0.0.1;Database=examcoach;Username=examcoach;Password=YEREL_DB_SIFRESI'
export ASPNETCORE_ENVIRONMENT=Development
export ASPNETCORE_URLS=http://127.0.0.1:5080
dotnet restore backend --locked-mode
cd backend
dotnet run --no-launch-profile
```

Ayrı terminal:

```bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Vite `/api` isteklerini 5080 portuna aktarır. `npm run build` TypeScript kontrolünü ve üretim derlemesini çalıştırır. `dotnet build backend` API'yi derler. Varsayılan görsel alanı `backend/storage`, `StoragePath` ile değiştirilebilir. `SeedWorkbook` tam dosya yolu ile değiştirilebilir.

Ubuntu 24.04'te .NET 10 SDK `sudo apt-get install dotnet-sdk-10.0` ile kurulabilir. `scripts/dev-api.py` eski Cloud ortamına özeldir (`/workspace/...` yolları); başka ortamlarda yukarıdaki environment variable yöntemini kullanın.

### Kod yapısı

- `backend/Program.cs`: başlangıç, auth, katalog, video, soru, tekrar, ayar ve not endpoint'leri. Diğer endpoint grupları `TestApi.cs`, `QuestionExcel.cs`, `StatisticsApi.cs`, `FileApi.cs` içindedir.
- `frontend/src/main.tsx`: tema, giriş kontrolü, menü ve yönlendirme. Ekranlar `frontend/src/pages/`, ortak bileşenler `frontend/src/components/` altındadır.
- Biçimlendirme: backend `dotnet tool restore && dotnet csharpier format backend`, frontend `npx --prefix frontend prettier --write frontend/src frontend/tests`.

## Kullanım

- **Derslerim:** ders/konu ekle, düzenle veya pasifleştir. Konuya girerek alt konu, not, PDF, video, soru ve konu testine ulaş. Türkçe başlangıçta pasiftir; Ayarlar'dan açılır.
- **Eğitim Videoları:** ders/hoca/konu/durum filtreleri, YouTube bağlantıları, kısmi dakika ve not. İzlendi düğmesi tam süreyi işler. Yüzde video adediyle değil, tüm hocaların toplam süresiyle hesaplanır.
- **Soru Ekle:** doğru cevap ve dört yanlış cevap; satır sonu/Markdown; birden fazla soru veya açıklama görseli. Dosya seçme, sürükleme ve Ctrl+V desteklenir. Görsel soru tipinde şıklar görselde kalır ve doğru A–E seçilir. Kaydet ve Yeni ders/konuyu korur.
- **Soru Bankası:** konu ağacı, arama, durum/favori filtresi, düzenleme, toplu durum, taşıma, silme. Saçma sorular yalnız özel filtrede görünür. Silme mantıksaldır; eski cevap ve test kayıtları korunur.
- **Testler:** ders/çoklu konu, soru durumu ve sayı seçimi. Öğrenmede anında açıklama; sınavda bitirmeden cevap açılmaz. Şık kimlikleriyle değerlendirme yapılır. Test ve şık dizilimleri kalıcıdır. Ara verip Testler'den devam edebilirsiniz. 1–5/A–E ve öğrenmede Enter desteklenir. Net = doğru − yanlış/4; boşlar net düşürmez.
- **Tekrar:** yanlış akışı ve zamanı gelen aralıklı tekrar ayrıdır. Yanlışlar sıklığa göre önceliklenir, son gösterilen soru atlanır. Tek soruluk akış bitince otomatik döngü yapılmaz. Doğru cevap Bildim, yanlış/boş Bilemedim yapar. Cevap geçmişi ayrı saklanır.
- **İstatistikler:** günlük/haftalık/aylık dönem, geçmiş başarı, mevcut durum dağılımı, konu ısı haritası, hocalar, zor sorular/konular ve hedefler. Çözülmeyen konu “Henüz ölçülmedi” gösterilir. Saçma sorular aktif başarı hesabına girmez.

## Excel aktarımı

Başlangıç planı `data/KPSS_2028_GK_Takip_V5.xlsx` dosyasıdır. [İnceleme ve kontrol değerleri](docs/EXCEL_AKTARIMI.md). Ayarlar'dan yeniden yüklenebilir. `/api/workbook/report` ayrıntılı rapordur.

Soru Bankası → Excel'den yükle → örnek şablonu indir. İki örnek satır vardır; görsel satır için kendi `harita.png` dosyanızı ZIP'e koyun veya örneği kaldırın. Sütun adlarını değiştirmeyin. Ders ve konular önce oluşturulmuş olmalıdır. Hatalı/tekrar satırlar ön izlemede gösterilir; yalnız onaylanan geçerli satırlar eklenir. XLSX tek başına veya XLSX+görseller ZIP olarak yüklenir. Dosya adları tekil olmalıdır. Dosya başına 10 MB, ZIP toplam açılmış boyutu 100 MB, 5000 satır sınırı vardır.

Excel dışa aktarımı şablonla uyumludur. Görselli ZIP ayrıca tüm soru detaylarını ve görsel ilişkilerini `soru-verileri.json` içinde saklar; Excel'in tek `GorselDosya` sütunu ilk soru görselini temsil eder. **Excel/ZIP dışa aktarımı tam veritabanı yedeği değildir.** Tam geçmiş ve bütün materyaller için aşağıdaki yedeklemeyi kullanın.

## HTTPS ve domain

Sunucuda `kpss.atakanbektas.com` DNS A/AAAA kaydını sunucunuza yönlendirin. 80/443 portlarını açın. Caddy'yi host üzerinde kurup `scripts/Caddyfile` örneğini kullanın. Caddy otomatik HTTPS sertifikası alır ve yalnız loopback'teki 8080'e proxy yapar. PostgreSQL ve API dışarı açılmaz. Canlı `.env` içinde `APP_ENVIRONMENT=Production` kullanın.

Bu depo domain/DNS değişikliği veya canlı yayın yapmaz. Sunucuda ilk kurulumdan sonra şifreyi Ayarlar'dan değiştirebilirsiniz; eski cookie'ler iptal olur. Dosyalar statik web kökünde değildir, cookie doğrulayan API üzerinden sunulur. PNG/JPEG/WebP/PDF imza ve boyut kontrolü uygulanır; SVG kabul edilmez. API yazma işlemleri özel header gerektirir ve cross-origin CORS açılmaz. Giriş denemeleri dakika başına beş ile sınırlıdır.

## Yedekleme ve geri yükleme

Repo kökünde `.env` ile çalışan Compose için:

```bash
scripts/backup.sh
# veya farklı hedef:
scripts/backup.sh /guvenli-yedekler/kpss-2028
```

API kısa süre durdurularak DB+dosya tutarlılığı sağlanır; işlem sonunda yeniden başlar. `database.dump`, `files.tar.gz`, `SHA256SUMS` oluşur. Dosya arşivi görselleri, PDF'leri ve oturum anahtarlarını kapsar. Yedek kişisel veri içerir; erişimi sınırlayın, şifreli başka bir diske/sunucuya kopyalayın.

Geri yükleme mevcut DB'yi değiştirir. Önce güncel yedek alın; tercihen temiz kurulumda deneyin:

```bash
scripts/restore.sh /guvenli-yedekler/kpss-2028 --yes
```

Checksum doğrulanır, API durdurulur, PostgreSQL transaction içinde geri yüklenir, dosyalar açılır. Hata durumunda API durdurulmuş kalır; hatayı giderip yeniden deneyin. Ardından health, giriş, 402 video, soru/cevap geçmişi, yarım test ve dosya açma kontrollerini yapın. İlk ortamda da düzenli geri yükleme tatbikatı yapın.

## Otomatik testler

Testler **ayrı** `examcoach_test` PostgreSQL veritabanı ve 5081 API / 5174 Vite kullanır; kişisel veritabanında çalıştırmayın. Python `openpyxl` ve Pillow test XLSX/PNG üretimi için gerekir; test kurulumu `scripts/test-fixtures.py` dosyasını kendisi çalıştırır. Chromium yolu `CHROMIUM_PATH` ile verilebilir. `/usr/bin/chromium` varsa kullanılır; yoksa `frontend` klasöründe `npx playwright install chromium` ile kurulan Playwright tarayıcısı kullanılır.

```bash
# Önceden ayrı examcoach_test veritabanını oluşturun. API'yi test veritabanıyla 5081'de başlatın:
ConnectionStrings__Default='Host=127.0.0.1;Database=examcoach_test;Username=examcoach;Password=YEREL_DB_SIFRESI' \
  ASPNETCORE_ENVIRONMENT=Development ASPNETCORE_URLS=http://127.0.0.1:5081 StoragePath=/tmp/kpss-test-storage \
  dotnet run --project backend --no-launch-profile
# Ayrı terminal:
EXAMCOACH_API=http://127.0.0.1:5081 npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174
# Ayrı terminal:
npm --prefix frontend run test:e2e
```

Playwright API testleri gerçek PostgreSQL üzerinde; arayüz testleri masaüstü ve 390px mobil Chromium'da çalışır. Çıktılar `frontend/playwright-report` altına yazılır (Git dışı).

Yeniden başlatma testi: `node scripts/check-persistence.mjs before`, yalnız test API sürecini durdurup aynı veritabanıyla başlatın, `node scripts/check-persistence.mjs after`. Soru, yarım test, cevap seçimi, şık sırası ve izleme ilerlemesi birebir karşılaştırılır.

## Cloud ortamında doğrulanmış Docker yolu

Standart Dockerfile'lar Microsoft registry kullanır. Yönetilen Cloud ortamında bu registry'nin CDN izni yoksa `compose.cloud.yaml` alternatifi kurulu resmi Linux .NET 10 SDK/çalışma zamanı ve yereldeki npm kurulumuyla imaj hazırlar. Paket/TLS doğrulaması korunur; SDK indirilmesi bu scriptin görevi değildir.

```bash
export DOTNET_ROOT=/workspace/tools/dotnet
export DOTNET_CLI_HOME=/workspace/.dotnet-home
export NUGET_PACKAGES=/workspace/.nuget/packages
export NPM_CONFIG_CACHE=/workspace/.npm
export CLOUD_BUILD_CONTEXT=/workspace/examcoach-container
# Mevcut .env.cloud içindeki özel ayarları terminale yazdırmadan kullanın:
# Compose scriptleri için COMPOSE_ENV_FILES=.env.cloud atanabilir.
export COMPOSE_ENV_FILES=.env.cloud
scripts/build-cloud-images.sh
scripts/start-cloud.sh
```

`.env.cloud`, `.env.example` biçimindedir; mevcut kurulumdaki dosyayı değiştirmeyin. API ilk şifreyi yalnız kullanıcı yokken oluşturur. `scripts/start-cloud.sh` hazır imajları başlatır ve health yanıtını kontrol eder. Docker volume'leri veriyi korur.

Bu yolda **13 Docker API/arayüz testi**, servis yeniden başlatma ve ayrı test veritabanında **gerçek yedek/geri yükleme kontrolü** geçti. Görsel dosyaları SHA-256 ile karşılaştırıldı. Test runner için `EXAMCOACH_TEST_URL=http://127.0.0.1:8082` verilebilir; bu adres ayrı test Compose projesine ait olmalıdır. Kişisel çalışma veritabanında otomatik test çalıştırmayın.

Cloud uygulaması 8080 portunda çalışır. Bu Cloud'un localhost adresi kendi bilgisayarınızın localhost'u değildir. Kullanıcı erişimi için ortamın HTTP Previews/SSH yönlendirme özelliği gerekir; GitHub'a push etmek canlı yayın anlamına gelmez.
