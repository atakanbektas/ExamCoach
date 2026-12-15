using Microsoft.EntityFrameworkCore;

namespace ExamCoach;

public static class FileApi
{
    public const int MaxFile = 10 * 1024 * 1024;

    public static string Detect(byte[] b, bool pdf = false)
    {
        if (b.Length > MaxFile || b.Length < 12)
            throw new ArgumentException(
                "Dosya en fazla 10 MB olabilir ve geçerli bir görsel/PDF olmalı."
            );
        if (b.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }))
            return "image/png";
        if (b[0] == 255 && b[1] == 216 && b[2] == 255)
            return "image/jpeg";
        if (
            System.Text.Encoding.ASCII.GetString(b, 0, 4) == "RIFF"
            && System.Text.Encoding.ASCII.GetString(b, 8, 4) == "WEBP"
        )
            return "image/webp";
        if (pdf && System.Text.Encoding.ASCII.GetString(b, 0, 5) == "%PDF-")
            return "application/pdf";
        throw new ArgumentException(
            "Yalnızca PNG, JPEG, WebP ve ders materyali için PDF desteklenir."
        );
    }

    public static async Task<StoredFile> Save(
        string storage,
        string name,
        byte[] bytes,
        bool pdf = false
    )
    {
        var type = Detect(bytes, pdf);
        var f = new StoredFile
        {
            OriginalName = Path.GetFileName(name),
            ContentType = type,
            Size = bytes.Length,
            Sha256 = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(bytes)),
        };
        f.Path =
            f.Id.ToString("N")
            + (
                type switch
                {
                    "image/png" => ".png",
                    "image/jpeg" => ".jpg",
                    "image/webp" => ".webp",
                    _ => ".pdf",
                }
            );
        await File.WriteAllBytesAsync(Path.Combine(storage, f.Path), bytes);
        return f;
    }

    public static void Map(RouteGroupBuilder api, string storage)
    {
        api.MapPost("/files", async (HttpRequest r, AppDb db) =>
        {
            var form = await r.ReadFormAsync();
            var f = form.Files.GetFile("file");
            if (f == null || f.Length > MaxFile)
                return Results.BadRequest(new { error = "Dosya sınırı 10 MB." });
            using var m = new MemoryStream();
            await f.CopyToAsync(m);
            var saved = await Save(storage, f.FileName, m.ToArray(), form["kind"] == "material");
            db.StoredFiles.Add(saved);
            await db.SaveChangesAsync();
            return Results.Ok(
                new
                {
                    saved.Id,
                    saved.OriginalName,
                    saved.ContentType,
                }
            );
        });
        api.MapGet("/files/{id:guid}", async (Guid id, AppDb db) =>
        {
            var f = await db.StoredFiles.FindAsync(id);
            if (f == null)
                return Results.NotFound();
            return Results.File(
                Path.Combine(storage, f.Path),
                f.ContentType,
                fileDownloadName: f.ContentType == "application/pdf" ? f.OriginalName : null,
                enableRangeProcessing: true
            );
        });
        api.MapGet("/files/{id:guid}/preview", async (Guid id, HttpResponse response, AppDb db) =>
        {
            var f = await db.StoredFiles.FindAsync(id);
            if (f == null || f.ContentType != "application/pdf")
                return Results.NotFound();
            response.Headers.ContentDisposition = "inline";
            response.Headers.CacheControl = "private, no-store";
            return Results.File(
                Path.Combine(storage, f.Path),
                f.ContentType,
                enableRangeProcessing: true
            );
        });
    }
}
