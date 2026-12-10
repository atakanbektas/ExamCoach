using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ExamCoach.Api.Migrations
{
    /// <inheritdoc />
    public partial class PreserveTestSnapshots : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CorrectOptionId",
                table: "TestSessionQuestions",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Snapshot",
                table: "TestSessionQuestions",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Sha256",
                table: "StoredFiles",
                type: "text",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CorrectOptionId",
                table: "TestSessionQuestions");

            migrationBuilder.DropColumn(
                name: "Snapshot",
                table: "TestSessionQuestions");

            migrationBuilder.DropColumn(
                name: "Sha256",
                table: "StoredFiles");
        }
    }
}
