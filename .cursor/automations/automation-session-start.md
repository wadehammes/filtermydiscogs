# Automation session start (token-efficient)

**Applies to:** every scheduled Cursor automation in [`.cursor/automations/`](./). Interactive agents doing the same bot work should follow the same rules.

**Goal:** one runbook + small shared satellites per run — not the whole handbook, not every skill, not every automation file.

## Model (Composer 2.5 only)

Cloud runs cannot set model via `.cursor/environment.json`. **Composer 2.5** must be selected in **Cursor → Automations** (per job) and in **Cloud Agents → default model** for ad-hoc cloud tasks.

| Do | Never |
| -- | ----- |
| Run as **Composer 2.5** only | **Third-party** models (Claude, GPT, Gemini, …) — not allowed on this repo, ever |
| Omit `model` on **`CreateAgent`** workers (inherit Composer 2.5) | **Grok** or any non-Composer slug on workers or parent sessions |
| If the session model is wrong, **stop** and report maintainer UI misconfiguration | Silently continue on Grok or third-party models |

Full policy: [automation-model-tier.md](./automation-model-tier.md).

## Repo checkout (first turn — before Load order)

Policy files live on trunk **`staging`** only (not **`main`** until release promotion). Cloud workspaces can be **stale** after merges.

```bash
git fetch origin staging
git checkout staging
git pull --ff-only origin staging
```

| If Read fails on `.cursor/automations/…` | Do |
| ---------------------------------------- | --- |
| File “not in repo” after search/explore | **Do not** assume absent. Run checkout above, then **`Read`** the exact path (not codebase search only). |
| Still missing on disk | `git show origin/staging:.cursor/automations/automation-session-start.md` — if that prints content, your checkout is wrong; fix git state before continuing. |
| Missing on `origin/staging` | Policy PR not merged yet — follow the assigned runbook’s **Run path** and note *session-start pending merge* in the run log. |

Cursor automation settings: **Repository branch = `staging`** (match GitHub default branch for this repo).

## Load order (this run only)

| Step | Read | Skip |
| ---- | ---- | ---- |
| 1 | **This file** (once per run) | — |
| 2 | **Assigned runbook only** — the file named in your Cursor bootstrap (e.g. `sentry-incident-investigation.md`). Prefer the runbook’s **## Run path** section; scroll to other sections only when that step needs them (templates at the end, optional PR gates, etc.). | Other files under `.cursor/automations/` except step 3–5 when applicable |
| 2b | [MEMORIES.md](./MEMORIES.md) — **your runbook section only** + reconcile per [automation-memories.md](./automation-memories.md) | Full file when section is empty; skip on Slack-only runs with no deferrals |
| 2c | **Grep** [agent-lessons.md](../../docs/handbook/decisions/agent-lessons.md) for run symptoms (Sentry id, route, GHSA, `Resend`, stack/`st`) before the first **new** fix PR this run | Full read; skip on Slack-only runs with no code PR |
| 3 | [maintainer-locale.md](./maintainer-locale.md) | Until you write Slack/run-summary times (then read **Locale** + **Rules** only — not the full applies-to list) |
| 4 | [automation-pr-dedup.md](./automation-pr-dedup.md) | Before first PR and each new layer; includes **multi-PR stack** policy when **`max_prs` > 1** (Slack-only: skip) |
| 4b | [automation-trigger-scope.md](./automation-trigger-scope.md) | **First turn** when the scheduler passes JSON — apply `open_pr`, `max_prs`, pinned Sentry issue/theme before discovery |
| 5 | Handbook | **Only** rows listed in the runbook’s **Handbook** / **Handbook routing** bullet — open **that chapter once**, matching section headings only. Start from [non-negotiables.md](../../docs/handbook/non-negotiables.md) **only before the first `src/` edit**. Route via [llms.md](../../docs/handbook/llms.md) core table + [llms-tasks.md](../../docs/handbook/llms-tasks.md) **one section** — never load every handbook chapter. |
| 6 | Skills | **One** skill when the runbook names it (e.g. `sentry`, `ops-health-check`, `stacked-prs`, `create-pr`, `nextjs-agent-skills` when editing `src/app` or layouts). **End of work** also loads [pre-merge-review](../skills/pre-merge-review/SKILL.md) and [handbook-review](../skills/handbook-review/SKILL.md) — see [End of work](#end-of-work-mandatory). Do not read [`.cursor/skills/README.md`](../skills/README.md) or unrelated skills. |
| 7 | `AGENTS.md` | Rely on runbook + repo workspace rules unless the run explicitly debugs agent config |

**Do not** “read the entire runbook” into context upfront if **Run path** lists section headings — jump to those sections.

## Investigation & repo (low tokens)

- **`git fetch origin staging`** once at start when the checkout may be stale.
- **`st view --json`** once before branch work — not every tool call.
- **`gh`** with `--json` and tight limits (`gh pr list --limit 100`, targeted `--search`) — not unpaginated dumps.
- **Morning brief / Slack digests:** cite merged fixes as plain **`#NNN`** in Slack; use **git + Vercel** for deploy lines. Do **not** `gh pr view` merged PRs for narrative — Cursor attaches them to the run UI.
- **Grep / Glob** for symbols and paths before **Read** on large files (`src/hooks/useReleasePlayback*.ts`, `conventions.md`, etc.).
- **Code:** `git diff -U20` from merge base for the files you will touch — not whole-file reads when the diff is enough.
- **Mid-run / thread length:** After early turns, do **not** re-read this file, the assigned runbook, other **`.cursor/automations/`** files, **`AGENTS.md`**, or handbook chapters already used this run. Prefer **Grep**, narrow **Read**, and **`git diff`** on paths in scope — not a full **Run path** or runbook reload each turn.
- **Sentry MCP:** one backlog query → pick **one** (or runbook cap) issue → `get_sentry_resource` for **that** issue — not full issue dumps or repeated `find_organizations`.
- **Vercel MCP:** only tools the runbook names for overnight briefs — not the full tool catalog.

## Before code (substantive `src/` only)

Runbook may defer this until optional-PR gates pass (morning brief, weekly ops):

1. [non-negotiables.md](../../docs/handbook/non-negotiables.md) digest
2. Matching **llms.md** rows → one chapter section each
3. Failing spec / TDD only for the files you change — do not load the whole Jest tree
4. Pre-push / PR gates: [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) (scheduled-automation row). CI enforces runbook wording via [`verify-automation-runbooks.mjs`](../../scripts/verify-automation-runbooks.mjs) in **`pnpm handbook:check`**.

## End of work (mandatory)

Every scheduled automation **must** run both reviews at the end of the run, after implementation and verification gates, and **before** the final Slack/run summary (and before treating a PR as ready):

1. **`/pre-merge-review`** — follow [pre-merge-review/SKILL.md](../skills/pre-merge-review/SKILL.md) on this run’s branch diff vs the PR parent or **`staging`**. Scope is **branch changes** when the tree is clean.
2. **`/handbook-review`** — follow [handbook-review/SKILL.md](../skills/handbook-review/SKILL.md) (cheap default unless the runbook already requires **`full staging snapshot`** or **`with-reviewers`**). Pre-merge-review Phase B **is** this handbook-review; still emit the handbook-review §5 report.

| Run outcome | Reviews |
| ----------- | ------- |
| Commits, file edits, or an opened/updated PR | **Required** on that diff |
| Slack-only / report-only with **no** file changes | Run both skills; if handbook-review §1 finds nothing relevant, record *no reviewable diff* and continue |
| [handbook-fallow-drift.md](./handbook-fallow-drift.md) | Keep **`/handbook-review full staging snapshot`** as the run’s main review; still run **`/pre-merge-review`** on any fix-PR branch before treating that PR as ready |

**Always fix all** review findings in the same run: every **🔴**, **🟡**, and **⚪** item, plus **high-value simplify** items from pre-merge-review (reuse, dead duplication, shared helpers). Re-run the reviews after those fixes. Defer only a large refactor that is outside the run’s files or would change unrelated product behavior — record that deferral in the run summary. Do not skip these reviews, or leave findings unfixed, because `max_prs`, Slack-first, or CI subscribe already ran.

## Bugbot PR comments (mandatory after every opened PR)

Local **`/pre-merge-review`** Bugbot/simplify passes are **not** enough. GitHub Bugbot often files findings the local scans miss.

After **each** `open_git_pr` (and after every later push to that PR):

1. **`pnpm verify:pr-head`** ([`verify-pr-head-matches-branch.sh`](../../scripts/verify-pr-head-matches-branch.sh)) — PR **`headRefOid`** and commit list must match **`origin/<branch>`** ([automation-pr-dedup.md → Open or update a PR](./automation-pr-dedup.md#open-or-update-a-pr-automations)). Re-push + **`open_git_pr`** until exit **0**; do not mark the PR ready for merge while this fails.
2. **`subscribe_github_pr`** on that PR (reuse an active subscription via `list_subscriptions` when the PR matches). Also keep **`subscribe_github_ci`** as the runbook requires.
3. Wait for Bugbot / `cursor[bot]` review comments. Read **review comments**, **reviews**, and **issue comments** (`gh api` / `gh pr view`). Do not treat “no comments yet” as a pass on the same turn the PR was opened.
4. For **each** Bugbot finding: read the cited `file:line`, **verify** it against the branch diff, then **implement** every confirmed finding. Dismiss only after verification shows a false positive, and record why in the run summary.
5. Commit, push, **`open_git_pr`** when the PR branch moved, **`pnpm verify:pr-head`**, re-subscribe, and repeat until Bugbot has posted and no confirmed finding remains open.
6. A PR is not ready, and the run is not done, until **`pnpm verify:pr-head`** passes and this Bugbot pass finishes for every PR opened this run.



## Deliverables (write last)

When composing **Slack** (or a run summary pasted to Slack):

1. Read [automation-slack-readability.md](./automation-slack-readability.md) — **Rules** + **Checklist** only (not the full runbook map).
2. Read [maintainer-locale.md](./maintainer-locale.md) — **Locale** + **Rules** only.
3. Open the runbook’s [templates/](./templates/) file or inline **Slack message format** — structure only; layout follows step 1.
4. **Test coverage** (`open_pr`): final digest only after [CI follow-up](./test-coverage.md#ci-follow-up-mandatory-when-open_pr) (🟢 / 🟡 / 🔴 per template); use **`cursor-subscriptions`** `subscribe_github_ci` after each push — do not treat “PR opened” as done.

Keeps long examples out of early turns.

## Maintainer Cursor UI

- **Model:** [automation-model-tier.md](./automation-model-tier.md) — **Composer 2.5** for every cloud run (dashboard default + each Automation).
- **Trigger JSON:** [automation-trigger-scope.md](./automation-trigger-scope.md) — pass `open_pr`, `max_prs`, `sentry_issue_url`, `theme` from the scheduler when possible.

Bootstrap paragraph in each runbook should **not** say “read the entire file …”. Use the shared bootstrap in [maintainer-locale.md](./maintainer-locale.md#automation-bootstrap-blurb) or the runbook’s **Cursor Instructions** block.