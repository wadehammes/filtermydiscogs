# Agent instructions

**Before substantive work:** **`st view --json`** and gh-stack via **`st`** (trunk **`staging`**, never **`git checkout -b`** for features) — [gh-stack-always.mdc](./.cursor/rules/gh-stack-always.mdc), [stacked-prs/SKILL.md](./.cursor/skills/stacked-prs/SKILL.md).

**Cross-run dedup:** For bug fixes, security, or prod regressions — Grep [`.cursor/automations/MEMORIES.md`](./.cursor/automations/MEMORIES.md) and reconcile per [automation-memories.md](./.cursor/automations/automation-memories.md) before duplicating an in-flight fix; **Grep** [docs/handbook/decisions/agent-lessons.md](docs/handbook/decisions/agent-lessons.md) for repeat wrong approaches; **user-facing behavior** triage follows [agent-workflow.md → Production triage (user-facing behavior)](docs/handbook/agent-workflow.md#production-triage-user-facing-behavior) (symptom vs telemetry, red spec first, no observability-only close); add an **`agent`** row (or the matching section key) in the same PR when you open a new tracked fix; promote closed **`rejected`** strategies to agent-lessons per [agent-lessons.md § How to write](docs/handbook/decisions/agent-lessons.md#how-to-write).

**Agent model:** **Composer 2.5** only ([automation-model-tier.md](./.cursor/automations/automation-model-tier.md)). **Never** third-party models (Claude, GPT, Gemini, …). **Never** Grok for this repo’s agent work. Coordinators, cloud automations, and **`CreateAgent`** workers must inherit or use Composer 2.5 only. Model is **not** in `environment.json`; fix picker defaults in **Cloud Agents / Automations** UI.

Then read **`docs/handbook/non-negotiables.md`**, then **`docs/handbook/llms.md`** core table rows. Marketing or visual voice work: **`BRAND.md`** + **`design.md`** (short lock); shared UI / tokens: **`design-tokens.md`** + **`docs/handbook/design-system.md`**. (and **one** section of **`docs/handbook/llms-tasks.md`** when needed) — do not load the whole handbook. Humans: **`docs/handbook/for-humans.md`**. External tools: repo-root **`llms.txt`**. Unsure which pattern → **`docs/handbook/decisions.md`**. Token budget is automatic ([agent-workflow.md → Context efficiency](docs/handbook/agent-workflow.md#context-efficiency-tokens)). Scheduled bots: [agent-workflow.md](docs/handbook/agent-workflow.md) — do not paste full automation runbooks into chat.

Follow documented patterns.

**Definition of done (E2E-first):** Substantive work is **not** finished until **`pnpm test:e2e`** passes (chromium, phone, tablet; 0 failures; no unhandled MSW **`/api/*`**). PR **E2E smoke** and **`pnpm test:changed`** are not enough—see [agent-workflow → Verification loops](docs/handbook/agent-workflow.md#verification-loops-canonical) and [conventions §9](docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents). **`mise run pr-prep`** does not replace §9.

**Testing (substantive work):** Follow [conventions.md → Non-negotiables](docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)—**TDD** (red before production code), **factories** for all domain/API test data ([factories.md](docs/handbook/factories.md)), **one flat `describe`** per hook spec ([checklist](docs/handbook/conventions.md#hook-and-feature-spec-checklist)), **API mocks in POs** (not in **`.spec.tsx`**) for component tests. Do not implement hooks first and backfill specs. **All code in the diff** must follow handbook conventions. Re-read the diff against routed chapters before finishing.

**Keep docs accurate:** Whenever a change would make the handbook wrong or incomplete—new flows (CI, env, auth cookies), moved files, component or convention changes, Discogs/Prisma patterns, or anything a future reader would be misled by—update the relevant **`docs/handbook/*.md`** in the **same PR** when practical, or in a small follow-up right away. When the change shifts **user-facing features, routes, setup, or tech stack** listed in the root **[README.md](./README.md)**, update that file too. Do not leave docs stale on purpose. CI runs **`pnpm handbook:check`** ([`handbook-sync-check.sh`](./scripts/handbook-sync-check.sh) + [`spec-pair-check.sh`](./scripts/spec-pair-check.sh) for playback/utils/hooks); the **stop** hook [`session-stop-checks.sh`](./.cursor/hooks/session-stop-checks.sh) nudges handbook/README/spec pairing, **`lint:all`**, and **`test:changed`** on uncommitted work (one combined follow-up per turn; deduped per conversation). Locally use **`mise run pr-prep`** then **§9** e2e per [Verification loops](docs/handbook/agent-workflow.md#verification-loops-canonical) before opening a PR.

**Stacked PRs (non-negotiable):** All substantive work uses **gh-stack** via **`st`** ([conventions.md → Non-negotiables §8](docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)) — plan layers first; **`st init`** / **`st create`** for the bottom branch (even single-layer work); **`st add`** for each dependent layer; commit with **`./scripts/git-commit.sh`**; **`st sync`**, **`st ss --auto`**. **Prefer stacking** additional layers until the user opts out. Trunk **`staging`**. Do not cut standalone feature branches off **`staging`** when the task belongs on a stack; see [platform.md → Stacked pull requests](docs/handbook/platform.md#stacked-pull-requests-st) and [`.cursor/skills/stacked-prs/SKILL.md`](./.cursor/skills/stacked-prs/SKILL.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Next.js agent skills (on demand)

App Router pages, RSC/`use client`, bundles, or runtime verify: **llms.md** → [nextjs-agent-skills](./.cursor/skills/nextjs-agent-skills/SKILL.md) (then **one** Vercel global skill from its table). Maintainer: **`mise run agent-skills-install`**. Handbook + conventions beat generic Tailwind or repo-forbidden patterns.

## MCP integrations (on demand)

Load via **llms.md** only — [sentry](./.cursor/skills/sentry/SKILL.md), [resend](./.cursor/skills/resend/SKILL.md), [ops-health-check](./.cursor/skills/ops-health-check/SKILL.md).

**Production database / schema releases:** **llms.md** → [production-database-release](./.cursor/skills/production-database-release/SKILL.md) ([handbook runbook](docs/handbook/database.md#production-database-release-runbook)). Never manual prod **`prisma db update`** — DDL only in Vercel **`pnpm build`**.

<!-- fallow:setup-hooks:start -->
## Fallow (ad-hoc analysis)

**Knip** (`pnpm knip:ci`) is the CI dead-code gate; **Fallow** (`pnpm fallow:audit:ci`) is advisory in CI and **`pnpm fallow:audit`** locally (see [platform.md → Fallow vs Knip](docs/handbook/platform.md#fallow-vs-knip)). Load [`.cursor/skills/fallow/SKILL.md`](./.cursor/skills/fallow/SKILL.md) via **llms.md** only for audits, dead-code traces, guard/architecture checks — not every session. Audit **`gate`** is **`new-only`** in [`.fallowrc.jsonc`](./.fallowrc.jsonc) (inherited findings on touched files do not fail the local gate).

This repo does **not** use Fallow commit or shell hooks. Before commit or push, run **`pnpm fallow:audit`** (or **`fallow audit --format json --quiet --explain --gate-marker agent`**) when you need the agent gate outside **`mise run pr-prep`**.

After a Fallow upgrade, refresh MCP with **`pnpm exec fallow setup agent install --harness grok --without guide --without hooks --without skill`** (Grok Build harness; formerly `cursor`). Pass **`--force`** only if install reports `mcp_entry_foreign` on [`.cursor/mcp.json`](./.cursor/mcp.json).
<!-- fallow:setup-hooks:end -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
