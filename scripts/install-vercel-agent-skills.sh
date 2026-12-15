#!/usr/bin/env bash
set -euo pipefail

# Install Vercel/Next.js agent skills globally for Cursor (not committed — see .gitignore).
# Wired from mise `agent-skills-install` and .cursor/prompts/maintainer-cursor-settings.md.

SKILLS=(
  vercel/next.js@next-dev-loop
  vercel/next.js@next-performance
  vercel/next.js@next-bundle-optimizer
  vercel-labs/agent-skills@vercel-react-best-practices
  vercel-labs/agent-skills@web-design-guidelines
  vercel-labs/agent-browser@agent-browser
)

echo "Installing ${#SKILLS[@]} global skills for Cursor (-g -a cursor -y)…"
for id in "${SKILLS[@]}"; do
  echo "→ ${id}"
  npx skills add "${id}" -g -a cursor -y
done

echo ""
echo "Done. Verify: npx skills ls -g"
echo "Repo router: .cursor/skills/nextjs-agent-skills/SKILL.md"