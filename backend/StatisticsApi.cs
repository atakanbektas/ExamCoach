using Microsoft.EntityFrameworkCore;

namespace ExamCoach;

public static class StatisticsApi
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/statistics", async (AppDb db, string? period) =>
        {
            var subjects = await db.Subjects.ToListAsync();
            var topics = await db.Topics.Where(x => x.ParentTopicId == null).ToListAsync();
            var videos = await db
                .Videos.Include(x => x.Topic)
                .Include(x => x.Teacher)
                .ToListAsync();
            var questions = await db.Questions.Where(x => !x.Deleted).ToListAsync();
            var allAttempts = await db
                .QuestionAttempts.Include(x => x.Question)
                    .ThenInclude(x => x.Topic)
                .OrderBy(x => x.At)
                .ToListAsync();
            var attempts = allAttempts
                .Where(x => !x.Question.Deleted && x.Question.Status != "Saçma soru")
                .ToList();
            var logs = await db
                .VideoWatchLogs.Include(x => x.Video)
                    .ThenInclude(x => x.Topic)
                .ToListAsync();
            var today = Study.Day(DateTimeOffset.UtcNow);
            var periodDays = int.TryParse(period, out var parsedDays)
                ? Math.Clamp(parsedDays, 1, 3650)
                : 7;
            var allTime = string.Equals(period, "all", StringComparison.OrdinalIgnoreCase);
            var periodStart = allTime ? (DateOnly?)null : today.AddDays(-(periodDays - 1));
            var periodAttempts = attempts
                .Where(x => !periodStart.HasValue || Study.Day(x.At) >= periodStart.Value)
                .ToList();
            var periodAllAttempts = allAttempts
                .Where(x => !periodStart.HasValue || Study.Day(x.At) >= periodStart.Value)
                .ToList();
            var periodLogs = logs
                .Where(x => !periodStart.HasValue || Study.Day(x.At) >= periodStart.Value)
                .ToList();
            var daysStart = periodStart ?? periodAllAttempts
                .Select(x => Study.Day(x.At))
                .Concat(periodLogs.Select(x => Study.Day(x.At)))
                .DefaultIfEmpty(today)
                .Min();
            var daysCount = today.DayNumber - daysStart.DayNumber + 1;
            var s = await db.Settings.SingleAsync();
            decimal total = videos.Sum(x => x.DurationMinutes),
                watched = videos.Sum(x => x.WatchedMinutes);
            var goals = await db.StudyGoals.ToListAsync();
            object Counts(IEnumerable<Question> qs)
            {
                var a = qs.ToList();
                return new
                {
                    total = a.Count,
                    @new = a.Count(x => x.Status == "Yeni"),
                    known = a.Count(x => x.Status == "Bildim"),
                    wrong = a.Count(x => x.Status == "Bilemedim"),
                    rejected = a.Count(x => x.Status == "Saçma soru"),
                };
            }
            object Perf(IEnumerable<QuestionAttempt> xs)
            {
                var a = xs.ToList();
                return new
                {
                    total = a.Count,
                    correct = a.Count(x => x.Correct),
                    wrong = a.Count(x => !x.Correct),
                    unique = a.Select(x => x.QuestionId).Distinct().Count(),
                    success = a.Count > 0
                        ? (decimal?)a.Count(x => x.Correct) * 100 / a.Count
                        : null,
                };
            }
            return Results.Ok(
                new
                {
                    totalMinutes = total,
                    watchedMinutes = watched,
                    remainingMinutes = total - watched,
                    progress = Study.Progress(watched, total),
                    estimatedFinish = today.AddDays(
                        (int)Math.Ceiling((total - watched) / s.DailyVideoMinutes)
                    ),
                    todayMinutes = logs.Where(x => Study.Day(x.At) == today).Sum(x => x.Minutes),
                    todayQuestions = allAttempts.Count(x => Study.Day(x.At) == today),
                    dailyVideoTarget = s.DailyVideoMinutes,
                    dailyQuestionTarget = s.DailyQuestions,
                    questionCounts = Counts(questions),
                    performance = Perf(attempts),
                    totalTests = await db.TestSessions.CountAsync(x => x.CompletedAt != null),
                    subjects = subjects.Select(sub =>
                    {
                        var vv = videos.Where(x => x.Topic.SubjectId == sub.Id).ToList();
                        var tids = topics
                            .Where(x => x.SubjectId == sub.Id)
                            .Select(x => x.Id)
                            .ToHashSet();
                        return new
                        {
                            sub.Id,
                            sub.Name,
                            sub.Active,
                            sub.QuestionGoal,
                            totalMinutes = vv.Sum(x => x.DurationMinutes),
                            watchedMinutes = vv.Sum(x => x.WatchedMinutes),
                            progress = vv.Count > 0
                                ? (decimal?)
                                    Study.Progress(
                                        vv.Sum(x => x.WatchedMinutes),
                                        vv.Sum(x => x.DurationMinutes)
                                    )
                                : null,
                            questions = Counts(questions.Where(x => tids.Contains(x.TopicId))),
                            performance = Perf(
                                attempts.Where(x => tids.Contains(x.Question.TopicId))
                            ),
                            periodPerformance = Perf(
                                periodAttempts.Where(x => tids.Contains(x.Question.TopicId))
                            ),
                        };
                    }),
                    topics = topics.Select(t => new
                    {
                        t.Id,
                        t.Name,
                        t.SubjectId,
                        t.ParentTopicId,
                        performance = Perf(attempts.Where(x => x.Question.TopicId == t.Id)),
                        periodPerformance = Perf(
                            periodAttempts.Where(x => x.Question.TopicId == t.Id)
                        ),
                        questions = Counts(questions.Where(x => x.TopicId == t.Id)),
                        totalMinutes = videos
                            .Where(x => x.TopicId == t.Id)
                            .Sum(x => x.DurationMinutes),
                        watchedMinutes = videos
                            .Where(x => x.TopicId == t.Id)
                            .Sum(x => x.WatchedMinutes),
                    }),
                    teachers = videos
                        .GroupBy(x => x.Teacher.Name)
                        .Select(g => new
                        {
                            name = g.Key,
                            count = g.Count(),
                            totalMinutes = g.Sum(x => x.DurationMinutes),
                            watchedMinutes = g.Sum(x => x.WatchedMinutes),
                            progress = Study.Progress(
                                g.Sum(x => x.WatchedMinutes),
                                g.Sum(x => x.DurationMinutes)
                            ),
                        }),
                    periodStats = new
                    {
                        questions = periodAllAttempts.Count,
                        correct = periodAttempts.Count(x => x.Correct),
                        wrong = periodAttempts.Count(x => !x.Correct),
                        minutes = periodLogs.Sum(x => x.Minutes),
                    },
                    days = Enumerable
                        .Range(0, Math.Max(1, daysCount))
                        .Select(i => daysStart.AddDays(i))
                        .Select(day => new
                        {
                            date = day,
                            questions = periodAllAttempts.Count(x => Study.Day(x.At) == day),
                            correct = periodAttempts.Count(x => Study.Day(x.At) == day && x.Correct),
                            wrong = periodAttempts.Count(x => Study.Day(x.At) == day && !x.Correct),
                            minutes = periodLogs.Where(x => Study.Day(x.At) == day).Sum(x => x.Minutes),
                        }),
                    hardestQuestions = attempts
                        .Where(x => !x.Correct)
                        .GroupBy(x => new { x.QuestionId, x.Question.Text })
                        .OrderByDescending(g => g.Count())
                        .Take(20)
                        .Select(g => new
                        {
                            id = g.Key.QuestionId,
                            text = g.Key.Text,
                            wrong = g.Count(),
                        }),
                    periodHardestQuestions = periodAttempts
                        .Where(x => !x.Correct)
                        .GroupBy(x => new { x.QuestionId, x.Question.Text })
                        .OrderByDescending(g => g.Count())
                        .Take(20)
                        .Select(g => new
                        {
                            id = g.Key.QuestionId,
                            text = g.Key.Text,
                            wrong = g.Count(),
                        }),
                    goals = goals.Select(g =>
                    {
                        var start =
                            g.Period == "Aylık" ? new DateOnly(today.Year, today.Month, 1)
                            : g.Period == "Haftalık"
                                ? today.AddDays(-(((int)today.DayOfWeek + 6) % 7))
                            : today;
                        return new
                        {
                            g.Id,
                            g.SubjectId,
                            g.Period,
                            g.Metric,
                            g.Target,
                            achieved = g.Metric == "Soru"
                                ? allAttempts.Count(x =>
                                    Study.Day(x.At) >= start
                                    && (
                                        !g.SubjectId.HasValue
                                        || x.Question.Topic.SubjectId == g.SubjectId
                                    )
                                )
                                : logs.Where(x =>
                                        Study.Day(x.At) >= start
                                        && (
                                            !g.SubjectId.HasValue
                                            || x.Video.Topic.SubjectId == g.SubjectId
                                        )
                                    )
                                    .Sum(x => x.Minutes),
                        };
                    }),
                }
            );
        });
    }
}
