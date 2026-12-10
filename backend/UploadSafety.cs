using System.IO.Compression;

namespace ExamCoach;

public static class UploadSafety
{
    public static void CheckWorkbook(Stream stream)
    {
        if (!stream.CanSeek)
            throw new ArgumentException("Excel okunamadı.");
        var position = stream.Position;
        try
        {
            using var zip = new ZipArchive(stream, ZipArchiveMode.Read, true);
            if (zip.Entries.Count > 10000 || zip.Entries.Sum(e => e.Length) > 100 * 1024 * 1024)
                throw new ArgumentException("Excel açılmış dosya boyutu sınırını aşıyor.");
            if (!zip.Entries.Any(e => e.FullName == "xl/workbook.xml"))
                throw new ArgumentException("Geçerli XLSX dosyası gerekli.");
        }
        catch (InvalidDataException)
        {
            throw new ArgumentException("Excel/ZIP dosyası bozuk.");
        }
        finally
        {
            stream.Position = position;
        }
    }
}
