---
description: Review branch changes against docs/handbook and AGENTS.md conventions.
argument-hint: "[base branch, paths, with-reviewers, or full staging snapshot]"
---

**Source of truth (agents):** Read and follow **[handbook-review/SKILL.md](../skills/handbook-review/SKILL.md)** in full. Pass scope from **`$ARGUMENTS`** (branch, paths, **`with-reviewers`**, **`PR-ready`**, or **`full staging snapshot`**).

Review only — **no edits** in this turn. After the report, reply **go** (or ask explicitly) for fixes + **`pnpm lint:all`**. Scheduled automations always fix all findings after the report.

Humans trigger this slash command; agents load the **skill**, not this stub.