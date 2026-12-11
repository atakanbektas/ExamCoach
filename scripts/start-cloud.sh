#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export CLOUD_BUILD_CONTEXT="${CLOUD_BUILD_CONTEXT:-/workspace/examcoach-container}"
if [[ ! -f .env.cloud ]]; then
  echo '.env.cloud is missing. Prepare private Cloud configuration before starting.' >&2
  exit 1
fi
docker compose --env-file .env.cloud -p examcoach-cloud -f compose.yaml -f compose.cloud.yaml up -d --no-build
for attempt in $(seq 1 45); do
  if curl -fsS --max-time 2 http://127.0.0.1:8080/api/health; then
    printf '\nCloud app is ready on port 8080.\n'
    exit 0
  fi
  sleep 1
done
echo 'Readiness check failed; inspect docker compose logs.' >&2
exit 1
