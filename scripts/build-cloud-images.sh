#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DOTNET_ROOT:?Set DOTNET_ROOT to the installed official .NET 10 SDK directory}"
cloud_build_dir="${CLOUD_BUILD_CONTEXT:-$PWD/.cloud-build}"
mkdir -p "$cloud_build_dir/runtime" "$cloud_build_dir/data"
"$DOTNET_ROOT/dotnet" restore backend --locked-mode
"$DOTNET_ROOT/dotnet" publish backend -c Release --no-restore -o "$cloud_build_dir/api"
npm --prefix frontend ci
npm --prefix frontend run build
cp -a "$DOTNET_ROOT/dotnet" "$DOTNET_ROOT/host" "$DOTNET_ROOT/shared" "$cloud_build_dir/runtime/"
for notice in LICENSE.txt ThirdPartyNotices.txt; do
  if [[ -f "$DOTNET_ROOT/$notice" ]]; then cp "$DOTNET_ROOT/$notice" "$cloud_build_dir/runtime/"; fi
done
cp -a frontend/dist/. "$cloud_build_dir/frontend/"
cp frontend/nginx.conf "$cloud_build_dir/nginx.conf"
cp scripts/cloud/*.Dockerfile "$cloud_build_dir/"
cp data/KPSS_2028_GK_Takip_V5.xlsx "$cloud_build_dir/data/plan.xlsx"
docker compose -f compose.yaml -f compose.cloud.yaml build
