using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;

namespace ExamCoach;

public static class TestApi
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/questions/sources", async (AppDb db) =>
            await db.Questions
                .Where(x => !x.Deleted && x.Status != "Saçma soru"
                    && x.Topic.Active && x.Topic.Subject.Active && x.Source.Trim() != "")
                .Select(x => x.Source.Trim())
                .Distinct()
                .OrderBy(x => x)
                .ToListAsync()
        );
        api.MapGet("/tests", async (AppDb db) =>
            await db
                .TestSessions.OrderByDescending(x => x.Id)
                .Select(x => new
                {
                    x.Id,
                    x.Mode,
                    x.StartedAt,
                    x.CompletedAt,
                    x.CurrentIndex,
                    count = x.Questions.Count,
                })
                .ToListAsync()
        );
        api.MapPost("/tests/count", async (TestQuestionCountInput i, AppDb db) =>
            Results.Ok(new
            {
                count = await (await FilterQuestions(
                    db,
                    i.SubjectId,
                    i.TopicIds,
                    i.Filter,
                    i.Sources
                )).CountAsync(),
            })
        );
        api.MapPost("/tests", async (CreateTestInput i, AppDb db) =>
        {
            if (i.Count < 1 || i.Count > 2000 || i.Mode is not ("Öğrenme" or "Sınav"))
                return Results.BadRequest();
            var q = await FilterQuestions(db, i.SubjectId, i.TopicIds, i.Filter, i.Sources);
            var selected = (await q.ToListAsync())
                .OrderBy(_ => Guid.NewGuid())
                .Take(i.Count)
                .ToList();
            if (selected.Count == 0)
                return Results.BadRequest(new { error = "Bu seçimde aktif soru yok." });
            var tests = selected.Chunk(500)
                .Select(chunk => new TestSession
                {
                    Mode = i.Mode,
                    Questions = chunk
                        .Select(
                            (x, p) =>
                                new TestSessionQuestion
                                {
                                    QuestionId = x.Id,
                                    Position = p,
                                    OptionOrder = Study.Order(x),
                                    CorrectOptionId = x.Options.Single(o => o.IsCorrect).Id,
                                    Snapshot = JsonSerializer.Serialize(
                                        Study.PublicQuestion(x, reveal: true),
                                        new JsonSerializerOptions
                                        {
                                            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                                        }
                                    ),
                                }
                        )
                        .ToList(),
                })
                .ToList();
            db.TestSessions.AddRange(tests);
            await db.SaveChangesAsync();
            return Results.Ok(new
            {
                tests = tests.Select(test => new { id = test.Id, count = test.Questions.Count }),
            });
        });
        api.MapGet("/tests/{id:int}", async (int id, AppDb db) =>
        {
            var s = await Full(db).SingleOrDefaultAsync(x => x.Id == id);
            return s == null ? Results.NotFound() : Results.Ok(View(s));
        });
        api.MapPut(
            "/tests/{id:int}/position/{position:int}",
            async (int id, int position, AppDb db) =>
            {
                var s = await db
                    .TestSessions.Include(x => x.Questions)
                    .SingleOrDefaultAsync(x => x.Id == id);
                if (s == null)
                    return Results.NotFound();
                if (position < 0 || position >= s.Questions.Count)
                    return Results.BadRequest();
                s.CurrentIndex = position;
                await db.SaveChangesAsync();
                return Results.Ok();
            }
        );
        api.MapPost(
            "/tests/{id:int}/questions/{qid:int}/answer",
            async (int id, int qid, AnswerInput i, AppDb db) =>
            {
                await using var tx = await db.Database.BeginTransactionAsync();
                await db.Database.ExecuteSqlInterpolatedAsync(
                    $"SELECT 1 FROM \"TestSessions\" WHERE \"Id\"={id} FOR UPDATE"
                );
                var s = await Full(db).SingleOrDefaultAsync(x => x.Id == id);
                if (s == null)
                    return Results.NotFound();
                if (s.CompletedAt.HasValue)
                    return Results.Conflict(new { error = "Test tamamlandı." });
                var sq = s.Questions.SingleOrDefault(x => x.QuestionId == qid);
                if (sq == null)
                    return Results.NotFound();
                if (sq.Question.Status == "Saçma soru" || sq.Question.Deleted)
                    return Results.Conflict(new { error = "Soru devre dışı." });
                if (i.OptionId.HasValue && !sq.OptionOrder.Contains(i.OptionId.Value))
                    return Results.BadRequest();
                if (s.Mode == "Öğrenme" && sq.Answered)
                    return Results.Ok(View(s));
                sq.SelectedOptionId = i.OptionId;
                sq.Answered = true;
                if (s.Mode == "Öğrenme")
                    await Study.Attempt(db, sq.Question, i.OptionId, s.Id);
                await db.SaveChangesAsync();
                await tx.CommitAsync();
                return Results.Ok(View(s));
            }
        );
        api.MapPost("/tests/{id:int}/finish", async (int id, AppDb db) =>
        {
            await using var tx = await db.Database.BeginTransactionAsync();
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"SELECT 1 FROM \"TestSessions\" WHERE \"Id\"={id} FOR UPDATE"
            );
            var s = await Full(db).SingleOrDefaultAsync(x => x.Id == id);
            if (s == null)
                return Results.NotFound();
            if (!s.CompletedAt.HasValue)
            {
                foreach (var sq in s.Questions)
                {
                    sq.Excluded = sq.Question.Status == "Saçma soru" || sq.Question.Deleted;
                    if (sq.Excluded)
                        continue;
                    if (s.Mode == "Sınav" || !sq.Answered)
                        await Study.Attempt(db, sq.Question, sq.SelectedOptionId, s.Id);
                }
                s.CompletedAt = DateTimeOffset.UtcNow;
                await db.SaveChangesAsync();
            }
            await tx.CommitAsync();
            return Results.Ok(View(s));
        });
    }

    static async Task<IQueryable<Question>> FilterQuestions(
        AppDb db,
        int? subjectId,
        int[] topicIds,
        string filter,
        string[]? selectedSources
    )
    {
        var query = Study
            .Full(db)
            .Where(x =>
                !x.Deleted
                && x.Status != "Saçma soru"
                && x.Topic.Active
                && x.Topic.Subject.Active
            );
        if (subjectId.HasValue)
            query = query.Where(x => x.Topic.SubjectId == subjectId);
        var sources = (selectedSources ?? [])
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x.Trim())
            .Distinct()
            .ToArray();
        if (sources.Length > 0)
            query = query.Where(x => sources.Contains(x.Source.Trim()));
        if (topicIds.Length > 0)
        {
            var ids = await Study.Descendants(db, topicIds);
            query = query.Where(x => ids.Contains(x.TopicId));
        }
        return filter switch
        {
            "Yeni" => query.Where(x => x.Status == "Yeni"),
            "Bildim" => query.Where(x => x.Status == "Bildim"),
            "Bilemedim" => query.Where(x => x.Status == "Bilemedim"),
            "Favoriler" => query.Where(x => x.Favorite),
            "Yeni ve bilemediğim" => query.Where(x =>
                x.Status == "Yeni" || x.Status == "Bilemedim"
            ),
            _ => query,
        };
    }

    static IQueryable<TestSession> Full(AppDb db) =>
        db
            .TestSessions.Include(x => x.Questions)
                .ThenInclude(x => x.Question)
                    .ThenInclude(x => x.Options)
            .Include(x => x.Questions)
                .ThenInclude(x => x.Question)
                    .ThenInclude(x => x.Images)
            .Include(x => x.Questions)
                .ThenInclude(x => x.Question)
                    .ThenInclude(x => x.Review)
            .Include(x => x.Questions)
                .ThenInclude(x => x.Question)
                    .ThenInclude(x => x.Topic);

    static bool Excluded(TestSession s, TestSessionQuestion x) =>
        s.CompletedAt.HasValue
            ? x.Excluded
            : x.Question.Status == "Saçma soru" || x.Question.Deleted;

    static object Snapshot(TestSessionQuestion x, bool reveal)
    {
        var node = JsonNode.Parse(x.Snapshot)!.AsObject();
        // Favorite status is mutable during a test, unlike the question snapshot.
        node["favorite"] = x.Question.Favorite;
        var options = node["options"]!.AsArray();
        var ordered = new JsonArray();
        foreach (var id in x.OptionOrder)
        {
            var o = options.Single(o => o!["id"]!.GetValue<int>() == id)!.DeepClone();
            if (!reveal)
                o["isCorrect"] = null;
            ordered.Add(o);
        }
        node["options"] = ordered;
        if (!reveal)
        {
            node["explanation"] = null;
            node["images"] = new JsonArray(
                node["images"]!
                    .AsArray()
                    .Where(i => !i!["explanation"]!.GetValue<bool>())
                    .Select(i => i!.DeepClone())
                    .ToArray()
            );
        }
        return node;
    }

    static object View(TestSession s)
    {
        var active = s.Questions.Where(x => !Excluded(s, x)).ToList();
        var correct = active.Count(x => x.SelectedOptionId == x.CorrectOptionId);
        var wrong = active.Count(x => x.SelectedOptionId.HasValue) - correct;
        return new
        {
            s.Id,
            s.Mode,
            s.StartedAt,
            s.CompletedAt,
            s.CurrentIndex,
            questions = s
                .Questions.OrderBy(x => x.Position)
                .Select(x => new
                {
                    x.QuestionId,
                    x.Position,
                    x.Answered,
                    x.SelectedOptionId,
                    excluded = Excluded(s, x),
                    question = Snapshot(
                        x,
                        s.CompletedAt.HasValue || s.Mode == "Öğrenme" && x.Answered
                    ),
                }),
            result = s.CompletedAt.HasValue
                ? new
                {
                    correct,
                    wrong,
                    blank = active.Count - correct - wrong,
                    net = correct - wrong / 4m,
                    success = active.Count > 0 ? (decimal?)correct * 100 / active.Count : null,
                    excluded = s.Questions.Count - active.Count,
                    topics = active
                        .GroupBy(x => new { x.Question.TopicId, x.Question.Topic.Name })
                        .OrderBy(g => g.Key.Name)
                        .Select(g => new
                        {
                            topicId = g.Key.TopicId,
                            topic = g.Key.Name,
                            total = g.Count(),
                            correct = g.Count(x => x.SelectedOptionId == x.CorrectOptionId),
                            wrong = g.Count(x =>
                                x.SelectedOptionId.HasValue
                                && x.SelectedOptionId != x.CorrectOptionId
                            ),
                            blank = g.Count(x => !x.SelectedOptionId.HasValue),
                            success = (decimal?)g.Count(x =>
                                x.SelectedOptionId == x.CorrectOptionId
                            ) * 100 / g.Count(),
                        }),
                }
                : null,
        };
    }
}
