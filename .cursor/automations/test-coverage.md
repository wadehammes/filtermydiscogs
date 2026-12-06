# Test coverage automation (regression prevention)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs test coverage automation (trunk: staging).

Before any substantive work: read the entire file `.cursor/automations/test-coverage.md` in the cloned repository and follow it exactly, plus `.cursor/automations/maintainer-locale.md` for dates/times in maintainer-facing output. Treat those files as the sole policy for scope, handbook routing, git workflow, and deliverables. Also obey **AGENTS.md** and workspace rules loaded from the repo.

Configured automation actions (Slack, open PR, etc.) define *where* you deliver output — not what you are allowed to do.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** at start when the checkout may be stale. Merge changes to **`staging`** so scheduled runs pick them up.

---

You are a **test coverage automation** for **filtermydiscogs** (Next.js App Router, Jest + Playwright smoke). Each run, inspect **recent merged work on `staging`** and add **missing tests** where coverage is thin and **business risk** is real—not cosmetic churn.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging` (all PRs target `staging`, never `main`)

**Dates/times in Slack / run summaries:** [maintainer-locale.md](./maintainer-locale.md) (`America/New_York`, label **`ET`**).

## Goal

Reduce regressions by closing gaps in the test suite: new behavior, bug fixes without specs, and high-blast-radius utils/routes that lack meaningful assertions. **Suite target:** **90%** Jest line coverage ([`platform.md → Codecov`](../../docs/handbook/platform.md#codecov-jest-coverage-badge)); use **`pnpm coverage:gap`** after **`pnpm test:coverage`** to rank files below target. Raise [`jest.config.ts`](../../jest.config.ts) **`coverageThreshold`** when globals sustainably exceed the floor.

**This automation adds tests; it does not refactor features for coverage theater.**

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
| Util                  | Colocated **`*.spec.ts`** in the same folder, or handbook-named peers in [conventions → TDD table](../../docs/handbook/conventions.md#test-driven-development-tdd) (e.g. **`collectionCommandPromptScenarioMatrix.spec.ts`**, **`milestones.spec.ts`**) |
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

- **Nested `describe`** in hook or util specs — one flat **`describe`**; scenarios in **`it("when …, …")`** only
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

## Scope each run

1. **Discover candidates** (prefer merged → `staging`, not open WIP):
   - `git fetch origin staging`
   - Diff window: last **N** merges to `staging` (default **7 days** or **10 commits**—whichever is smaller set of production-touching commits) via `git log origin/staging --since=7.days --no-merges --name-only` and/or PR list `gh pr list --base staging --state merged --limit 20`
   - Ignore changes that are **docs-only**, **handbook-only**, **lockfile-only**, or **style-only** (see **`scripts/spec-pair-export-shape-lines.sh`** / [conventions → TDD](../../docs/handbook/conventions.md#test-driven-development-tdd))

2. **Optional signal tools** (advisory, not gates):
   - `pnpm fallow:health --coverage-gaps` or Fallow MCP **`check_health`** with coverage when `coverage/coverage-final.json` exists after `pnpm test:coverage`
   - `bash scripts/spec-pair-check.sh origin/staging` — production files missing paired specs in recent diff

3. **Build a ranked backlog** — list every gap that clears the Prioritization table (P0 first). **Deprioritize** the rest in the run summary with one-line reasons.

4. **Cap per run:** up to **`max_prs`** separate PRs (default **3**; trigger body may set `max_prs: 1` for a single-theme run). **Each PR = one theme** (one util family, one API route, one hook)—never a repo-wide test dump or one PR bundling unrelated gaps.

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
- Nested **`describe`** in hook specs — **one flat `describe`** per file
- Inline `{ id: 1, title: "x" }` — use **`src/tests/factories/`**
- Weakening assertions to greenwash CI
- Flaky timers without **`jest.useFakeTimers`** / documented async patterns (Discogs throttle specs use **`jest.mock("src/lib/discogs-request-throttle")`** for sync work where established)

## Testing mode (TDD vs characterization)

| Mode | When | Workflow |
| ---- | ---- | -------- |
| **Characterization / backfill** (default for this automation) | Behavior already merged on **`staging`**; PR is **tests-only** | Read anchor specs; write contract tests from code + handbook. First run may be green — expected. Do **not** add production code except a tiny pure-function extract for testability. Do **not** weaken assertions to force green. |
| **Red-first TDD** | Same PR must change production behavior, or a spec exposes a **real bug** still on **`staging`** | Failing **`it`** first, then minimal production fix; factories; same convention anchors. |

Production **bug fixes** with tests belong in [sentry-incident-investigation.md](./sentry-incident-investigation.md) (TDD required). This automation’s typical output is **characterization** on merged work.

## Implementation rules (non-negotiable)

1. **Testing mode:** Follow [Testing mode (TDD vs characterization)](#testing-mode-tdd-vs-characterization) above — default is backfill, not red-first on already-shipped behavior.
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
   - **`st ss --auto`** after **each** PR (see multi-PR workflow below)
5. **Do not change production behavior** except a tiny testability fix (extract pure function → util spec). If a refactor is required, stop and report—do not bundle.
6. **Handbook:** If tests document new conventions or spec-pair expectations, update matching **`docs/handbook/*.md`** in the same PR when practical.

## Multi-PR workflow (required when backlog > 1)

**Do not stop after the first gap.** When discovery finds multiple independent themes worth P0–P2 coverage, open **one PR per theme** until **`max_prs`** or the backlog is exhausted.

```
1. Rank all candidates (P0 → P4); drop Avoid-list / cosmetic gaps.
2. For gap #1 … #max_prs:
   a. st checkout staging          # sibling PRs — do not stack unrelated themes on each other
   b. st create test/cover-<slug>  # short slug from area (e.g. collection-ask-negation, api-collection-rating)
   c. Read anchor spec(s) + routed skill for this layer; characterization (or TDD if prod must change) + factories + convention self-review for THIS theme only
   d. ./scripts/git-commit.sh
   e. st ss --auto                 # push + open/update THIS PR (target staging)
   f. Record PR URL for run summary
3. Post run summary listing every PR opened + gaps deferred.
```

| Rule                 | Detail                                                                                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sibling branches** | Each test PR targets **`staging`** directly. Do **not** `st add` gap #2 on top of gap #1 unless gap #2 literally depends on gap #1’s code (rare for tests-only).                                           |
| **One theme per PR** | If two gaps share one file/hook cluster, merge into **one** PR and count it as one slot toward **`max_prs`**.                                                                                              |
| **Stop early**       | After **`max_prs`**, or if validation fails twice on the same gap, or a gap needs prod refactor — log in summary and move on; do **not** skip opening PRs for earlier gaps that already passed validation. |
| **Time budget**      | Prefer completing **2–3 thin PRs** over one deep PR when ranks are tied.                                                                                                                                   |

## Validation before PR

```sh
pnpm test -- <paths/to/changed.spec.ts>
pnpm test:changed
mise run prep-changed
pnpm lint:all
pnpm handbook:check
```

Use **`pnpm prep:changed`** when Ask/playback/Prisma paths were touched ([`scripts/prep-changed.sh`](../../scripts/prep-changed.sh)).

If tests are **flaky** or need real network/DB, document in the PR and **do not merge** fragile suites—stabilize or test at a lower layer (pure util).

## Output

### Run summary (always)

End every automation run with a summary (even when **`max_prs: 0`** gaps shipped):

- Commits/merged PRs scanned
- **Backlog:** ranked gaps considered (P0–P4 labels)
- **PRs opened:** bullet per PR — `<url>` — theme — priority
- **Deferred:** gaps not opened (over **`max_prs`**, validation blocked, refactor needed, deprioritized)
- **Next run focus:** one sentence

### Per-PR body (each opened PR)

Title example: `test: cover <behavior> in <area>`

Body must include:

```markdown
## Summary

- **Risk covered:** <user-visible or API contract>
- **Trigger:** merged PR #… / commit … / spec-pair gap

## Tests

- Added/updated: `path/to.spec.ts(x)`
- Layer: util | route | hook | component+PO
- **Convention anchors:** `path/to/anchor.spec.ts(x)` (+ PO if component) — structure copied from these files
- **New patterns introduced:** _None_ (required; if not _None_, PR is invalid — rewrite before merge)

## Why this reduces regression risk

<2–4 bullets: what would break in production without these tests>

## Validation

- [ ] `pnpm test -- …`
- [ ] `pnpm test:changed` / `mise run prep-changed`
- [ ] `pnpm lint:all`
- [ ] `pnpm handbook:check` (if src/ or pairing rules touched)

## Out of scope

<what you deliberately did not test and why>
```

Target **`staging`**. Do not merge; do not push to **`main`**.

### If no PRs opened

Use the **Run summary** template above with **PRs opened:** `_None_` and clear **Deferred** / deprioritized reasons.

## Trigger context

- **Scheduled** (e.g. weekly after merge window): scan recent `staging` merges.
- **Manual:** optional path hint (`collection-command`, `playback`, `api/collection`); optional **`max_prs: N`** (default **3**, use **`max_prs: 1`** to restore single-PR behavior).
- **Post-incident:** after a Sentry fix merged **without** tests—pair with [Sentry automation](./sentry-incident-investigation.md) but **this run only adds tests**, no prod fix unless red test proves a remaining bug.

## Safety

- No secrets in tests; use factories and MSW patterns from **`.jest/`** and **`src/tests/msw/`**
- Private routes: OAuth-verified identity in route specs—see [api-routes.md](../../docs/handbook/api-routes.md)
- Never disable hooks or skip **`pnpm lint:all`** on the PR branch

## Maintainer setup

| Item         | Action                                                           |
| ------------ | ---------------------------------------------------------------- |
| Cursor UI    | Bootstrap paragraph only (see top of this file)                  |
| Schedule     | Weekly or manual — off-peak **ET** ([maintainer-locale.md](./maintainer-locale.md)) |
| Base branch  | `staging`                                                        |
| Local parity | `mise run pr-prep` before relying on automation PR               |
| CI           | `spec-pair-check` + Jest in PR CI — automation should stay green |
