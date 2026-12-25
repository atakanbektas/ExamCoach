using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace ExamCoach;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "atakan";
    public string PasswordHash { get; set; } = "";
    public string SecurityStamp { get; set; } = Guid.NewGuid().ToString();
    public string? PasswordResetTokenHash { get; set; }
    public DateTimeOffset? PasswordResetExpiresAt { get; set; }
}

public class Subject
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public bool Active { get; set; } = true;
    public int QuestionGoal { get; set; }
}

public class Topic
{
    public int Id { get; set; }
    public int SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;
    public int? ParentTopicId { get; set; }
    public Topic? ParentTopic { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public bool Active { get; set; } = true;
}

public class Teacher
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
}

public class Video
{
    public int Id { get; set; }
    public string ImportKey { get; set; } = "";
    public int TopicId { get; set; }
    public Topic Topic { get; set; } = null!;
    public int TeacherId { get; set; }
    public Teacher Teacher { get; set; } = null!;
    public int Sequence { get; set; }
    public string Title { get; set; } = "";
    public decimal DurationMinutes { get; set; }
    public decimal WatchedMinutes { get; set; }
    public string Url { get; set; } = "";
    public string LinkType { get; set; } = "Video";
    public string Status { get; set; } = "Bekliyor";
    public DateTimeOffset? WatchedAt { get; set; }
    public string Note { get; set; } = "";
}

public class VideoWatchLog
{
    public long Id { get; set; }
    public int VideoId { get; set; }
    public Video Video { get; set; } = null!;
    public decimal Minutes { get; set; }
    public DateTimeOffset At { get; set; } = DateTimeOffset.UtcNow;
}

public class Question
{
    public int Id { get; set; }
    public int TopicId { get; set; }
    public Topic Topic { get; set; } = null!;
    public string Text { get; set; } = "";
    public string Explanation { get; set; } = "";
    public string Type { get; set; } = "Metin";
    public string Status { get; set; } = "Yeni";
    public string Source { get; set; } = "";
    public string Difficulty { get; set; } = "";
    public string Tags { get; set; } = "";
    public string RejectionReason { get; set; } = "";
    public bool Shuffle { get; set; } = true;
    public bool Favorite { get; set; }
    public bool Deleted { get; set; }
    public string Fingerprint { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<QuestionOption> Options { get; set; } = [];
    public List<QuestionImage> Images { get; set; } = [];
    public List<QuestionAttempt> Attempts { get; set; } = [];
    public ReviewSchedule? Review { get; set; }
}

public class QuestionOption
{
    public int Id { get; set; }
    public int QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public string Text { get; set; } = "";
    public bool IsCorrect { get; set; }
    public int Position { get; set; }
}

public class QuestionImage
{
    public int Id { get; set; }
    public int QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public Guid StoredFileId { get; set; }
    public StoredFile StoredFile { get; set; } = null!;
    public bool Explanation { get; set; }
}

public class StoredFile
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Sha256 { get; set; } = "";
    public string OriginalName { get; set; } = "";
    public string ContentType { get; set; } = "";
    public string Path { get; set; } = "";
    public long Size { get; set; }
}

public class QuestionAttempt
{
    public long Id { get; set; }
    public int QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public int? SelectedOptionId { get; set; }
    public bool Correct { get; set; }
    public DateTimeOffset At { get; set; } = DateTimeOffset.UtcNow;
    public int? TestSessionId { get; set; }
    public TestSession? TestSession { get; set; }
    public string Source { get; set; } = "Tekrar";
}

public class ReviewSchedule
{
    public int Id { get; set; }
    public int QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public int Streak { get; set; }
    public DateTimeOffset DueAt { get; set; } = DateTimeOffset.UtcNow;
}

public class TestSession
{
    public int Id { get; set; }
    public string Mode { get; set; } = "Öğrenme";
    public DateTimeOffset StartedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? CompletedAt { get; set; }
    public int CurrentIndex { get; set; }
    public List<TestSessionQuestion> Questions { get; set; } = [];
}

public class TestSessionQuestion
{
    public int Id { get; set; }
    public int TestSessionId { get; set; }
    public TestSession TestSession { get; set; } = null!;
    public int QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public int Position { get; set; }
    public string Snapshot { get; set; } = "";
    public int CorrectOptionId { get; set; }
    public int[] OptionOrder { get; set; } = [];
    public int? SelectedOptionId { get; set; }
    public bool Answered { get; set; }
    public bool Excluded { get; set; }
}

public class StudyGoal
{
    public int Id { get; set; }
    public int? SubjectId { get; set; }
    public Subject? Subject { get; set; }
    public string Period { get; set; } = "Günlük";
    public string Metric { get; set; } = "Soru";
    public int Target { get; set; }
}

public class StudyNote
{
    public int Id { get; set; }
    public int TopicId { get; set; }
    public Topic Topic { get; set; } = null!;
    public string Text { get; set; } = "";
}

public class StudyMaterial
{
    public int Id { get; set; }
    public int? TopicId { get; set; }
    public Topic? Topic { get; set; }
    public int SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;
    public Guid StoredFileId { get; set; }
    public StoredFile StoredFile { get; set; } = null!;
    public int? FolderId { get; set; }
    public MaterialFolder? Folder { get; set; }
    public string Title { get; set; } = "";
}

public class MaterialFolder
{
    public int Id { get; set; }
    public int SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;
    public int? TopicId { get; set; }
    public Topic? Topic { get; set; }
    public int? ParentFolderId { get; set; }
    public MaterialFolder? ParentFolder { get; set; }
    public string Name { get; set; } = "";
}

public class AppSetting
{
    public int Id { get; set; }
    public int DailyVideoMinutes { get; set; } = 120;
    public int DailyQuestions { get; set; } = 40;
    public bool SpacedReview { get; set; } = true;
    public int WrongMinutes { get; set; } = 10;
    public int[] ReviewDays { get; set; } = [1, 3, 7, 15, 30, 90, 180];
}

public class WorkbookRecord
{
    public int Id { get; set; }
    public string Key { get; set; } = "";
    public string Sheet { get; set; } = "";
    public string Json { get; set; } = "";
}

public class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<Topic> Topics => Set<Topic>();
    public DbSet<Teacher> Teachers => Set<Teacher>();
    public DbSet<Video> Videos => Set<Video>();
    public DbSet<VideoWatchLog> VideoWatchLogs => Set<VideoWatchLog>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<QuestionOption> QuestionOptions => Set<QuestionOption>();
    public DbSet<QuestionAttempt> QuestionAttempts => Set<QuestionAttempt>();
    public DbSet<TestSession> TestSessions => Set<TestSession>();
    public DbSet<TestSessionQuestion> TestSessionQuestions => Set<TestSessionQuestion>();
    public DbSet<ReviewSchedule> ReviewSchedules => Set<ReviewSchedule>();
    public DbSet<StudyGoal> StudyGoals => Set<StudyGoal>();
    public DbSet<StudyNote> StudyNotes => Set<StudyNote>();
    public DbSet<StudyMaterial> StudyMaterials => Set<StudyMaterial>();
    public DbSet<MaterialFolder> MaterialFolders => Set<MaterialFolder>();
    public DbSet<StoredFile> StoredFiles => Set<StoredFile>();
    public DbSet<AppSetting> Settings => Set<AppSetting>();
    public DbSet<WorkbookRecord> WorkbookRecords => Set<WorkbookRecord>();

    protected override void OnModelCreating(ModelBuilder m)
    {
        m.Entity<User>().HasIndex(x => x.Username).IsUnique();
        m.Entity<Subject>().HasIndex(x => x.Name).IsUnique();
        m.Entity<Teacher>().HasIndex(x => x.Name).IsUnique();
        m.Entity<Video>().HasIndex(x => x.ImportKey).IsUnique();
        m.Entity<WorkbookRecord>().HasIndex(x => x.Key).IsUnique();
        m.Entity<Topic>()
            .HasOne(x => x.ParentTopic)
            .WithMany()
            .HasForeignKey(x => x.ParentTopicId)
            .OnDelete(DeleteBehavior.Restrict);
        m.Entity<Topic>()
            .HasIndex(x => new
            {
                x.SubjectId,
                x.ParentTopicId,
                x.Name,
            });
        m.Entity<Question>().HasIndex(x => new { x.TopicId, x.Status });
        m.Entity<Question>().HasIndex(x => x.Fingerprint).IsUnique();
        m.Entity<ReviewSchedule>().HasIndex(x => x.DueAt);
        m.Entity<MaterialFolder>()
            .HasOne(x => x.ParentFolder)
            .WithMany()
            .HasForeignKey(x => x.ParentFolderId)
            .OnDelete(DeleteBehavior.Restrict);
        m.Entity<MaterialFolder>()
            .HasIndex(x => new { x.SubjectId, x.ParentFolderId, x.Name });
        m.Entity<StudyMaterial>()
            .HasOne(x => x.Folder)
            .WithMany()
            .HasForeignKey(x => x.FolderId)
            .OnDelete(DeleteBehavior.Restrict);
        m.Entity<QuestionAttempt>().HasIndex(x => x.At);
        m.Entity<VideoWatchLog>().HasIndex(x => x.At);
        m.Entity<ReviewSchedule>()
            .HasOne(x => x.Question)
            .WithOne(x => x.Review)
            .HasForeignKey<ReviewSchedule>(x => x.QuestionId);
        m.Entity<QuestionOption>().HasIndex(x => new { x.QuestionId, x.Position }).IsUnique();
        m.Entity<TestSessionQuestion>()
            .HasIndex(x => new { x.TestSessionId, x.Position })
            .IsUnique();
        foreach (var fk in m.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
            fk.DeleteBehavior = DeleteBehavior.Restrict;
        m.Entity<Video>()
            .ToTable(t =>
            {
                t.HasCheckConstraint("CK_Video_Duration", "\"DurationMinutes\" > 0");
                t.HasCheckConstraint(
                    "CK_Video_Watched",
                    "\"WatchedMinutes\" >= 0 AND \"WatchedMinutes\" <= \"DurationMinutes\""
                );
            });
        m.Entity<Question>()
            .ToTable(t =>
                t.HasCheckConstraint(
                    "CK_Question_Status",
                    "\"Status\" IN ('Yeni','Bildim','Bilemedim','Saçma soru')"
                )
            );
    }
}

public record LoginInput(string Username, string Password);

public record PasswordInput(string CurrentPassword, string NewPassword);

public record PasswordResetInput(string Token, string NewPassword);

public record VideoInput(
    decimal WatchedMinutes,
    string Status,
    string Note,
    DateTimeOffset? WatchedAt
);

public record VideoWatchInput(decimal Seconds);

public record OptionInput(int? Id, string Text, bool IsCorrect);

public record ImageInput(Guid FileId, bool Explanation);

public record QuestionInput(
    int TopicId,
    string Text,
    string Explanation,
    string Type,
    bool Shuffle,
    string Source,
    string Difficulty,
    string Tags,
    List<OptionInput> Options,
    List<ImageInput> Images
);

public record AnswerInput(int? OptionId);

public record CreateTestInput(
    int? SubjectId,
    int[] TopicIds,
    int Count,
    string Filter,
    string Mode,
    string[]? Sources = null
);

public record TestQuestionCountInput(
    int? SubjectId,
    int[] TopicIds,
    string Filter,
    string[]? Sources = null
);

public record BulkInput(int[] Ids, string Action, string? Status, int? TopicId, string? Reason);

public record TopicInput(
    int SubjectId,
    int? ParentTopicId,
    string Name,
    string Description,
    bool Active
);

public record SubjectInput(string Name, bool Active, int QuestionGoal);

public record MaterialInput(Guid StoredFileId, string Title, int? TopicId = null, int? FolderId = null);
public record MaterialTitleInput(string Title);
public record MaterialCreateInput(int SubjectId, Guid StoredFileId, string Title, int? TopicId, int? FolderId);
public record MaterialFolderInput(int SubjectId, int? TopicId, int? ParentFolderId, string Name);
public record MaterialFolderNameInput(string Name);
public record MaterialFolderMoveInput(int? ParentFolderId, int? TopicId = null);
public record MaterialMoveInput(int? FolderId, int? TopicId = null);
