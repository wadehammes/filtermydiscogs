# Nightly E2E suite (Cursor Automation)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs nightly E2E suite automation (trunk: staging).

Repo (first): `git fetch origin staging && git checkout staging && git pull --ff-only origin staging`. Cursor automation branch must be **staging**.

Token-efficient session load:
1. **Read** (exact path) `.cursor/automations/automation-session-start.md` once.
2. **First:** `.cursor/automations/MEMORIES.md` section **nightly-e2e-suite** (+ **`agent`** row `e2e-full-suite-hang` if open) — reconcile per `.cursor/automations/automation-memories.md`.
3. Read only `.cursor/automations/nightly-e2e-suite.md` — follow **Run path**.
4. Read `.cursor/automations/automation-pr-dedup.md` only before opening a PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.

If the trigger includes JSON, obey `.cursor/automations/automation-trigger-scope.md` (`open_pr`, `max_prs`, `test_run`) before running the suite. Model: `.cursor/automations/automation-model-tier.md` (Composer 2.5).
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** and execute against **`origin/staging`**. Merge runbook changes to **`staging`** so scheduled runs pick them up.

**Persistent memory:** [MEMORIES.md](./MEMORIES.md) section **`nightly-e2e-suite`** — policy [automation-memories.md](./automation-memories.md). Update in the same PR when you open a fix.

---

## Run path (token-efficient)

1. **MEMORIES** — Reconcile **`nightly-e2e-suite`** and Grep **`agent`** for **`e2e-full-suite-hang`** / embed livelock duplicates per [automation-memories.md](./automation-memories.md).
2. **Checkout** — [automation-session-start.md → Repo checkout](./automation-session-start.md#repo-checkout-first-turn--before-load-order): fresh **`staging`**.
3. **Full §9 suite** — Run [E2E execution](#e2e-execution-mandatory) on current **`staging`** HEAD (not smoke-only).
4. **Outcome:**
   - **Green** — short Slack/run summary ([all-clear template](./templates/nightly-e2e-suite-output.md#all-clear-green-suite)).
   - **Red** — capture failing spec file(s) + project(s) (chromium / phone / tablet); triage [Failure classes](#failure-triage); fix within **`max_prs`** stacked PR budget; open fix PR(s) per [automation-pr-dedup.md](./automation-pr-dedup.md).
5. **CI follow-up** — After each fix push: **`subscribe_github_ci`** until green or fix budget exhausted ([CI follow-up](#ci-follow-up-mandatory-when-open_pr)) — same pattern as [test-coverage.md](./test-coverage.md#ci-follow-up-mandatory-when-open_pr).
6. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): **`/pre-merge-review`** and **`/handbook-review`** on every PR layer before the final Slack/run summary.

---

You are the **nightly full Playwright / §9** automation for **filtermydiscogs**. Each run proves **`staging`** passes the **full** E2E matrix before the US morning — complementary to PR **E2E smoke** and post-merge **E2E full** on GitHub Actions.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging` (fix PRs target **`staging`**, never `main`)  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md) (`America/New_York`, label **`ET`**)

## Goal

Run the **full** Playwright matrix (**chromium**, **phone**, **tablet**) per [E2E execution](#e2e-execution-mandatory) — **zero failures**; **no unhandled MSW `/api/*`** ([conventions §9](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents), [platform.md → Playwright](../../docs/handbook/platform.md#playwright-instant-navigation-tests)).

**Expected outcome most runs:** green suite — post a short all-clear.

## What this automation owns (dedup)

| Owns | Does not duplicate |
| ---- | ------------------ |
| **Full E2E red on `staging`** — flaky stabilization, test drift, prod bugs caught only in full matrix | [test-coverage.md](./test-coverage.md) — Jest gaps / `pnpm coverage:gap` |
| Stacked fix PRs for failing specs (up to **`max_prs`**) | [deep-bug-scan.md](./deep-bug-scan.md) — static review of recent commits without running Playwright |
| Re-run / fix loop until CI green on opened PRs | [post-merge-staging-smoke.md](./post-merge-staging-smoke.md) — deploy advisor after risky merges |

Before opening a fix for embed/queue livelock or full-suite hang, reconcile MEMORIES **`agent`** row **`e2e-full-suite-hang`** ([#1837](https://github.com/wadehammes/filtermydiscogs/pull/1837) when still open).

## E2E execution (mandatory)

Use the matrix this bot owns — **all specs × chromium, phone, tablet** (not **`E2E_SMOKE=1`**).

| Environment | Command | Notes |
| ----------- | ------- | ----- |
| **Cursor Cloud Agent** (warm mock dev on **6767**) | **`pnpm test:e2e`** | Default scheduled runtime: [`cloud-agent-start.sh`](../../scripts/cloud-agent-start.sh) leaves mock **`pnpm dev`** on **6767**; [`run-playwright-test.sh`](../../scripts/run-playwright-test.sh) preflight + [`playwright.config.ts`](../../playwright.config.ts) **`reuseExistingServer`** when **`CI`** and **`E2E_COVERAGE`** are unset. |
| **Clean VM / wrong server on 6767** | Stop **6767** listeners, then **`pnpm test:e2e`** after mock dev per [platform.md → Cloud Agent](../../docs/handbook/platform.md#playwright-instant-navigation-tests) **or** **`pnpm build:e2e`** + **`CI=1 pnpm exec playwright test`** for **`next start`** parity | Do **not** use **`pnpm test:e2e:ci`** on Cloud Agent when **6767** is already up: it sets **`E2E_COVERAGE=1`** (no reuse) and, without **`CI=1`**, Playwright’s **`webServer`** uses **`next dev`**, which fights the warm server. |
| Maintainer local / CI-shaped | **`mise run ci-full`** or **`pnpm test:e2e:ci`** | GitHub **E2E full** shape (**`CI`** set in Actions); heavy — for parity debugging, not the default Cloud nightly path. |

**Pass bar:** 0 failed tests; skipped viewport lines are OK per handbook; **no** MSW unhandled **`/api/*`** in worker output.

After install once per environment: **`pnpm test:e2e:install`** (Chromium).

## Cloud / CI pitfalls

Scheduled Cloud Agent VMs are **not** GitHub Actions shards. Watch for:

| Pitfall | Mitigation |
| ------- | ---------- |
| **PLAYWRIGHT workers on small VMs** | Cloud runtime caps workers via [`e2e/e2eWorkerCount.ts`](../../e2e/e2eWorkerCount.ts) (`CURSOR_AGENT` / `CURSOR_AGENT_SOCKET`). On **2 vCPU** hosts this becomes **2 workers** — race timing can differ from local. Prefer **`E2E_WORKERS=1`** when flakes reproduce only on automation VMs. |
| **Port 6767 wrong server** | Stop foreign listeners; restart mock dev or use **`CI=1`** + **`build:e2e`** + **`playwright test`** — see preflight in [`run-playwright-test.sh`](../../scripts/run-playwright-test.sh). Do **not** layer **`test:e2e:ci`** on a warm Cloud **6767**. |
| **Mock embed livelock** | **`PLAYING` / `infoDelivery`** re-syncing the mock YouTube embed can **livelock** the full suite (MEMORIES **`e2e-full-suite-hang`**). Do not open a parallel fix if [#1837](https://github.com/wadehammes/filtermydiscogs/pull/1837) is still **`open`** for the same root cause. |
| **Smoke ≠ §9** | PR **E2E smoke** green does not prove this runbook passed — never claim §9 from smoke alone ([agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical)). |

Document in the run summary when you used **`E2E_WORKERS`**, a non-default server command, or deferred a flake to maintainer.

## Failure triage

For each failing spec, classify **one** primary class:

| Class | Action |
| ----- | ------ |
| **Prod bug** | Minimal fix in `src/` + red test first when behavior is wrong ([agent-workflow.md → Production triage](../../docs/handbook/agent-workflow.md#production-triage-user-facing-behavior)) |
| **Flaky** | Stabilize wait/assertions; avoid weakening user-visible contracts; prefer **`E2E_WORKERS=1`** retry before code change |
| **Test drift** | Update spec when product contract changed on **`staging`** with handbook backing |

**Ranking for multi-failure nights:** playback/embed/queue → auth/API → collection/table → cosmetic-only spec assertions last.

**One root cause per PR** — stack independent fixes up to **`max_prs`**.

## Multi-fix budget (PRs)

| Knob | Value |
| ---- | ----- |
| **Scheduled default** | **`max_prs: 3`** — up to three stacked fix PRs per run |
| **Hard cap** | **`3`** — do not exceed even if trigger sets higher |
| **Trial** | **`open_pr: false`** — run suite + Slack only |

**PR slots (1 … min(`max_prs`, 3)):** [automation-pr-dedup → Multi-PR stack](./automation-pr-dedup.md#multi-pr-runs-stack-in-one-chain):

1. Fix #1: `st create fix/e2e-<slug>` from **`staging`**
2. Fix #2+: `st add fix/e2e-<slug>` after each commit — **never** return to **`staging`** between fixes in one run
3. Each layer: MEMORIES row in **`nightly-e2e-suite`**, **`open_git_pr`**, assign **`wadehammes`** ([automation-pr-dedup](./automation-pr-dedup.md#after-open-or-update-automations--assign-maintainer))
4. Run summary: all PR URLs + `st print-stack-list -c` when ≥2 PRs

## Fix strategy

- **TDD** when fixing prod bugs — failing spec or tightened assertion first.
- **Playback / queue / embed:** follow [playback-embed-invariants.md](../../docs/handbook/playback-embed-invariants.md); full e2e must exercise the user path that failed.
- **Validation after a fix:** targeted Playwright files are OK while iterating; **before each fix PR push**, re-run the **same full matrix** as the nightly gate ([E2E execution](#e2e-execution-mandatory)) — smoke-only or single-spec green is **not** sufficient.
- Handbook: [non-negotiables.md](../../docs/handbook/non-negotiables.md) + [llms.md](../../docs/handbook/llms.md) row **only before `src/` edits**.

## Repo workflow (mandatory for code changes)

1. **`st view --json`** (or **`gh stack view --json`**) before branch work.
2. [automation-pr-dedup.md](./automation-pr-dedup.md) immediately before **`st create`**.
3. **`st create`** / **`st add`** — **never `git checkout -b`** for fixes.
4. **`./scripts/git-commit.sh`** — add **`nightly-e2e-suite`** MEMORIES row (`open`) when opening a new fix PR.
5. Before push: [Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) — **`pnpm lint:all`** + **`pnpm handbook:check`** when `src/` / `e2e/` changed + **`pnpm test:changed`**; then **full-matrix** Playwright per [E2E execution](#e2e-execution-mandatory) (mandatory on fix PRs).
6. Push, then **`open_git_pr`** (`base_branch`: **`staging`**) per [automation-pr-dedup](./automation-pr-dedup.md#open-or-update-a-pr-automations); **`pnpm verify:pr-head`** after push.
7. Do not merge or force-push **`staging`**.

## CI follow-up (mandatory when `open_pr`)

Do **not** treat “PR opened” as run complete. Each E2E fix PR must reach **green required checks** on latest commit, or hit the fix budget.

**After each push** on an automation PR branch:

1. **`cursor-subscriptions` → `subscribe_github_ci`** on the head branch.
2. **End the turn** while subscribed (no busy-poll loop).
3. On wake: fix on the **same branch**, **`./scripts/git-commit.sh`**, push, subscribe again on new HEAD.
4. **Fix budget:** at most **3** fix-and-push cycles **per PR** this run; then note *CI fix budget exhausted* and link [pr-stack-hygiene.md](./pr-stack-hygiene.md).
5. When all PRs are green or budget-exhausted, **`unsubscribe`**, then final Slack per [templates/nightly-e2e-suite-output.md](./templates/nightly-e2e-suite-output.md).

## Output

[templates/nightly-e2e-suite-output.md](./templates/nightly-e2e-suite-output.md) — load at compose time only.

## Trigger context

| Field | Default | Use |
| ----- | ------- | --- |
| `open_pr` | `true` | `false` for dry-run nights |
| `max_prs` | `3` | Stacked fix PR cap (**hard max 3**) |
| `test_run` | `false` | `true` → `_[test]_` titles, no production mutations |

See [automation-trigger-scope.md](./automation-trigger-scope.md).

**Suggested schedule:** **2:00 AM ET** nightly (off-peak); pair with morning brief knowing **`staging`** E2E was exercised on latest trunk.

## Safety

- Never commit secrets.
- Never skip **`pnpm lint:all`** / **`pnpm handbook:check`** on fix PRs that touch `src/` or `e2e/`.
- Do not post final Slack as complete while an opened PR’s required checks are still failing.

## Maintainer setup (Cursor Automations UI)

This file does **not** create the scheduled job in Cursor Cloud — maintainers do that manually.

| Item | Action |
| ---- | ------ |
| **New automation job** | Cursor → **Automations** → Create → repository **filtermydiscogs**, branch **`staging`** |
| **Instructions** | Paste **only** the bootstrap markdown block at the top of this file |
| **Model** | **Composer 2.5** ([automation-model-tier.md](./automation-model-tier.md)) |
| **Schedule** | Cron **2:00 AM ET** (or equivalent UTC) — nightly |
| **Trigger JSON** | `{"open_pr": true, "max_prs": 3}` — optional `"test_run": true` for dry run ([automation-trigger-scope.md](./automation-trigger-scope.md)) |
| **Actions** | Slack and/or run summary per team channel policy |
| **Auth** | Clone + **`st`**; **`open_git_pr`** for PRs |

Merge this runbook to **`staging`** before the first scheduled run so the agent reads current policy.