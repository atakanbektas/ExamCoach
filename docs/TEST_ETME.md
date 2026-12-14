# Uygulamayı kendi bilgisayarında test etme

En kısa yol Docker Desktop'tır. Windows/macOS'ta Docker Desktop'ı kurup açın; Linux'ta Docker Engine ve Compose v2 kullanılabilir. Bu yöntem .NET, Node.js veya PostgreSQL'i ayrıca kurmanızı gerektirmez.

## 1. Kaynak kodu alın

İlk kez indiriyorsanız terminal / PowerShell'de:

```sh
git clone https://github.com/atakanbektas/ExamCoach.git
cd ExamCoach
```

Zaten indirdiyseniz mevcut klasörde `git pull --ff-only` çalıştırın. Yerel değişiklikleriniz varsa önce saklayın; zorla sıfırlama yapmayın.

## 2. Yerel test ayarları

İlk kurulumda `.env.example` dosyasının bir kopyasını `.env` adıyla oluşturun. Mevcut `.env` dosyanızı üzerine yazarak değiştirmeyin. İçeriği yerel HTTP testi için şöyle düzenleyin:

```dotenv
APP_ENVIRONMENT=Development
POSTGRES_PASSWORD=BURAYA_UZUN_RASTGELE_BIR_VERITABANI_SIFRESI_YAZIN
INITIAL_PASSWORD=1234
HTTP_PORT=8080
```

`POSTGRES_PASSWORD` yerine kendi rastgele şifrenizi yazın; `.env` Git'e eklenmez. `1234` yalnızca geliştirme ortamının başlangıç şifresidir. Canlı ortam için README'deki Production ve HTTPS adımlarını kullanın.

## 3. Başlatın ve giriş yapın

```sh
docker compose up -d --build
```

İlk açılışta imajlar indirilir, veritabanı hazırlanır ve Excel'deki 402 video aktarılır. Birkaç dakika sürebilir. Durum ve başlangıç logları:

```sh
docker compose ps
docker compose logs --tail 100 api
```

Kendi bilgisayarınızın tarayıcısında **http://localhost:8080** adresini açın.

- Kullanıcı adı: **atakan**
- İlk geliştirme şifresi: **1234**

Mevcut veritabanında şifreyi daha önce değiştirdiyseniz yeni şifrenizi kullanın. `.env` içindeki `INITIAL_PASSWORD`, var olan kullanıcının şifresini değiştirmez.

## 4. Elle denenecek akışlar

1. **Ana Sayfa:** ilk aktarımda 402 video, toplam 388,49 saat; izlenmiş 222,62 dakika ve yaklaşık %0,96 ilerlemeyi kontrol edin. İzleme ilerlemesi değiştirildiyse değerler doğal olarak değişir.
2. **Eğitim Videoları:** altı hoca grubunu açıp kapatın, arama/filtre kullanın. Bir videoyu 5 dakika izlenmiş olarak kaydedin; ders ve genel ilerlemenin değiştiğini kontrol edin. Orijinal kaydı korumak istiyorsanız önce değerini not alın ve deneme sonrası geri koyun.
3. **Soru Ekle:** bir ders/konu seçip soru, doğru cevap ve dört yanlış cevap yazın. “Kaydet ve Yeni” sonrası ders/konunun kaldığını, metinlerin temizlendiğini doğrulayın. Bir de PNG/JPEG/WebP görselli soru ekleyin.
4. **Soru Bankası:** arama, durum filtresi, sayfalama, düzenleme ve favoriyi deneyin. Saçma işaretlediğiniz sorunun normal testlere girmediğini kontrol edin.
5. **Testler:** önce öğrenme modunda doğru/yanlış cevabı, sonra sınav modunda cevapların test bitene kadar gizlenmesini deneyin. Ara verin, Testler'den aynı teste devam edin.
6. **Tekrar Merkezi:** bilerek yanlış yaptığınız sorunun burada çıktığını; doğru cevapladığınızda Bildim durumuna geçtiğini kontrol edin.
7. **Excel:** Soru Bankası'ndan şablonu indirin. Görsel örnek satırı için `harita.png` ile ZIP oluşturun veya bu satırı kaldırın. Ön izleme/onay akışını ve aynı dosyayı tekrar yüklerken mükerrer engelini deneyin.
8. **Mobil:** tarayıcı geliştirici araçlarında 390 px genişlik seçin. Menü, soru şıkları ve görsel büyütmeyi kontrol edin. Docker yalnızca kendi bilgisayarınıza bağlıdır; telefondan LAN erişimi ayrıca yapılandırılmadı.
9. **Kalıcılık:** `docker compose restart` sonrasında tekrar giriş yapın; eklediğiniz soru, video ilerlemesi ve yarım testin kaldığını doğrulayın.

## Durdurma, güncelleme ve sorun giderme

```sh
docker compose stop
# Yeniden açma:
docker compose up -d
# GitHub'daki yeni sürüme geçme:
git pull --ff-only
docker compose up -d --build
```

Veriler Docker volume'lerinde kalır. **`docker compose down -v` kullanmayın; veritabanını ve dosyaları siler.**

- 8080 doluysa `.env` içindeki `HTTP_PORT` değerini 8082 yapıp yeniden başlatın; adres `http://localhost:8082` olur.
- “502 Bad Gateway” ilk başlangıçta kısa süre görülebilir. API loglarında hata olup olmadığını kontrol edin.
- HTTP üzerinde giriş yapılamıyorsa yerel testte `APP_ENVIRONMENT=Development` olduğundan emin olun. Production secure cookie için HTTPS gerekir.
- Docker çalışmıyorsa Docker Desktop'ın açık olduğunu kontrol edin.
- Veri kaybetmeden taşıma/yedekleme için README'deki yedekleme adımlarını izleyin.

## Otomatik testler

README'nin “Otomatik testler” bölümünü kullanın. Ayrı `examcoach_test` veritabanı, 5081 API ve 5174 Vite gereklidir. Testler kişisel veritabanında çalıştırılmamalıdır.

Python'da `openpyxl` ve Pillow; frontend'de npm bağımlılıkları ve Chromium bulunmalı. Sistem Chromium'u için `CHROMIUM_PATH` verilebilir. Aksi halde `frontend` klasöründe `npx playwright install chromium` çalıştırın; Playwright kendi tarayıcısını kullanır.

```sh
npm --prefix frontend run test:e2e
```

Bu komut sunucuları kendisi başlatmaz; README'deki test API/Vite komutları önce ayrı terminallerde açık olmalıdır. Test raporu `frontend/playwright-report/index.html` altındadır.

## Doğrulama sınırı

### Windows'ta ayrı Docker test ortamı

Önce standart `docker compose -f compose.yaml up -d --build` ile uygulama
imajlarını oluşturun. Aşağıdaki ek dosya ayrı `examcoach-test` projesi,
`examcoach_test` veritabanı ve ayrı volume'ler kullanır; kişisel uygulama
8080'de kalırken test uygulaması 8082'de çalışır.

```powershell
docker compose -p examcoach-test -f compose.yaml -f compose.test.yaml up -d --no-build
python -m pip install openpyxl Pillow
npm --prefix frontend ci
Push-Location frontend
npx playwright install chromium
$env:EXAMCOACH_TEST_URL = 'http://127.0.0.1:8082'
npm run test:e2e
Pop-Location
node scripts/check-persistence.mjs before
docker compose -p examcoach-test -f compose.yaml -f compose.test.yaml restart
# http://127.0.0.1:8082/api/health yeniden hazır olduktan sonra:
node scripts/check-persistence.mjs after
docker compose -p examcoach-test -f compose.yaml -f compose.test.yaml stop
Remove-Item Env:EXAMCOACH_TEST_URL
```

Test dosyaları işletim sisteminin geçici klasöründe tutulur. Windows'ta
`python`, diğer sistemlerde `python3` kullanılır; `PYTHON` ortam değişkeniyle
yorumlayıcı yolu seçilebilir. Bu test komutlarını kişisel 8080 adresine
yönlendirmeyin. Test volume'leri de silinmez; Excel mükerrerlik testinin ilk
koşusu boş test veritabanı bekler.

Bu sürüm için yerel .NET/React derlemeleri ve ayrı PostgreSQL üzerindeki otomatik test sonuçları `docs/DEVIR_NOTU.md` dosyasında belirtilir. Standart Microsoft registry imaj yoluyla Docker Compose bu Cloud ortamında doğrulanmadı: önceki denemelerde Microsoft imaj indirme adresi ağ politikasına, npm indirmeleri Cloud proxy CA güvenine takıldı. Bunlar kendi bilgisayarınızdaki Docker kurulumunda da aynı hatanın olacağını göstermez. TLS doğrulamasını kapatmayın. Canlı yayın ve tam yedek/geri yükleme tatbikatı ayrı işlerdir.


11 Aralık güncellemesi: `compose.cloud.yaml` alternatif derleme yoluyla Docker servisleri başlatıldı, 13 test geçti; gerçek yedek/geri yükleme ve görsel checksum doğrulaması yapıldı. Ayrıntılar README'nin Cloud bölümündedir. Yukarıdaki standart Docker Desktop adımları değişmedi.
