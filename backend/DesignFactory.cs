using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ExamCoach;

public class DesignFactory : IDesignTimeDbContextFactory<AppDb>
{
    public AppDb CreateDbContext(string[] args) =>
        new(
            new DbContextOptionsBuilder<AppDb>()
                .UseNpgsql(
                    "Host=localhost;Database=examcoach;Username=examcoach;Password=design-only"
                )
                .Options
        );
}
