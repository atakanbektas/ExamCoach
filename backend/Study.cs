using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;

namespace ExamCoach;

public static class Study
{
    public static readonly TimeZoneInfo Zone = TimeZoneInfo.FindSystemTimeZoneById(
        "Europe/Istanbul"
    );

    public static DateOnly Day(DateTimeOffset t) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(t, Zone).DateTime);

    public static decimal Progress(decimal watched, decimal total) =>
        total <= 0 ? 0 : 100 * watched / total;

    public static string Fingerprint(QuestionInput q, string imageHashes = "") =>
        Convert.ToHexString(
            SHA256.HashData(
                Encoding.UTF8.GetBytes(
                    string.Join(
                        '|',
                        q.Type,
                        q.Text.Trim().Normalize(),
                        string.Join(
                            '|',
                            q.Options.Select(x => x.Text.Trim() + ":" + x.IsCorrect).Order()
                        ),
                        imageHashes
                    )
                )
            )
        );

    public static async Task<string> FingerprintAsync(AppDb db, QuestionInput q)
    {
        var ids = q.Images.Where(x => !x.Explanation).Select(x => x.FileId).ToArray();
        var hashes = await db
            .StoredFiles.Where(x => ids.Contains(x.Id))
            .Select(x => x.Sha256)
            .ToListAsync();
        return Fingerprint(q, string.Join('|', hashes.Order()));
    }

    public static async Task<string?> Validate(AppDb db, QuestionInput q)
    {
        if (!await db.Topics.AnyAsync(x => x.Id == q.TopicId && x.ParentTopicId == null))
            return "Konu bulunamadı.";
        if (q.Type is not ("Metin" or "Gorsel"))
            return "Geçersiz soru tipi.";
        if (
            q.Options.Count != 5
            || q.Options.Count(x => x.IsCorrect) != 1
            || q.Options.Any(x => string.IsNullOrWhiteSpace(x.Text))
        )
            return "Beş seçenek ve tek doğru cevap gereklidir.";
        if (q.Type == "Metin" && string.IsNullOrWhiteSpace(q.Text))
            return "Soru metni gerekli.";
        if (q.Type == "Gorsel" && !q.Images.Any(x => !x.Explanation))
            return "Görsel soru için soru görseli gerekli.";
        if (
            q.Text.Length > 20000
            || q.Explanation.Length > 20000
            || q.Options.Any(x => x.Text.Length > 4000)
        )
            return "Metin çok uzun.";
        var ids = q.Images.Select(x => x.FileId).Distinct().ToArray();
        if (
            await db.StoredFiles.CountAsync(x =>
                ids.Contains(x.Id) && x.ContentType.StartsWith("image/")
            ) != ids.Length
        )
            return "Görsel bulunamadı.";
        return null;
    }

    public static Question NewQuestion(QuestionInput q) =>
        new()
        {
            TopicId = q.TopicId,
            Text = q.Text,
            Explanation = q.Explanation,
            Type = q.Type,
            Shuffle = q.Type == "Metin" && q.Shuffle,
            Source = q.Source,
            Difficulty = q.Difficulty,
            Tags = q.Tags,
            Fingerprint = Fingerprint(q),
            Options = q
                .Options.Select(
                    (o, i) =>
                        new QuestionOption
                        {
                            Text = o.Text,
                            IsCorrect = o.IsCorrect,
                            Position = i,
                        }
                )
                .ToList(),
            Images = q
                .Images.Select(i => new QuestionImage
                {
                    StoredFileId = i.FileId,
                    Explanation = i.Explanation,
                })
                .ToList(),
        };

    public static async Task Attempt(AppDb db, Question q, int? optionId, int? sessionId = null)
    {
        if (q.Status == "Saçma soru" || q.Deleted)
            return;
        if (optionId.HasValue && !q.Options.Any(x => x.Id == optionId))
            throw new ArgumentException("Seçenek bu soruya ait değil.");
        bool correct = q.Options.Any(x => x.Id == optionId && x.IsCorrect);
        if (!correct)
            q.Status = "Bilemedim";
        else if (q.Status != "Bilemedim")
            q.Status = "Bildim";
        db.QuestionAttempts.Add(
            new()
            {
                QuestionId = q.Id,
                SelectedOptionId = optionId,
                Correct = correct,
                TestSessionId = sessionId,
                Source = sessionId.HasValue ? "Test" : "Tekrar",
            }
        );
        q.Review ??= new() { QuestionId = q.Id };
        var s = await db.Settings.SingleAsync();
        q.Review.Streak = correct ? q.Review.Streak + 1 : 0;
        q.Review.DueAt = correct
            ? DateTimeOffset.UtcNow.AddDays(
                s.ReviewDays[Math.Min(q.Review.Streak - 1, s.ReviewDays.Length - 1)]
            )
            : DateTimeOffset.UtcNow.AddMinutes(s.WrongMinutes);
    }

    public static object PublicQuestion(Question q, int[]? order = null, bool reveal = false) =>
        new
        {
            q.Id,
            q.TopicId,
            q.Text,
            q.Type,
            q.Shuffle,
            q.Status,
            q.Favorite,
            q.Source,
            q.Difficulty,
            q.Tags,
            Explanation = reveal ? q.Explanation : null,
            Options = (order ?? q.Options.OrderBy(x => x.Position).Select(x => x.Id).ToArray())
                .Select(id => q.Options.Single(x => x.Id == id))
                .Select(o => new
                {
                    o.Id,
                    o.Text,
                    IsCorrect = reveal ? (bool?)o.IsCorrect : null,
                }),
            Images = q
                .Images.Where(x => reveal || !x.Explanation)
                .Select(i => new { FileId = i.StoredFileId, i.Explanation }),
            q.RejectionReason,
        };

    public static IQueryable<Question> Full(AppDb db) =>
        db.Questions.Include(x => x.Options).Include(x => x.Images).Include(x => x.Review);

    public static int[] Order(Question q) =>
        q.Shuffle && q.Type == "Metin"
            ? q
                .Options.OrderBy(_ => RandomNumberGenerator.GetInt32(int.MaxValue))
                .Select(x => x.Id)
                .ToArray()
            : q.Options.OrderBy(x => x.Position).Select(x => x.Id).ToArray();

    public static async Task<int[]> Descendants(AppDb db, int[] roots)
    {
        var ts = await db.Topics.ToListAsync();
        var set = roots.ToHashSet();
        bool changed;
        do
        {
            changed = false;
            foreach (
                var t in ts.Where(x =>
                    x.ParentTopicId.HasValue && set.Contains(x.ParentTopicId.Value)
                )
            )
                changed |= set.Add(t.Id);
        } while (changed);
        return set.ToArray();
    }
}
