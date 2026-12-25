---
description: Combined simplify, Bugbot, security, and handbook review before shipping.
argument-hint: "[paths, branch, PR, with-reviewers, or PR-ready]"
---

**Source of truth (agents):** Read and follow **[pre-merge-review/SKILL.md](../skills/pre-merge-review/SKILL.md)** in full. Pass scope from **`$ARGUMENTS`**.

That skill’s Phase B runs **[handbook-review](../skills/handbook-review/SKILL.md)**. Scheduled automations must run this command (and `/handbook-review`) at end of work — [automation-session-start.md → End of work](../automations/automation-session-start.md#end-of-work-mandatory).

Review first — **no edits** until the combined report is written. After the report, **always fix all** findings and high-value simplify items in the same run, then re-review.
