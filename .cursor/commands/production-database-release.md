---
description: Run the Prisma 8 production database release runbook — preflight, migrate-only policy, no manual prod DDL.
argument-hint: "[authoring | preflight | incident — optional]"
---

**Source of truth (agents):** Read and follow **[production-database-release/SKILL.md](../skills/production-database-release/SKILL.md)** in full. Pass mode from **`$ARGUMENTS`** when given (`authoring`, `preflight`, `incident`); otherwise infer from the user message.

**Handbook:** [database.md → Production database release runbook](../../docs/handbook/database.md#production-database-release-runbook).

Execute the skill checklist — run allowed commands in the shell, report preflight/build status, and **never** mutating Prisma against production from the laptop. Ask before **`pnpm release`** / tagging unless the user already asked to release.