using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace ExamCoach.Api.Migrations
{
    /// <inheritdoc />
    public partial class MaterialFolderTree : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "FolderId",
                table: "StudyMaterials",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "MaterialFolders",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    SubjectId = table.Column<int>(type: "integer", nullable: false),
                    TopicId = table.Column<int>(type: "integer", nullable: true),
                    ParentFolderId = table.Column<int>(type: "integer", nullable: true),
                    Name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MaterialFolders", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MaterialFolders_MaterialFolders_ParentFolderId",
                        column: x => x.ParentFolderId,
                        principalTable: "MaterialFolders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MaterialFolders_Subjects_SubjectId",
                        column: x => x.SubjectId,
                        principalTable: "Subjects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MaterialFolders_Topics_TopicId",
                        column: x => x.TopicId,
                        principalTable: "Topics",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_StudyMaterials_FolderId",
                table: "StudyMaterials",
                column: "FolderId");

            migrationBuilder.CreateIndex(
                name: "IX_MaterialFolders_ParentFolderId",
                table: "MaterialFolders",
                column: "ParentFolderId");

            migrationBuilder.CreateIndex(
                name: "IX_MaterialFolders_SubjectId_ParentFolderId_Name",
                table: "MaterialFolders",
                columns: new[] { "SubjectId", "ParentFolderId", "Name" });

            migrationBuilder.CreateIndex(
                name: "IX_MaterialFolders_TopicId",
                table: "MaterialFolders",
                column: "TopicId");

            migrationBuilder.AddForeignKey(
                name: "FK_StudyMaterials_MaterialFolders_FolderId",
                table: "StudyMaterials",
                column: "FolderId",
                principalTable: "MaterialFolders",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_StudyMaterials_MaterialFolders_FolderId",
                table: "StudyMaterials");

            migrationBuilder.DropTable(
                name: "MaterialFolders");

            migrationBuilder.DropIndex(
                name: "IX_StudyMaterials_FolderId",
                table: "StudyMaterials");

            migrationBuilder.DropColumn(
                name: "FolderId",
                table: "StudyMaterials");
        }
    }
}
