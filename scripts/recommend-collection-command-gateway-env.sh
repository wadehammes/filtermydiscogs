#!/usr/bin/env bash
set -euo pipefail

# Prints recommended Vercel AI Gateway env for Collection Ask fallbacks.
# Model ids from https://ai-gateway.vercel.sh/v1/models — re-run and edit before production.
cat <<'EOF'
# Collection Ask — recommended AI Gateway env (copy to Vercel project settings)
COLLECTION_COMMAND_AI_MODEL_FALLBACKS=google/gemini-2.5-flash
COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS=google/gemini-2.5-flash,anthropic/claude-sonnet-4.6
# Optional local verbose gateway logs (tokens + classify fallbacks):
# COLLECTION_COMMAND_GATEWAY_DEBUG=1
EOF