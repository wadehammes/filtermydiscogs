---

name: handbook-routing
description: >-
  Which handbook chapter to read before coding. Use at the start of substantive
  tasks (features, refactors, API, CSS, tests).
---

# Handbook routing

Source of truth: **`docs/handbook/`**. Task map: **[`llms.md`](../../docs/handbook/llms.md)**. Repo index: **[`llms.txt`](../../llms.txt)** (optional for external crawlers; same entry paths as step 1–2).

## Workflow

1. Read [`non-negotiables.md`](../../docs/handbook/non-negotiables.md) (rules + context efficiency).
2. Open **`llms.md`** → core table rows **before** the first code change; **`llms-tasks.md`** → **one** matching section when the core row is not enough (each chapter **once** per task).
3. Reuse documented patterns — extend existing hooks/components; no parallel implementations.
4. If behavior or conventions change → update the matching **`docs/handbook/*.md`** (and root **README** if Features/Pages/Setup/Tech Stack shift).

**Tokens:** Grep/Glob to locate code; **`git diff -U20`** for review; load other **`SKILL.md`** files only when **llms.md** routes there.

## Post-work (before your final reply)

When the session changed **`src/`**, **`.jest/`**, **`jest.config.ts`**, **`e2e/`**, **`playwright.config.ts`**, **`next.config.ts`**, or new test patterns:

1. Open **`llms.md`** and the chapter(s) it maps for this area.
2. **Edit handbook** in the same turn if anything documented is now wrong or missing.
3. If you truly changed nothing doc-worthy, **name the section headings you checked** — not a bare “handbook still accurate.”
4. Cursor **`stop`** runs [`.cursor/hooks/session-stop-checks.sh`](../../.cursor/hooks/session-stop-checks.sh) when git shows `src/` changes without `docs/handbook/*.md` (among other gates) — treat that follow-up as mandatory completion, not optional.

## Substantive vs skip

**Read chapters:** features, refactors, auth, Prisma, App Router handlers, CSS/layout, new test behavior.

**May skip full pass:** obvious typos, single-line fixes with unchanged behavior.

## Agent entry points

- **[AGENTS.md](../../AGENTS.md)** — repo agent instructions; align with the handbook.
- **[agent-workflow.md](../../docs/handbook/agent-workflow.md)** — session start, slash commands, automations table (do not load every runbook).
- **Review (read-only)** — [handbook-review](../handbook-review/SKILL.md) (`/handbook-review` slash → same skill). **Ship** — [create-pr](../create-pr/SKILL.md).
- **Cursor** — sessionStart brief handbook pointer; always-on rule in [`.cursor/rules/filtermydiscogs-handbook.mdc`](../../.cursor/rules/filtermydiscogs-handbook.mdc); task skills under [`.cursor/skills/`](../) **on demand** via **llms.md**.
