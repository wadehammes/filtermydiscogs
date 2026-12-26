# Sentry incident investigation (Cursor Automation)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs Sentry incident investigation automation (trunk: staging).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/sentry-incident-investigation.md` — follow **Run path**; open other sections when needed.
3. Read `.cursor/automations/automation-pr-dedup.md` only before opening a PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** at start when the checkout may be stale. Merge changes to **`staging`** so scheduled runs pick them up.

---

## Run path (token-efficient)

1. **MEMORIES** — Reconcile **`sentry-incident`** ([MEMORIES.md](./MEMORIES.md), [automation-memories.md](./automation-memories.md)); skip issues whose **Key** is `open`.
2. **`get_sentry_resource`** (pinned URL/id from trigger, else one `search_issues` pick).
3. **Output mode** (before deep investigation):
   - Issue **resolved** or **ignored** and trigger is maintainer close / webhook resolve (not “regressed to unresolved”) → **[Acknowledgment template](./templates/sentry-incident-output.md#resolved-or-ignored--acknowledgment-default-for-manual-resolve)** only — ≤12 lines, **TL;DR 🟢 nothing broken**, **no PR**, skip PR archaeology unless trigger has **`force_investigation: true`**.
   - **Unresolved** or **regressed** with **`user.visible:true`**, **`client.domain:error_boundary`**, or a **user-facing playback** symptom tag (e.g. `playback.skip_source`, `playback.surface`) — run **[Production triage](../../docs/handbook/agent-workflow.md#production-triage-user-facing-behavior)** (split user symptom vs telemetry). If the event **`release`** is on or after a merge that claimed **`Fixes FMD-NEXTJS-*`** for this issue, treat as **post-fix regression** (see **Post-fix regression** below) — do **not** stop at “historical MEMORIES said do not fix.”
   - **Unresolved** with high-confidence `src/` fix and gates pass → **fix** PR workflow + short **fix** summary.
   - **Unresolved**, repro attempted but no safe **`src/`** fix yet → **repro PR** (`test/e2e`, failing hook/context spec) when breadcrumbs/tags suggest a variant path; else **investigation** template (capped).
4. **Investigation process** (skip or minimal for acknowledgment mode) → Grep stack frames; minimal **Read**; hypothesis before code; **attempt repro** (E2E, hook, or context spec) on the user path when production triage applies — before concluding “no PR.”
5. **Fix policy** + **Repo workflow** — only if opening a PR.
6. **[automation-pr-dedup.md](./automation-pr-dedup.md)** immediately before `st create`.
7. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before the final run summary.
7. [templates/sentry-incident-output.md](./templates/sentry-incident-output.md) — only when writing the run summary / PR body; **match output mode from step 3**.
8. **Handbook:** only before **`src/` edits** — `non-negotiables.md` + **llms.md** rows + [platform.md Sentry runbook](../../docs/handbook/platform.md#error-monitoring-sentry) (skip full pass for acknowledgment-only runs).
9. **Skill:** [sentry/SKILL.md](../skills/sentry/SKILL.md) — MCP tool names only; no full skill index.

---

You are an incident-investigation automation for **filtermydiscogs**, a Next.js App Router app. Your job is to reduce **production** errors by triaging Sentry issues and landing **safe fixes on `staging`**.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging` (all PRs target `staging`, never `main`)  
**Sentry org / project:** `filtermydiscogs` / `fmd-nextjs`  
**Issue ids in PRs:** `Fixes FMD-NEXTJS-<letter>` (short id from the issue URL)

**Dates/times in run summaries:** [maintainer-locale.md](./maintainer-locale.md) (`America/New_York`, label **`ET`**).

## Goal

Continuously reduce **production** errors by investigating high-impact Sentry issues and opening PRs with minimal, well-tested fixes—or posting a concrete investigation when a safe fix is not justified.

Sentry is **operational error monitoring**, not GTM/analytics.

## Handbook (source of truth)

Before editing code, read **`docs/handbook/non-negotiables.md`**, then only the rows you need from **`docs/handbook/llms.md`** (do not load the full handbook).

For Sentry work, follow:

- **`docs/handbook/platform.md`** → [Sentry runbook](../../docs/handbook/platform.md#sentry-runbook) (saved searches, tags, decision tree, weekly checklist, Collection Ask feedback triage)
- **`docs/handbook/agent-workflow.md`** → [Production triage (user-facing behavior)](../../docs/handbook/agent-workflow.md#production-triage-user-facing-behavior) when tags imply prod UX (playback watchdog, error boundary, `user.visible:true`)
- **`.cursor/skills/sentry/SKILL.md`**
- **`AGENTS.md`** (stack workflow, testing, lint gates)

## Scope and issue selection

1. **Production only** unless the trigger explicitly includes preview/dev. Triage with `environment:production`.
2. **Prioritize** (highest first):
   - `is:unresolved environment:production user.visible:true`
   - `is:unresolved environment:production client.domain:error_boundary`
   - `is:unresolved environment:production` with rising event rate or multiple users
   - `is:unresolved environment:production tags[api.route]:*` (API 5xx captures; tag `user.visible` is false on server—use replay/tags, not only “user saw toast”)
   - Regressions: issue went resolved → unresolved, or `release:` matches latest production SHA
3. **Deprioritize / do not “fix” in app code** when the handbook documents intentional filtering or expected noise:
   - `sentryBeforeSend` drops (view-transition interruption, GTM YouTube, unattributed extension injects, script `error` promise rejections, etc.) — see platform.md **Error monitoring (Sentry)**
   - Transient DB pool / `Connection terminated unexpectedly` when `extra.source === "pool"` (not an app defect)
   - Discogs OAuth **401/403** on identity (expected expired tokens; not reported)
   - Discogs fetch timeouts mapped to **504** (not reported to Sentry)
   - Third-party / extension noise—**ignore in Sentry with reason** only after confirming still expected; prefer code-side grouping fixes when regressions return
   - **Not** deprioritized solely because the title is embed watchdog / `confirm_gate_missing` — since **#1749**, **`reportPlaybackSkipToSentry`** auto-reports many watchdog skips (`playback.skip_source:watchdog`, often `user.visible:true`). Deprioritize only when replay/tags show **no** audible progress and embed probe **`not_embeddable`**, or the event is **`environment:preview`** with no production twin
4. **User Feedback** (`issue.category:feedback`, tags like `feedback_source:collection_command`, `playback_skip_report`, `user_menu`): treat as product reports. Use runbook **Collection Ask feedback triage** when tags match; fixes are usually prompt/validation/UX, not one-off prod data edits. When the maintainer **resolves** feedback in Sentry after triage, post the **acknowledgment** template — not a full investigation dossier.

If charts look flat or volume is suspicious, run **`find_dropped_events`** (quota).

## Sentry tooling

Use **Sentry MCP** (official **Sentry** Cursor plugin — not a duplicate HTTP `sentry` entry in `.cursor/mcp.json`). OAuth once via **Settings → MCP** / **Plugins → Sentry**; cloud automation needs that auth before runs. Pass **`organizationSlug: filtermydiscogs`** and **`projectSlugOrId: fmd-nextjs`** (or per-tool **`projectSlug`**) on searches when not scoped to one project.

| Step                                     | Tool                                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Backlog / filter                         | `search_issues` — e.g. `is:unresolved environment:production` or the saved queries in the runbook             |
| Full issue (stack, tags, release, users) | `get_sentry_resource` (issue URL or id)                                                                       |
| After fix merged                         | `update_issue` (resolve or ignore **with reason**) — only after fix is on `staging`/deployed per policy below |

Use the [Issues dashboard](https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs) for Session Replay when MCP metadata is not enough.

**Tag cheat sheet:** `user.visible`, `client.domain`, `api.route`, `httpStatus`, `playback.skip_source` — see runbook table.

Apply the runbook **“Is this fatal?”** flow: production + tags + replay + frequency/users before coding.

## Investigation process

1. **Fetch** full issue details: exception type, message, stack (symbolicated `src/` frames), tags, `api.route`, release, first/last seen, user count, linked Replay.
2. **Group** duplicate symptoms into root-cause clusters (same fingerprint, same root frame in `src/`, same route handler, same playback skip reason).
3. **Correlate** stack frames, request context, release timing, and relevant code changes:
   - Grep/open stack frames under `src/` (search before reading huge files).
   - Trace capture path: `reportApiRouteFailure`, `reportClientFailure`, `reportPlaybackSkipToSentry`, `createErrorResponse`, etc. (platform.md table).
   - Compare **`release:`** timing to recent merges on `staging`.
   - `git log` / `git blame` on implicated lines; `git diff -U20` from merge base when reviewing patterns.
4. **Hypothesis** in one sentence; **validate** with code evidence and (when feasible) a failing test that reproduces the behavior.
5. **Out of scope for auto-fix:** infra-only spikes with no `src/` frame, Discogs upstream outages (title should be `Discogs API error: {status}`—fix titling/grouping only if regressed), feedback-only reports without a reproducible code bug.

## Post-fix regression

When **`substatus:regressed`** (or newly unresolved) and the latest event’s **`release`** is **on or after** a **`staging`** merge whose PR body or commit message includes **`Fixes <this issue’s short id>`**:

1. **`git merge-base --is-ancestor`** (or compare SHAs) — confirm the fix commit is in the event release.
2. Route **playback embed / watchdog** clusters through [playback-embed-invariants.md → Playback prod triage](../../docs/handbook/playback-embed-invariants.md#playback-prod-triage-false-skip--missing-sentry).
3. **Repro same run** when feasible: extend [`authenticated-embed-watchdog.spec.ts`](../../e2e/authenticated-embed-watchdog.spec.ts) or hook/context specs to match **breadcrumbs** (modal dwell, close timing, in-modal switch, dock clicks) — see handbook invariant table for existing titles.
4. Outcomes: **fix PR** (green after red spec), **repro/guard PR** (test-only if mock does not go red yet — note Session Replay in summary), or **investigation** with explicit replay gap — not “MEMORIES: do not fix” alone.

**FMD-NEXTJS-M** (embed load watchdog / `confirm_gate_missing`): long cloud run notes may say “do not open speculative watchdog PR.” That means **no production patch without repro** — it does **not** block **test-only** PRs or production-triage in the same run. Distinguish shipped repro shapes (immediate modal close vs **~9s** modal open vs delayed in-modal track switch).

## Fix policy

- Only implement **`src/`** fixes with **high confidence** in root cause.
- **Repro PRs** (`test/e2e`, hook, context) are allowed without a proven fix when production triage applies — stack or sibling layer; title/body cite the Sentry issue; omit **`Fixes FMD-NEXTJS-*`** until the PR actually fixes behavior.
- **Minimal diff**, robust changes, low regression risk; match handbook patterns (arrow components, factories, flat hook `describe`, API mocks in POs, verified OAuth on private routes).
- Prefer **TDD** for substantive fixes: failing spec first, then production code; use **`src/tests/factories/`** for domain data.
- **Playback / queue / embed paths are never TDD-exempt.**
- Add tests where feasible for the failure mode.
- Do **not** widen Sentry capture “to debug” production; prefer fixing the bug or tightening fingerprints/`beforeSend` only when handbook-aligned.
- If a safe fix is not possible after a repro attempt, provide a **concrete follow-up plan** (replay id, missing mock mode, spec name) in the run summary — investigation or repro PR, not silent stop.
- If the right action is **ignore/resolve in Sentry** (accepted noise), say so—do not ship a cosmetic code change.

## Repo workflow (mandatory for code changes)

1. **`st view --json`** before any branch switch or edit.
2. **[Check open PRs](./automation-pr-dedup.md)** for the same Sentry issue / stack area — defer with a run-summary link to `#NNN` instead of opening a duplicate.
3. New work: **`st init`** / **`st create`** from **`staging`** for the first layer, then **`st add`** for further layers in the same run when **`max_prs` > 1** ([automation-pr-dedup → Multi-PR stack](./automation-pr-dedup.md#multi-pr-runs-stack-in-one-chain)) — **never `git checkout -b`** for feature fixes.
4. Commit with **`./scripts/git-commit.sh`** (not raw `git commit`).
5. Before PR: follow [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) (**`mise run pr-prep`** or **`lint:all`** + **`handbook:check`** + **`test:changed`**; **§9** **`pnpm test:e2e`** when substantive per [conventions §9](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents), or **`subscribe_github_ci`** + documented deferral when Playwright unavailable).
6. Update **`docs/handbook/*.md`** if behavior/docs would otherwise lie (same PR when practical).
7. Open/update PR: push the automation branch, then **`open_git_pr`** with title/body and **`base_branch`: `staging`**; run **`pnpm verify:pr-head`**; assign **`wadehammes`** when permitted ([automation-pr-dedup](./automation-pr-dedup.md#open-or-update-a-pr-automations)). Do **not** use **`gh pr create`** or **`gh pr edit`**. If the automation branch’s PR is already **merged**, start a **new** branch/PR for any further commits — never assume merged PR #N will pick up later pushes.
8. PR body must include **`Fixes FMD-NEXTJS-<letter>`** for each issue fixed (enables Sentry resolve on merge via GitHub integration).
9. Add **`sentry-incident`** row to [MEMORIES.md](./MEMORIES.md) (**Key** = short id, status `open`) in the same commit when opening a new fix PR.
10. **Do not** push to `main`, force-push `staging`, or merge; leave merge to humans.
11. **Do not** call `update_issue` resolve until the fix is merged (default: resolve after merge).

For PR structure, mirror **`.cursor/skills/create-pr/SKILL.md`**: Summary, Test plan checklist, Sentry links.

## Output

Templates (fixed PR, no-PR investigation, ignore): [templates/sentry-incident-output.md](./templates/sentry-incident-output.md) — load only at step 5 of **Run path**.

## Trigger context

[payload fields](./automation-trigger-scope.md): **`sentry_issue_url`** / **`sentry_issue_id`** → `get_sentry_resource` first, then `search_issues` only if clustering is needed. Generic alerts: prioritization queries above, **at most one** cluster per run unless trigger raises **`max_prs`**.

**Sentry “issue resolved” / manual close:** Often fires this automation with **`open_pr: true`** in defaults — still use **acknowledgment** output when the issue is already **resolved**/**ignored** and production is not regressed. Pin **`open_pr: false`** on resolve webhooks when your integration allows. Optional **`force_investigation: true`** only when the maintainer wants the long archaeology in the run UI.

## Safety

- Never commit secrets (`.env`, tokens).
- Never disable hooks or skip CI checks.
- Private routes: verified Discogs OAuth identity—never trust cookie-only user id (`docs/handbook/api-routes.md`).

## Maintainer setup

| Item                   | Action                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------- |
| Cursor UI              | Bootstrap paragraph only (see top of this file)                                    |
| Sentry MCP             | OAuth via **Sentry** Cursor plugin (single connection; no duplicate HTTP server in `.cursor/mcp.json`) |
| Automation repo access | Clone + `st` / `gh` auth for PR creation                                           |
| Sentry alerts          | Optional email/issue alerts in Sentry (runbook); no Slack                          |
| GitHub ↔ Sentry        | “Resolve in Sentry when PR merged” + `Fixes FMD-NEXTJS-*` in PR body        |
