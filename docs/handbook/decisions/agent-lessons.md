# Agent lessons (repeat mistakes)

Durable anti-patterns from **scheduled automations** and **interactive agent** work. Complements in-flight PR tracking in [MEMORIES.md](../../../.cursor/automations/MEMORIES.md) ([automation-memories.md](../../../.cursor/automations/automation-memories.md)).

| Tier | Where | Holds |
| ---- | ----- | ----- |
| **Hot** | [MEMORIES.md](../../../.cursor/automations/MEMORIES.md) | Open / **`rejected`** PR keys only — who owns the fix *now* |
| **Warm** | **This file** | Wrong approach or procedural mistake worth remembering after MEMORIES rows expire |
| **Cold** | Handbook chapters, [decisions/](README.md) topic files | Invariants and conventions — promote lessons here when they become policy |

## How agents use this file

- **Do not** read the whole file every session.
- **Grep** for symptom keys before opening a **new** fix PR or re-trying a closed approach: Sentry short id (`FMD-NEXTJS-`), route slug, GHSA, hook filename, `Resend`, `st` / stack, `MEMORIES`.
- **Do not** log run history, scan notes, or open-PR status here — use MEMORIES for that.

## How to write

| When | Action |
| ---- | ------ |
| PR closed **`rejected`** and the **approach** was wrong (not merely duplicate coverage) | Add one row below in the **same PR** that records the lesson, or a immediate docs-only follow-up |
| Same mistake twice in automations + chat | Add a row; consider patching the runbook **Run path** ([automation-session-start.md](../../../.cursor/automations/automation-session-start.md)) |
| Lesson becomes team policy | Move content into [ops-and-review.md](ops-and-review.md) or the feature chapter; **delete** the row here |

**Row format:**

| Date (ET) | Trigger | Wrong move | Right move | Link |
| --------- | ------- | ---------- | ---------- | ---- |

Keep **≤ ~30** rows; delete or promote stale bullets during handbook drift passes.

**Promotion checklist (PR-ready):**

1. MEMORIES reconciled; open row added or updated if this PR owns the fix.
2. If this PR closes a **`rejected`** row for a **bad approach**, add or update a lesson row (or handbook/decision text) in the same commit.
3. If behavior or conventions changed, update the matching handbook chapter — not only this file.

Details: [create-pr/SKILL.md](../../../.cursor/skills/create-pr/SKILL.md) preconditions, [agent-workflow.md → Cursor automations](../agent-workflow.md#cursor-automations-scheduled-agents).

## Lessons

| Date (ET) | Trigger | Wrong move | Right move | Link |
| --------- | ------- | ---------- | ---------- | ---- |
| 2025-12-19 | `FMD-NEXTJS-20` / contact form email | Open a second fix PR without checking MEMORIES + `gh pr list` | Reconcile [MEMORIES.md](../../../.cursor/automations/MEMORIES.md) **`sentry-incident`** / **`agent`**; defer if #1741 still open | [#1741](https://github.com/wadehammes/filtermydiscogs/pull/1741) |
| 2025-12-19 | Resend `sendResendEmail` / HTTP/2 **headers timeout** on contact submit | Unbounded `fetch` to Resend with no timeout or retry | Cap request time; bounded retry on transient network errors; TDD in email helper specs | [#1741](https://github.com/wadehammes/filtermydiscogs/pull/1741) |
| 2025-12-19 | Cloud automation first turn | Assume `.cursor/automations/*.md` missing from repo after codebase search | `git fetch origin staging` + checkout **`staging`** + `git pull --ff-only`; then **`Read`** exact path | [automation-session-start.md § Repo checkout](../../../.cursor/automations/automation-session-start.md#repo-checkout-first-turn--before-load-order) |
| 2025-12-19 | Multi-PR automation (`max_prs` > 1) | `git checkout staging` between layers → sibling PRs off trunk | Commit layer *N*, then **`st add`** / **`gh stack add`** for layer *N+1*; **`st ss --auto`** / **`gh stack submit`** | [automation-pr-dedup.md § Multi-PR](../../../.cursor/automations/automation-pr-dedup.md#multi-pr-runs-stack-in-one-chain) |
| 2025-12-19 | MEMORIES hygiene | Append investigation notes, CI noise, or run logs to MEMORIES | **One row per root cause** with `open` / `rejected` only | [automation-memories.md § When to write](../../../.cursor/automations/automation-memories.md#when-to-write) |
| 2025-12-19 | Interactive prod regression | `st create` / new branch before dedup | Grep MEMORIES + [automation-pr-dedup.md](../../../.cursor/automations/automation-pr-dedup.md); add **`agent`** section row when opening a new tracked fix | [agent-workflow.md § LLM session start](../agent-workflow.md#llm-session-start-read-once) |
| 2026-12-20 | Same-session follow-ups on a fix PR (`st` / stack) | Fold related e2e, handbook, or automation-doc work into the original fix PR because `max_prs: 1` or a designated automation branch | Stack dependent layers: commit on layer *N*, then **`st add`**. Maintainer can **stack-merge** without waiting on each PR’s CI one-by-one | [#1745](https://github.com/wadehammes/filtermydiscogs/pull/1745) |
| 2026-12-20 | Prod **user-facing** bug (e.g. false embed skip; audio up; no Sentry) | Observability-only PR (**Sentry**, copy, logs) without fixing UX | [agent-workflow.md § Production triage (user-facing behavior)](../agent-workflow.md#production-triage-user-facing-behavior): split symptom vs telemetry → trace owning path → **red** spec → fix → e2e when needed; playback: [playback-embed-invariants.md § Playback prod triage](../playback-embed-invariants.md#playback-prod-triage-false-skip--missing-sentry) | (branch **`playback-watchdog-sentry-auto-report`**) |
| 2026-12-21 | Contact form support mail — reply goes to noreply | Pass **`reply_to`** (snake_case) into **`resend.emails.send`** | Resend SDK **`parseEmailToApiOptions`** reads only **`replyTo`**; route via **`sendResendEmail`** | — |
| 2026-12-26 | Sentry automation **#1812** merged with 1 commit; dock/E2E work landed on same branch after merge | Rely on **`open_git_pr`** description refresh; keep committing on merged PR branch | **`git fetch origin staging`** before stack work; all commits **pushed** before merge; **`pnpm verify:pr-head`** after every push/`open_git_pr`; after merge → **new** branch + PR for follow-ups ([#1815](https://github.com/wadehammes/filtermydiscogs/pull/1815)) | [automation-pr-dedup.md § Open or update a PR](../../../.cursor/automations/automation-pr-dedup.md#open-or-update-a-pr-automations) |
