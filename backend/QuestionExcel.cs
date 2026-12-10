using System.IO.Compression;
using System.Text.Json;
using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;

namespace ExamCoach;

public record ImportRow(
    int Row,
    QuestionInput? Question,
    string? Error,
    bool Duplicate,
    string? ImageName,
    string Fingerprint
);

public record ImportPreview(
    Guid Token,
    List<ImportRow> Rows,
    Dictionary<string, string> ImageFiles,
    DateTimeOffset CreatedAt
);

public static class QuestionExcel
{
    static readonly string[] Headers =
    [
        "Ders",
        "Konu",
        "AltKonu",
        "Soru",
        "DogruCevap",
        "YanlisCevap1",
        "YanlisCevap2",
        "YanlisCevap3",
        "YanlisCevap4",
        "Aciklama",
        "Kaynak",
        "Zorluk",
        "GorselDosya",
        "SiklariKaristir",
        "SoruTipi",
        "DogruSik",
    ];

    static byte[] Bytes(XLWorkbook w)
    {
        using var m = new MemoryStream();
        w.SaveAs(m);
        return m.ToArray();
    }

    static XLWorkbook Template()
    {
        var w = new XLWorkbook();
        var s = w.AddWorksheet("Sorular");
        for (int c = 0; c < Headers.Length; c++)
            s.Cell(1, c + 1).Value = Headers[c];
        s.Row(1).Style.Font.Bold = true;
        s.SheetView.FreezeRows(1);
        s.Columns().Width = 24;
        return w;
    }

    static string SafeText(string s) => s;

    public static void Map(RouteGroupBuilder api, string storage)
    {
        api.MapGet("/questions/template", () =>
        {
            using var w = Template();
            var s = w.Worksheet(1);
            string[][] rows =
            [
                [
                    "Tarih",
                    "İslamiyet öncesi Türk tarihi",
                    "",
                    "İlk Türk alfabesini kullanan devlet hangisidir?",
                    "Göktürkler",
                    "Uygurlar",
                    "Hunlar",
                    "Avarlar",
                    "Hazarlar",
                    "Orhun alfabesi Göktürklere aittir.",
                    "Örnek",
                    "Kolay",
                    "",
                    "Evet",
                    "Metin",
                    "",
                ],
                [
                    "Coğrafya",
                    "Coğrafi konum",
                    "",
                    "Görseldeki soruyu cevaplayın.",
                    "",
                    "",
                    "",
                    "",
                    "",
                    "",
                    "Örnek",
                    "Orta",
                    "harita.png",
                    "Hayır",
                    "Gorsel",
                    "C",
                ],
            ];
            for (int r = 0; r < rows.Length; r++)
            for (int c = 0; c < Headers.Length; c++)
                s.Cell(r + 2, c + 1).Value = rows[r][c];
            return Results.File(
                Bytes(w),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "KPSS_Soru_Sablonu.xlsx"
            );
        });
        api.MapPost("/questions/import/preview", async (HttpRequest req, AppDb db) =>
        {
            var form = await req.ReadFormAsync();
            var file = form.Files.GetFile("file");
            if (file == null || file.Length > 50 * 1024 * 1024)
                return Results.BadRequest(
                    new { error = "XLSX/ZIP dosyası en fazla 50 MB olabilir." }
                );
            using var input = new MemoryStream();
            await file.CopyToAsync(input);
            input.Position = 0;
            var token = Guid.NewGuid();
            var dir = Path.Combine(storage, "imports", token.ToString("N"));
            Directory.CreateDirectory(dir);
            var images = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            byte[]? excel = null;
            if (file.FileName.EndsWith(".zip", StringComparison.OrdinalIgnoreCase))
            {
                using var zip = new ZipArchive(input, ZipArchiveMode.Read);
                if (zip.Entries.Count > 2000 || zip.Entries.Sum(x => x.Length) > 100 * 1024 * 1024)
                    throw new ArgumentException(
                        "ZIP açılmış boyut veya dosya sayısı sınırını aşıyor."
                    );
                foreach (var e in zip.Entries.Where(x => !string.IsNullOrEmpty(x.Name)))
                {
                    if (e.FullName.Split('/', '\\').Contains("..") || Path.IsPathRooted(e.FullName))
                        throw new ArgumentException("Geçersiz ZIP yolu.");
                    if (e.Length > 10 * 1024 * 1024)
                        throw new ArgumentException("ZIP içindeki dosya 10 MB sınırını aşıyor.");
                    using var m = new MemoryStream();
                    await using (var es = e.Open())
                        await es.CopyToAsync(m);
                    if (e.Name.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase))
                    {
                        if (excel != null)
                            throw new ArgumentException("ZIP tek Excel içermeli.");
                        excel = m.ToArray();
                    }
                    else
                    {
                        FileApi.Detect(m.ToArray());
                        if (images.ContainsKey(e.Name))
                            throw new ArgumentException("Tekrarlanan görsel dosya adı.");
                        var path = Guid.NewGuid().ToString("N");
                        await File.WriteAllBytesAsync(Path.Combine(dir, path), m.ToArray());
                        images[e.Name] = path;
                    }
                }
            }
            else if (file.FileName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase))
                excel = input.ToArray();
            else
                throw new ArgumentException("XLSX veya ZIP seçin.");
            if (excel == null)
                throw new ArgumentException("Excel bulunamadı.");
            using var workbookStream = new MemoryStream(excel);
            UploadSafety.CheckWorkbook(workbookStream);
            using var workbook = new XLWorkbook(workbookStream);
            var sheet = workbook.Worksheet(1);
            if ((sheet.LastRowUsed()?.RowNumber() ?? 0) > 5001)
                throw new ArgumentException("Bir aktarım en fazla 5000 soru içerebilir.");
            for (int c = 0; c < Headers.Length; c++)
                if (sheet.Cell(1, c + 1).GetString() != Headers[c])
                    throw new ArgumentException(
                        "Sütunlar şablonla eşleşmiyor. Güncel şablonu indirin."
                    );
            var topics = await db.Topics.Include(x => x.Subject).ToListAsync();
            var seen = (await db.Questions.Select(x => x.Fingerprint).ToListAsync()).ToHashSet();
            var rows = new List<ImportRow>();
            for (int r = 2; r <= sheet.LastRowUsed()!.RowNumber(); r++)
            {
                string V(int c) => sheet.Cell(r, c).GetString().Trim();
                if (Enumerable.Range(1, 16).All(c => string.IsNullOrEmpty(V(c))))
                    continue;
                string? error = null;
                if (sheet.Row(r).CellsUsed().Any(c => c.HasFormula))
                    error = "Soru şablonunda formül kullanmayın; hücreleri metin olarak girin.";
                var root = topics.FirstOrDefault(t =>
                    t.Subject.Name == V(1) && t.ParentTopicId == null && t.Name == V(2)
                );
                var topic = string.IsNullOrEmpty(V(3))
                    ? root
                    : topics.FirstOrDefault(t =>
                        t.ParentTopicId == root?.Id && t.Name == V(3) && t.Subject.Name == V(1)
                    );
                if (topic == null)
                    error = $"Tanınmayan ders/konu: {V(1)} / {V(2)} / {V(3)}";
                var type = V(15);
                if (type is not ("Metin" or "Gorsel"))
                    error = "SoruTipi Metin veya Gorsel olmalı.";
                var imageName = V(13);
                if (imageName.Length > 0 && !images.ContainsKey(imageName))
                    error = "Görsel dosyası ZIP içinde bulunamadı.";
                List<OptionInput> opts = [];
                if (type == "Metin")
                {
                    opts = Enumerable
                        .Range(5, 5)
                        .Select(c => new OptionInput(null, V(c), c == 5))
                        .ToList();
                    if (string.IsNullOrWhiteSpace(V(4)) || opts.Any(x => x.Text.Length == 0))
                        error = "Metin ve beş cevap zorunlu.";
                }
                else
                {
                    var correct = V(16).ToUpperInvariant();
                    opts = "ABCDE"
                        .Select(c => new OptionInput(null, c.ToString(), c.ToString() == correct))
                        .ToList();
                    if (imageName.Length == 0 || correct.Length != 1 || !"ABCDE".Contains(correct))
                        error = "Görsel ve A–E arasında DogruSik gerekli.";
                }
                if (
                    V(4).Length > 20000
                    || V(10).Length > 20000
                    || opts.Any(x => x.Text.Length > 4000)
                )
                    error = "Metin sınırı aşıldı.";
                var q = new QuestionInput(
                    topic?.Id ?? 0,
                    V(4),
                    V(10),
                    type,
                    V(14) != "Hayır" && type == "Metin",
                    V(11),
                    V(12),
                    "",
                    opts,
                    []
                );
                var hash =
                    imageName.Length > 0 && images.TryGetValue(imageName, out var imagePath)
                        ? Convert.ToHexString(
                            System.Security.Cryptography.SHA256.HashData(
                                await File.ReadAllBytesAsync(Path.Combine(dir, imagePath))
                            )
                        )
                        : "";
                var fp = Study.Fingerprint(q, hash);
                bool duplicate = !seen.Add(fp);
                rows.Add(new(r, q, error, duplicate, imageName.Length > 0 ? imageName : null, fp));
            }
            var preview = new ImportPreview(token, rows, images, DateTimeOffset.UtcNow);
            await File.WriteAllTextAsync(
                Path.Combine(dir, "preview.json"),
                JsonSerializer.Serialize(preview)
            );
            return Results.Ok(Summary(preview));
        });
        api.MapPost("/questions/import/{token:guid}/confirm", async (Guid token, AppDb db) =>
        {
            var dir = Path.Combine(storage, "imports", token.ToString("N"));
            var path = Path.Combine(dir, "preview.json");
            if (!File.Exists(path))
                return Results.NotFound();
            var p = JsonSerializer.Deserialize<ImportPreview>(await File.ReadAllTextAsync(path))!;
            if (p.CreatedAt < DateTimeOffset.UtcNow.AddDays(-1))
                return Results.BadRequest(new { error = "Ön izleme süresi doldu." });
            await using var tx = await db.Database.BeginTransactionAsync();
            await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(20282028)");
            var files = new Dictionary<string, StoredFile>();
            int added = 0,
                skipped = 0;
            foreach (var row in p.Rows.Where(x => x.Error == null && !x.Duplicate))
            {
                var q = row.Question!;
                var original = row.Fingerprint;
                if (await db.Questions.AnyAsync(x => x.Fingerprint == original))
                {
                    skipped++;
                    continue;
                }
                if (row.ImageName != null)
                {
                    if (!files.TryGetValue(row.ImageName, out var stored))
                    {
                        stored = await FileApi.Save(
                            storage,
                            row.ImageName,
                            await File.ReadAllBytesAsync(
                                Path.Combine(dir, p.ImageFiles[row.ImageName])
                            )
                        );
                        files[row.ImageName] = stored;
                        db.StoredFiles.Add(stored);
                        await db.SaveChangesAsync();
                    }
                    q = q with { Images = [new(stored.Id, false)] };
                }
                var error = await Study.Validate(db, q);
                if (error != null)
                    throw new ArgumentException(error);
                var entity = Study.NewQuestion(q);
                entity.Fingerprint = original;
                db.Questions.Add(entity);
                await db.SaveChangesAsync();
                added++;
            }
            await tx.CommitAsync();
            return Results.Ok(new { added, skipped });
        });
        api.MapGet("/questions/export", async (bool? zip, AppDb db) =>
        {
            var questions = await Study
                .Full(db)
                .Where(x => !x.Deleted)
                .Include(x => x.Topic)
                    .ThenInclude(x => x.Subject)
                .Include(x => x.Topic)
                    .ThenInclude(x => x.ParentTopic)
                .ToListAsync();
            var files = await db.StoredFiles.ToListAsync();
            using var w = Template();
            var s = w.Worksheet(1);
            int r = 2;
            foreach (var q in questions)
            {
                var correct = q.Options.Single(x => x.IsCorrect);
                var wrong = q.Options.Where(x => !x.IsCorrect).OrderBy(x => x.Position).ToArray();
                var img = q.Images.FirstOrDefault(x => !x.Explanation);
                var name = img == null ? "" : files.Single(x => x.Id == img.StoredFileId).Path;
                string[] row =
                [
                    q.Topic.Subject.Name,
                    q.Topic.ParentTopic?.Name ?? q.Topic.Name,
                    q.Topic.ParentTopic == null ? "" : q.Topic.Name,
                    q.Text,
                    correct.Text,
                    wrong[0].Text,
                    wrong[1].Text,
                    wrong[2].Text,
                    wrong[3].Text,
                    q.Explanation,
                    q.Source,
                    q.Difficulty,
                    name,
                    q.Shuffle ? "Evet" : "Hayır",
                    q.Type,
                    q.Type == "Gorsel" ? correct.Text : "",
                ];
                for (int c = 0; c < row.Length; c++)
                    s.Cell(r, c + 1).Value = SafeText(row[c]);
                r++;
            }
            var bytes = Bytes(w);
            if (zip != true)
                return Results.File(
                    bytes,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    "KPSS_Sorular.xlsx"
                );
            using var output = new MemoryStream();
            using (var z = new ZipArchive(output, ZipArchiveMode.Create, true))
            {
                using (var es = z.CreateEntry("Sorular.xlsx").Open())
                    es.Write(bytes);
                var imageIds = questions
                    .SelectMany(x => x.Images)
                    .Select(x => x.StoredFileId)
                    .Distinct()
                    .ToHashSet();
                foreach (var f in files.Where(x => imageIds.Contains(x.Id)))
                    z.CreateEntryFromFile(Path.Combine(storage, f.Path), f.Path);
                using var manifest = z.CreateEntry("soru-verileri.json").Open();
                await JsonSerializer.SerializeAsync(
                    manifest,
                    questions.Select(x => Study.PublicQuestion(x, reveal: true))
                );
            }
            return Results.File(output.ToArray(), "application/zip", "KPSS_Soru_Yedegi.zip");
        });
    }

    static object Summary(ImportPreview p) =>
        new
        {
            p.Token,
            total = p.Rows.Count,
            valid = p.Rows.Count(x => x.Error == null && !x.Duplicate),
            invalid = p.Rows.Count(x => x.Error != null),
            duplicates = p.Rows.Count(x => x.Duplicate),
            rows = p.Rows.Select(x => new
            {
                x.Row,
                text = x.Question?.Text,
                x.Error,
                x.Duplicate,
            }),
        };
}
