#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

BRIEF=0
for arg in "$@"; do
  case "$arg" in
    --brief) BRIEF=1 ;;
    -h | --help)
      echo "Usage: bash scripts/pr-hygiene.sh [--brief]"
      exit 0
      ;;
    *)
      echo "pr-hygiene: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if ! command -v gh >/dev/null 2>&1; then
  echo "pr-hygiene: gh CLI not found" >&2
  exit 1
fi

export BRIEF
gh pr list --base staging --state open --json number,title,url,statusCheckRollup,reviewDecision,isDraft |
  node -e "
const brief = process.env.BRIEF === '1';
const prs = JSON.parse(require('fs').readFileSync(0, 'utf8'));
if (prs.length === 0) {
  console.log('No open PRs targeting staging.');
  process.exit(0);
}
const lines = [];
let exitCode = 0;
for (const pr of prs) {
  const checks = pr.statusCheckRollup || [];
  const failed = checks.filter((c) => c.state === 'FAILURE' || c.conclusion === 'FAILURE');
  const pending = checks.filter((c) => c.state === 'PENDING' || c.status === 'IN_PROGRESS');
  const flag =
    failed.length > 0 ? 'FAIL' : pending.length > 0 ? 'PENDING' : checks.length > 0 ? 'OK' : 'NO_CHECKS';
  if (failed.length > 0) exitCode = 1;
  const draft = pr.isDraft ? ' draft' : '';
  lines.push('#' + pr.number + draft + ' [' + flag + '] ' + pr.title);
  if (!brief) {
    lines.push('  ' + pr.url);
    for (const c of failed) {
      lines.push('  ✗ ' + (c.name || c.context || 'check'));
    }
    if (pr.reviewDecision && pr.reviewDecision !== 'REVIEW_REQUIRED') {
      lines.push('  review: ' + pr.reviewDecision);
    }
  }
}
console.log(lines.join('\n'));
process.exit(exitCode);
"