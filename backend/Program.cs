using System.Data;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using ExamCoach;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using MimeKit;

var builder = WebApplication.CreateBuilder(args);
var storage = Path.GetFullPath(builder.Configuration["StoragePath"] ?? "storage");
Directory.CreateDirectory(storage);
builder.Services.AddDbContext<AppDb>(o =>
    o.UseNpgsql(
        builder.Configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("ConnectionStrings__Default gerekli.")
    )
);
builder
    .Services.AddDataProtection()
    .PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(storage, "keys")))
    .SetApplicationName("KPSS2028");
builder.Services.AddSingleton<PasswordHasher<User>>();
builder
    .Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.Name = "kpss.session";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        o.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        o.ExpireTimeSpan = TimeSpan.FromHours(12);
        o.SlidingExpiration = true;
        o.Events.OnRedirectToLogin = c =>
        {
            c.Response.StatusCode = 401;
            return Task.CompletedTask;
        };
        o.Events.OnRedirectToAccessDenied = c =>
        {
            c.Response.StatusCode = 403;
            return Task.CompletedTask;
        };
        o.Events.OnValidatePrincipal = async c =>
        {
            var db = c.HttpContext.RequestServices.GetRequiredService<AppDb>();
            if (
                !await db.Users.AnyAsync(u =>
                    u.SecurityStamp == c.Principal!.FindFirstValue("stamp")
                )
            )
            {
                c.RejectPrincipal();
                await c.HttpContext.SignOutAsync();
            }
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("login", c =>
        RateLimitPartition.GetFixedWindowLimiter(
            c.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ =>
                new()
                {
                    PermitLimit = 5,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                }
        )
    );
    o.AddPolicy("password-reset", c =>
        RateLimitPartition.GetFixedWindowLimiter(
            c.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new() { PermitLimit = 3, Window = TimeSpan.FromMinutes(15), QueueLimit = 0 }
        )
    );
});
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.ReferenceHandler = System
        .Text
        .Json
        .Serialization
        .ReferenceHandler
        .IgnoreCycles
);
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 55 * 1024 * 1024);
var app = builder.Build();
var passwordResetSettings = builder.Configuration.GetSection("PasswordReset");
bool PasswordResetConfigured()
{
    var host = passwordResetSettings["SmtpHost"]!;
    var username = passwordResetSettings["SmtpUsername"]!;
    var smtpPassword = passwordResetSettings["SmtpPassword"]!;
    var recoveryEmail = passwordResetSettings["RecoveryEmail"]!;
    var senderEmail = passwordResetSettings["SenderEmail"] ?? username;
    var publicBaseUrl = passwordResetSettings["PublicBaseUrl"]!;
    var port = int.TryParse(passwordResetSettings["SmtpPort"], out var configuredPort)
        ? configuredPort
        : 587;
    return !string.IsNullOrWhiteSpace(host)
        && !string.IsNullOrWhiteSpace(username)
        && !string.IsNullOrWhiteSpace(smtpPassword)
        && !string.IsNullOrWhiteSpace(recoveryEmail)
        && !string.IsNullOrWhiteSpace(senderEmail)
        && Uri.TryCreate(publicBaseUrl, UriKind.Absolute, out var publicUri)
        && publicUri.Scheme == Uri.UriSchemeHttps
        && port is >= 1 and <= 65535;
}
app.Use(
    async (c, next) =>
    {
        c.Response.Headers.XContentTypeOptions = "nosniff";
        c.Response.Headers["Referrer-Policy"] = "same-origin";
        c.Response.Headers.CacheControl = "no-store";
        if (
            c.Request.Path.StartsWithSegments("/api")
            && c.Request.Method is not ("GET" or "HEAD" or "OPTIONS")
            && c.Request.Headers["X-Requested-With"] != "KPSS2028"
        )
        {
            c.Response.StatusCode = 403;
            await c.Response.WriteAsJsonAsync(new { error = "Geçersiz istek kaynağı." });
            return;
        }
        try
        {
            await next();
        }
        catch (ArgumentException e)
        {
            if (!c.Response.HasStarted)
            {
                c.Response.StatusCode = 400;
                await c.Response.WriteAsJsonAsync(new { error = e.Message });
            }
        }
        catch (System.IO.InvalidDataException)
        {
            if (!c.Response.HasStarted)
            {
                c.Response.StatusCode = 400;
                await c.Response.WriteAsJsonAsync(
                    new { error = "Dosya içeriği geçersiz veya bozuk." }
                );
            }
        }
        catch (DbUpdateException)
        {
            if (!c.Response.HasStarted)
            {
                c.Response.StatusCode = 409;
                await c.Response.WriteAsJsonAsync(
                    new { error = "Kayıt çakışması veya ilişkili kayıt var. Sayfayı yenileyin." }
                );
            }
        }
    }
);
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapGet("/api/health", async (AppDb db) =>
    Results.Ok(new { status = await db.Database.CanConnectAsync() ? "ok" : "error" })
);
app.MapPost(
        "/api/auth/login",
        async (LoginInput input, AppDb db, PasswordHasher<User> hasher, HttpContext ctx) =>
        {
            var u = await db.Users.SingleOrDefaultAsync(x => x.Username == input.Username);
            if (
                u == null
                || hasher.VerifyHashedPassword(u, u.PasswordHash, input.Password)
                    == PasswordVerificationResult.Failed
            )
                return Results.Json(
                    new { error = "Kullanıcı adı veya şifre hatalı." },
                    statusCode: 401
                );
            await ctx.SignInAsync(
                new ClaimsPrincipal(
                    new ClaimsIdentity(
                        [
                            new(ClaimTypes.NameIdentifier, u.Id.ToString()),
                            new(ClaimTypes.Name, u.Username),
                            new("stamp", u.SecurityStamp),
                        ],
                        CookieAuthenticationDefaults.AuthenticationScheme
                    )
                )
            );
            return Results.Ok(new { u.Username });
        }
    )
    .RequireRateLimiting("login");
app.MapGet("/api/auth/password-reset/availability", () =>
    Results.Ok(new { available = PasswordResetConfigured() })
);
app.MapPost("/api/auth/password-reset/request", async (AppDb db, ILogger<Program> logger, HttpContext context) =>
{
    var host = passwordResetSettings["SmtpHost"]!;
    var username = passwordResetSettings["SmtpUsername"]!;
    var smtpPassword = passwordResetSettings["SmtpPassword"]!;
    var recoveryEmail = passwordResetSettings["RecoveryEmail"]!;
    var senderEmail = passwordResetSettings["SenderEmail"] ?? username;
    var senderName = passwordResetSettings["SenderName"] ?? "KPSS 2028";
    var publicBaseUrl = passwordResetSettings["PublicBaseUrl"]!;
    var port = int.TryParse(passwordResetSettings["SmtpPort"], out var configuredPort)
        ? configuredPort
        : 587;
    if (!PasswordResetConfigured() || !Uri.TryCreate(publicBaseUrl, UriKind.Absolute, out var publicUri))
        return Results.Json(
            new { error = "Şifre kurtarma e-postası henüz yapılandırılmamış." },
            statusCode: StatusCodes.Status503ServiceUnavailable
        );

    var user = await db.Users.SingleOrDefaultAsync();
    if (user == null)
        return Results.Ok(new { message = "Eğer hesap kurtarma ayarlıysa, bağlantı e-posta adresine gönderildi." });

    var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
        .TrimEnd('=')
        .Replace('+', '-')
        .Replace('/', '_');
    user.PasswordResetTokenHash = Convert.ToHexString(
        SHA256.HashData(Encoding.UTF8.GetBytes(token))
    );
    user.PasswordResetExpiresAt = DateTimeOffset.UtcNow.AddMinutes(30);
    await db.SaveChangesAsync();

    var resetUrl = new Uri(publicUri, "/?reset=" + Uri.EscapeDataString(token)).ToString();
    var message = new MimeMessage();
    message.From.Add(new MailboxAddress(senderName, senderEmail));
    message.To.Add(MailboxAddress.Parse(recoveryEmail));
    message.Subject = "KPSS 2028 şifre sıfırlama";
    message.Body = new BodyBuilder
    {
        TextBody = $"Şifreni yenilemek için bu bağlantıyı 30 dakika içinde aç: {resetUrl}\n\nBu isteği sen yapmadıysan e-postayı yok say.",
        HtmlBody = $"<p>KPSS 2028 hesabının şifresini yenilemek için aşağıdaki bağlantıyı 30 dakika içinde aç:</p><p><a href=\"{resetUrl}\">Şifremi yenile</a></p><p>Bu isteği sen yapmadıysan bu e-postayı yok say.</p>",
    }.ToMessageBody();
    try
    {
        using var smtp = new SmtpClient();
        var socketOptions = port == 465
            ? SecureSocketOptions.SslOnConnect
            : SecureSocketOptions.StartTls;
        await smtp.ConnectAsync(host, port, socketOptions, context.RequestAborted);
        await smtp.AuthenticateAsync(username, smtpPassword, context.RequestAborted);
        await smtp.SendAsync(new SendRequest(message), context.RequestAborted);
        await smtp.DisconnectAsync(true, context.RequestAborted);
        return Results.Ok(new { message = "Eğer hesap kurtarma ayarlıysa, bağlantı e-posta adresine gönderildi." });
    }
    catch
    {
        user.PasswordResetTokenHash = null;
        user.PasswordResetExpiresAt = null;
        await db.SaveChangesAsync();
        logger.LogError("Password reset email delivery failed.");
        return Results.Json(
            new { error = "Şifre sıfırlama e-postası gönderilemedi. Ayarlar kontrol edilip tekrar denenmeli." },
            statusCode: StatusCodes.Status503ServiceUnavailable
        );
    }
}).RequireRateLimiting("password-reset");
app.MapPost("/api/auth/password-reset/confirm", async (
    PasswordResetInput input,
    AppDb db,
    PasswordHasher<User> hasher,
    HttpContext context
) =>
{
    if (string.IsNullOrEmpty(input.NewPassword) || input.NewPassword.Length is < 12 or > 128)
        return Results.BadRequest(new { error = "Yeni şifre 12–128 karakter olmalı." });
    if (string.IsNullOrWhiteSpace(input.Token) || input.Token.Length > 128)
        return Results.BadRequest(new { error = "Bağlantı geçersiz veya süresi dolmuş." });
    await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
    var user = await db.Users.SingleOrDefaultAsync();
    if (user?.PasswordResetTokenHash == null
        || !user.PasswordResetExpiresAt.HasValue
        || user.PasswordResetExpiresAt.Value <= DateTimeOffset.UtcNow)
        return Results.BadRequest(new { error = "Bağlantı geçersiz veya süresi dolmuş." });
    var suppliedHash = SHA256.HashData(Encoding.UTF8.GetBytes(input.Token));
    var expectedHash = Convert.FromHexString(user.PasswordResetTokenHash);
    if (!CryptographicOperations.FixedTimeEquals(suppliedHash, expectedHash))
        return Results.BadRequest(new { error = "Bağlantı geçersiz veya süresi dolmuş." });

    user.PasswordHash = hasher.HashPassword(user, input.NewPassword);
    user.SecurityStamp = Guid.NewGuid().ToString();
    user.PasswordResetTokenHash = null;
    user.PasswordResetExpiresAt = null;
    await db.SaveChangesAsync();
    await transaction.CommitAsync();
    await context.SignOutAsync();
    return Results.Ok(new { message = "Şifre yenilendi. Yeni şifrenle giriş yapabilirsin." });
}).RequireRateLimiting("password-reset");
var api = app.MapGroup("/api").RequireAuthorization();
api.MapGet("/auth/me", (HttpContext c) => new { username = c.User.Identity!.Name });
api.MapPost("/auth/logout", async (HttpContext c) =>
{
    await c.SignOutAsync();
    return Results.Ok();
});
api.MapPost(
    "/auth/password",
    async (PasswordInput p, AppDb db, PasswordHasher<User> h, HttpContext c) =>
    {
        var u = await db.Users.SingleAsync();
        if (
            h.VerifyHashedPassword(u, u.PasswordHash, p.CurrentPassword)
            == PasswordVerificationResult.Failed
        )
            return Results.BadRequest(new { error = "Mevcut şifre hatalı." });
        if (p.NewPassword.Length < 12)
            return Results.BadRequest(new { error = "Yeni şifre en az 12 karakter olmalı." });
        u.PasswordHash = h.HashPassword(u, p.NewPassword);
        u.SecurityStamp = Guid.NewGuid().ToString();
        await db.SaveChangesAsync();
        await c.SignOutAsync();
        return Results.Ok();
    }
);
api.MapGet("/catalog", async (AppDb db) =>
    new
    {
        subjects = await db.Subjects.OrderBy(x => x.Id).ToListAsync(),
        topics = await db
            .Topics.Where(x => x.ParentTopicId == null).OrderBy(x => x.Id)
            .Select(x => new
            {
                x.Id,
                x.SubjectId,
                x.ParentTopicId,
                x.Name,
                x.Description,
                x.Active,
            })
            .ToListAsync(),
        teachers = await db.Teachers.ToListAsync(),
    }
);
api.MapPost("/subjects", async (SubjectInput i, AppDb db) =>
{
    if (string.IsNullOrWhiteSpace(i.Name) || i.QuestionGoal < 0)
        return Results.BadRequest();
    var s = new Subject
    {
        Name = i.Name.Trim(),
        Active = i.Active,
        QuestionGoal = i.QuestionGoal,
    };
    db.Subjects.Add(s);
    await db.SaveChangesAsync();
    return Results.Ok(s);
});
api.MapPut("/subjects/{id:int}", async (int id, SubjectInput i, AppDb db) =>
{
    var s = await db.Subjects.FindAsync(id);
    if (s == null)
        return Results.NotFound();
    if (string.IsNullOrWhiteSpace(i.Name) || i.QuestionGoal < 0)
        return Results.BadRequest();
    s.Name = i.Name.Trim();
    s.Active = i.Active;
    s.QuestionGoal = i.QuestionGoal;
    await db.SaveChangesAsync();
    return Results.Ok(s);
});
async Task<IResult> SaveTopic(int? id, TopicInput i, AppDb db)
{
    if (string.IsNullOrWhiteSpace(i.Name) || !await db.Subjects.AnyAsync(x => x.Id == i.SubjectId))
        return Results.BadRequest();
    if (i.ParentTopicId.HasValue)
        return Results.BadRequest(new { error = "Alt konu kullanılmıyor. Bir ana konu seçin." });
    var t = id.HasValue ? await db.Topics.FindAsync(id.Value) : new Topic();
    if (t == null || t.ParentTopicId.HasValue)
        return Results.NotFound();
    if (id.HasValue && t.SubjectId != i.SubjectId)
        return Results.BadRequest(new { error = "Mevcut konunun dersi değiştirilemez." });
    t.SubjectId = i.SubjectId;
    t.ParentTopicId = i.ParentTopicId;
    t.Name = i.Name.Trim();
    t.Description = i.Description;
    t.Active = i.Active;
    if (!id.HasValue)
        db.Topics.Add(t);
    await db.SaveChangesAsync();
    return Results.Ok(new { t.Id });
}
api.MapPost("/topics", (TopicInput i, AppDb db) => SaveTopic(null, i, db));
api.MapPut("/topics/{id:int}", (int id, TopicInput i, AppDb db) => SaveTopic(id, i, db));
api.MapGet("/videos", async (AppDb db) =>
    await db
        .Videos.Include(x => x.Topic)
        .Include(x => x.Teacher)
        .OrderBy(x => x.TeacherId)
        .ThenBy(x => x.Sequence)
        .Select(x => new
        {
            x.Id,
            x.TopicId,
            subjectId = x.Topic.SubjectId,
            x.TeacherId,
            teacher = x.Teacher.Name,
            topic = x.Topic.Name,
            x.Sequence,
            x.Title,
            x.DurationMinutes,
            x.WatchedMinutes,
            x.Status,
            x.Note,
            x.WatchedAt,
            x.Url,
            x.LinkType,
        })
        .ToListAsync()
);
api.MapPut("/videos/{id:int}", async (int id, VideoInput i, AppDb db) =>
{
    var v = await db.Videos.FindAsync(id);
    if (v == null)
        return Results.NotFound();
    if (
        i.Status is not ("Bekliyor" or "İzleniyor" or "İzlendi" or "Tekrar izlenecek")
        || i.WatchedMinutes < 0
        || i.WatchedMinutes > v.DurationMinutes
    )
        return Results.BadRequest(new { error = "Geçersiz süre veya durum." });
    var minutes = i.Status == "İzlendi" ? v.DurationMinutes : i.WatchedMinutes;
    var delta = minutes - v.WatchedMinutes;
    var recordedAt = i.WatchedAt?.ToUniversalTime() ?? DateTimeOffset.UtcNow;
    if (delta != 0)
        db.VideoWatchLogs.Add(
            new()
            {
                VideoId = id,
                Minutes = delta,
                At = recordedAt,
            }
        );
    v.WatchedMinutes = minutes;
    v.Status = i.Status;
    v.Note = i.Note;
    v.WatchedAt = recordedAt;
    if (i.Status == "İzlendi")
    {
        var day = Study.Day(recordedAt);
        var localStart = day.ToDateTime(TimeOnly.MinValue);
        var nextLocalStart = day.AddDays(1).ToDateTime(TimeOnly.MinValue);
        var fromUtc = new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(localStart, Study.Zone));
        var untilUtc = new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(nextLocalStart, Study.Zone));
        var alreadyLogged = await db.VideoWatchLogs
            .Where(x => x.VideoId == id && x.At >= fromUtc && x.At < untilUtc)
            .SumAsync(x => (decimal?)x.Minutes) ?? 0m;
        alreadyLogged += delta;
        var completionCredit = Math.Max(0m, v.DurationMinutes - alreadyLogged);
        if (completionCredit > 0)
            db.VideoWatchLogs.Add(new() { VideoId = id, Minutes = completionCredit, At = recordedAt });
    }
    await db.SaveChangesAsync();
    return Results.Ok(v);
});
api.MapPost("/videos/{id:int}/watch", async (int id, VideoWatchInput input, AppDb db) =>
{
    if (input.Seconds <= 0 || input.Seconds > 60)
        return Results.BadRequest(new { error = "İzleme aralığı geçersiz." });
    var video = await db.Videos.FindAsync(id);
    if (video == null)
        return Results.NotFound();
    var minutes = input.Seconds / 60m;
    var progressMinutes = Math.Min(minutes, Math.Max(0, video.DurationMinutes - video.WatchedMinutes));
    var now = DateTimeOffset.UtcNow;
    video.WatchedMinutes += progressMinutes;
    if (video.WatchedMinutes >= video.DurationMinutes)
        video.Status = "İzlendi";
    else if (video.Status != "İzlendi")
        video.Status = "İzleniyor";
    video.WatchedAt = now;
    db.VideoWatchLogs.Add(new VideoWatchLog { VideoId = id, Minutes = minutes, At = now });
    await db.SaveChangesAsync();
    return Results.Ok(new { video.WatchedMinutes, video.Status });
});
api.MapGet("/workbook/report", (AppDb db) => WorkbookImport.Report(db));
api.MapGet("/workbook/records", async (AppDb db) =>
    await db.WorkbookRecords.OrderBy(x => x.Id).ToListAsync()
);
api.MapPost("/workbook/import", async (HttpRequest req, AppDb db) =>
{
    var form = await req.ReadFormAsync();
    var f = form.Files.GetFile("file");
    if (f == null || f.Length > 10 * 1024 * 1024)
        return Results.BadRequest();
    using var s = f.OpenReadStream();
    return Results.Ok(await WorkbookImport.Import(db, s));
});
api.MapGet(
    "/questions",
    async (
        string? search,
        string? status,
        int? topicId,
        int? subjectId,
        bool? favorite,
        int? page,
        int? pageSize,
        AppDb db
    ) =>
    {
        var q = Study.Full(db).Where(x => !x.Deleted);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern =
                "%"
                + search.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_")
                + "%";
            q = q.Where(x =>
                EF.Functions.ILike(x.Text, pattern)
                || EF.Functions.ILike(x.Tags, pattern)
                || EF.Functions.ILike(x.Source, pattern)
            );
        }
        if (status != null)
            q = q.Where(x => x.Status == status);
        else
            q = q.Where(x => x.Status != "Saçma soru");
        if (subjectId.HasValue)
            q = q.Where(x => x.Topic.SubjectId == subjectId);
        if (topicId.HasValue)
        {
            var ids = await Study.Descendants(db, [topicId.Value]);
            q = q.Where(x => ids.Contains(x.TopicId));
        }
        if (favorite == true)
            q = q.Where(x => x.Favorite);
        q = q.OrderByDescending(x => x.Id);
        // Sayfalı istek: { items, total }. page verilmezse eski davranış (tüm liste).
        if (page.HasValue)
        {
            var size = Math.Clamp(pageSize ?? 50, 1, 200);
            var total = await q.CountAsync();
            var items = await q.Skip((Math.Max(page.Value, 1) - 1) * size).Take(size).ToListAsync();
            var allIds = await q.Select(x => x.Id).ToListAsync();
            return Results.Ok(
                new
                {
                    items = items.Select(x => Study.PublicQuestion(x, reveal: true)),
                    total,
                    ids = allIds,
                }
            );
        }
        return Results.Ok(
            (await q.ToListAsync()).Select(x => Study.PublicQuestion(x, reveal: true))
        );
    }
);
api.MapGet("/questions/{id:int}", async (int id, AppDb db) =>
{
    var q = await Study.Full(db).SingleOrDefaultAsync(x => x.Id == id && !x.Deleted);
    return q == null ? Results.NotFound() : Results.Ok(Study.PublicQuestion(q, reveal: true));
});
api.MapPost("/questions", async (QuestionInput i, AppDb db) =>
{
    var error = await Study.Validate(db, i);
    if (error != null)
        return Results.BadRequest(new { error });
    var fingerprint = await Study.FingerprintAsync(db, i);
    if (await db.Questions.AnyAsync(x => x.Fingerprint == fingerprint))
        return Results.Conflict(new { error = "Aynı soru zaten mevcut." });
    var q = Study.NewQuestion(i);
    q.Fingerprint = fingerprint;
    db.Questions.Add(q);
    await db.SaveChangesAsync();
    return Results.Ok(new { q.Id });
});
api.MapPut("/questions/{id:int}", async (int id, QuestionInput i, AppDb db) =>
{
    var q = await Study.Full(db).SingleOrDefaultAsync(x => x.Id == id && !x.Deleted);
    if (q == null)
        return Results.NotFound();
    var error = await Study.Validate(db, i);
    if (error != null)
        return Results.BadRequest(new { error });
    if (
        await db.TestSessionQuestions.AnyAsync(x =>
            x.QuestionId == id && x.TestSession.CompletedAt == null
        )
    )
        return Results.Conflict(
            new { error = "Bu soru devam eden bir testte. Önce testi tamamlayın." }
        );
    q.TopicId = i.TopicId;
    q.Text = i.Text;
    q.Explanation = i.Explanation;
    q.Type = i.Type;
    q.Shuffle = i.Type == "Metin" && i.Shuffle;
    q.Source = i.Source;
    q.Difficulty = i.Difficulty;
    q.Tags = i.Tags;
    q.Fingerprint = await Study.FingerprintAsync(db, i);
    for (int p = 0; p < 5; p++)
    {
        var o = q.Options.Single(x => x.Position == p);
        o.Text = i.Options[p].Text;
        o.IsCorrect = i.Options[p].IsCorrect;
    }
    db.RemoveRange(q.Images);
    q.Images = i
        .Images.Select(x => new QuestionImage
        {
            StoredFileId = x.FileId,
            Explanation = x.Explanation,
        })
        .ToList();
    await db.SaveChangesAsync();
    return Results.Ok();
});
api.MapPost("/questions/bulk", async (BulkInput i, AppDb db) =>
{
    if (
        i.Action == "move"
        && (!i.TopicId.HasValue || !await db.Topics.AnyAsync(x => x.Id == i.TopicId && x.ParentTopicId == null))
    )
        return Results.BadRequest();
    if (i.Action == "status" && i.Status is not ("Yeni" or "Bildim" or "Bilemedim" or "Saçma soru"))
        return Results.BadRequest();
    if (i.Action is not ("status" or "move" or "delete" or "favorite"))
        return Results.BadRequest();
    var qs = await db.Questions.Where(x => i.Ids.Contains(x.Id)).ToListAsync();
    foreach (var q in qs)
    {
        if (i.Action == "status")
        {
            q.Status = i.Status!;
            q.RejectionReason = i.Reason ?? "";
        }
        if (i.Action == "move")
            q.TopicId = i.TopicId!.Value;
        if (i.Action == "delete")
            q.Deleted = true;
        if (i.Action == "favorite")
            q.Favorite = !q.Favorite;
    }
    await db.SaveChangesAsync();
    return Results.Ok(new { count = qs.Count });
});
api.MapGet("/questions/{id:int}/history", async (int id, AppDb db) =>
{
    var attempts = await db
        .QuestionAttempts.Where(x => x.QuestionId == id)
        .OrderByDescending(x => x.At)
        .ToListAsync();
    var review = await db.ReviewSchedules.SingleOrDefaultAsync(x => x.QuestionId == id);
    return new
    {
        attempts = attempts.Select(x => new
        {
            x.Id,
            x.At,
            x.Correct,
            x.SelectedOptionId,
            x.Source,
        }),
        total = attempts.Count,
        correct = attempts.Count(x => x.Correct),
        wrong = attempts.Count(x => !x.Correct),
        first = attempts.LastOrDefault()?.At,
        last = attempts.FirstOrDefault()?.At,
        streak = review?.Streak ?? 0,
        due = review?.DueAt,
    };
});
api.MapGet("/review", async (string? kind, int? exclude, AppDb db) =>
{
    var settings = await db.Settings.SingleAsync();
    if (kind == "due" && !settings.SpacedReview)
        return Results.Ok(new { question = (object?)null });
    var qs = Study
        .Full(db)
        .Where(x =>
            !x.Deleted
            && x.Status != "Saçma soru"
            && x.Topic.Active
            && x.Topic.Subject.Active
            && x.Id != exclude
        );
    qs =
        kind == "due"
            ? qs.Where(x => x.Review != null && x.Review.DueAt <= DateTimeOffset.UtcNow)
            : qs.Where(x => x.Status == "Bilemedim");
    var q = await qs.OrderByDescending(x => x.Attempts.Count(a => !a.Correct))
        .ThenBy(x => x.Review!.DueAt)
        .FirstOrDefaultAsync();
    return Results.Ok(
        new { question = q == null ? null : Study.PublicQuestion(q, Study.Order(q)) }
    );
});
api.MapPost("/review/{id:int}/answer", async (int id, AnswerInput i, AppDb db) =>
{
    await using var tx = await db.Database.BeginTransactionAsync();
    var q = await Study
        .Full(db)
        .SingleOrDefaultAsync(x => x.Id == id && !x.Deleted && x.Status != "Saçma soru");
    if (q == null)
        return Results.NotFound();
    await Study.Attempt(db, q, i.OptionId);
    await db.SaveChangesAsync();
    await tx.CommitAsync();
    return Results.Ok(Study.PublicQuestion(q, reveal: true));
});
api.MapGet("/settings", async (AppDb db) => await db.Settings.SingleAsync());
api.MapPut("/settings", async (AppSetting i, AppDb db) =>
{
    if (
        i.DailyQuestions < 1
        || i.DailyVideoMinutes < 1
        || i.WrongMinutes < 1
        || i.ReviewDays.Length < 1
        || i.ReviewDays.Length > 20
        || i.ReviewDays.Any(x => x < 1 || x > 3650)
    )
        return Results.BadRequest(new { error = "Hedefler ve tekrar aralıkları pozitif olmalı." });
    var s = await db.Settings.SingleAsync();
    s.DailyQuestions = i.DailyQuestions;
    s.DailyVideoMinutes = i.DailyVideoMinutes;
    s.SpacedReview = i.SpacedReview;
    s.WrongMinutes = i.WrongMinutes;
    s.ReviewDays = i.ReviewDays;
    await db.SaveChangesAsync();
    return Results.Ok(s);
});
api.MapGet("/goals", async (AppDb db) => await db.StudyGoals.ToListAsync());
api.MapPost("/goals", async (StudyGoal g, AppDb db) =>
{
    if (
        g.Target < 1
        || g.Period is not ("Günlük" or "Haftalık" or "Aylık")
        || g.Metric is not ("Soru" or "Dakika")
        || g.SubjectId.HasValue && !await db.Subjects.AnyAsync(x => x.Id == g.SubjectId)
    )
        return Results.BadRequest();
    g.Id = 0;
    g.Subject = null;
    db.StudyGoals.Add(g);
    await db.SaveChangesAsync();
    return Results.Ok(g);
});
api.MapDelete("/goals/{id:int}", async (int id, AppDb db) =>
{
    await db.StudyGoals.Where(x => x.Id == id).ExecuteDeleteAsync();
    return Results.Ok();
});
api.MapGet("/topics/{id:int}/notes", async (int id, AppDb db) =>
    new
    {
        notes = await db
            .StudyNotes.Where(x => x.TopicId == id)
            .Select(x => new { x.Id, x.Text })
            .ToListAsync(),
        materials = await db
            .StudyMaterials.Where(x => x.TopicId == id)
            .Select(x => new
            {
                x.Id,
                x.Title,
                fileId = x.StoredFileId,
            })
            .ToListAsync(),
    }
);
api.MapPost("/topics/{id:int}/notes", async (int id, StudyNote n, AppDb db) =>
{
    if (!await db.Topics.AnyAsync(x => x.Id == id && x.ParentTopicId == null) || string.IsNullOrWhiteSpace(n.Text))
        return Results.BadRequest();
    var note = new StudyNote { TopicId = id, Text = n.Text };
    db.StudyNotes.Add(note);
    await db.SaveChangesAsync();
    return Results.Ok(new { note.Id });
});
api.MapDelete("/notes/{id:int}", async (int id, AppDb db) =>
{
    await db.StudyNotes.Where(x => x.Id == id).ExecuteDeleteAsync();
    return Results.Ok();
});
api.MapPost("/topics/{id:int}/materials", async (int id, StudyMaterial m, AppDb db) =>
{
    var topic = await db.Topics.SingleOrDefaultAsync(x => x.Id == id && x.ParentTopicId == null);
    if (
        topic == null
        || !await db.StoredFiles.AnyAsync(x =>
            x.Id == m.StoredFileId && x.ContentType == "application/pdf"
        )
    )
        return Results.BadRequest();
    var item = new StudyMaterial
    {
        TopicId = id,
        SubjectId = topic!.SubjectId,
        StoredFileId = m.StoredFileId,
        Title = m.Title,
    };
    db.StudyMaterials.Add(item);
    await db.SaveChangesAsync();
    return Results.Ok(new { item.Id });
});
api.MapGet("/subjects/{id:int}/materials", async (int id, AppDb db) =>
    await db.StudyMaterials.Where(x => x.SubjectId == id)
        .OrderByDescending(x => x.Id)
        .Select(x => new { x.Id, x.Title, fileId = x.StoredFileId, x.TopicId, x.FolderId,
            topic = x.Topic == null ? null : x.Topic.Name, size = x.StoredFile.Size })
        .ToListAsync()
);
api.MapGet("/materials", async (AppDb db) =>
    await db.StudyMaterials
        .OrderBy(x => x.Subject.Name)
        .ThenBy(x => x.Title)
        .Select(x => new
        {
            x.Id,
            x.SubjectId,
            subject = x.Subject.Name,
            x.TopicId,
            topic = x.Topic == null ? null : x.Topic.Name,
            x.FolderId,
            folder = x.Folder == null ? null : x.Folder.Name,
            x.Title,
            fileId = x.StoredFileId,
            size = x.StoredFile.Size,
        })
        .ToListAsync()
);
api.MapGet("/materials/folders", async (AppDb db) =>
    await db.MaterialFolders
        .OrderBy(x => x.Subject.Name)
        .ThenBy(x => x.Name)
        .Select(x => new
        {
            x.Id,
            x.SubjectId,
            subject = x.Subject.Name,
            x.TopicId,
            topic = x.Topic == null ? null : x.Topic.Name,
            x.ParentFolderId,
            x.Name,
            children = db.MaterialFolders.Count(y => y.ParentFolderId == x.Id),
            pdfCount = db.StudyMaterials.Count(y => y.FolderId == x.Id),
        })
        .ToListAsync()
);
api.MapPost("/materials/folders", async (MaterialFolderInput input, AppDb db) =>
{
    var name = input.Name.Trim();
    if (name.Length is < 1 or > 120 || !await db.Subjects.AnyAsync(x => x.Id == input.SubjectId))
        return Results.BadRequest(new { error = "Klasör adı 1–120 karakter olmalı ve bir ders seçilmeli." });

    var topicId = input.TopicId;
    if (input.ParentFolderId.HasValue)
    {
        var parent = await db.MaterialFolders.SingleOrDefaultAsync(x => x.Id == input.ParentFolderId);
        if (parent == null || parent.SubjectId != input.SubjectId
            || input.TopicId.HasValue && input.TopicId != parent.TopicId)
            return Results.BadRequest(new { error = "Üst klasör seçilen ders veya konuya ait değil." });
        topicId = parent.TopicId;
    }
    if (topicId.HasValue && !await db.Topics.AnyAsync(x => x.Id == topicId && x.SubjectId == input.SubjectId && x.ParentTopicId == null))
        return Results.BadRequest(new { error = "Konu seçilen derse ait değil." });
    if (await db.MaterialFolders.AnyAsync(x => x.SubjectId == input.SubjectId
        && x.TopicId == topicId
        && x.ParentFolderId == input.ParentFolderId && x.Name.ToLower() == name.ToLower()))
        return Results.BadRequest(new { error = "Bu konumda aynı isimli bir klasör var." });

    var folder = new MaterialFolder
    {
        SubjectId = input.SubjectId,
        TopicId = topicId,
        ParentFolderId = input.ParentFolderId,
        Name = name,
    };
    db.MaterialFolders.Add(folder);
    await db.SaveChangesAsync();
    return Results.Ok(new { folder.Id });
});
api.MapPut("/materials/folders/{id:int}", async (int id, MaterialFolderNameInput input, AppDb db) =>
{
    var folder = await db.MaterialFolders.FindAsync(id);
    if (folder == null) return Results.NotFound();
    var name = input.Name.Trim();
    if (name.Length is < 1 or > 120)
        return Results.BadRequest(new { error = "Klasör adı 1–120 karakter olmalı." });
    if (await db.MaterialFolders.AnyAsync(x => x.Id != id && x.SubjectId == folder.SubjectId
        && x.TopicId == folder.TopicId
        && x.ParentFolderId == folder.ParentFolderId && x.Name.ToLower() == name.ToLower()))
        return Results.BadRequest(new { error = "Bu konumda aynı isimli bir klasör var." });
    folder.Name = name;
    await db.SaveChangesAsync();
    return Results.Ok();
});
api.MapPut("/materials/folders/{id:int}/location", async (int id, MaterialFolderMoveInput input, AppDb db) =>
{
    var folder = await db.MaterialFolders.FindAsync(id);
    if (folder == null) return Results.NotFound();

    var allFolders = await db.MaterialFolders.Where(x => x.SubjectId == folder.SubjectId).ToListAsync();
    var parent = input.ParentFolderId.HasValue
        ? allFolders.SingleOrDefault(x => x.Id == input.ParentFolderId.Value)
        : null;
    if (input.ParentFolderId.HasValue && parent == null)
        return Results.BadRequest(new { error = "Hedef klasör aynı derste bulunamadı." });
    if (parent != null && input.TopicId.HasValue && input.TopicId != parent.TopicId)
        return Results.BadRequest(new { error = "Alt klasör, üst klasörün konusu içinde kalmalı." });
    if (parent == null && input.TopicId.HasValue
        && !await db.Topics.AnyAsync(x => x.Id == input.TopicId && x.SubjectId == folder.SubjectId && x.ParentTopicId == null))
        return Results.BadRequest(new { error = "Hedef konu bu derse ait değil." });

    var subtree = new HashSet<int> { folder.Id };
    var added = true;
    while (added)
    {
        var previousCount = subtree.Count;
        foreach (var child in allFolders.Where(x => x.ParentFolderId.HasValue && subtree.Contains(x.ParentFolderId.Value)))
            subtree.Add(child.Id);
        added = subtree.Count != previousCount;
    }
    if (parent != null && subtree.Contains(parent.Id))
        return Results.BadRequest(new { error = "Klasör kendi içine veya alt klasörüne taşınamaz." });

    var topicId = parent?.TopicId ?? input.TopicId;
    if (await db.MaterialFolders.AnyAsync(x => x.Id != folder.Id
        && x.SubjectId == folder.SubjectId
        && x.TopicId == topicId
        && x.ParentFolderId == input.ParentFolderId
        && x.Name.ToLower() == folder.Name.ToLower()))
        return Results.BadRequest(new { error = "Hedef konumda aynı isimli bir klasör var." });

    folder.ParentFolderId = input.ParentFolderId;
    foreach (var item in allFolders.Where(x => subtree.Contains(x.Id)))
        item.TopicId = topicId;
    var materials = await db.StudyMaterials.Where(x => x.FolderId.HasValue && subtree.Contains(x.FolderId.Value)).ToListAsync();
    foreach (var material in materials)
        material.TopicId = topicId;

    await db.SaveChangesAsync();
    return Results.Ok();
});
api.MapDelete("/materials/folders/{id:int}", async (int id, AppDb db) =>
{
    var folder = await db.MaterialFolders.FindAsync(id);
    if (folder == null) return Results.NotFound();
    if (await db.MaterialFolders.AnyAsync(x => x.ParentFolderId == id)
        || await db.StudyMaterials.AnyAsync(x => x.FolderId == id))
        return Results.BadRequest(new { error = "Klasör boş değil. Önce içindeki PDF’leri ve alt klasörleri taşı veya kaldır." });
    db.MaterialFolders.Remove(folder);
    await db.SaveChangesAsync();
    return Results.Ok();
});
api.MapPost("/materials", async (MaterialCreateInput input, AppDb db) =>
{
    if (string.IsNullOrWhiteSpace(input.Title) || input.Title.Length > 250
        || !await db.Subjects.AnyAsync(x => x.Id == input.SubjectId)
        || !await db.StoredFiles.AnyAsync(x => x.Id == input.StoredFileId && x.ContentType == "application/pdf"))
        return Results.BadRequest(new { error = "Ders, PDF dosyası ve başlık gerekli." });

    MaterialFolder? folder = null;
    if (input.FolderId.HasValue)
    {
        folder = await db.MaterialFolders.FindAsync(input.FolderId.Value);
        if (folder == null || folder.SubjectId != input.SubjectId
            || input.TopicId.HasValue && input.TopicId != folder.TopicId)
            return Results.BadRequest(new { error = "Klasör seçilen ders veya konuya ait değil." });
    }
    var topicId = folder?.TopicId ?? input.TopicId;
    if (topicId.HasValue && !await db.Topics.AnyAsync(x => x.Id == topicId && x.SubjectId == input.SubjectId))
        return Results.BadRequest(new { error = "Konu seçilen derse ait değil." });
    var item = new StudyMaterial
    {
        SubjectId = input.SubjectId,
        TopicId = topicId,
        FolderId = input.FolderId,
        StoredFileId = input.StoredFileId,
        Title = input.Title.Trim(),
    };
    db.StudyMaterials.Add(item);
    await db.SaveChangesAsync();
    return Results.Ok(new { item.Id });
});
api.MapPut("/materials/{id:int}/folder", async (int id, MaterialMoveInput input, AppDb db) =>
{
    var item = await db.StudyMaterials.FindAsync(id);
    if (item == null) return Results.NotFound();
    if (input.FolderId.HasValue)
    {
        var folder = await db.MaterialFolders.FindAsync(input.FolderId.Value);
        if (folder == null || folder.SubjectId != item.SubjectId)
            return Results.BadRequest(new { error = "PDF yalnızca aynı dersteki klasöre taşınabilir." });
        item.FolderId = folder.Id;
        item.TopicId = folder.TopicId;
    }
    else
    {
        if (input.TopicId.HasValue
            && !await db.Topics.AnyAsync(x => x.Id == input.TopicId && x.SubjectId == item.SubjectId))
            return Results.BadRequest(new { error = "Hedef konu bu derse ait değil." });
        item.FolderId = null;
        item.TopicId = input.TopicId;
    }
    await db.SaveChangesAsync();
    return Results.Ok();
});
api.MapPost("/subjects/{id:int}/materials", async (int id, MaterialInput input, AppDb db) =>
{
    if (!await db.Subjects.AnyAsync(x => x.Id == id)
        || string.IsNullOrWhiteSpace(input.Title) || input.Title.Length > 250
        || !await db.StoredFiles.AnyAsync(x => x.Id == input.StoredFileId && x.ContentType == "application/pdf"))
        return Results.BadRequest(new { error = "Ders, PDF dosyası ve başlık gerekli." });
    var folder = input.FolderId.HasValue ? await db.MaterialFolders.FindAsync(input.FolderId.Value) : null;
    if (input.FolderId.HasValue && (folder == null || folder.SubjectId != id))
        return Results.BadRequest(new { error = "Klasör bu derse ait değil." });
    var topicId = folder?.TopicId ?? input.TopicId;
    if (topicId.HasValue && !await db.Topics.AnyAsync(x => x.Id == topicId && x.SubjectId == id))
        return Results.BadRequest(new { error = "Konu bu derse ait değil." });
    var item = new StudyMaterial { SubjectId = id, TopicId = topicId, FolderId = input.FolderId, StoredFileId = input.StoredFileId, Title = input.Title.Trim() };
    db.StudyMaterials.Add(item);
    await db.SaveChangesAsync();
    return Results.Ok(new { item.Id });
});
api.MapPut("/materials/{id:int}", async (int id, MaterialTitleInput input, AppDb db) =>
{
    var item = await db.StudyMaterials.FindAsync(id);
    if (item == null) return Results.NotFound();
    if (string.IsNullOrWhiteSpace(input.Title) || input.Title.Length > 250)
        return Results.BadRequest(new { error = "Başlık 1–250 karakter olmalı." });
    item.Title = input.Title.Trim();
    await db.SaveChangesAsync();
    return Results.Ok();
});
api.MapDelete("/materials/{id:int}", async (int id, AppDb db) =>
{
    await db.StudyMaterials.Where(x => x.Id == id).ExecuteDeleteAsync();
    return Results.Ok();
});
TestApi.Map(api);
StatisticsApi.Map(api);
FileApi.Map(api, storage);
QuestionExcel.Map(api, storage);
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    await db.Database.MigrateAsync();
    if (!await db.Users.AnyAsync())
    {
        var password = builder.Configuration["InitialPassword"]
            ?? (app.Environment.IsDevelopment() ? "1234" : null);
        if (
            password == null
            || !app.Environment.IsDevelopment() && (password.Length < 12 || password == "1234")
        )
            throw new InvalidOperationException(
                "Canlı ortamda InitialPassword en az 12 karakter olmalı."
            );
        var u = new User();
        u.PasswordHash = scope
            .ServiceProvider.GetRequiredService<PasswordHasher<User>>()
            .HashPassword(u, password);
        db.Users.Add(u);
    }
    if (!app.Environment.IsDevelopment())
    {
        var existing = await db.Users.SingleOrDefaultAsync();
        if (
            existing != null
            && scope
                .ServiceProvider.GetRequiredService<PasswordHasher<User>>()
                .VerifyHashedPassword(existing, existing.PasswordHash, "1234")
                != PasswordVerificationResult.Failed
        )
            throw new InvalidOperationException(
                "Geliştirme şifresi canlı ortamda kullanılamaz. Önce geliştirme ortamında şifreyi değiştirin."
            );
    }
    if (!await db.Settings.AnyAsync())
        db.Settings.Add(new());
    await db.SaveChangesAsync();
    var workbook = builder.Configuration["SeedWorkbook"] ?? "../data/KPSS_2028_GK_Takip_V5.xlsx";
    if (File.Exists(workbook))
    {
        using var s = File.OpenRead(workbook);
        await WorkbookImport.Import(db, s);
    }
}
app.Run();

public partial class Program { }
