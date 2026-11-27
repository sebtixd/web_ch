#!/usr/bin/env bash
# Deploy (if needed) and run the full authorization / exploitation test suite.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d --build >/dev/null
echo "Waiting for the API..."
for _ in $(seq 1 40); do
  if curl -fsS http://127.0.0.1:5727/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
docker compose exec -T app npm test
