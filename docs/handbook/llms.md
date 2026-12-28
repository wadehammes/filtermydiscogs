# Handbook routing (for tools and LLMs)

Pick **which chapter to open**. Paths are under **`docs/handbook/`**. Humans: start at **[for-humans.md](for-humans.md)**. Repo **[llms.txt](../../llms.txt)** is a minimal external index.

## Core task → chapter

**Agents:** read **this table only** on session start (not prose above/below). Granular rows live in **[llms-tasks.md](llms-tasks.md)** — open **one** matching section when needed.

| Task or question | Read first |
| ---------------- | ---------- |
| Any substantive change or agent session | [non-negotiables.md](non-negotiables.md) |
| Domain term (`track_key`, public vs owner crate, …) | [glossary.md](glossary.md) |
| Unsure which pattern (state layer, tests, auth, `st`, Sentry) | [decisions.md](decisions.md) → [decisions/README.md](decisions/README.md) (one topic file) |
| Why a feature works (playback, share, cache, API) | [feature-guides/README.md](feature-guides/README.md) |
| User touchpoint vs e2e coverage | [user-touchpoints.md](user-touchpoints.md) |
| Step-by-step: filter, API, hook, component, analytics, playback | [decisions/playbooks.md](decisions/playbooks.md) |
| Five-minute stack + data-flow skim | [architecture.md](architecture.md) → Five-minute orientation |
| Agent session, PR commands, scheduled bots | [agent-workflow.md](agent-workflow.md) + [AGENTS.md](../../AGENTS.md) |
| When to run lint / Jest / e2e (hooks, CI, automations) | [agent-workflow.md → Verification loops](agent-workflow.md#verification-loops-canonical) |
| Duplicate fixes / repeat agent mistakes | [MEMORIES.md](../../.cursor/automations/MEMORIES.md) (open PRs) + **Grep** [decisions/agent-lessons.md](decisions/agent-lessons.md) |
| Prod regression / user-visible bug triage | [agent-workflow.md → Production triage (user-facing behavior)](agent-workflow.md#production-triage-user-facing-behavior) — **TDD before observability-only fixes** |
| Handbook review (diff vs conventions, before PR) | [handbook-review/SKILL.md](../../.cursor/skills/handbook-review/SKILL.md) — slash: [handbook-review.md](../../.cursor/commands/handbook-review.md) |
| Pre-commit review (simplify + Bugbot + security + handbook) | [pre-merge-review/SKILL.md](../../.cursor/skills/pre-merge-review/SKILL.md) — slash: [pre-merge-review.md](../../.cursor/commands/pre-merge-review.md) |
| Branch / stack / dependent PRs | [conventions.md §8](conventions.md#non-negotiables-substantive-work-and-agents) + [platform.md → Stacked PRs](platform.md#stacked-pull-requests-st) |
| TypeScript, React, CSS, tests, TDD | [conventions.md](conventions.md) |
| API routes, auth tiers, `api.*` map | [api-routes.md](api-routes.md) → [database.md](database.md#api-routes) |
| Discogs OAuth and upstream API | [discogs.md](discogs.md) |
| Client state (Jotai, context, React Query) | [decisions/client-state.md](decisions/client-state.md) + [patterns.md](patterns.md) |
| Crates, playlists, Prisma | [database.md](database.md) |
| Production DB release, contract migrations, preflight, no manual prod DDL | [database.md → Production database release runbook](database.md#production-database-release-runbook) + [production-database-release/SKILL.md](../../.cursor/skills/production-database-release/SKILL.md) |
| Design system (`src/ui`, tokens, `cardClasses`, spacing) | [design-system.md](design-system.md) · repo [design-tokens.md](../../design-tokens.md) · [BRAND.md](../../BRAND.md) |
| Components and UI primitives | [components.md](components.md) · [components-catalog.md](components-catalog.md) · [components-features.md](components-features.md) (`src/ui/` primitives, `src/components/` features) |
| App Router pages/layouts, RSC/`use client`, bundle or runtime verify | [`.cursor/skills/nextjs-agent-skills/SKILL.md`](../../.cursor/skills/nextjs-agent-skills/SKILL.md) + [decisions/app-router-and-rendering.md](decisions/app-router-and-rendering.md) |
| Playback / queue / embed contract | [playback-embed-invariants.md](playback-embed-invariants.md) (+ [playback prod triage](playback-embed-invariants.md#playback-prod-triage-false-skip--missing-sentry)) + [patterns.md](patterns.md#release-playback-queue); embed refactors / lean-out → [playback-embed-simplification.md](playback-embed-simplification.md) Phase 6+ |
| Collection Command palette (Ask) | [feature-guides/collection-command-palette.md](feature-guides/collection-command-palette.md) |
| localStorage, clear-data, privacy copy | [data-storage.md](data-storage.md) |
| Sentry issue triage, production errors | [`.cursor/skills/sentry/SKILL.md`](../../.cursor/skills/sentry/SKILL.md) + [platform.md → Sentry runbook](platform.md#sentry-runbook) |
| Resend / transactional email, deliverability | [`.cursor/skills/resend/SKILL.md`](../../.cursor/skills/resend/SKILL.md) + [platform.md → Environment variables](platform.md) |
| Dependabot, `pnpm audit`, ops health sweep | [`.cursor/skills/ops-health-check/SKILL.md`](../../.cursor/skills/ops-health-check/SKILL.md) |
| Fallow audit, dead-code trace, guard, refactor triage | [`.cursor/skills/fallow/SKILL.md`](../../.cursor/skills/fallow/SKILL.md) + [platform.md → Fallow vs Knip](platform.md#fallow-vs-knip) |
| CI, env, `next.config`, releases | [platform.md](platform.md) |
| Cloud Agent VM, install, secrets, §9 deferral | [platform.md → Cloud agent enablement](platform.md#cloud-agent-enablement) |
| Test factories | [factories.md](factories.md) |
| `src/` layout map | [source-layout.md](source-layout.md) |
| **Specific UI, ops, or test task** (search keywords) | [llms-tasks.md](llms-tasks.md) — one section |

Setup: root [README.md](../../README.md). Token budget: automatic ([sessionStart](../../.cursor/hooks/session-handbook-routing.sh) + handbook rule). Maintainer (`agent` CLI): [maintainer-cursor-settings.md](../../.cursor/prompts/maintainer-cursor-settings.md). Optional scope: [cheap-session.md](../../.cursor/prompts/cheap-session.md).