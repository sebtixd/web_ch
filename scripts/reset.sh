#!/usr/bin/env bash
# Destroy the database volume and rebuild a pristine challenge instance.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down -v
docker compose up -d --build
echo "Challenge reset. Waiting for the API..."
for _ in $(seq 1 40); do
  if curl -fsS http://127.0.0.1:5727/api/health >/dev/null 2>&1; then
    echo "Ready at http://localhost:5727"
    exit 0
  fi
  sleep 1
done
echo "API did not become ready in time. Check: docker compose logs app" >&2
exit 1
