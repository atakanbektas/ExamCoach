#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
backup_dir="${1:-backups/$(date -u +%Y%m%dT%H%M%SZ)}"
mkdir -p "$backup_dir"
backup_dir="$(realpath "$backup_dir")"
if [[ -e "$backup_dir/database.dump" || -e "$backup_dir/files.tar.gz" ]]; then
  echo 'Hedef klasörde yedek var. Yeni bir klasör seçin.' >&2; exit 1
fi
api_was_running="$(docker compose ps --status running -q api)"
restart_api() { if [[ -n "$api_was_running" ]]; then docker compose start api >/dev/null; fi; }
trap restart_api EXIT
if [[ -n "$api_was_running" ]]; then docker compose stop api; fi
docker compose exec -T db sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$backup_dir/database.dump"
docker compose run --rm --no-deps -T --entrypoint tar api -czf - -C /app/storage . > "$backup_dir/files.tar.gz"
(cd "$backup_dir" && sha256sum database.dump files.tar.gz > SHA256SUMS)
echo "Yedek tamamlandı: $backup_dir"
