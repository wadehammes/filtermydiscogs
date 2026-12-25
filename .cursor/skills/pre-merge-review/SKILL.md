---
name: pre-merge-review
description: >-
  Run simplify (quality, performance, reuse), Bugbot, security review, and
  handbook-review skill on local or branch changes before commit/PR. Use for
  /pre-merge-review or combined review before shipping.
---

# Pre-merge review (simplify + Bugbot + security + handbook-review)

Parallel read-only subagents → **[handbook-review](../handbook-review/SKILL.md)** → targeted fixes → combined report. Do not commit unless the user asks.

## Scope

1. User-named paths, PR, branch, or keywords → use that.
2. Else:

```bash
git diff --no-color
git diff --cached --no-color
```

3. If both empty: `git show --stat --patch --no-color HEAD`.

**Base:** PR parent (`gh pr view --json baseRefName`) or **`staging`**. Diff: `git diff -U20 $(git merge-base HEAD <base>)`.

## Phase A — Parallel subagents (`run_in_background: false`, report only)

Resolve the git root once for Bugbot and security subagents:

```bash
git rev-parse --show-toplevel
```

Use that absolute path as **Full Repository Path** (not a machine-specific path from docs or chat).

| # | Subagent | Notes |
| - | -------- | ----- |
| 1 | `generalPurpose` | Simplify / quality |
| 2 | `generalPurpose` | Simplify / performance — when diff touches **`src/app`**, layouts, or RSC data loading, read [nextjs-agent-skills](../nextjs-agent-skills/SKILL.md) and apply **`next-performance`** / **`vercel-react-best-practices`** heuristics (handbook still wins) |
| 3 | `generalPurpose` | Simplify / reuse |
| 4 | `bugbot` | `description: "Bugbot"` · review-bugbot skill prompt shape |
| 5 | `security-review` | `description: "Security Review"` · review-security skill prompt shape |

```text
Full Repository Path: <absolute path from git rev-parse --show-toplevel>
Diff: uncommitted changes
Custom Instructions: <optional>
```

Use `branch changes` for whole branch vs `staging`; default **`uncommitted changes`** for dirty tree. Do not pre-compute diff for Bugbot/security subagents.

## Phase B — Handbook-review

1. **Read** [handbook-review/SKILL.md](../handbook-review/SKILL.md) once.
2. Execute §1–§5 with scope from Phase A / user.
3. **Token budget:** default **cheap** (no `.cursor/agents/`). Use **`with-reviewers`** or **`PR-ready`** in the user message to enable §3 reviewer subagents.

Output is the skill §5 report (numbered 🔴 / 🟡 / ⚪) — paste under **Handbook** in the final report.

## Phase C — Fixes

Aggregate Phase A + B; dedupe; **fix all** findings and **high-value simplify** items (shared helpers, duplicated e2e/setup paths, unused branches in the diff). **Deferred** only for large refactors outside the current files. Re-run the reviews after fixes. `pnpm test -- <specs>`, `tsc --strict` when `src/` changed. Scheduled automations follow this same bar ([automation-session-start.md → End of work](../../automations/automation-session-start.md#end-of-work-mandatory)). After a PR is opened, also check GitHub **Bugbot** comments — they can find issues local simplify missed ([Bugbot PR comments](../../automations/automation-session-start.md#bugbot-pr-comments-mandatory-after-every-opened-pr)).

## Final report

| Section | Format |
| ------- | ------ |
| **Bugbot** | Table: Severity · `file:line` · Finding (or one-line pass) |
| **Security** | Same |
| **Simplify** | Fixed / Deferred bullets |
| **Handbook** | Full handbook-review §5 block (not a table) |

## Related

- [handbook-review](../handbook-review/SKILL.md)
- [create-pr](../create-pr/SKILL.md)
- [agent-workflow.md](../../docs/handbook/agent-workflow.md)