#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "${2:-}" != '--yes' || ! -d "${1:-}" ]]; then
  echo 'Kullanım: scripts/restore.sh YEDEK_KLASORU --yes' >&2
  echo 'Mevcut veritabanının yerini yedek alır. Önce mevcut verilerin yedeğini alın.' >&2; exit 1
fi
backup_dir="$(realpath "$1")"
(cd "$backup_dir" && sha256sum -c SHA256SUMS)
docker compose stop api
docker compose up -d --wait db
docker compose exec -T db sh -c 'exec pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --exit-on-error --single-transaction' < "$backup_dir/database.dump"
docker compose run --rm --no-deps -T --entrypoint tar api -xzf - -C /app/storage < "$backup_dir/files.tar.gz"
docker compose up -d api frontend
echo 'Geri yükleme tamamlandı. /api/health ve giriş yaptıktan sonra verilerinizi doğrulayın.'
