using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ExamCoach.Api.Migrations
{
    /// <inheritdoc />
    public partial class SubjectMaterialsAndFlatTopics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "TopicId",
                table: "StudyMaterials",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<int>(
                name: "SubjectId",
                table: "StudyMaterials",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Keep the original topic rows for audit; move their content to the root.
            // No question, attempt, note, file or video is deleted.
            migrationBuilder.Sql("""
                CREATE TEMP TABLE topic_roots ON COMMIT DROP AS
                WITH RECURSIVE tree AS (
                    SELECT "Id", "Id" AS root FROM "Topics" WHERE "ParentTopicId" IS NULL
                    UNION ALL
                    SELECT t."Id", tree.root FROM "Topics" t JOIN tree ON t."ParentTopicId" = tree."Id"
                ) SELECT * FROM tree;
                UPDATE "Questions" q SET "TopicId" = r.root FROM topic_roots r WHERE q."TopicId" = r."Id" AND r."Id" <> r.root;
                UPDATE "Videos" v SET "TopicId" = r.root FROM topic_roots r WHERE v."TopicId" = r."Id" AND r."Id" <> r.root;
                UPDATE "StudyNotes" n SET "TopicId" = r.root FROM topic_roots r WHERE n."TopicId" = r."Id" AND r."Id" <> r.root;
                UPDATE "StudyMaterials" m SET "TopicId" = r.root FROM topic_roots r WHERE m."TopicId" = r."Id" AND r."Id" <> r.root;
                UPDATE "StudyMaterials" m SET "SubjectId" = t."SubjectId" FROM "Topics" t WHERE m."TopicId" = t."Id";
                """);

            migrationBuilder.CreateIndex(
                name: "IX_StudyMaterials_SubjectId",
                table: "StudyMaterials",
                column: "SubjectId");

            migrationBuilder.AddForeignKey(
                name: "FK_StudyMaterials_Subjects_SubjectId",
                table: "StudyMaterials",
                column: "SubjectId",
                principalTable: "Subjects",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            throw new NotSupportedException("Bu veri dönüşümü otomatik geri alınamaz; önceki sürüm için tam yedeği geri yükleyin.");
        }
    }
}
