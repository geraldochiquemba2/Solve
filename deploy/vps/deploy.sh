#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

if [ ! -f deploy/vps/.env ]; then
  echo "Falta deploy/vps/.env: copiar deploy/vps/.env.example e preencher os segredos."
  exit 1
fi

docker compose build
docker compose up -d
docker compose ps
curl -fsS http://127.0.0.1:3000/healthz
echo
