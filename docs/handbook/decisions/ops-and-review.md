# Ops, review, and production

## Monitoring and ops

| If you need… | Use | Not |
| ------------ | --- | --- |
| Overnight prod errors, traffic, CWV | [production-health-check skill](../../.cursor/skills/production-health-check/SKILL.md) / [morning brief](../../.cursor/automations/morning-production-health-brief.md) | `pnpm audit` alone |
| Dependabot / npm advisories | [ops-health-check skill](../../.cursor/skills/ops-health-check/SKILL.md) / `mise run ops-health` | Sentry sweep as security fix |
| Trunk handbook + Fallow drift | **`/handbook-review full staging snapshot`** — [handbook-fallow-drift](../../.cursor/automations/handbook-fallow-drift.md) | No-arg review on **`origin/staging`** expecting layer diff |

## Branches and handbook review

| If you need… | Use | Not |
| ------------ | --- | --- |
| New feature or fix branch | **`st view --json`** → **`st create`** / **`st add`** on **`staging`** | **`git checkout -b`** for stack work |
| Push + open/update PR | **`./scripts/git-commit.sh`**, **`st ss --auto`** | Raw **`git commit`** in agent sessions |
| Review **this PR layer** | **`/handbook-review`** — base = PR parent | Diff only against **`staging`** when stacked |

Details: [conventions.md §8](../conventions.md#non-negotiables-substantive-work-and-agents), [stacked-prs skill](../../.cursor/skills/stacked-prs/SKILL.md).

## MEMORIES vs agent lessons

| If you need… | Use | Not |
| ------------ | --- | --- |
| Skip duplicate **open** fix PR (Sentry id, GHSA, route) | [MEMORIES.md](../../.cursor/automations/MEMORIES.md) + [automation-pr-dedup.md](../../.cursor/automations/automation-pr-dedup.md) | Full-file read every turn |
| Remember a **rejected approach** or repeat procedural mistake | [agent-lessons.md](agent-lessons.md) — **Grep** symptom keys | Run logs or scan notes in MEMORIES |
| Permanent invariant or convention | Handbook chapter or decision topic | Ever-growing lesson table |

Promotion: [agent-lessons.md § How to write](agent-lessons.md#how-to-write).

## Sentry (production)

| Signal | Action | Not |
| ------ | ------ | --- |
| **`user.visible:true`** or **error_boundary**, rising users | Fix in **`src/`** on **`staging`** — **`Fixes FMD-NEXTJS-*`** | Ignore without triage |
| Stack under **`src/`**, new/regressed API **5xx** | TDD fix ([sentry-incident investigation](../../.cursor/automations/sentry-incident-investigation.md)) | “Fix” **`beforeSend`** drops in app |
| Expected noise (GTM, extensions, pool blip) | Monitor or ignore with reason ([platform.md → Sentry](../platform.md#sentry-runbook)) | Drive-by PR |
| **`issue.category:feedback`** | Product triage — [feedback digest](../../.cursor/automations/sentry-feedback-digest.md) | Auto-merge prompt edits |

Details: [sentry skill](../../.cursor/skills/sentry/SKILL.md). Automations index: [agent-workflow.md → Cursor automations](../agent-workflow.md#cursor-automations-scheduled-agents).

## Docs and agent finish

| If you changed… | Update |
| --------------- | ------ |
| Behavior, routes, hooks, test patterns | Matching handbook chapter ([llms.md](../llms.md)) |
| User-facing features, setup, tech stack | Root **[README.md](../../README.md)** |
| Storage, clear-data, privacy | [data-storage.md](../data-storage.md) + About/Legal |
| New `api.*` or route shape | [api-routes.md](../api-routes.md) / [database.md](../database.md) |

Details: [agent-workflow.md](../agent-workflow.md).