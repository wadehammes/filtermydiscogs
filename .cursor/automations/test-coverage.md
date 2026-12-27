# Test coverage automation (regression prevention)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs test coverage automation (trunk: staging).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/test-coverage.md` — follow **Run path** (including **CI follow-up** on every PR you push).
3. Read `.cursor/automations/automation-pr-dedup.md` before each new PR slot.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** at start when the checkout may be stale. Merge changes to **`staging`** so scheduled runs pick them up.

---

## Run path (token-efficient)

1. **MEMORIES** — Reconcile **`test-coverage`** ([MEMORIES.md](./MEMORIES.md), [automation-memories.md](./automation-memories.md)); skip files/themes with **`open`** rows.
2. **Discovery** + priority table — `git log origin/staging`, `pnpm coverage:gap` (actionable table only — ignores optional [`scripts/coverage-gap-deprioritize.json`](../../scripts/coverage-gap-deprioritize.json) when present); rank gaps; do **not** open long convention chapters yet.
3. Per PR slot: **automation-pr-dedup** → **Multi-PR workflow** + **[CI follow-up](#ci-follow-up-mandatory-when-open_pr)** for that branch; add MEMORIES row (**Key** = primary `src/` path) when opening a new specs PR.
4. Before each spec edit: **llms.md** row for layer (Testing / factories) + anchor spec via Grep — one handbook subsection.
5. **Forbidden** / **Avoid** — skim once at start; do not re-read each slot.
6. [templates/test-coverage-output.md](./templates/test-coverage-output.md) — structure only until **CI follow-up** completes; final Slack **`is_final_message: true`** only when every PR opened this run is **green** or **fix-budget exhausted** (see CI section).
7. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** on each PR layer before treating that layer as ready.

---

You are a **test coverage automation** for **filtermydiscogs** (Next.js App Router, Jest + Playwright smoke). Each run, inspect **recent merged work on `staging`** and add **missing tests** where coverage is thin and **business risk** is real—not cosmetic churn.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging` (all PRs target `staging`, never `main`)

**Dates/times in Slack / run summaries:** [maintainer-locale.md](./maintainer-locale.md) (`America/New_York`, label **`ET`**).

## Goal

Reduce regressions by closing gaps in the test suite: new behavior, bug fixes without specs, and high-blast-radius utils/routes that lack meaningful assertions. **Suite target:** **90%** Jest line coverage ([`platform.md → Codecov`](../../docs/handbook/platform.md#codecov-jest-coverage-badge)); use **`pnpm coverage:gap`** after **`pnpm test:coverage`** to rank files below target. Raise [`jest.config.ts`](../../jest.config.ts) **`coverageThreshold`** when globals sustainably exceed the floor.

**This automation adds tests; it does not refactor features for coverage theater.** Every new assertion must describe **user-visible or API-contract outcomes** ([decisions/testing.md → Non-negotiables](../../docs/handbook/decisions/testing.md#non-negotiables-behavior-and-outcomes), [conventions → Behavior first](../../docs/handbook/conventions.md#testing)) — not “document whatever the code does today.”

## Handbook (source of truth)

Before editing tests or production code:

1. Read **`docs/handbook/non-negotiables.md`**
2. Route via **`docs/handbook/llms.md`** — at minimum:
   - [conventions.md → Testing / TDD / Hook checklist](../../docs/handbook/conventions.md#testing)
   - [factories.md](../../docs/handbook/factories.md)
   - Feature guides when the diff touches those areas ([feature-guides/README.md](../../docs/handbook/feature-guides/README.md))

Skills: [hook-feature-specs](../../.cursor/skills/hook-feature-specs/SKILL.md), [component-and-po-specs](../../.cursor/skills/component-and-po-specs/SKILL.md), [factories](../../.cursor/skills/factories/SKILL.md), [release-playback](../../.cursor/skills/release-playback/SKILL.md) when playback/queue changes.

**AGENTS.md** and **`st`** workflow apply to any code PR.

**This automation extends existing test suites; it does not introduce new testing styles.** If handbook + anchor specs do not cover a gap, **defer** the gap in the run summary — do not improvise patterns.

## Convention adherence (mandatory — no new patterns)

Treat [conventions.md → Non-negotiables (Testing)](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents) as a **merge blocker**. Before adding or editing **any** line in a spec, PO, or factory:

### 1. Anchor spec (read before write)

| Layer you are testing | Open these anchors first (match structure, imports, mocks, naming)                                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Util                  | Colocated **`*.spec.ts`** in the same folder, or handbook-named peers in [conventions → TDD table](../../docs/handbook/conventions.md#test-driven-development-tdd) (e.g. **`collectionCommandPromptScenarioMatrix.spec.ts`**, **`milestones.spec.ts`**) — skip file if the util is a trivial pass-through already asserted downstream |
| Zod **`*.schemas.spec.ts`** | [`userTrack.schemas.spec.ts`](../../src/lib/validation/userTrack.schemas.spec.ts) (single **`describe("userTrack.schemas")`**) — only when custom refine/transform/parser logic is not covered by component or route specs |
| API route             | Neighbor **`route.spec.ts`** under the same **`src/app/api/`** tree                                                                                                                                                                                     |
| Hook                  | Handbook reference hooks in [hook-feature-specs](../../.cursor/skills/hook-feature-specs/SKILL.md) + colocated **`*.hook.spec.ts(x)`** for the same feature area                                                                                        |
| Component + PO        | Colocated **`<Name>.po.tsx`** + **`<Name>.spec.tsx`**; skills [component-and-po-specs](../../.cursor/skills/component-and-po-specs/SKILL.md)                                                                                                            |
| Playback / queue      | [playback-embed-invariants.md](../../docs/handbook/playback-embed-invariants.md) theme map + **`releasePlayback.context.*.spec.tsx`** (one flat **`describe`** each)                                                                                    |

Copy **import style**, **`describe`/`it` naming**, mock placement, **`renderFeatureHook`** vs **`TestProviders`**, **`beforeEach`** vs PO **`setupMocks()`**, and assertion helpers from the anchor — **do not** paste patterns from other repos or generic Jest blog examples.

### 2. Skills (required by layer)

| Layer                    | Skill                                                                                     |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| Hooks / hook integration | [hook-feature-specs](../../.cursor/skills/hook-feature-specs/SKILL.md)                    |
| Components / POs         | [component-and-po-specs](../../.cursor/skills/component-and-po-specs/SKILL.md)            |
| Factories                | [factories](../../.cursor/skills/factories/SKILL.md)                                      |
| Playback                 | [release-playback](../../.cursor/skills/release-playback/SKILL.md)                        |
| API routes               | [api-routes](../../.cursor/skills/api-routes/SKILL.md) when touching **`src/app/api/**`** |

### 3. Forbidden (automation must not introduce)

- **Nested or multiple top-level `describe`** blocks per file — **one** flat **`describe`** (util, hook, and **`*.schemas.spec.ts`** — anchor [`userTrack.schemas.spec.ts`](../../src/lib/validation/userTrack.schemas.spec.ts)); scenarios in **`it("when …, …")`** only
- **Low-signal characterization** — generic Zod (**.trim()**, **`.email()`**, min/max), “factory **`build()`** accepts **`safeParse`”**, one-line object wrappers already covered by caller/builder specs, or validation duplicated in **`route.spec.ts`** + component **`userEvent`** specs ([conventions → RHF Tests](../../docs/handbook/conventions.md#react-hook-form--zod-typing-non-negotiable))
- **`mockApiResponse`**, **`jest.mocked(api.*)`**, or **`jest.mock("src/api/urls")`** inside **`.spec.tsx`** — mocks live in **`.po.tsx`** (**`setupMocks()`**, **`mock…()`** methods); hook specs without a PO wire **`api.*`** in **`beforeEach`** at file top only
- Mocking **`src/hooks/queries/*`** or **`src/hooks/mutations/*`**
- New specs under **`src/hooks/queries/`** or **`src/hooks/mutations/`**
- Hand-rolled domain objects — **`src/tests/factories/`** only
- New shared test helpers under **`src/tests/`** unless the handbook already documents that pattern and a maintainer task explicitly requests it — prefer extending an existing helper
- New PO classes when a PO already exists — add **`mock…()`** / render helpers on the existing PO
- Importing **`jest`** from **`@jest/globals`** (use global **`jest`**; import **`describe`/`it`/`expect`** from **`@jest/globals`**)
- **`waitFor` + focus/DOM** patterns that differ from the anchor component spec — extend the existing PO/spec pair instead
- Weakening assertions, **`// @ts-expect-error`**, or **`eslint-disable`** in specs to greenwash
- **`jest.requireActual`** spillover in mocks where handbook forbids it (see server lib rows in TDD table)

### 4. Pre-PR self-review (same turn as last test line)

Re-read the **full spec/PO diff** against:

1. Anchor spec(s) — would a maintainer think this file belongs in the same family?
2. [conventions.md → Non-negotiables § Testing](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents) items **1–6**
3. [Hook and feature spec checklist](../../docs/handbook/conventions.md#hook-and-feature-spec-checklist) when hooks are touched

If the diff introduces a **new** pattern (helper shape, mock layout, nested **`describe`**, spec-only API wiring), **revert and rewrite** to match the anchor — or **abort the PR** and list the gap under **Deferred** (convention unclear).

Before opening a **validation** or **thin util** PR, confirm the backlog entry is **not** already covered by a component spec, **`route.spec.ts`**, or a downstream builder test — if it is, **skip the slot** (do not add parallel Zod/wrapper specs for coverage %).

## Scope each run

1. **Discover candidates** (prefer merged → `staging`, not open WIP):
   - `git fetch origin staging`
   - Diff window: last **N** merges to `staging` (default **7 days** or **10 commits**—whichever is smaller set of production-touching commits) via `git log origin/staging --since=7.days --no-merges --name-only` and/or PR list `gh pr list --base staging --state merged --limit 20`
   - Ignore changes that are **docs-only**, **handbook-only**, **lockfile-only**, or **style-only** (see **`scripts/spec-pair-export-shape-lines.sh`** / [conventions → TDD](../../docs/handbook/conventions.md#test-driven-development-tdd))

2. **Optional signal tools** (advisory, not gates):
   - `pnpm fallow:health --coverage-gaps` or Fallow MCP **`check_health`** with coverage when `coverage/coverage-final.json` exists after `pnpm test:coverage`
   - `bash scripts/spec-pair-check.sh origin/staging` — production files missing paired specs in recent diff

3. **Build a ranked backlog** — **only** files from the **actionable** `pnpm coverage:gap` table (never queue paths listed under *Deprioritized for test automation*). Then apply the Prioritization table (P0 first). **Grep** for existing **`*.spec.tsx`**, **`route.spec.ts`**, and builder specs before queueing colocated util/schema tests. **Deprioritize** the rest in the run summary with one-line reasons.

### Product intent (mandatory before a PR slot)

Coverage % alone is **not** enough. Before opening a PR for a gap file:

1. **`pnpm coverage:gap`** — if the path appears only under *Deprioritized*, **skip** (log *Deferred — handbook / deprioritize list*).
2. **Handbook** — Grep [`docs/handbook/feature-guides/`](../../docs/handbook/feature-guides/) and [`components-testing.md`](../../docs/handbook/components-testing.md) for the feature area; if docs say UI/flow is **not rendered** or **removed**, do **not** backfill server/libs “for coverage” unless the same PR **removes** dead API or restores the documented user contract.
3. **UI signal** — **Grep** `src/components/**` for user-facing usage of the behavior; dead code with no component consumer → **defer** (or maintainer cleanup PR), not characterization tests.

Add new rows to [`scripts/coverage-gap-deprioritize.json`](../../scripts/coverage-gap-deprioritize.json) when product retires UI but leaves server/API stubs (same PR as handbook update when practical).

4. **Cap per run:** up to **`max_prs`** separate PRs (default **6**; trigger body may set `max_prs: 1` for a single-theme run). **Each PR = one theme** (one util family, one API route, one hook)—never a repo-wide test dump or one PR bundling unrelated gaps.

## Prioritization (highest first)

| Priority | Signal                                                  | Examples in this repo                                              |
| -------- | ------------------------------------------------------- | ------------------------------------------------------------------ |
| P0       | Bug-fix PR merged **without** spec changes in same PR   | Sentry fixes, user-reported Ask/playback bugs                      |
| P1       | New **`src/`** paths, branches, validation, permissions | `src/app/api/**`, `src/lib/validation/**`, OAuth/session helpers   |
| P2       | Pure utils with logic but no colocated **`.spec.ts`**   | `src/utils/collectionCommand*.ts`, playback pure modules           |
| P3       | Bug fixes touching **edge cases**                       | Parsing, negation, throttle/timeouts, `exactOptionalPropertyTypes` |
| P4       | Shared utilities with large blast radius                | `privateRouteJson`, Discogs fetch/error mapping, filter pipeline   |

**Always substantive (never “skip tests”):** [Playback / queue / embed / track stats](../../docs/handbook/conventions.md#hook-and-feature-spec-checklist) — **`useReleasePlayback*`**, **`releasePlayback.context.*`**, related **`src/utils/*`**. Use [playback-embed-invariants.md](../../docs/handbook/playback-embed-invariants.md).

**Collection Ask:** utils + [`collectionCommandPromptScenarioMatrix.spec.ts`](../../src/utils/collectionCommandPromptScenarioMatrix.spec.ts) patterns; UI in [`CollectionCommandPalette.spec.tsx`](../../src/components/CollectionCommandPalette/CollectionCommandPalette.spec.tsx) with PO mocks only.

## Avoid

- **Invented test architecture** — new patterns not present in anchor specs + handbook (see **Convention adherence**)
- Trivial snapshots with little signal; “renders without crashing” only
- Tests for **cosmetic-only** CSS/copy unless a user-facing contract is documented
- Refactor-only PRs unless **critical behavior** is now untested
- Mocking **React Query hooks** in feature specs — mock **`api.*`** per handbook
- Nested or **multiple** top-level **`describe`** per file — **one flat `describe`** (hooks, utils, schema specs)
- **`*.schemas.spec.ts`** when **`ContactForm.spec.tsx`** / **`route.spec.ts`** already cover the same validation outcomes
- Coverage for **thin wrappers** (e.g. JSON-LD graph shell) when integration/builder specs already assert **`@context`** / **`@graph`**
- Inline `{ id: 1, title: "x" }` — use **`src/tests/factories/`**
- Weakening assertions to greenwash CI, or **changing a failing backfill spec** to match wrong product behavior instead of fixing the app
- Specs written by **reading production source** to assert current branches (characterization theater) with no user/API outcome
- **Backfill for retired product** — handbook-marked “not rendered” / removed UX, or paths listed in optional [`coverage-gap-deprioritize.json`](../../scripts/coverage-gap-deprioritize.json)
- Flaky timers without **`jest.useFakeTimers`** / documented async patterns (Discogs throttle specs use **`jest.mock("src/lib/discogs-request-throttle")`** for sync work where established)

## Testing mode (TDD vs backfill)

| Mode | When | Workflow |
| ---- | ---- | -------- |
| **Red-first TDD** (preferred whenever semantics are unclear) | New/changed production on **`staging`**, playback/queue, hooks, or you are tightening an outcome | Failing **`it`** first (outcome named after user/API contract), then minimal production fix; factories; convention anchors. |
| **Behavior-first backfill** (automation default when gap is “no spec yet”) | Merged work with a **clear** expected outcome and a stable anchor spec | Add tests at the **right layer** (component **`userEvent`**, **`route.spec.ts`**, hook/integration, pure util) that would **fail if the user-visible contract broke**. First run may be green when the product already matches the contract — that is fine. |
| **Red on backfill → fix product** | A new backfill **`it`** fails and setup/mocks are correct | **Fix production** in the **same PR** (or same stack layer). Do **not** rewrite the test to match broken behavior, drop assertions, or add parallel low-level specs that greenwash the bug. |

**Backfill is not “read the implementation and assert it.”** Before writing util or Zod-only specs, check whether **`*.spec.tsx`** + **`route.spec.ts`** already own the user flow ([`ContactForm.spec.tsx`](../../src/components/ContactForm/ContactForm.spec.tsx), [`public/contact/route.spec.ts`](../../src/app/api/public/contact/route.spec.ts)). Extend those when the gap is validation copy, submit payload, or HTTP status — not a duplicate schema matrix.

**Characterization** means locking the **contract users rely on** (what they see, what the API returns, what gets persisted), aligned with handbook **Behavior first** — not locking private helpers or generic library behavior.

Production **bug fixes** with tests belong in [sentry-incident-investigation.md](./sentry-incident-investigation.md) (TDD required).

## Implementation rules (non-negotiable)

1. **Testing mode:** Follow [Testing mode (TDD vs backfill)](#testing-mode-tdd-vs-backfill) — outcome-first specs; **red → fix product**, never greenwash ([conventions §10](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)).
2. **Factories** for domain/API data ([factories.md](../../docs/handbook/factories.md)).
3. **Layer → spec location** ([conventions TDD table](../../docs/handbook/conventions.md#test-driven-development-tdd)):
   - Utils → `src/utils/*.spec.ts`
   - Constants → `src/constants/*.spec.ts`
   - API routes → `src/app/api/**/route.spec.ts`
   - Hooks → `src/hooks/*.hook.spec.ts(x)` (flat describe)
   - Components → `*.spec.tsx` + **`.po.tsx`** for mocks ([conventions → Page object](../../docs/handbook/conventions.md#page-object-pattern))
4. **One concern per PR branch** — use **`st`** ([stacked-prs skill](../../.cursor/skills/stacked-prs/SKILL.md)):
   - **`st view --json`** first
   - **`st create`** / **`st add`** — never **`git checkout -b`**
   - **`./scripts/git-commit.sh`**
   - **`open_git_pr`** after **each** PR (see multi-PR workflow below)
5. **Do not change production behavior** except a tiny testability fix (extract pure function → util spec). If a refactor is required, stop and report—do not bundle.
6. **Handbook:** If tests document new conventions or spec-pair expectations, update matching **`docs/handbook/*.md`** in the same PR when practical.

## Multi-PR workflow (required when backlog > 1)

**Do not stop after the first gap.** When discovery finds multiple independent themes worth P0–P2 coverage, open **one PR per theme** until **`max_prs`** or the backlog is exhausted.

```
1. Rank all candidates (P0 → P4); drop Avoid-list / cosmetic gaps.
2. For gap #1 … #max_prs (one GitHub stack per run — merge together):
   a. [Check open PRs](./automation-pr-dedup.md) for this theme / target files — if covered, skip slot and log *Deferred — #NNN*
   b. Branch:
      - Gap #1: `st checkout staging` → `st init test/cover-<slug>` (bottom layer; slug from area, e.g. collection-ask-negation)
      - Gap #2+: `st add test/cover-<slug>` on the previous layer (do **not** `st checkout staging` between gaps)
   c. Read anchor spec(s) + routed skill for this layer; characterization (or TDD if prod must change) + factories + convention self-review for THIS theme only
   d. ./scripts/git-commit.sh
   e. git push -u origin HEAD && open_git_pr   # create/update PR; base_branch staging
   f. request reviewer `wadehammes` when permitted — **do not** assign ([automation-pr-dedup](./automation-pr-dedup.md#request-maintainer-as-reviewer-test-coverage-only))
   g. Record PR URL + branch name for run summary
   h. [CI follow-up](#ci-follow-up-mandatory-when-open_pr) on this branch before starting the next gap layer
3. Post run summary listing the stack (all PR URLs + `st print-stack-list -c` when ≥2 PRs) + gaps deferred — **only after step 2 CI gates** (see template TL;DR).
```

## CI follow-up (mandatory when `open_pr`)

Do **not** treat “PR opened” as run complete. Each specs PR you push this run must reach **green required checks** on its **latest commit**, or hit the **fix budget** below.

**Local gate (before every push):** run [Validation before PR](#validation-before-pr) including **`pnpm handbook:check`** whenever the diff touches **`src/`**, **`.jest/`**, **`jest.config.ts`**, **`e2e/`**, or **`playwright.config.ts`** — Unit gates runs **`handbook-sync-check`** and fails without a matching **`docs/handbook/*.md`** update.

**After each push** on an automation PR branch:

1. **`cursor-subscriptions` → `subscribe_github_ci`** on the **head branch** (reuse an active subscription via `list_subscriptions` when coordinates match). Optional: **`subscribe_github_pr`** on the same PR for review comments.
2. **End the turn** when subscriptions are active and you are waiting on GitHub (do not busy-poll `gh pr checks` in a loop).
3. On **wake** (CI failure notification or follow-up turn): read failed check names from the notification, pull log excerpt for **Unit gates** / **E2E smoke** as needed, fix on the **same branch**, commit with **`./scripts/git-commit.sh`**, push, then **subscribe again** on the new HEAD.
4. **Fix budget:** at most **3** fix-and-push cycles **per PR** opened this run. After the third failed CI round, note *CI fix budget exhausted* in the run summary with failed check names and link [pr-stack-hygiene.md](./pr-stack-hygiene.md) as backup; **`unsubscribe`** when done waiting.
5. When **all** PRs opened this run are green (or budget-exhausted), **`unsubscribe`** CI listeners you hold, then send final Slack per [templates/test-coverage-output.md](./templates/test-coverage-output.md).

| Slack TL;DR | When |
| ----------- | ---- |
| 🟢 | Every PR opened this run is green on latest commit |
| 🟡 | At least one PR still red but you are subscribed / actively fixing |
| 🔴 | Fix budget exhausted or permission blocked (e.g. reviewer request API) — human or [pr-stack-hygiene](./pr-stack-hygiene.md) |

**Subscribe skill:** repo `.cursor/skills` are not required — use the platform **subscribe** workflow (`cursor-subscriptions` MCP). Same pattern as interactive **`gh pr checks --watch`** ([agent-workflow.md → `/create-pr`](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents)), but async across turns.

| Rule                 | Detail                                                                                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stacked layers**   | One **dependent chain** per run so GitHub **stack merge** works: gap #1 → **`staging`**, gap #2+ → base is the branch below. Never multiple gap PRs that all sit directly on the same **`staging`** HEAD in one run. |
| **One theme per PR** | If two gaps share one file/hook cluster, merge into **one** PR and count it as one slot toward **`max_prs`**.                                                                                              |
| **Stop early**       | After **`max_prs`**, or if validation fails twice on the same gap, or a gap needs prod refactor — log in summary and move on; do **not** skip opening PRs for earlier gaps that already passed validation. |
| **Time budget**      | Prefer **thin stacked layers** up to **`max_prs`** over one deep PR when ranks are tied. Stop after **`max_prs`**, validation fails twice on a gap, or context is ballooning—log remaining backlog under **Deferred**. |

## Validation before PR

Gates: [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) (scheduled-automation row). Shortcut: **`mise run pr-prep`** when the diff is broad.

```sh
pnpm test -- <paths/to/changed.spec.ts>
pnpm test:changed
mise run prep-changed   # or: pnpm prep:changed / mise run prep-changed
pnpm lint:all
pnpm handbook:check    # mandatory when src/ or test infra changed — not optional
```

Use **`pnpm prep:changed`** when Ask/playback/Prisma paths were touched ([`scripts/prep-changed.sh`](../../scripts/prep-changed.sh)). **`pnpm lint:all` alone does not substitute for `pnpm handbook:check`.**

**§9:** on substantive **`src/`** diffs, run **`pnpm test:e2e`** when Playwright is available; otherwise document *full e2e deferred* in the PR and rely on post-push **`subscribe_github_ci`** (smoke green ≠ §9).

If tests are **flaky** or need real network/DB, document in the PR and **do not merge** fragile suites—stabilize or test at a lower layer (pure util).

## Output

Run summary and per-PR bodies: [templates/test-coverage-output.md](./templates/test-coverage-output.md) — load only at step 5 of **Run path**.

## Trigger context

[payload fields](./automation-trigger-scope.md): **`theme`** for area hint; **`max_prs`** default **6** (use **1** for single-theme runs). **Scheduled:** scan recent `staging` merges; set trigger JSON **`"max_prs": 6`** in Cursor automation settings. **Post-incident:** pair with [Sentry automation](./sentry-incident-investigation.md) — tests only unless a red spec proves a remaining bug.

## Safety

- No secrets in tests; use factories and MSW patterns from **`.jest/`** and **`src/tests/msw/`**
- Private routes: OAuth-verified identity in route specs—see [api-routes.md](../../docs/handbook/api-routes.md)
- Never disable hooks or skip **`pnpm lint:all`** or **`pnpm handbook:check`** (when `src/` / test infra changed) on the PR branch
- Do not post final Slack as complete while an opened PR’s required checks are still failing — follow **[CI follow-up](#ci-follow-up-mandatory-when-open_pr)**

## Maintainer setup

| Item         | Action                                                           |
| ------------ | ---------------------------------------------------------------- |
| Cursor UI    | Bootstrap paragraph only (see top of this file)                  |
| Trigger JSON | Scheduled runs: `{"open_pr": true, "max_prs": 6}` ([automation-trigger-scope.md](./automation-trigger-scope.md)) |
| Schedule     | Weekly or manual — off-peak **ET** ([maintainer-locale.md](./maintainer-locale.md)) |
| Base branch  | `staging`                                                        |
| Local parity | `mise run pr-prep` before relying on automation PR               |
| CI           | `spec-pair-check` + Jest in PR CI — automation should stay green |
