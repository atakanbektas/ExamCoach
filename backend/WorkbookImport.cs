using System.Text.Json;
using System.Text.RegularExpressions;
using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;

namespace ExamCoach;

public static class WorkbookImport
{
    static readonly (string Sheet, string Subject, string Teacher, int Count)[] Series =
    [
        ("Tarih videolar", "Tarih", "Mehmet Celal Özyıldız", 157),
        ("Yetgin videolar", "Tarih", "Ramazan Yetgin", 60),
        ("Karakuza videolar", "Tarih", "Ahmet Uğur Karakuza", 29),
        ("Coğrafya videolar", "Coğrafya", "Coğrafyanın Kodları", 74),
        ("Meral videolar", "Coğrafya", "Bayram Meral", 34),
        ("Vatandaşlık videolar", "Vatandaşlık", "Erdal Kesekler", 48),
    ];

    public static string Text(IXLCell c) => c.HasFormula ? c.CachedValue.ToString() : c.GetString();

    static string ReferenceText(IXLCell c, IXLWorksheet s) =>
        c.HasFormula && Regex.IsMatch(c.FormulaA1, "^[A-Z]+[0-9]+$")
            ? Text(s.Cell(c.FormulaA1))
            : Text(c);

    static decimal Number(IXLCell c, IXLWorksheet s) =>
        c.HasFormula && Regex.IsMatch(c.FormulaA1, "^[A-Z]+[0-9]+$")
            ? Number(s.Cell(c.FormulaA1), s)
            : c.GetValue<decimal>();

    public static string Link(IXLCell c)
    {
        if (c.HasHyperlink)
            return c.GetHyperlink().ExternalAddress?.ToString() ?? "";
        if (c.HasFormula)
        {
            var match = Regex.Match(
                c.FormulaA1,
                "HYPERLINK\\(\"([^\"]+)\"",
                RegexOptions.IgnoreCase
            );
            return match.Success ? match.Groups[1].Value : "";
        }
        return Text(c);
    }

    public static async Task<object> Import(AppDb db, Stream stream)
    {
        UploadSafety.CheckWorkbook(stream);
        using var book = new XLWorkbook(stream);
        foreach (var s in Series)
            if (!book.TryGetWorksheet(s.Sheet, out _))
                throw new ArgumentException($"Eksik sekme: {s.Sheet}");
        await using var tx = await db.Database.BeginTransactionAsync();
        foreach (
            var (name, goal) in new[]
            {
                ("Tarih", 15000),
                ("Coğrafya", 10000),
                ("Vatandaşlık", 5000),
                ("Güncel bilgiler", 2000),
                ("Türkçe", 0),
            }
        )
            if (!await db.Subjects.AnyAsync(x => x.Name == name))
            {
                db.Subjects.Add(
                    new()
                    {
                        Name = name,
                        QuestionGoal = goal,
                        Active = name != "Türkçe",
                    }
                );
                await db.SaveChangesAsync();
            }
        var subjects = await db.Subjects.ToListAsync();
        foreach (var subject in subjects.Where(x => book.Worksheets.Any(s => s.Name == x.Name)))
        {
            var sheet = book.Worksheet(subject.Name);
            for (int r = 5; r <= sheet.LastRowUsed()!.RowNumber(); r++)
            {
                var name = Text(sheet.Cell(r, 1));
                if (
                    string.IsNullOrWhiteSpace(name)
                    || name.Contains("TOPLAM", StringComparison.OrdinalIgnoreCase)
                )
                    continue;
                var topic = await db.Topics.FirstOrDefaultAsync(x =>
                    x.SubjectId == subject.Id && x.ParentTopicId == null && x.Name == name
                );
                if (topic == null)
                {
                    topic = new()
                    {
                        SubjectId = subject.Id,
                        Name = name,
                        Description = Text(sheet.Cell(r, 2)),
                    };
                    db.Topics.Add(topic);
                    await db.SaveChangesAsync();
                }
                foreach (
                    var sub in Text(sheet.Cell(r, 2))
                        .Split(
                            ',',
                            StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries
                        )
                )
                    if (
                        !await db.Topics.AnyAsync(x => x.ParentTopicId == topic.Id && x.Name == sub)
                    )
                        db.Topics.Add(
                            new()
                            {
                                SubjectId = subject.Id,
                                ParentTopicId = topic.Id,
                                Name = sub,
                            }
                        );
                var note = Text(sheet.Cell(r, subject.Name == "Güncel bilgiler" ? 6 : 10));
                if (
                    !string.IsNullOrWhiteSpace(note)
                    && !await db.StudyNotes.AnyAsync(x => x.TopicId == topic.Id && x.Text == note)
                )
                    db.StudyNotes.Add(new() { TopicId = topic.Id, Text = note });
                await db.SaveChangesAsync();
            }
        }
        var turkish = subjects.Single(x => x.Name == "Türkçe");
        foreach (
            var name in "Sözcükte anlam|Cümlede anlam|Paragraf|Sözel mantık|Ses bilgisi|Sözcükte yapı|Sözcük türleri|Cümlenin ögeleri|Cümle türleri|Yazım kuralları|Noktalama işaretleri|Anlatım bozuklukları".Split(
                '|'
            )
        )
            if (!await db.Topics.AnyAsync(x => x.SubjectId == turkish.Id && x.Name == name))
                db.Topics.Add(new() { SubjectId = turkish.Id, Name = name });
        await db.SaveChangesAsync();
        int added = 0,
            existing = 0;
        foreach (var s in Series)
        {
            var sheet = book.Worksheet(s.Sheet);
            var teacher = await db.Teachers.SingleOrDefaultAsync(x => x.Name == s.Teacher);
            if (teacher == null)
            {
                teacher = new() { Name = s.Teacher };
                db.Teachers.Add(teacher);
                await db.SaveChangesAsync();
            }
            var subject = subjects.Single(x => x.Name == s.Subject);
            int count = 0;
            for (int r = 5; r <= sheet.LastRowUsed()!.RowNumber(); r++)
            {
                if (!sheet.Cell(r, 1).TryGetValue<int>(out var seq))
                    continue;
                count++;
                var key = $"{s.Sheet}:{seq}";
                if (await db.Videos.AnyAsync(x => x.ImportKey == key))
                {
                    existing++;
                    continue;
                }
                var topicName = ReferenceText(sheet.Cell(r, 10), sheet);
                var topic = await db.Topics.FirstOrDefaultAsync(x =>
                    x.SubjectId == subject.Id && x.ParentTopicId == null && x.Name == topicName
                );
                if (topic == null)
                {
                    topic = new() { SubjectId = subject.Id, Name = topicName };
                    db.Topics.Add(topic);
                    await db.SaveChangesAsync();
                }
                decimal duration = Number(sheet.Cell(r, 9), sheet);
                var status = Text(sheet.Cell(r, 3));
                decimal watched = sheet.Cell(r, 11).HasFormula
                    ? (status == "İzlendi" ? duration : 0)
                    : Number(sheet.Cell(r, 11), sheet);
                DateTimeOffset? at = sheet.Cell(r, 4).TryGetValue<DateTime>(out var date)
                    ? new DateTimeOffset(
                        DateTime.SpecifyKind(date, DateTimeKind.Unspecified),
                        TimeSpan.FromHours(3)
                    ).ToUniversalTime()
                    : null;
                var url = Link(
                    sheet.Cell(
                        r,
                        s.Sheet is "Yetgin videolar" or "Karakuza videolar" or "Meral videolar"
                            ? 7
                            : 6
                    )
                );
                var v = new Video
                {
                    ImportKey = key,
                    TopicId = topic.Id,
                    TeacherId = teacher.Id,
                    Sequence = seq,
                    Title = Text(sheet.Cell(r, 2)),
                    DurationMinutes = duration,
                    WatchedMinutes = watched,
                    Status = status,
                    WatchedAt = at,
                    Note = Text(sheet.Cell(r, 5)),
                    Url = url,
                    LinkType = url.Contains("/results?") ? "Arama" : "Video",
                };
                db.Videos.Add(v);
                if (watched > 0)
                    db.VideoWatchLogs.Add(
                        new()
                        {
                            Video = v,
                            Minutes = watched,
                            At = at ?? DateTimeOffset.UtcNow,
                        }
                    );
                added++;
            }
            if (count != s.Count)
                throw new ArgumentException(
                    $"{s.Sheet}: beklenen {s.Count}, bulunan {count} video. Aktarım iptal edildi."
                );
            await db.SaveChangesAsync();
        }
        // Preserve every source cell, formula, cached value and hyperlink for an auditable, lossless import.
        foreach (var sheet in book.Worksheets.Where(x => x.Name != "Sheet1"))
        foreach (var row in sheet.RowsUsed())
        {
            var key = $"{sheet.Name}:{row.RowNumber()}";
            if (await db.WorkbookRecords.AnyAsync(x => x.Key == key))
                continue;
            db.WorkbookRecords.Add(
                new()
                {
                    Key = key,
                    Sheet = sheet.Name,
                    Json = JsonSerializer.Serialize(
                        row.CellsUsed()
                            .Select(c => new
                            {
                                Cell = c.Address.ToString(),
                                Value = Text(c),
                                Formula = c.FormulaA1,
                                Url = c.HasHyperlink || c.FormulaA1.Contains("HYPERLINK")
                                    ? Link(c)
                                    : null,
                            })
                    ),
                }
            );
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return new
        {
            added,
            existing,
            report = await Report(db),
        };
    }

    public static async Task<object> Report(AppDb db)
    {
        var videos = await db
            .Videos.Include(x => x.Topic)
                .ThenInclude(x => x.Subject)
            .Include(x => x.Teacher)
            .ToListAsync();
        return new
        {
            videoCount = videos.Count,
            totalMinutes = videos.Sum(x => x.DurationMinutes),
            watchedMinutes = videos.Sum(x => x.WatchedMinutes),
            progress = Study.Progress(
                videos.Sum(x => x.WatchedMinutes),
                videos.Sum(x => x.DurationMinutes)
            ),
            bySubject = videos
                .GroupBy(x => x.Topic.Subject.Name)
                .Select(g => new
                {
                    name = g.Key,
                    count = g.Count(),
                    hours = g.Sum(x => x.DurationMinutes) / 60,
                    watched = g.Sum(x => x.WatchedMinutes),
                }),
            byTeacher = videos
                .GroupBy(x => x.Teacher.Name)
                .Select(g => new
                {
                    name = g.Key,
                    count = g.Count(),
                    hours = g.Sum(x => x.DurationMinutes) / 60,
                    watched = g.Sum(x => x.WatchedMinutes),
                }),
            byTopic = videos
                .GroupBy(x => new { x.Topic.Subject.Name, Topic = x.Topic.Name })
                .Select(g => new
                {
                    subject = g.Key.Name,
                    name = g.Key.Topic,
                    count = g.Count(),
                    minutes = g.Sum(x => x.DurationMinutes),
                    watched = g.Sum(x => x.WatchedMinutes),
                }),
            expected = new
            {
                videoCount = 402,
                hours = 388.49,
                initialWatchedMinutes = 222.62,
            },
            sourceRows = await db.WorkbookRecords.CountAsync(),
        };
    }
}
