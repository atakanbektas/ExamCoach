FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY backend/ExamCoach.Api.csproj backend/
COPY backend/packages.lock.json backend/
RUN dotnet restore backend --locked-mode
COPY backend/ backend/
RUN dotnet publish backend -c Release --no-restore -o /out
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out/ ./
COPY data/KPSS_2028_GK_Takip_V5.xlsx /app/data/plan.xlsx
RUN mkdir -p /app/storage && chown -R app:app /app/storage
USER app
ENV ASPNETCORE_URLS=http://+:8080 StoragePath=/app/storage SeedWorkbook=/app/data/plan.xlsx
EXPOSE 8080
ENTRYPOINT ["dotnet","ExamCoach.Api.dll"]
