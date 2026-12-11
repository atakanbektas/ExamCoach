FROM debian:bookworm-slim
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends ca-certificates libicu72 libssl3 libstdc++6 zlib1g tzdata && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY runtime/ /opt/dotnet/
COPY api/ ./
COPY data/ /app/data/
RUN chmod -R a+rX /opt/dotnet /app && mkdir -p /app/storage && chown -R 1654:1654 /app/storage
USER 1654:1654
ENV DOTNET_ROOT=/opt/dotnet ASPNETCORE_URLS=http://+:8080 StoragePath=/app/storage SeedWorkbook=/app/data/plan.xlsx
ENTRYPOINT ["/opt/dotnet/dotnet", "ExamCoach.Api.dll"]
