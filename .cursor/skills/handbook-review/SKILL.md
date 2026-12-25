---
name: handbook-review
description: >-
  Read-only review of branch or path changes against docs/handbook conventions
  (rhythm-app report shape). Use for /handbook-review, before PRs, create-pr step 1,
  pre-merge-review Phase B, or "with-reviewers" / full staging snapshot.
---

# Handbook review (read-only)

Review changed code against **`docs/handbook/`** and project conventions. **Do not edit** code or handbook files in this pass unless the user replies **go**. After the report, they may ask for fixes + **`pnpm lint:all`**. **Scheduled automations** always fix all findings after the report ([automation-session-start.md → End of work](../../automations/automation-session-start.md#end-of-work-mandatory)).

**Slash command (Cursor UI):** [handbook-review.md](../../commands/handbook-review.md) — forwards here with **`$ARGUMENTS`**.

**Bundled in:** [pre-merge-review](../pre-merge-review/SKILL.md) Phase B · [create-pr](../create-pr/SKILL.md) step 1.

Report shape matches **rhythm-app** handbook-review: numbered 🔴 / 🟡 / ⚪ findings, no finding tables, clickable `` `path:line` `` in plain text (§5).

## Token budget (default)

| Mode | When | Reviewers (§3) |
| ---- | ---- | -------------- |
| **Cheap (default)** | No **`with-reviewers`**, **`PR-ready`**, or **`full staging snapshot`** in scope args | **Do not** spawn **`.cursor/agents/`** subagents — manual §4 only |
| **With reviewers** | **`with-reviewers`**, **`PR-ready`**, **`full staging snapshot`**, or user explicitly asks | Spawn matching reviewers **in parallel** (§3 table) |

Use **`git diff -U20`**; do not load whole **conventions.md** / **patterns.md**. Route via **[llms.md](../../docs/handbook/llms.md)** — one section per chapter.

## 1. Find the changes

**Scope arguments** (from user, `/handbook-review`, or parent skill):

- **`full staging snapshot`** (exact phrase) → [Full staging snapshot](#full-staging-snapshot) ( [handbook-fallow-drift.md](../../automations/handbook-fallow-drift.md) ); not a feature-branch merge-base diff.
- **Paths that exist** → those files and usual pairs (`.po.tsx`, `.spec.ts(x)`, util extracted from a hook, matching **`docs/handbook/*.md`** when under `docs/`).
- **Branch name** → diff against that branch.
- **No args** → PR base (`gh pr view --json baseRefName -q .baseRefName`) for stacked layers; if no PR or **`gh` fails**, use **`staging`**.

### Full staging snapshot

1. **`git fetch origin staging`**; checkout **`origin/staging`** (detached OK). Record **`STAGING_SHA`**.
2. **Machine gates:** **`pnpm handbook:check`**, **`pnpm lint:all`**, **`pnpm fallow:audit`** (new-only vs `origin/staging`).
3. **Scope** — **`git ls-files`** under: **`src/`**, **`.jest/`**, **`e2e/`**, **`jest.config.ts`**, **`playwright.config.ts`**, **`next.config.ts`**, **`docs/handbook/`**, **`prisma/`** when migrations exist.
4. §2–§5 on that scope; spawn **§3** reviewers when paths warrant (**with reviewers** mode).
5. **Pass** = machine gates green + no non-negotiable violations on scoped paths. Stale handbook prose without `src/` defect = 🟡.
6. Sample high-blast-radius areas if the full tree cannot be line-reviewed in one turn — do **not** skip machine gates.

When **`full staging snapshot`** is active, skip merge-base diff below.

**Base ref** (feature/path reviews): local branch or **`origin/<base>`**; **`git fetch origin <base>`** when needed.

Diff:

- `git diff $(git merge-base HEAD <base>)` — tracked committed + unstaged
- `git diff` / `git diff --cached` — extra detail
- Untracked from `git status --porcelain`

**Keep:** **`src/`**, **`.jest/`**, **`jest.config.ts`**, **`e2e/`**, **`playwright.config.ts`**, **`next.config.ts`**, **`docs/handbook/`** (accuracy), **`prisma/`** when schema/migrations change.

**Skip** unless args ask: lockfiles, generated artifacts, snapshot-only churn, pure **`.cursor/`** edits (except this skill/command).

If nothing relevant remains, say so and stop.

## 2. Read the matching chapters

1. Route paths through **[llms.md](../../docs/handbook/llms.md)** — each mapped page **once**.
2. **Always** [non-negotiables.md](../../docs/handbook/non-negotiables.md) first. Detail: [conventions → Non-negotiables](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents).
3. When hooks/utils/specs changed: [Hook checklist](../../docs/handbook/conventions.md#hook-and-feature-spec-checklist). When component specs changed: [Page object pattern](../../docs/handbook/conventions.md#page-object-pattern).
4. Routed chapters per **llms.md** (`api-routes.md`, `patterns.md`, `factories.md`, …).
5. **Skills** only as routed ([handbook-routing](../handbook-routing/SKILL.md), `api-routes`, `release-playback`, …) — not every skill.
6. **Edit guard:** [hooks README](../../.cursor/hooks/README.md) — `jest.mock` on query/mutation hooks, mocks in `.spec.tsx`, nested `describe`, `export function`, stray comments, factories outside **`src/tests/factories/`**.
7. **`git diff -U20 $(git merge-base HEAD <base>) -- <file>`**; open whole file only when needed.

## 3. Run the linters (read-only)

- **`pnpm exec biome check <changed-files>`** — no **`--write`** / **`--fix`**
- CSS under **`src/`**: **`pnpm lint:css`** (no fix)

Optional small diff: **`pnpm handbook:check`** — mention if it would fail.

**With reviewers only:** spawn **`.cursor/agents/`** in parallel:

| Reviewer | When |
| -------- | ---- |
| **`styling-reviewer`** | CSS under `src/` |
| **`testing-reviewer`** | `*.spec.ts(x)`, `*.po.tsx`, `.jest/`, `jest.config.ts`, new modules needing spec pair |
| **`api-auth-reviewer`** | `src/app/api/**`, OAuth/session, `privateRouteJson` |
| **`playback-reviewer`** | playback hooks/utils/context, embed, dock |
| **`prisma-reviewer`** | `prisma/**`, DB server libs |
| **`collection-ask-reviewer`** | Collection Command / interpret / feedback |
| **`e2e-smoke-reviewer`** | `e2e/**`, Playwright config, MSW stacks |

Pass each reviewer its files; fold findings into §5 (no duplicate manual findings).

## 4. Check the changed lines

Non-negotiables, TDD, factories, PO mocks, **`st`**, **`src/…`** imports, **`classNames`** / **`definedProps`**, spec pairs, OAuth on private routes, CSS mobile-first, copy registry, handbook sync when `src/` shifted — only on **changed** lines. One report if new code copies an existing file pattern.

## 5. Report

Summary line, then:

- `### 🔴 Fix first`
- `### 🟡 Should fix`
- `### ⚪ Worth a look`

Number findings **1, 2, 3…** globally. Each finding:

**N. Short title** *(reviewer-name if subagent)*

- `src/path/file.ts:42`
- One sentence — what goes wrong if it stays.
- **Fix:** snippet · link to `docs/handbook/…` section (or **Rule:** + link).

Example summary:

**Handbook review:** 14 findings in 6 files · 🔴 3 · 🟡 8 · ⚪ 3

End with **Linters**, **Reviewers**, **Clean files**, **Handbook gaps**, then: `To fix, tell the agent which numbers, like "fix 1–4".`

If clean, list files checked and handbook sections used.