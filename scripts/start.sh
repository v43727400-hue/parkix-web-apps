#!/usr/bin/env bash
# Parkix — one-command local stack for macOS / Linux (Docker required).
#
# Usage:
#   bash scripts/start.sh            # start everything
#   bash scripts/start.sh --reset    # recreate MySQL volume + seed data
#
set -euo pipefail

cd "$(dirname "$0")/.."

RESET=false
if [[ "${1:-}" == "--reset" ]]; then
  RESET=true
fi

echo "=============================================="
echo "  PARKIX — Smart Parking Management System"
echo "  Local stack: frontend + API + MySQL"
echo "=============================================="

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required. Install Docker Desktop: https://www.docker.com/products/docker-desktop/"
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker is installed but not running. Start Docker Desktop and rerun this script."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose v2 is required. Update Docker Desktop and retry."
  exit 1
fi

export PARKIX_WEB_PORT="${PARKIX_WEB_PORT:-8080}"
export PARKIX_API_PORT="${PARKIX_API_PORT:-4000}"
export PARKIX_DB_PORT="${PARKIX_DB_PORT:-3307}"
WEB_URL="http://localhost:${PARKIX_WEB_PORT}"
API_URL="http://localhost:${PARKIX_API_PORT}"

if [[ "$RESET" == true ]]; then
  echo "Resetting containers and MySQL demo volume..."
  docker compose down -v --remove-orphans
fi

echo "Building and starting Parkix (first run can take a few minutes)..."
docker compose up -d --build --remove-orphans

echo "Waiting for the dashboard..."
READY=false
for _ in {1..100}; do
  if curl -fsS "${WEB_URL}/healthz" >/dev/null 2>&1; then
    READY=true
    break
  fi
  sleep 2
done

if [[ "$READY" != true ]]; then
  docker compose ps || true
  docker compose logs --tail 80 || true
  echo "Startup timed out. Check port conflicts or Docker resources, then retry."
  exit 1
fi

echo ""
echo "Parkix is running:"
echo "  Dashboard : ${WEB_URL}"
echo "  API health: ${API_URL}/api/health"
echo "  MySQL     : 127.0.0.1:${PARKIX_DB_PORT} (database parkix_db)"
echo "  DB user   : parkix_app / parkix_demo_password"
echo "  Login     : admin@parkix.id / admin123"
echo ""
echo "Stop: docker compose down"
echo "Reset DB: bash scripts/start.sh --reset"
echo ""
echo "The dashboard runs in clearly labelled simulation mode."
echo "MySQL is created and seeded automatically on the first run."

if command -v open >/dev/null 2>&1; then
  open "$WEB_URL"
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$WEB_URL" >/dev/null 2>&1 || true
fi
