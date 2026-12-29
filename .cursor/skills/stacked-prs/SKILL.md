---

name: stacked-prs
description: >-
  Create and manage stacked PRs into staging with st (gh-stack). Use when splitting
  large work, dependent branches, st init/add/sync/ss, or gh stack workflows.
---

# Stacked PRs (`st`)

**Non-negotiable** for substantive work ([conventions.md → Non-negotiables §8](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)): use **`st`** / gh-stack — do not open parallel feature branches off **`staging`** when stack tooling applies.

## Session gate (run first, every task)

Before reading files to implement, editing code, or creating a branch:

1. **`st view --json`**
2. **Another layer in this effort** → commit on the current branch, then **`st add <branch>`** (default until the user says not to stack)
3. **New bottom** (no stack yet) → **`st init …`** / **`st create`**; navigate → **`st checkout …`**

See [`.cursor/rules/gh-stack-always.mdc`](../../.cursor/rules/gh-stack-always.mdc).

Trunk is **`staging`**, not `main`. Full policy: [platform.md → Stacked pull requests](../../docs/handbook/platform.md#stacked-pull-requests-st).

## Prerequisites

```bash
gh extension install github/gh-stack
# source ~/.gh-stack.zsh (or st upgrade) — see platform.md
```

## Workflow

| Step                                      | Command                     |
| ----------------------------------------- | --------------------------- |
| Create stack (bottom → top)               | `st init branch-a branch-b` |
| Add layer after commits on current branch | `st add next-branch`        |
| Rebase chain                              | `st sync` or `st rebase`    |
| Push + open/update PRs                    | `st ss --auto`              |
| Inspect                                   | `st view --json`            |
| Share for review (Slack/Teams)            | `st print-stack-list -c`    |

Plan layers **before** coding: schema/API → consumers → UI/tests. **One concern per branch**; use `git add` + `git commit` deliberately per layer.

## Default: prefer stacking

**Prefer a dependent stack** for additional work until the user explicitly says **not** to stack (siblings, one PR, standalone branch). Applies across themes — feature + handbook, automation, **`.cursor/`**, multiple concerns in one session you’ll merge on GitHub together.

| Do | Don’t |
| --- | --- |
| Commit on layer *N*, then **`st add layer-(N+1)`** so upper **`base`** is layer *N*’s HEAD | **`st init`** / **`st add`** while the current layer has **no commits** (siblings off **`staging`**) |
| **`st ss --auto`** on the chain — GitHub stack merge/review | New parallel branch off **`staging`** when you could **`st add`** on the existing stack |

**Automations:** Same default — multi-PR runs stack in one chain ([test-coverage.md](../automations/test-coverage.md), `max_prs` > 1). **Exceptions:** user opts out.

**Stack page URL:** GitHub exposes `https://github.com/{owner}/{repo}/stack/{N}` only after **two or more** PRs are linked. Use **`st print-stack-list -S`** (optionally with **`-c`**) once that exists; with a single PR, skip **`-S`** or expect a stderr note and PR-only bullets (no duplicate header link). Prefer **`gh extension upgrade stack`** / **`st upgrade-all`** for **gh-stack v0.3.0+**.

## Agent rules (non-interactive)

- **`st ss --auto`** — never bare `st submit` (prompts for titles).
- **`st view --json`** — never bare `st view` (TUI hangs).
- **`st init` / `st add`** — always pass branch name arguments.
- Commits: prefer **`scripts/git-commit.sh`** (repo commit-msg hooks); Cursor blocks raw `git commit`.
- Prefer **`st`** over raw **`gh stack`** so flags match maintainer scripts (`st cheatsheet`).
- **`st print-stack-list -c`** for paste-friendly review lists; **`-S`** only when sharing the GitHub stack page (multi-PR stacks).
- After **`st ss --auto`**, confirm **Unit gates** and **E2E smoke** actually started on every layer. Missing required checks are not a queue — see [platform.md → Continuous integration](../../docs/handbook/platform.md#continuous-integration).
