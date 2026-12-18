#!/usr/bin/env bash
# Helper script to pull DATABASE_URL from Vercel for different environments
# Usage: ./scripts/pull-db-env.sh [staging|development|preview|production]

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENVIRONMENT=${1:-development}

echo "Pulling DATABASE_URL for $ENVIRONMENT environment..."

if [ "$ENVIRONMENT" = "production" ]; then
  vercel env pull .env.local --environment=production --yes
  bash "${ROOT}/scripts/stamp-fmd-database-target.sh" production .env.local
  echo "✅ Production DATABASE_URL pulled to .env.local"
elif [ "$ENVIRONMENT" = "staging" ] || [ "$ENVIRONMENT" = "preview" ]; then
  vercel env pull .env.local --environment=preview --yes
  bash "${ROOT}/scripts/stamp-fmd-database-target.sh" preview .env.local
  echo "✅ Staging (preview) database env pulled to .env.local"
elif [ "$ENVIRONMENT" = "development" ]; then
  vercel env pull .env.local --environment=development --yes
  bash "${ROOT}/scripts/stamp-fmd-database-target.sh" development .env.local
  echo "✅ Development database env pulled to .env.local"
else
  echo "❌ Invalid environment. Use: staging, development, preview, or production"
  exit 1
fi

echo ""
echo "Current DATABASE_URL (first 50 chars):"
grep DATABASE_URL .env.local | head -1 | cut -c1-50