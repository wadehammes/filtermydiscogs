# Agent workflow

Checklist for **tools and LLMs** working in this repo—complements [AGENTS.md](../../AGENTS.md) and Cursor **stop** hooks.

## LLM session start (read once)

External tools may discover [llms.txt](../../llms.txt) at the repo root ([llmstxt.org](https://llmstxt.org/) index); Cursor sessions still follow **AGENTS.md** + the table below.

| Step | Action |
| ---- | ------ |
| 1 | [non-negotiables.md](non-negotiables.md) |
| 2 | [llms.md](llms.md) — **core table rows**; [llms-tasks.md](llms-tasks.md) — **one section** when needed |
| 3 | [decisions.md](decisions.md) when choosing between two patterns |
| 4 | **Grep/Glob** → open one file or **`git diff -U20`** — not full-tree reads |
| 5 | One **`.cursor/skills/*/SKILL.md`** when **llms.md** routes there |
| 6 | **Bugfix / security / prod regression** — Grep [MEMORIES.md](../../.cursor/automations/MEMORIES.md); policy [automation-memories.md](../../.cursor/automations/automation-memories.md) |
| 6b | Before re-trying a **closed** fix or opening a new PR for the same symptom — **Grep** [decisions/agent-lessons.md](decisions/agent-lessons.md) (wrong-approach tier; not a substitute for MEMORIES) |
| 7 | **User-facing prod regression** — [Production triage (user-facing behavior)](#production-triage-user-facing-behavior) (TDD; feature playbook when listed) |

**Do not** load every file under [`.cursor/automations/`](../../.cursor/automations/) or [`.cursor/skills/`](../../.cursor/skills/) unless you are editing that automation/skill or debugging a scheduled run.

**Cursor codebase index:** [`.cursorignore`](../../.cursorignore) and [platform.md → Codebase indexing](platform.md#codebase-indexing) — team reuse, first-index onboarding, and what stays out of semantic search.

Reuse existing hooks, components, and `api.*`—no parallel implementations. Contributors: [for-humans.md](for-humans.md). Unfamiliar with the repo? Skim [handbook README](README.md) — not required every agent session.

## While implementing

| Concern | Handbook |
| ------- | -------- |
| Branches / PRs | [conventions.md → Non-negotiables §8](conventions.md#non-negotiables-substantive-work-and-agents) + [platform.md → Stacked pull requests](platform.md#stacked-pull-requests-st) — **`st`** / gh-stack; plan layers before the first edit |
| Tests | [conventions.md → Non-negotiables](conventions.md#non-negotiables-substantive-work-and-agents) (TDD, factories, flat hook `describe`, mocks in POs) |
| CSS / layout | [conventions.md](conventions.md) mobile-first, Stylelint nesting |
| App Router pages, RSC/`use client`, bundle, runtime verify | [nextjs-agent-skills/SKILL.md](../../.cursor/skills/nextjs-agent-skills/SKILL.md) (then one Vercel global skill from its table) + [decisions/app-router-and-rendering.md](decisions/app-router-and-rendering.md) |
| New API | [api-routes.md](api-routes.md) + [database.md](database.md) |
| Storage / privacy | [data-storage.md](data-storage.md) |

## Production triage (user-facing behavior)

Default workflow for **prod regressions**, **“it looked broken to the user”** reports, and **“no Sentry issue”** — not only playback. Observability fixes are part of triage; they **do not** substitute for fixing what the listener experienced.

| Step | Do |
| ---- | -- |
| 1. Split concerns | **User symptom** — exact copy, control state, route, and sequence (first action after load, modal vs dock, etc.). **Telemetry gap** — missing event, wrong tag, suppressed report, wrong fingerprint. One root cause can explain both; still name them separately before you code. |
| 2. Trace the owning path | Entry UI → hook / provider / route handler → side effects (toast, redirect, email, skip advance). Route via [llms.md](llms.md) + [feature-guides/](feature-guides/README.md) or domain invariants (e.g. [playback-embed-invariants.md](playback-embed-invariants.md)). **Grep** [agent-lessons.md](decisions/agent-lessons.md) + [MEMORIES.md](../../.cursor/automations/MEMORIES.md) before a parallel fix PR. |
| 3. Hypothesis = behavior | Prefer **ordering**, **stale refs**, **missing gate/arm**, **early return**, **wrong default** over “we need more logging.” If audio/UI looks correct but automation disagrees, the automation’s state machine is usually wrong. |
| 4. TDD (required) | **Red:** smallest failing spec at the right layer — unit for pure logic, hook spec, **context** integration for cross-cutting client state, **`route.spec`**, component spec via **PO** mocks. **Green:** minimal production diff. **E2E** when timing, iframe, or full navigation matters; keep repro close to the user path (see playbook below). |
| 5. Ship bar | User-visible behavior matches spec; telemetry reflects real failures when product policy says it should; handbook row for the feature/invariant updated in the same PR when triage steps change. |
| 6. Anti-patterns | Close with **Sentry-only**, **copy-only**, or **analytics-only** while the bad UX still reproduces; weaken assertions to green CI; skip the red spec because production is “hard to test.” |

**Feature playbooks (concrete step 2–4):**

| Area | Playbook |
| ---- | -------- |
| Playback embed / false skip / skip Sentry | [playback-embed-invariants.md → Playback prod triage](playback-embed-invariants.md#playback-prod-triage-false-skip--missing-sentry) |
| Sentry / MCP / resolve in PR | [platform.md → Sentry runbook](platform.md#sentry-runbook) + [sentry/SKILL.md](../../.cursor/skills/sentry/SKILL.md) |
| Contact / email | [MEMORIES](../../.cursor/automations/MEMORIES.md) + Resend paths in [platform.md](platform.md) |

[conventions.md → TDD](conventions.md#test-driven-development-tdd): fix **product** when user-visible specs fail rightly.

## Before you finish (same turn as last code change)

1. **Handbook** — If `src/`, test layout, CI, hooks, or conventions changed, update the matching **`docs/handbook/*.md`** ([llms.md](llms.md)). If nothing was wrong, name the **section headings** you verified.
2. **README** — If user-facing features, routes, setup, or tech stack listed there changed, update root [README.md](../../README.md).
3. **Local checks** (substantive `src/` work):

   ```sh
   mise run pr-prep   # lint:all, handbook:check (includes handbook:audit), test:changed, fallow audit — preferred before PR
   pnpm test:e2e      # non-negotiable §9: full suite, 0 failures, no MSW unhandled /api/* noise (see conventions)
   ```

   Targeted alternatives: `pnpm lint:all`, `pnpm handbook:check`, `pnpm test:changed`, **`mise run prep-changed`**, **`mise run ci-full`** (unit gates + full E2E with **`build:e2e`**).

**Herdr / Zed (no Cursor stop hook):** enable [`.githooks/pre-push`](../../.githooks/README.md) or run **`mise run prep-push`** / **`scripts/pr-ritual.sh --push`** before **`st ss --auto`**. See [platform.md → Herdr and Zed](platform.md#herdr-and-zed-maintainer-workflow).

## Cursor stop hook (one follow-up per turn)

[`.cursor/hooks/session-stop-checks.sh`](../../.cursor/hooks/session-stop-checks.sh) may prompt you to:

- Sync handbook when `src/` changed without `docs/handbook/*.md`
- Run **`pnpm lint:all`** after substantive edits (deduped per conversation)
- Run **`handbookTestRules.spec.ts`** when feature test files changed
- Nudge README, terms/privacy, Prisma generate, login-copy Jest, or **`test:changed`** (FMD-specific sections)

Dedupe state: **`.cursor/hooks-state/`** (gitignored); fingerprint hashes **changed file contents**, not only paths (fixes inside an already-edited file re-run lint/Jest nags). Legacy standalone stop scripts are **not** wired in `hooks.json`; see [`.cursor/hooks/README.md`](../../.cursor/hooks/README.md).

**Biome handbook rules:** [`.cursor/hooks/lint-handbook-edit.mjs`](../../.cursor/hooks/lint-handbook-edit.mjs) runs on **`preToolUse`** / **`postToolUse`** (`before` / `after`) and reports **new** handbook-backed Biome diagnostics (GritQL **`plugin`**, barrels/imports, and built-ins in [`handbookBuiltinRules.mjs`](../../tools/biome/handbookBuiltinRules.mjs)) with handbook links. **`handbookBiomeLinks.spec.ts`** keeps those hrefs valid (`pnpm handbook:audit`).

**`enforce-handbook-edit`:** Denies only **new** violations introduced by the edit (`newHandbookViolations` in [`handbookEditGuard.ts`](../../src/tests/utils/handbookEditGuard.ts)) for rules **not** covered by Biome plugins (flat hook `describe`, inline test literals, …) — editing near legacy violations does not block. **`nested-describe`** ignores multiline **`import { … }`** lines (`describe,`); if blocked incorrectly, fix the guard in [`handbookEditGuard.spec.ts`](../../src/tests/utils/handbookEditGuard.spec.ts) — do not strip **`afterAll`** / **`jest`** imports.

## Analysis tools (optional)

| Goal | Command / tool |
| ---- | ---------------- |
| Dead code / impact before delete | `pnpm fallow:dead-code`, `pnpm fallow:audit` — [fallow/SKILL.md](../../.cursor/skills/fallow/SKILL.md) |
| Unsure which chapter applies | [decisions.md](decisions.md) → [llms.md](llms.md) |
| Production errors | [platform.md → Sentry runbook](platform.md#error-monitoring-sentry), Sentry MCP skill |

## Herdr + Cursor `agent`

**Herdr** panes run **`agent`** with the pane folder as cwd. Use **`filtermydiscogs`** as the folder so **`AGENTS.md`**, **`.cursor/rules/`**, and **sessionStart** load — [maintainer-cursor-settings.md](../../.cursor/prompts/maintainer-cursor-settings.md). **`/model`** → Composer / Fast for routine work; new agent session per task. **`stop`** hooks may not run from Herdr — [platform.md → Herdr and Zed](platform.md#herdr-and-zed-maintainer-workflow). Slash commands: **`/handbook-review`**, **`/create-pr`**.

## Slash commands (interactive agents)

| Command | Read | Purpose |
| ------- | ---- | ------- |
| **`/handbook-review`** | [handbook-review/SKILL.md](../../.cursor/skills/handbook-review/SKILL.md) (slash: [command stub](../../.cursor/commands/handbook-review.md)) | Review-only vs handbook; rhythm-style §5 report; **cheap default** (no agent reviewers). **`with-reviewers`** / **`PR-ready`** / **`full staging snapshot`** for **`.cursor/agents/`**. Base = PR parent; trunk monthly: **`full staging snapshot`**. |
| **`/create-pr`** | [`.cursor/commands/create-pr.md`](../../.cursor/commands/create-pr.md) + [create-pr skill](../../.cursor/skills/create-pr/SKILL.md) | Handbook review → **`st ss --auto`** → **`gh pr edit`** → **`gh pr checks --watch --fail-fast`**; fix CI in-session |
| **`/production-database-release`** | [production-database-release/SKILL.md](../../.cursor/skills/production-database-release/SKILL.md) (slash: [command stub](../../.cursor/commands/production-database-release.md)) | Prisma 8 prod/preview releases — preflight, migrate via Vercel build, **no** manual prod **`db update`** |

## Cursor automations (scheduled agents)

Long runbooks live in git — **not** in the Cursor automation **Instructions** UI. Each file starts with a **Maintainer — Cursor automation prompt** block: paste only that bootstrap into Cursor; edit policy in the repo and merge to **`staging`**.

**Token-efficient runs:** [`.cursor/automations/automation-session-start.md`](../../.cursor/automations/automation-session-start.md) — one assigned runbook + **Run path**; [MEMORIES.md](../../.cursor/automations/MEMORIES.md) section + [automation-memories.md](../../.cursor/automations/automation-memories.md) reconcile; [templates/](../../.cursor/automations/templates/) at compose time; [automation-trigger-scope.md](../../.cursor/automations/automation-trigger-scope.md) when the scheduler passes JSON; [automation-model-tier.md](../../.cursor/automations/automation-model-tier.md) (**Composer 2.5** on every Cloud Automation — set in Cursor UI per job); [automation-pr-dedup.md](../../.cursor/automations/automation-pr-dedup.md) before PRs. Scheduled automations open PRs with **`open_git_pr`**, not **`gh pr create`**. See [Context efficiency (tokens)](#context-efficiency-tokens).

**Slack layout (all digests):** [`.cursor/automations/automation-slack-readability.md`](../../.cursor/automations/automation-slack-readability.md) — section breaks, mobile line length, one-metric-per-line; load at compose time with templates.

**Maintainer locale (dates/times):** [`.cursor/automations/maintainer-locale.md`](../../.cursor/automations/maintainer-locale.md) — `America/New_York` (Wilmington, NC), label **`ET`**.

**LLMs:** Use **this table** for orientation. Open **one** runbook file when editing that automation or when a scheduled run’s policy is ambiguous.

| Runbook | Role | Output | `open_pr` (scheduled default) | ET cadence (suggested) |
| ------- | ---- | ------ | ----------------------------- | ---------------------- |
| [morning-production-health-brief.md](../../.cursor/automations/morning-production-health-brief.md) | Prod Sentry + Vercel overnight | Slack; ≤1 fix PR | true (≤1 P0/P1) | Daily 7:00 |
| [sentry-incident-investigation.md](../../.cursor/automations/sentry-incident-investigation.md) | Prod Sentry fixes (TDD) | PR + run summary | true (fix runs) | Daily off-peak |
| [weekly-ops-health.md](../../.cursor/automations/weekly-ops-health.md) | Dependabot / `pnpm audit` | Slack; ≤**`max_prs`** (default **3**) stacked | true (1 GHSA/layer) | Sun PM |
| [sentry-feedback-digest.md](../../.cursor/automations/sentry-feedback-digest.md) | User feedback (Ask, playback) | Slack only | false | Mon AM |
| [release-readiness-brief.md](../../.cursor/automations/release-readiness-brief.md) | Pre-`make release` | Slack only | false | Manual / Fri |
| [post-merge-staging-smoke.md](../../.cursor/automations/post-merge-staging-smoke.md) | Risky **`staging`** merges 48h | Slack advisor | false | Daily / manual |
| [pr-stack-hygiene.md](../../.cursor/automations/pr-stack-hygiene.md) | Open PRs → **`staging`**, CI, stale stacks | Summary / comment | true (trivial CI) | Weekly |
| [test-coverage.md](../../.cursor/automations/test-coverage.md) | Test gaps on recent merges; **`subscribe_github_ci`** until green or fix budget | Slack after CI gate; ≤**`max_prs`** (default **6**) | true | Weekly |
| [handbook-fallow-drift.md](../../.cursor/automations/handbook-fallow-drift.md) | **`/handbook-review full staging snapshot`** | Slack; ≤1 fix PR | true (≤1 cluster) | Monthly (1st Sun PM) |
| [deep-bug-scan.md](../../.cursor/automations/deep-bug-scan.md) | Recent **`staging`** commits — critical correctness | Slack; ≤**3** stacked fix PRs; surplus → **`[deep-bug-scan]`** issues | true (default `max_prs` **1**) | Daily off-peak ET |
| [contact-form-slack-triage.md](../../.cursor/automations/contact-form-slack-triage.md) | **#contact-form** Slack submissions | Thread verdict; ≤1 fix PR | true (≤1) | Slack: new message |

**Ops vs prod:** **npm/Dependabot** → [weekly-ops-health.md](../../.cursor/automations/weekly-ops-health.md) + [ops-health-check skill](../../.cursor/skills/ops-health-check/SKILL.md). **Production errors/traffic/CWV** → [morning-production-health-brief.md](../../.cursor/automations/morning-production-health-brief.md) + [production-health-check skill](../../.cursor/skills/production-health-check/SKILL.md).

**Cloud checkout:** Scheduled runs must use repo branch **`staging`** and **`git pull --ff-only origin staging`** on the first turn ([automation-session-start.md → Repo checkout](../../.cursor/automations/automation-session-start.md#repo-checkout-first-turn--before-load-order)). If an agent reports `automation-session-start.md` missing, it is usually a **stale clone** or **search-only** lookup — not absent from GitHub.

Automations follow the same gates as interactive agents where they touch code: **`st`** (never **`git checkout -b`** for feature work), **`./scripts/git-commit.sh`**, **`pnpm lint:all`**, **`pnpm handbook:check`** when `src/` or pairing changes, **`pnpm test:e2e`** for substantive playback / Collection Ask / client API work ([conventions.md → Non-negotiables](conventions.md#non-negotiables-substantive-work-and-agents)). Cron runs should **`git fetch origin staging`** when the checkout may be stale. **`open_pr` automations** that push branches (notably [test-coverage.md](../../.cursor/automations/test-coverage.md)) must **`subscribe_github_ci`** after each push and fix failures until required checks are green or the runbook fix budget is exhausted — async equivalent of **`gh pr checks --watch`** on **`/create-pr`**.

**Before opening a PR:** reconcile [MEMORIES.md](../../.cursor/automations/MEMORIES.md) and read [automation-pr-dedup.md](../../.cursor/automations/automation-pr-dedup.md); **defer** when an open row or open PR to **`staging`** already covers the same key (Sentry id, GHSA, route cluster, spec file). **Grep** [decisions/agent-lessons.md](decisions/agent-lessons.md) when the symptom matches a past **rejected** approach. Record *Deferred — covered by #NNN* in the Slack/run summary. When opening a **new** tracked fix, add a MEMORIES row in the same commit ([automation-memories.md](../../.cursor/automations/automation-memories.md)); add a lesson row when closing **`rejected`** for a wrong approach ([agent-lessons.md](decisions/agent-lessons.md)). **After** open/update, assign **`wadehammes`** ([maintainer-locale.md](../../.cursor/automations/maintainer-locale.md)).

## Stacked PRs

Trunk **`staging`**. All substantive work: **gh-stack** via **`st`** — [non-negotiables.md → Branches](non-negotiables.md#branches-and-prs), [platform.md → Stacked pull requests](platform.md#stacked-pull-requests-st).

## Context efficiency (tokens)

Same patterns as rhythm-app’s frontend handbook (compact digest, thin routing, diff-first review):

| Do | Avoid |
| -- | ----- |
| [non-negotiables.md](non-negotiables.md) + **llms.md** core rows + one **llms-tasks.md** section | Pasting entire **conventions.md** / **patterns.md** when one section link suffices |
| **Grep** / **Glob** to find symbols, then open one file | Broad directory reads and huge file dumps into the thread |
| **`git diff -U20 $(git merge-base HEAD <base>) -- path`** for review | Whole-file reads when the diff is enough ([handbook-review/SKILL.md](../../.cursor/skills/handbook-review/SKILL.md)) |
| **`st view --json`**, short **`git log parent..HEAD`** for stack scope | Full **`git log`**, repeating **`st view`** every turn |
| Load a **`.cursor/skills/*/SKILL.md`** only when **llms.md** routes there | Pulling every skill into context “just in case” |
| One handbook chapter per topic **per task** | Re-reading the same chapter for each file in a batch edit |
| Fresh agent session when **`preCompact`** or **`session-thread-balloon`** nudges fire | Letting a long Herdr thread run through repeated summarization |

**Long threads (automatic):** [`.cursor/hooks/session-thread-balloon.sh`](../../.cursor/hooks/session-thread-balloon.sh) on **`preCompact`** + **`beforeSubmitPrompt`**; agent-turn reminders via **`stop`** when it runs. Thresholds: [hooks README → session-thread-balloon](../../.cursor/hooks/README.md).

**Token budget (automatic):** [`session-handbook-routing.sh`](../../.cursor/hooks/session-handbook-routing.sh) on Cursor **sessionStart** + always-on [**filtermydiscogs-handbook.mdc** → Context efficiency](../../.cursor/rules/filtermydiscogs-handbook.mdc) — no paste required. Optional scope tightening: [`.cursor/prompts/cheap-session.md`](../../.cursor/prompts/cheap-session.md).

**Token budgets (CI):** `handbookTokenBudgets.spec.ts` in `pnpm handbook:audit`. **AGENTS.md** (stripped) ≤ **2k**; **`.cursor/rules/`** with **`alwaysApply: true`** ≤ **2k**; **always loaded** = **AGENTS** + **`llms.md` table rows** ≤ **8k**. ~**1.5k** per handbook page with **grandfathered** mega-chapters — **conventions**, **patterns**, and **components-features** start with agent “do not load whole file” callouts; route via **llms.md** section links. MCP runbooks: **`.cursor/skills/`** only.

**Maintainer IDE settings (cost):** [maintainer-cursor-settings.md](../../.cursor/prompts/maintainer-cursor-settings.md) — short **User Rules**, default **Fast** model, plugin noise.

**Handbook review:** [handbook-review/SKILL.md](../../.cursor/skills/handbook-review/SKILL.md) (agents) · **`/handbook-review`** slash → thin [command stub](../../.cursor/commands/handbook-review.md). Cheap by default; PR parent base; trunk **`full staging snapshot`**. Bundled: [pre-merge-review/SKILL.md](../../.cursor/skills/pre-merge-review/SKILL.md).

## Reviewers (read-only subagents)

Read-only agents in **`.cursor/agents/`** return a verdict + one line per finding (no edits). Run before PR-ready, or **`/handbook-review with-reviewers`** — not on every cheap review.

- **`styling-reviewer`**: CSS modules, `src/styles/modules/`, themes, importers of changed CSS
- **`testing-reviewer`**: specs, POs, Jest config; spec-pair / TDD / mock placement on changed tests
- **`api-auth-reviewer`**: `src/app/api/**`, OAuth gates, `privateRouteJson`, identity scoping
- **`playback-reviewer`**: queue, embed, overrides, `releasePlayback.context.*` — never TDD-exempt
- **`prisma-reviewer`**: schema, migrations, Prisma server code and DB routes
- **`collection-ask-reviewer`**: Collection Command palette, interpret/set-list/feedback
- **`e2e-smoke-reviewer`**: Playwright specs, smoke list, `build:e2e` / MSW alignment

## Skills

Kickoff-style workflows live under **`.cursor/skills/`** — load one when the task matches (**`create-component`** for new UI: reuse check → scaffold → spec → **`styling-reviewer`**; **`nextjs-agent-skills`** when touching **`src/app`**, layouts, client boundaries, or bundle/runtime verify — pair with at most **one** global skill from its table). Index: [`.cursor/skills/README.md`](../../.cursor/skills/README.md). Maintainer install: **`mise run agent-skills-install`** ([maintainer-cursor-settings.md](../../.cursor/prompts/maintainer-cursor-settings.md)).
