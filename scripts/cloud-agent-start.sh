#!/usr/bin/env bash
set -euo pipefail

export PATH="/home/node/bin:/usr/local/bin:${PATH}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

LOCAL_DATABASE_URL='postgresql://node:localdev@127.0.0.1:5432/filtermydiscogs'

read_env_file_value() {
  local key="$1"
  if [ ! -f .env.local ]; then
    return 0
  fi
  local line=""
  line="$(grep -E "^${key}=" .env.local | tail -1 || true)"
  if [ -n "$line" ]; then
    printf '%s' "${line#*=}" | tr -d '\r'
  fi
}

is_local_database_url() {
  local url="$1"
  [[ "$url" == *"@127.0.0.1:5432/filtermydiscogs"* || "$url" == *"@localhost:5432/filtermydiscogs"* ]]
}

resolve_app_database_url() {
  local url=""
  url="${DIRECT_URL:-}"
  if [ -z "$url" ]; then
    url="${POSTGRES_URL:-}"
  fi
  if [ -z "$url" ]; then
    url="${DATABASE_URL:-}"
  fi
  if [ -z "$url" ]; then
    url="$(read_env_file_value DIRECT_URL)"
  fi
  if [ -z "$url" ]; then
    url="$(read_env_file_value POSTGRES_URL)"
  fi
  if [ -z "$url" ]; then
    url="$(read_env_file_value DATABASE_URL)"
  fi
  if [ -z "$url" ]; then
    url="$LOCAL_DATABASE_URL"
  fi
  printf '%s' "$url"
}

sudo service postgresql start

if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='node'" | grep -qx 1; then
  sudo -u postgres createuser -s node
fi
sudo -u postgres psql -c "ALTER USER node WITH PASSWORD 'localdev';" >/dev/null

if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='filtermydiscogs'" | grep -qx 1; then
  sudo -u postgres createdb -O node filtermydiscogs
fi

APP_DATABASE_URL="$(resolve_app_database_url)"

if [ ! -f .env.local ]; then
  umask 077
  {
    printf 'DATABASE_URL=%s\n' "$APP_DATABASE_URL"
    printf 'NEXT_PUBLIC_SITE_URL=%s\n' "${NEXT_PUBLIC_SITE_URL:-http://localhost:6767}"
    printf 'DISCOGS_CALLBACK_URL=%s\n' "${DISCOGS_CALLBACK_URL:-http://localhost:6767/api/auth/callback}"
    if [ -n "${DISCOGS_CONSUMER_KEY:-}" ]; then
      printf 'DISCOGS_CONSUMER_KEY=%s\n' "$DISCOGS_CONSUMER_KEY"
    fi
    if [ -n "${DISCOGS_CONSUMER_SECRET:-}" ]; then
      printf 'DISCOGS_CONSUMER_SECRET=%s\n' "$DISCOGS_CONSUMER_SECRET"
    fi
  } > .env.local
fi

if is_local_database_url "$APP_DATABASE_URL"; then
  if ! pnpm db:push; then
    echo "cloud-agent-start: pnpm db:push failed; continuing so the dev server can start." >&2
  fi
fi

if ! tmux has-session -t next-dev 2>/dev/null; then
  tmux new-session -d -s next-dev -c "$PWD" -- bash -lc 'export PATH="/home/node/bin:/usr/local/bin:${PATH}"; export PLAYLISTS_FEATURE_OVERRIDE=1 NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1 NEXT_PUBLIC_E2E_DEPLOYMENT_UPDATE_POLLING=1 NEXT_PUBLIC_APP_BUILD_VERSION=e2e-client-build-a DISCOGS_CONSUMER_KEY="${DISCOGS_CONSUMER_KEY:-test-consumer-key}" DISCOGS_CONSUMER_SECRET="${DISCOGS_CONSUMER_SECRET:-test-consumer-secret}"; pnpm dev 2>&1 | tee /tmp/next-dev.log'
fi
