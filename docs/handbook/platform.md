# Platform, CI, and environment

CI, scripts, environment variables, security headers, and Jest/Next integration.

## At a glance

| Need | Section |
| ---- | ------- |
| What CI runs on PRs | [Continuous integration](#continuous-integration) |
| `staging` vs `main`, rulesets | [Branching and GitHub rulesets](#branching-and-github-rulesets) |
| Stacked PRs (`st`) | [Stacked pull requests](#stacked-pull-requests-st) |
| Local commands (`mise`, `pnpm`) | [mise](#mise), [Package scripts](#package-scripts) |
| Env vars | [Environment variables](#environment-variables) |
| Sentry / prod health | [Error monitoring (Sentry)](#error-monitoring-sentry) |
| Next.js config, PPR, Playwright | [`next.config.ts` highlights](#nextconfigts-highlights), [Playwright](#playwright-instant-navigation-tests) |
| Cursor hooks and agents | [Cursor (agents)](#cursor-agents) |

## Continuous integration

Pull requests targeting **`staging`**, stacked pull requests whose stack trunk is **`staging`**, and **pushes to `staging`**, run [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) as **two parallel jobs** (push keeps the **[README CI badge](../../README.md)** in sync — short runs, live pass/fail). Keep **`pull_request.branches: [staging]`**. GitHub evaluates a stacked PR as if it targets the stack trunk, so that filter is the intended trigger for every layer. A PR is created before it joins a stack, so **`opened`** is filtered against the parent branch and can skip CI; **`pull_request.types`** include **`stacked`** so **Unit gates** and **E2E smoke** start when the PR joins the stack. Later **`synchronize`** / **`reopened`** on a stacked PR also match **`staging`**.

**README badges:** **CI** uses GitHub’s workflow badge (live status). **E2E full** uses a **static** [Shields](https://shields.io) badge linking to Actions — the native `e2e-full.yml` badge would sit on **pending** for ~an hour per run and flip **failing** on superseded **cancelled** merges; full matrix status belongs in [Actions](https://github.com/wadehammes/filtermydiscogs/actions/workflows/e2e-full.yml?query=branch%3Astaging), not the repo header. **Combined Jest + Playwright coverage** uses Codecov’s **`branch/staging/graph/badge.svg`** image (not shields.io **`codecov/c/...`** — GitHub’s proxy often leaves a broken image and shows alt text only).

| Job | Steps |
|-----|--------|
| **Unit gates** | Checkout, **`pnpm install`**, **`pnpm tsc:ci`** (runs **`contract:emit`** first), **`pnpm lint:ci`**, **`pnpm lint:css`**, **`bash scripts/handbook-sync-check.sh origin/staging`**, **`bash scripts/spec-pair-check.sh origin/staging`**, **`pnpm test:ci:coverage`** (upload **`coverage/lcov.info`** to [Codecov](https://codecov.io/gh/wadehammes/filtermydiscogs) with flag **`unit`** via **`codecov/codecov-action`** — **`CODECOV_TOKEN`** or OIDC when the app is linked), **`pnpm knip:ci`** |
| **E2E smoke** | Checkout, **`pnpm install`**, cached Playwright Chromium, **`pnpm build:e2e:coverage`**, **`E2E_COVERAGE=1 pnpm test:e2e:smoke`** — **`E2E_SMOKE=1`** runs only the specs listed in [`e2e/smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts) on the **chromium** project against **`next start`**, then uploads **`coverage/e2e/lcov.info`** to Codecov with flag **`e2e`** (see [Playwright](#playwright-instant-navigation-tests) and [Codecov](#codecov-jest-coverage-badge)) |

**PR CI concurrency:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) groups runs per PR (**`ci-CI-<number>`**) with **`cancel-in-progress: true`** so a new **`synchronize`** or **`stacked`** supersedes an in-flight run. **`pull_request.types`** omit **`ready_for_review`** so marking a draft **ready** after a push does not start a second workflow that cancels the first (common when **`gh stack push`** + batch **`gh pr ready`** on a stack). A **cancelled** run with a later **success** on the same commit is expected on older events; judge merge readiness from the latest green checks.

Pushes to **`staging`** also run [`.github/workflows/e2e-full.yml`](../../.github/workflows/e2e-full.yml): a **3-shard** matrix (each job **`pnpm build:e2e:coverage`** with shared **`.next/cache`** restore, then **`E2E_COVERAGE=1 bash scripts/run-playwright-test.sh --shard=n/3`**, then Codecov upload of that shard’s **`coverage/e2e/lcov.info`** with flag **`e2e`**) covers every spec × **chromium**, **phone**, **tablet**. **Concurrency** on **`staging`**: `cancel-in-progress: true` — a new merge **cancels** the previous full run so only the **latest** push completes (not a queue of every intermediate SHA). **`workflow_dispatch`** starts a fresh full run when the newest push run died without a follow-up merge; use **Run workflow** on **`staging`**, not re-run on a cancelled job (empty/skipped steps).

GitHub Actions are **pinned to commit SHAs** with version comments (see workflow files). Workflows set **`permissions: contents: read`**; Codecov OIDC uploads also need **`id-token: write`**.

Run the same locally before pushing when possible — with [mise](https://mise.jdx.dev/), prefer **`mise run ci`** (unit + smoke). Before merging playback/responsive work, run **`mise run ci-full`** or wait for **E2E full** on **`staging`**. Pre-PR bundle: **`mise run pr-prep`** (**`pnpm lint:all`**, **`pnpm handbook:check`**, **`pnpm test:changed`**, **`pnpm fallow:audit`**) — does **not** replace **§9** **`pnpm test:e2e`**. PR-ready on substantive **`src/`**: **`mise run pr-ready -- --e2e`** ([`verify-agent-pr-ready.sh`](../../scripts/verify-agent-pr-ready.sh)); see [agent-workflow.md → Verification loops](agent-workflow.md#verification-loops-canonical).

### Codecov (Jest coverage badge)

README embed: **`https://codecov.io/gh/wadehammes/filtermydiscogs/branch/staging/graph/badge.svg`** → **`branch/staging`** on codecov.io. CI uploads Jest **`coverage/lcov.info`** after **`pnpm test:ci:coverage`** (flag **`unit`**) and Playwright **`coverage/e2e/lcov.info`** after smoke or full e2e (flag **`e2e`**). [`codecov.yml`](../../codecov.yml) combines those flags for project and patch status, with **`carryforward: true`** so a late job does not drop the other suite. Upload is **non-blocking** (**`continue-on-error`**, **`fail_ci_if_error: false`**).

**Playwright coverage:** **`E2E_COVERAGE=1`** turns on Chromium JS coverage in the shared e2e fixtures, Next server V8 coverage (`NODE_V8_COVERAGE` + **`NODE_OPTIONS`** `--max-old-space-size=4096` and inspector flush in [`e2e/globalTeardown.coverage.ts`](../../e2e/globalTeardown.coverage.ts)), and source maps on the coverage build ([`build:e2e:coverage`](../../package.json)). Teardown then runs [`scripts/generate-e2e-coverage.mjs`](../../scripts/generate-e2e-coverage.mjs) in a separate Node process with **`--max-old-space-size=12288`** so the full staging e2e matrix can merge browser + server V8 without teardown OOM. That generator flattens Turbopack indexed source maps ([`scripts/e2e-coverage-sourcemap.mjs`](../../scripts/e2e-coverage-sourcemap.mjs)), maps both runtimes back to existing **`src/**/*.{ts,tsx}`** files, and writes lcov. Default local **`pnpm test:e2e`** stays uncovered; use **`pnpm test:e2e:coverage`** after **`pnpm build:e2e:coverage`** when you want the same report CI uploads. PR smoke coverage is the smoke subset; the staging badge uses the full matrix.

**Coverage goal:** **90%** line coverage on collected **`src/**`** (see [`jest.config.ts`](../../jest.config.ts)). [`codecov.yml`](../../codecov.yml) uses **`target: auto`** on the project status (informational; compares to base, not the 90% gap goal). Patch status targets **90%** on changed lines (informational). Jest also ignores **`*.hook.spec.helpers.ts`** and **`*.spec.harness.tsx`** (test-only helpers, same role as **`*.spec.*`**). Jest **`coverageThreshold`** enforces a **regression floor** (~80% lines, ~70% branches); bump those globals when totals rise—do not lower them. After **`pnpm test:coverage`**, run **`pnpm coverage:gap`** (optional target: **`pnpm coverage:gap 90`**) — **actionable** gap table with truncated paths; paths on optional [`scripts/coverage-gap-deprioritize.json`](../../scripts/coverage-gap-deprioritize.json) (when present) print separately (retired UX / no backfill). **`pnpm coverage:gap -- --full-paths`** or **`COVERAGE_GAP_FULL_PATHS=1`** for untruncated paths. Close gaps with meaningful specs ([conventions.md → Jest coverage](conventions.md#jest-coverage-goals)), not coverage theater; use [`.cursor/automations/test-coverage.md`](../../.cursor/automations/test-coverage.md) for themed follow-up PRs.

**Excluded from metrics (bootstrap / dev-only):** [`src/proxy.ts`](../../src/proxy.ts), [`src/instrumentation.ts`](../../src/instrumentation.ts), [`src/instrumentation-client.ts`](../../src/instrumentation-client.ts), dev-only **[`runAxeDevScanner.client.ts`](../../src/lib/axe/runAxeDevScanner.client.ts)** (DOM `MutationObserver` scanner — never runs in production; bootstrapped from [`instrumentation-client.ts`](../../src/instrumentation-client.ts) when [`resolveAxeDevEnabled`](../../src/lib/axe/resolveAxeDevEnabled.ts) is true — env gate in [`resolveAxeDevEnabled.spec.ts`](../../src/lib/axe/resolveAxeDevEnabled.spec.ts); debounced scans queue on a promise chain so overlapping flushes never call **`axe.run`** concurrently — [`runAxeDevScanner.client.spec.ts`](../../src/lib/axe/runAxeDevScanner.client.spec.ts); **no** React mount or **`Providers.spec`** for dev axe), and root Sentry config ([`sentry.server.config.ts`](../../sentry.server.config.ts), [`sentry.edge.config.ts`](../../sentry.edge.config.ts)) are listed in Jest **`coveragePathIgnorePatterns`** and Codecov **`ignore`**. Do not add product logic paths to that list—Sentry helpers under **`src/lib/sentry/`** stay in scope and already have colocated specs where behavior matters.

1. **Preferred:** Install the [Codecov GitHub app](https://github.com/apps/codecov) on **`wadehammes/filtermydiscogs`** — Actions uses **OIDC** (**`id-token: write`** in [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)).
2. **Optional token:** Repo secret **`CODECOV_TOKEN`** = the **short upload token** from [codecov.io](https://codecov.io/gh/wadehammes/filtermydiscogs) → **Settings** (roughly UUID length). **Do not** store a PAT, `.env` blob, or other long secret — CI clears **`CODECOV_TOKEN`** when length **> 64** and falls back to OIDC.
3. **`Repository not found`** on upload → repo not linked on Codecov **or** **`CODECOV_TOKEN`** is wrong — fix (1) and/or delete the bad secret.

### Handbook sync and spec pairing

| Script | When it fails |
|--------|----------------|
| [`scripts/handbook-sync-check.sh`](../../scripts/handbook-sync-check.sh) | **`src/`** or test infra changed vs base without any **`docs/handbook/*.md`** in the same diff |
| [`scripts/spec-pair-check.sh`](../../scripts/spec-pair-check.sh) | Gated production files changed without a paired **`*.spec.ts(x)`** in the same diff — colocated util specs, hooks with existing hook specs, **`useReleasePlaybackProvider`** (accepts **`releasePlayback.context.spec.tsx`** or related util specs), **`releasePlayback.context.tsx`**, and playback **`src/utils/*`** modules even when a spec file is new |

Both run via **`pnpm handbook:check`**. Playback/queue/track-stats work is never TDD-exempt ([conventions.md → Test-driven development](conventions.md#test-driven-development-tdd)).

## Branching and GitHub rulesets

| Branch | Role |
|--------|------|
| **`staging`** | Default **trunk** — feature work, stacked PRs, CI, Vercel **Preview** / staging deploys. |
| **`main`** | **Production only** — updated by the release workflow when a **`v*`** tag is pushed; Vercel **Production** should track **`main`**. |

**Contributors:** open PRs into **`staging`** only. Do not push to **`main`** or open PRs targeting **`main`**.

### Repository settings (once per repo)

1. **Settings → General → Default branch** → **`staging`** (so clones, “Compare & pull request”, and new forks target trunk).
2. **Settings → Collaborators** — grant **Write** only to people who merge to **`staging`**; everyone else **Read** / **Triage** as appropriate.
3. **Dependabot / Code scanning** — target **`staging`** (not **`main`**).
4. Migrate legacy **branch protection** on **`staging`** / **`main`** into **rulesets** in one pass so there is no gap.

### Ruleset 1 — `Trunk — staging` (two rulesets on the same ref)

**Target:** `refs/heads/staging` — implemented as **`Trunk — staging (protect ref)`** (id **23658599**) and **`Trunk — staging (PR & CI)`** (id **23658600**)

| Rule | Setting |
|------|---------|
| Restrict deletions | On |
| Block force pushes | On |
| Require a pull request | On (direct pushes off, or admins only if you need hotfixes) |
| Require status checks | On — required checks: **`Unit gates`** and **`E2E smoke`** ([`ci.yml`](../../.github/workflows/ci.yml)) |
| Require branches up to date before merging | On (recommended) |

Do **not** add an **`update`** rule on **`staging`**: it restricts *all* ref updates to bypass actors and blocks normal **Squash and merge** on PRs (“Cannot update this protected ref”). Use **`pull_request`** + status checks to gate merges; reserve **`update`** for **`main`** only.

**Bypass:** repo **admin** only (break-glass direct pushes if ever needed).

### Ruleset 2 — `Production — main` (id **23658577**)

**Target:** `refs/heads/main`

| Rule | Setting |
|------|---------|
| Restrict deletions | On |
| Block force pushes | On |
| Require a pull request | **Off** (production is not merge-driven) |
| Restrict who can push | On — **no human teams** on the allow list |

**Who may update `main`:** only [`.github/workflows/release.yml`](../../.github/workflows/release.yml) after a calendar **`v*`** tag push ([`make release`](../../Makefile) or **`release-tag`**). The **`Production — main`** ruleset **`update`** rule blocks the default **`GITHUB_TOKEN`** push; the **Reset Main** step uses repository secret **`RELEASE_PUSH_TOKEN`** (fine-grained or classic **PAT** with **Contents** read/write on this repo). The PAT **owner** must appear on the ruleset **bypass** list ([`production-main.json`](../../.github/rulesets/production-main.json) includes repo **admin** role and the maintainer user used for release automation). **`GITHUB_TOKEN`** is **not** a bypass for **`update`** (do not rely on **`github-actions[bot]`** on the bypass list). Repo **admins** can also push **`refs/tags/vX.Y.Z:main`** locally (ruleset bypass).

**If Reset Main fails with `Cannot update this protected ref` but the secret is set:** first confirm the job is not still pushing as **`github-actions[bot]`** — [`release.yml`](../../.github/workflows/release.yml) checkout must use **`persist-credentials: false`** (otherwise the default checkout credential overrides the PAT in the remote URL). Then confirm the PAT owner is on the bypass list: regenerate on the **same GitHub user** listed in **`production-main.json`** (or add that user on ruleset **23658577**), and re-test locally before re-running Actions:

```bash
curl -sS -H "Authorization: Bearer YOUR_PAT" https://api.github.com/user | jq -r .login
git push "https://x-access-token:YOUR_PAT@github.com/wadehammes/filtermydiscogs.git" refs/tags/vX.Y.Z:main
```

Success looks like **`Bypassed rule violations`** (same as a manual admin push), not **`push declined due to repository rule violations`**.

**Tag push message:** **`Release tags — v*`** restricts tag **creation**; admins see `Bypassed rule violations… Cannot create ref due to creations being restricted` while the tag still lands — expected when you have admin bypass.

**Who can cut a release.** GitHub tag push needs repo **admin** (or ruleset bypass) for **`v*`** tags. The workflow push to **`main`** uses **`RELEASE_PUSH_TOKEN`**, not the tagger’s identity. The local gate for production impact is **Vercel**: **`make release`** runs [`scripts/verify-vercel-for-release.sh`](../../scripts/verify-vercel-for-release.sh) first and refuses anyone whose Vercel team role on **`worldwadeweb`** (override with **`VERCEL_TEAM_ID`**) is below **Member** — **Developer** and lower cannot run release. That person also needs **`vercel login`** or **`VERCEL_TOKEN`** locally.

**Local `make release`:** run from **`staging`** only ([`Makefile`](../../Makefile)); **`verify-vercel-team`** then tag push (Git may print **Bypassed rule violations** on tag create — expected). After the push, [`scripts/watch-release.sh`](../../scripts/watch-release.sh) polls **`create-release`** and runs **`gh run watch`** when the **GitHub CLI** is installed; without **`gh`**, the tag still releases and the script prints the Actions URL. Ensure **`RELEASE_PUSH_TOKEN`** is configured so Reset Main can update **`main`**.

**GitHub Actions `release-tag`** ([`release-tag.yml`](../../.github/workflows/release-tag.yml)): **`workflow_dispatch`** alternative when you are not on a machine with **`vercel login`**. Inputs: **`tag`** (optional calendar tag — empty = next ET-day tag via [`releaseTag.mjs`](../../scripts/releaseTag.mjs)), **`ref`** (branch or SHA to tag — default **`staging`**; use the promoted preview SHA after a Vercel hotfix), optional **`skip_vercel_verify`** (break-glass only). The job checks the ref is an ancestor of **`origin/staging`**, runs [`verify-vercel-for-release.sh`](../../scripts/verify-vercel-for-release.sh) when verify is on (**`VERCEL_TOKEN`** repo secret), then creates and pushes the tag with **`RELEASE_PUSH_TOKEN`** (PAT owner needs **`v*`** tag ruleset bypass, same as local). Example from a phone with **`gh`**: **`gh workflow run release-tag.yml -f ref=staging`** (auto tag) or **`-f tag=v2026.12.15.1 -f ref=<full-sha>`**.

**Maintain rulesets (API):** canonical JSON under [`.github/rulesets/`](../../.github/rulesets/). Re-apply after edits:

```bash
gh api --method PUT repos/wadehammes/filtermydiscogs/rulesets/23658577 --input .github/rulesets/production-main.json
gh api --method PUT repos/wadehammes/filtermydiscogs/rulesets/23658599 --input .github/rulesets/trunk-staging-protect-ref.json
gh api --method PUT repos/wadehammes/filtermydiscogs/rulesets/23658600 --input .github/rulesets/trunk-staging-pr-ci.json
gh api --method PUT repos/wadehammes/filtermydiscogs/rulesets/23658836 --input .github/rulesets/release-tags-v.json
```

List live rulesets: **`gh api repos/wadehammes/filtermydiscogs/rulesets`**

**Note:** The release job runs **`git push origin <tag-ref>:main`**. If **`main`** ever diverges from the tagged commit, that update may be rejected while force pushes are blocked. Prefer tagging a commit that **fast-forwards** **`main`**, or grant **narrow bypass** for the release workflow only (not broad **Write** access).

**Ruleset 3 — `Release tags — v*`** (id **23658836**): target **`refs/tags/v*`**; **`creation`** / **`update`** / **`deletion`** require bypass (repo **admin** only) so only maintainers can create **`v*`** tags that trigger [release.yml](../../.github/workflows/release.yml).

### Verify after enabling rulesets

| Action | Expected |
|--------|----------|
| `git push origin main` (human) | Denied |
| PR into **`main`** | Blocked or non-mergeable for contributors |
| PR into **`staging`** without green **`Unit gates`** + **`E2E smoke`** | Blocked |
| `make release` / calendar **`v*`** tag from an allowed maintainer | Tag push → **`create-release`** → **`main`** updates → GitHub Release |
| **Actions → `release-tag`** workflow dispatch (or **`gh workflow run release-tag.yml`**) | Same tag push → **`create-release`** → **`main`** updates → GitHub Release |

Local Biome “changed files” checks use **`origin/staging`** as the baseline ([`package.json`](../../package.json) **`lint:check`**) so they match trunk, not production.

[`prisma.config.ts`](../../prisma.config.ts) is force-ignored in [`biome.json`](../../biome.json) (`!!prisma.config.ts`): linting it pulls in **`@prisma/cli-engine`** types and Biome hits a 200k-type cap on **`@prisma/management-api-sdk`** (pnpm layout under **`.pnpm/`**). Format that file with the same Biome version when you touch it, or run **`biome check prisma.config.ts --config-path=…`** against a one-off config without the ignore.

## Stacked pull requests (`st`)

Large or multi-theme work should land as a **stack** of dependent PRs into **`staging`** (each PR’s base is the branch below it), not one oversized branch. Use the **`st`** wrapper around the [`github/gh-stack`](https://github.com/github/gh-stack) extension ([`gh-stack.zsh` gist](https://gist.github.com/wadehammes/1bcc3aad88f876e3ac68e642df2899b5)) — install **`gh extension install github/gh-stack`**, source **`~/.gh-stack.zsh`** (or **`st upgrade`** to refresh from the gist), then **`st cheatsheet`** for the full command map.

| Step | Command |
|------|---------|
| Create / adopt branches (bottom → top) | `st init branch-a branch-b` (trunk defaults to **`staging`**) |
| Add a layer + commit | `git add …` + `git commit …`, then `st add next-branch` (or `st add -Am "message" next-branch`) |
| Rebase the chain | `st sync` or `st rebase` |
| Push + open/update PRs | `st ss --auto` (alias for `st submit --auto`) |
| Inspect stack | `st view --json` |

**Agents:** Plan layers **before** coding (foundation → tests → follow-ups). Commit **one concern per branch**; use **`st bottom`** / **`st up`** to move between layers. Prefer **`st`** over raw **`gh stack`** so local workflows match maintainer scripts. Non-interactive automation must pass flags documented in **`st cheatsheet`** (e.g. **`st ss --auto`**, **`st view --json`**).

**Prefer stacking** for additional layers until the maintainer opts out: commit on the bottom layer, then **`st add <next>`** so PRs form a GitHub stack (each PR’s base is the branch below). Default for same-session work, related themes, merge-together review, and **automation runs with `max_prs` > 1** ([test-coverage.md](../../.cursor/automations/test-coverage.md)). Avoid sibling branches that all sit on the same **`staging`** base without commits between them.

Required checks **Unit gates** and **E2E smoke** are evaluated against the stack trunk **`staging`**. Mid-stack PRs keep **`ci.yml`**’s **`branches: [staging]`** filter; they get those checks from **`stacked`** (join), then from later **`synchronize`** / **`reopened`**. See [Continuous integration](#continuous-integration).

## mise

[mise.toml](../../mise.toml) adds project tasks and env on top of [`.tool-versions`](../../.tool-versions) (Node + pnpm).

| Command | Purpose |
|---------|---------|
| `mise install` | Install Node/pnpm from `.tool-versions`. |
| `mise bootstrap` | Install tools, then run the **`bootstrap`** task (`pnpm install` + `pnpm contract:emit`). |
| `mise run bootstrap` | JS deps + contract emit only (tools already installed). |
| `mise run ci` | Same as PR Actions: unit gates + **`pnpm test:e2e:smoke:ci`**. |
| `mise run ci-full` | Unit gates + full **`pnpm test:e2e:ci`** (matches **E2E full** on push to **`staging`**). |

`[env]` loads **`.env.local`** (redacted in mise output) for shells and tasks in this repo. Create that file from the root README before DB/OAuth work; a missing file is harmless.

First time in a clone: `mise trust` if prompted, then `mise bootstrap`.

## Package scripts

| Script | Purpose |
|--------|---------|
| `pnpm dev` | Runs **`contract:emit`** first (`predev`), then Next dev on **port 6767** (Turbopack). |
| `pnpm dev:e2e` | Next dev on **6767** without the Node inspector — used by Playwright **`webServer`** in CI ([`playwright.config.ts`](../../playwright.config.ts)). |
| `pnpm dev:webpack` | Same as **`pnpm dev`** but **Webpack** — use when Turbopack dev hits “module factory is not available” on lazy chunks or **`next/font/google`** resolution errors (see [patterns.md → Metadata and OG images](patterns.md#metadata-and-og-images)). |
| `pnpm build` | `contract:emit` + production build (Turbopack; default in Next.js 16.3). Root [`global-error.tsx`](../../src/app/global-error.tsx) stays provider-free so `/_global-error` prerender succeeds. |
| `pnpm start` | Serve production build on port 6767. |
| `pnpm tsc:ci` | `contract:emit` + strict TypeScript (`tsc --strict`). |
| `pnpm lint:ci` / `pnpm test:ci` / `pnpm test:ci:coverage` / `pnpm test:ci:shard` / `pnpm knip:ci` | Quality gates. **`test:ci`** runs Jest in parallel (**`--maxWorkers=50%`**). **`test:ci:coverage`** is what Actions runs (same parallelism + **`coverage/`** output). Local **`pnpm test`** uses **`--runInBand --detectOpenHandles`**. Optional local sharding: **`JEST_SHARD=2/3 pnpm test:ci:shard`**. |
| `pnpm generate:theme-init` | Regenerates **`public/theme-init.js`** from [`themeAppearance.ts`](../../src/utils/themeAppearance.ts) (also runs on **`postinstall`**). |
| `pnpm test:coverage` | Local Jest coverage (`jest --coverage --runInBand`). CI uses **`test:ci:coverage`**. Collect rules and **`coverageThreshold`** floor: [`jest.config.ts`](../../jest.config.ts). **`pnpm coverage:gap`** ([`scripts/coverage-gap-to-target.mjs`](../../scripts/coverage-gap-to-target.mjs)) prints a gap table from **`coverage/coverage-summary.json`** — **`--full-paths`** when you need copy/paste paths. Codecov project target **90%** — see [Codecov](#codecov-jest-coverage-badge). |
| `pnpm knip` | CI dead-code gate — unused exports/files/deps ([`knip.json`](../../knip.json)); **`pnpm knip:ci`** in Actions. |
| `pnpm fallow` / `pnpm fallow:dead-code` / `pnpm fallow:health` / `pnpm fallow:health:full` / `pnpm fallow:dupes` | Optional **Fallow** codebase intelligence for agents and local deep dives ([`.fallowrc.jsonc`](../../.fallowrc.jsonc)) — cycles, dupes, complexity, unresolved imports; **not** a CI gate. **`pnpm fallow:health`** prints the project **health score** (`--score`, no git-churn hotspot penalty). **`pnpm fallow:health:full`** adds complexity findings, large-function lists, and hotspot deductions. **`pnpm fallow:audit`** scopes to changes since **`origin/staging`**. **Cursor:** [`.cursor/mcp.json`](../../.cursor/mcp.json) (MCP) + task map in [`.cursor/skills/fallow/SKILL.md`](../../.cursor/skills/fallow/SKILL.md) (route via [llms.md](llms.md)); no committed `.agents/skills` stub (see [Fallow vs Knip](#fallow-vs-knip)). |
| `pnpm lint:css` | Stylelint over `src/**/*.css`. |
| `pnpm scaffold` | New component scaffold script. |
| `pnpm db:*` | Prisma contract emit, migrate, push, verify (see [database.md](database.md)). |
| `pnpm analyze` / `pnpm lighthouse` | Bundle and performance tooling. |
| `pnpm test:e2e` / `pnpm test:e2e:install` | Playwright regression tests ([`e2e/`](../../e2e/)); run **`test:e2e:install`** once for Chromium locally. |
| `pnpm build:e2e` | Production build for Playwright CI (**`NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1`**, test Discogs OAuth env). |
| `pnpm build:e2e:coverage` | Same as **`build:e2e`** with **`E2E_COVERAGE=1`** so browser and server source maps are emitted for Codecov. |
| `pnpm test:e2e:smoke` | PR smoke subset (**`E2E_SMOKE=1`**, chromium only — [`smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts)). |
| `pnpm test:e2e:coverage` | Local Playwright run with **`E2E_COVERAGE=1`**; writes **`coverage/e2e/lcov.info`**. |
| `pnpm test:e2e:smoke:ci` | Install Chromium + **`build:e2e:coverage`** + smoke with coverage ( **`mise run ci`** e2e leg; GitHub **E2E smoke** runs the same build, then **`E2E_COVERAGE=1 pnpm test:e2e:smoke`**). |
| `pnpm test:e2e:run` | Full suite (all specs, all viewport projects). **E2E full** workflow on **`staging`**. |
| `pnpm test:e2e:ci` | Install Chromium + **`build:e2e:coverage`** + full suite with coverage (**`mise run ci-full`**). |

Full list: [`package.json`](../../package.json).

### Fallow vs Knip

**Knip** remains the **CI gate** (`pnpm knip:ci`) — unused exports, deps, and files. **Fallow** is **optional** for agents and local analysis: **import cycles**, duplication, complexity/health, unresolved imports, and changed-file **`fallow audit`**. When Fallow reports a cycle, fix with the patterns in [patterns.md → Large context providers](patterns.md#large-context-providers-playback-crates-notes-editor) (types split, dynamic chunk prefetch, no static lazy-loader imports in shared utils). Config lives in [`.fallowrc.jsonc`](../../.fallowrc.jsonc) (Knip-equivalent ignores via **`overrides`**, intentional duplicate **type barrel** pairs via **`ignoreExports`**, Jest mock **entry** points, Jest-only **ignoreDependencies**, **`health.ignore`** for specs/page objects/e2e so the health score reflects shipped code, **`.jest/**`** in **`ignorePatterns`** to silence hidden-dir warnings). Jest setup under **`.jest/`** stays reachable via explicit **entry** paths and mocks under **`src/tests/mocks/`**.

Wire-up: **`pnpm exec fallow setup agent install --harness grok --without guide --without hooks --without skill`** — refreshes [`.cursor/mcp.json`](../../.cursor/mcp.json) after Fallow upgrades (**`grok`** = Grok Build / formerly Cursor; **`--without guide`** keeps the custom **`AGENTS.md`** fallow block). Does not recreate **`.agents/skills/fallow`** or commit hooks. Pass **`--force`** only when install refuses an foreign MCP entry. Agent context comes from MCP tool descriptions, **`.cursor/rules/`**, and **`.cursor/skills/fallow/SKILL.md`** (task map — load on demand via **llms.md**). Optional upstream skill: **`node_modules/fallow/skills/fallow/SKILL.md`** after **`pnpm install`**, or **`fallow setup agent install --user`** for **`~/.agents/skills/fallow`**.

### `pg` and `@types/pg`

[`pnpm-workspace.yaml`](../../pnpm-workspace.yaml) **`catalog`** pins **`pg`** and **`@types/pg`** together; **`package.json`** references both via **`catalog:`**. When bumping Postgres client deps, edit the catalog entries only, run **`pnpm install`**, then **`pnpm tsc:ci`**.

**Peer dependencies:** After **`pnpm install`**, run **`pnpm peers check`**. The workspace **`overrides`** keep **`@babel/*`** on the 7.29 line ( **`@svgr/webpack`** ), dedupe Prisma composer’s **`effect`** / **`@effect/*`** to one RC, pin transitive **`tar@>=8.0.0`** (Prisma → **`@vercel/nft`** → **`@mapbox/node-pre-gyp`**; closes multiple **`node-tar`** GHSAs), pin transitive **`glob@>=15.0.20`** (Jest / Sentry / Prisma **`@vercel/nft`**; **GHSA-w4g8-mp59-hhc3**), **`rolldown-plugin-dts@>=0.30.4`** (Prisma **`tsdown`** → deprecated **`yuku-*`** bindings) and **`rolldown@>=1.5.0`** ( **`rolldown-plugin-dts@0.31`** peer vs alchemy **`1.2.x`** ), **`jsdom@>=31`** (Jest chain — drops deprecated **`whatwg-encoding`**; location tests use **`history.replaceState`** per [conventions.md → window.location](conventions.md#testing) — no **`jest-location-mock`**), **`parse5@>=8.1.1`** (Jest / **`@types/jsdom`** — **GHSA-wp8c-jm64-5g84**), **`domutils@>=4.1.0`** with **`css-select@>=7.0.0`** ( **`svgo`** / **`@svgr/webpack`** ) and **`htmlparser2@>=12.0.0`** ( **`html-to-text`** / email) so majors stay compatible (**GHSA-42h4-gpjh-8xhf** and related **domutils** advisories), and **`overrides`** **`:peer`** selectors widen **`stylelint-config-css-modules`** / **`stylelint-value-no-unknown-custom-properties`** **`stylelint`** peer ranges where plugins still declare incompatible peers vs **`stylelint@18.2.x`**. **`permissions`** in [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml) approves **`skills`** installs for **`prisma`**, **`@prisma/orm-postgres`**, and other agent-skill packages so **`pnpm install`** does not stop for interactive **`pnpm approve`**. Extend those blocks when a new install warning is real (not optional composer tooling you do not run).

**Security vs deprecations:** **`pnpm audit`** (and **`mise run ops-health`**) gate **GHSA** advisories — that is what [#1516](https://github.com/wadehammes/filtermydiscogs/pull/1516) / **`tar`** overrides addressed. [`scripts/ops-health-check.sh`](../../scripts/ops-health-check.sh) lists open Dependabot alerts over REST. When **`DEPENDABOT_GITHUB_TOKEN`** is set, those REST and GraphQL calls use that PAT; other **`gh`** commands keep the default token. When the REST call gets **403**, GraphQL **`vulnerabilityAlerts`** is used only if it returns at least one alert — GitHub also returns an empty GraphQL connection when the token cannot read alerts, so an empty fallback keeps the REST error instead of reporting a clean Dependabot gate. **`pnpm audit deprecations`** and the install footer (**`N packages are deprecated`**) are **registry deprecation metadata**; CI does not fail on them. [`scripts/ops-health-check.sh`](../../scripts/ops-health-check.sh) only **counts** lockfile **`deprecated:`** lines for weekly ops. **`rolldown-plugin-dts`** + **`jsdom@31`** overrides clear the usual **`pnpm audit deprecations`** install footer (no **`allowedDeprecatedVersions`** needed when the lockfile is current).

## Environment variables

### Production domains

**Canonical URL:** **`https://www.filtermydisco.gs`** ([`DEFAULT_SITE_URL`](../../src/constants/siteMetadata.ts) / production **`NEXT_PUBLIC_SITE_URL`**). Metadata, sitemap, OAuth callbacks, and **`public/llms*.txt`** use this host only. The real apex is **`filtermydisco.gs`** — **`gs`** is the **TLD**, not a second label after **`.com`**.

**`.com` aliases** (**`filtermydisco.com`**, **`filtermydiscogs.com`**) catch traffic from people who do not realize **`.gs`** is a country code TLD: they type **`.com`**, or they read **`filtermydisco.gs`** as **`filtermydiscogs`** (same spelling as the repo name) on **`.com`**. Both redirect to **`https://www.filtermydisco.gs`**.

On **Vercel** (**`filtermydiscogs`**, team **`worldwadeweb`**), redirects are configured in **Project → Domains** (not **`next.config`** or **`vercel.json`**):

| Host | Role |
|------|------|
| **`filtermydisco.gs`** | Primary apex; redirects to **`www`** |
| **`www.filtermydisco.gs`** | Canonical production URL |
| **`filtermydisco.com`** | **`.com`** guess for **`filtermydisco`** → **`https://www.filtermydisco.gs`** |
| **`filtermydiscogs.com`** | **`.com`** guess for **`filtermydiscogs`** → **`https://www.filtermydisco.gs`** |

Do not set **`NEXT_PUBLIC_SITE_URL`** (or Discogs callback URLs) to typo hosts. Add **`www`** variants of typo domains the same way if you register them.

| Variable | Purpose |
|----------|---------|
| `DISCOGS_CONSUMER_KEY` / `DISCOGS_CONSUMER_SECRET` | OAuth app credentials |
| `DISCOGS_CALLBACK_URL` | OAuth redirect (optional; has dev default) |
| `DISCOGS_API_USER_AGENT` | Optional Discogs API User-Agent override |
| `DISCOGS_MIN_REQUEST_INTERVAL_MS` | Fallback minimum spacing between outbound Discogs API calls per serverless instance when Discogs rate-limit headers are absent (default **1000** ms; set **0** to disable). When headers are present, [`discogs-rate-limit.ts`](../../src/lib/discogs-rate-limit.ts) paces from **`X-Discogs-Ratelimit-*`**. |
| `DISCOGS_FETCH_TIMEOUT_MS` | Abort hung Discogs HTTP after this many ms ([`discogsFetch`](../../src/lib/discogs-fetch.ts); default **20000**). Covers OAuth token/identity and throttled API calls so `/api/auth/callback` cannot wait forever. |
| `DISCOGS_THROTTLE_QUEUE_TIMEOUT_MS` | Max time a caller may wait for the in-memory Discogs throttle slot ([`discogs-request-throttle.ts`](../../src/lib/discogs-request-throttle.ts); default **30000**). |
| `IDENTITY_CACHE_TTL_MS` / `IDENTITY_CACHE_STALE_MS` | In-memory OAuth identity cache fresh/stale windows (defaults **5 min** / **30 min**) |
| `DATABASE_URL` | Postgres direct connection (Prisma Postgres: `db.prisma.io`). Used by CLI **`prisma db sign`** / migrate when loading **`.env.local`**. |
| `DATABASE_URL_POOLED` | Pooled host `pooled.db.prisma.io` with the **same DB identity** as **`POSTGRES_URL`**. Runtime uses it only when identity matches; otherwise [`readRuntimeDatabaseUrlFromEnv`](../../src/lib/databaseUrlEnv.ts) derives pooled from the integration URL. Keep in sync via [`sync-pooled-database-url-from-postgres.ts`](../../scripts/sync-pooled-database-url-from-postgres.ts) and **`pnpm db:apply-vercel-database-env`**; verify with **`pnpm db:verify-env-alignment`**. |
| `NEXT_PUBLIC_SITE_URL` | Public site URL for metadata/OG (optional; defaults to `https://www.filtermydisco.gs`). Vercel domain settings redirect apex → `www`. |
| `NEXT_PUBLIC_APP_BUILD_VERSION` | Injected at build time from **`VERCEL_GIT_COMMIT_SHA`** or **`VERCEL_DEPLOYMENT_ID`** (falls back to **`development`** locally). Baked into the client bundle; compared against **`GET /api/build-version`** for production deploy toasts. |
| `NEXT_PUBLIC_VERCEL_ENV` | Exposed copy of **`VERCEL_ENV`** (`production`, `preview`, or **`development`** locally). **`DeploymentUpdateToast`** polls only when this is **`production`**. |
| `VERCEL_GIT_COMMIT_SHA` / `VERCEL_DEPLOYMENT_ID` | Vercel system env vars (enable **Automatically expose System Environment Variables** in project settings). Server-side fallback for [`getAppBuildVersion`](../../src/utils/appBuildVersion.ts). |
| `ADMIN_USER_ID` | Discogs user ID allowed to access `/admin` |
| `CRON_SECRET` | Bearer token for cron routes (e.g. **`GET /api/cron/morning-brief-pulse`** — morning brief product pulse). Set on **Vercel production** and on the [morning brief automation secrets](#cursor-automation-secrets) with the **same value**. |
| `IP_RATE_LIMIT_MAX` / `IP_RATE_LIMIT_WINDOW` | Default per-IP API rate limit (120 requests / 60s) |
| `AUTH_ROUTE_RATE_LIMIT_MAX` / `AUTH_ROUTE_RATE_LIMIT_WINDOW` | Per-IP limit for **`/api/auth/*`** (default **60** / 60s) |
| `PUBLIC_CRATE_RATE_LIMIT_MAX` / `PUBLIC_CRATE_RATE_LIMIT_WINDOW` | Per-IP limit for **`GET /api/crates/public/[id]`** (default **120** / 60s) |
| `ANALYTICS_EVENTS_RATE_LIMIT_MAX` / `ANALYTICS_EVENTS_RATE_LIMIT_WINDOW` | Per-IP limit for **`POST /api/usage/events`** (default **240** / 60s) |
| `IMAGE_PROXY_RATE_LIMIT_MAX` / `IMAGE_PROXY_RATE_LIMIT_WINDOW` | Higher limit for [`/api/image-proxy`](../../src/app/api/image-proxy/route.ts) (default **2500** / 60s) so mosaic export can load one tile per release |
| `DB_RATE_LIMIT_MAX` / `DB_RATE_LIMIT_WINDOW` / `DB_RATE_LIMIT_MAX_WRITES` | Per-user verified-OAuth limit for authenticated data routes via [`checkRateLimit`](../../src/lib/rate-limit.ts) (default **100** reads / **60** writes per **60s**, separate counters) |
| `STRIPE_API_KEY` | Stripe secret key for **`POST /api/donate/checkout`** (About page donations). When unset, the donate buttons return **503**. Use test keys locally; set the live secret in production. |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | Sentry ingest DSN (unchanged when renaming the project **slug** in Sentry). |
| `SENTRY_ORG` / `SENTRY_PROJECT` | Org **`filtermydiscogs`**, project slug **`fmd-nextjs`** — used by [`@sentry/nextjs`](../../next.config.ts) for release + source map upload (`SENTRY_AUTH_TOKEN`). Keep **Vercel** env in sync when the slug changes. |
| `SENTRY_ENVIRONMENT` | Tags events (`production`, `preview`, `development`). Set locally so preview env vars do not label dev as preview. |
| `SENTRY_ENABLE_DEV` / `NEXT_PUBLIC_SENTRY_ENABLE_DEV` | Opt-in Sentry while running **`next dev`**. |
| `SENTRY_TUNNEL_MAX_BODY_BYTES` | Max **`content-length`** for [`POST /sentry-tunnel`](../../src/app/sentry-tunnel/route.ts) before **413** (default **5242880**). |
| `NEXT_PUBLIC_AXE_DEV` | Set to **`0`** to disable **[axe](https://github.com/dequelabs/axe-core)** in **`next dev`** (DOM scanner via [`runAxeDevScanner.client.ts`](../../src/lib/axe/runAxeDevScanner.client.ts), started from [`instrumentation-client.ts`](../../src/instrumentation-client.ts); **`@axe-core/react`** is not used — it monkey-patches `React.createElement`, which breaks React 19). On by default in development; never runs in production builds. |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway key for Collection Ask (**`VERCEL_OIDC_TOKEN`** on Vercel deployments is enough when the key is unset). |
| `COLLECTION_COMMAND_AI_MODEL` | Gateway model for filter interpret + mode classify (default **`openai/gpt-4o-mini`**). |
| `COLLECTION_COMMAND_SET_LIST_AI_MODEL` | Gateway model for set-list generate (default **`openai/gpt-4.1-mini`**; falls back to **`COLLECTION_COMMAND_AI_MODEL`**). |
| `COLLECTION_COMMAND_AI_MODEL_FALLBACKS` | Optional comma-separated gateway model IDs tried after the primary when filter/classify providers fail ([`collection-command-gateway.server.ts`](../../src/lib/collection-command-gateway.server.ts)). |
| `COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS` | Optional comma-separated fallbacks for set-list generate only. |
| `COLLECTION_COMMAND_GATEWAY_DEBUG` | Set to **`1`** for JSON **`console.info`** on gateway token usage and mode-classify fallbacks (also on in **`next dev`**). |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` / `RESEND_REPLY_TO` | Transactional email via Resend (contact form, bug report receipts, welcome, email verification). When API key or from-address is unset, sends are skipped and tagged once in Sentry — see [`resend.server.ts`](../../src/lib/resend.server.ts). Resend **sender policy** rejections (unverified domain / restricted API key) tag once per process (`resend_sender_not_verified`) and are **not** reported from **`reportApiRouteFailure`** — fix DNS/domain verification in Resend, not app code. Welcome mail on OAuth login rolls back `welcome_email_sent` and does not fail login. Each send uses a bounded HTTP timeout (~25s) so a retry can finish inside serverless limits; transient outbound failures (DNS / fetch resolution / HTTP timeouts) retry once before surfacing an error. |
| `SLACK_CONTACT_FORM_WEBHOOK_URL` | Optional Slack **Incoming Webhook** for signed-in **`POST /api/public/contact`** submissions ([`sendContactFormSlackNotification.server.ts`](../../src/lib/sendContactFormSlackNotification.server.ts)). Posts include category, reporter context, message body, admin user-lookup link, and tag **`fmd:contact_form`** in fallback **`text`** (and context block) for Slack automation filters. Resend support inbox mail still sends when configured. Webhook posts use the same bounded outbound HTTP timeout as Resend (~25s) so a hung Slack fetch cannot block the contact side-effect bundle for five minutes. When unset, Slack is skipped (same once-per-process Sentry tag as other optional integrations). Transient outbound fetch failures after contact/bug-report side effects are logged but not re-reported from **`reportApiRouteFailure`**. |

[`next.config.ts`](../../next.config.ts) **`env`** block exposes only **`DISCOGS_CONSUMER_KEY`** and **`DISCOGS_CALLBACK_URL`** to the Next bundle. **`DISCOGS_CONSUMER_SECRET`** stays a runtime server env var (used by [`discogs-oauth.service.ts`](../../src/services/discogs-oauth.service.ts) only). Do not add server-only secrets to **`env`**.

Local values: **`.env.local`** (gitignored). See root [README.md](../../README.md) for setup steps.

## Error monitoring (Sentry)

### Sentry runbook

- **Project:** [`filtermydiscogs` / `fmd-nextjs`](https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs) — use the **Sentry Cursor plugin** MCP for agents; do not duplicate an HTTP `sentry` entry in [`.cursor/mcp.json`](../../.cursor/mcp.json) (two Sentry MCP servers break OAuth). **`SENTRY_PROJECT`** in Vercel must stay **`fmd-nextjs`**.
- **Production triage:** `is:unresolved environment:production` (Sentry MCP **`search_issues`** or the issues UI). Session Replay: issues UI on the same project.
- **PR resolve:** Squash/PR description **`Fixes FMD-NEXTJS-<id>`** per fixed issue (short id from the issue URL). Issues opened before a project slug rename may still show **`JAVASCRIPT-NEXTJS-*`** — use that literal id. See [`.cursor/skills/sentry/SKILL.md`](../../.cursor/skills/sentry/SKILL.md).
- **User-visible priority:** tags **`user.visible:true`** and **`client.domain:error_boundary`** (see conventions in the sentry skill).
- **Transient DB connection failures** (`Connection terminated`, connect timeout, pg-pool `timeout exceeded when trying to connect`, `ECONNRESET`, Prisma `P1001` messages) stay **503** `DB_CONNECTION_ERROR` for the client. They are not sent to Sentry from **`reportApiRouteFailure`** or the pg pool listener (`source: pg_pool` / `pool`). Other **5xx** responses are still captured. Thrown route failures use **`createErrorResponse`** (always **`reportApiRouteFailure`** for **5xx**). Intentional **5xx** JSON without a throw (e.g. layout guard on **`PUT /api/crates/[id]/layout`**) must call **`reportApiRouteFailure`** explicitly. Layout migration **503** uses shared **`CRATE_LAYOUT_UNAVAILABLE_ERROR`** ([`constants/crate.ts`](../../src/constants/crate.ts)) on the route; **`showCrateLayoutMutationError`** skips duplicate client **`reportClientFailure`** via **`shouldReportCrateLayoutMutationClientFailure`**. On the client, other handled **`useCrateMutations`** errors toast via **`showCrateMutationError`** and **`reportClientFailure("crate", …)`** — **`gateHttpStatusFromError`** reports **`ApiFetchError`** **5xx** only (not **4xx**). Crate write helpers in **`src/api/endpoints/crates.ts`** must use **`throwCrateApiError`** (not plain **`Error`**) on **`!response.ok`** so status gating works. Other domains (donation, mosaic, error boundary, …) opt in separately — there is no global “every fetch” hook. **`reportApiRouteFailure`** skips most **4xx** by default (**`shouldReportHttpFailure`**); **`GET /api/release/[id]`** and **`POST /api/release/batch`** opt in to Sentry for **401** / **403** on the **`discogs-proxy`** route (consumer auth failures after OAuth fallback on non–public-share requests) via **`buildDiscogsProxyErrorPayload({ reportReleaseProxyAuthFailure: true })`**, with **`releaseId`** / **`publicShare`** in event extra when available. **`publicShare: true`** requests try **consumer credentials first**, then verified-session OAuth when consumer returns **404** / **401** / **403** (see [discogs.md](discogs.md) public-share release proxy); those **401** / **403** responses on the public-share lane are still not reported to Sentry.
- **React DOM `removeChild` / browser translate:** **`sentryBeforeSend`** drops **`NotFoundError: Failed to execute 'removeChild'…`** when stack frames include no **`src/`** (React commit teardown vs DOM mutated by extensions or page translate). **`AppDialog`** panels set **`translate="no"`** (same idea as mosaic controls) to keep modal text off automatic translation. **`reportClientFailure`** skips the same unattributed signature so error boundaries do not reopen production issues for noise.
- **Collection Ask feedback triage:** filter User Feedback / tags documented in [collection-command-palette.md](feature-guides/collection-command-palette.md) → set-list triage; cross-link Sentry before Postgres when **`Feedback id`** is present.
- **Playback embed skips:** automatic client reports from [`reportPlaybackSkipToSentry`](../../src/lib/sentry/reportPlaybackSkip.ts) (tag **`playback.skip_source`**: **`watchdog`** for embed-start timeout **`-1`**, **`youtube`** for iframe **`onError`**) honor the per-session cap and **[`resolvePlaybackSkipAutoReportDecision`](../../src/lib/sentry/playbackSkipSentryAutoReport.client.ts)** — suppress when the hidden iframe probe returns **`not_embeddable`** or the skip is a **watchdog** timeout captured with **`documentHidden`** (visibility policy, not embed regression); reported events attach **`playback.embed_probe`**, **`playback.watchdog_skip_kind`**, embed-session snapshot fields (via [`playbackSkipWatchdogSentryTelemetry.ts`](../../src/utils/playbackSkipWatchdogSentryTelemetry.ts)), **`playback.surface`**, **`playback.confirm_gate_missing`**, **`playback.watchdog_skip_kind`** (e.g. **`loading_rearmed`**, **`hidden_tab`**), and **`playback.skip_report_*`** session metadata. **Watchdog** auto-reports call [`deliverPlaybackSkipAutoReportWithReplay`](../../src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client.ts) (buffer flush via **`getReplay().sendBufferedReplayOrFlush()`**, then **`replayId`** on the issue event) so Session Replay is available on auto-reported embed timeouts without using the listener **Report** form. Listener **Report** on the skip toast bypasses auto-report gates and still uses **`captureFeedback`** with **`includeReplay: true`**. **User-facing prod triage:** [agent-workflow.md → Production triage (user-facing behavior)](agent-workflow.md#production-triage-user-facing-behavior); playback playbook [playback-embed-invariants.md → Playback prod triage](playback-embed-invariants.md#playback-prod-triage-false-skip--missing-sentry). See [patterns.md → Release playback queue → Queue feedback](patterns.md#release-playback-queue).

### SDK wiring (Next.js)

- **Client** — [`src/instrumentation-client.ts`](../../src/instrumentation-client.ts) **`Sentry.init(buildSentryClientInitOptions())`**. Shared options in [`sentryInitOptions.ts`](../../src/lib/sentry/sentryInitOptions.ts); when Sentry is enabled, **`tunnel: true`** posts envelopes to a same-origin DSN-derived path (not direct ingest). When Sentry is disabled the **`tunnel`** key is omitted. Spec: [`sentryInitOptions.spec.ts`](../../src/lib/sentry/sentryInitOptions.spec.ts).
- **Server** — [`sentry.server.config.ts`](../../sentry.server.config.ts) via [`buildServerSentryInitOptions.server.ts`](../../src/lib/buildServerSentryInitOptions.server.ts): **`Sentry.serveTunnelIntegration()`** whenever Sentry is enabled; **`prismaIntegration`** when production trace sampling is on (dev opt-in keeps the tunnel integration and skips Prisma). Disabled Sentry returns the default integration list unchanged. Spec: [`buildServerSentryInitOptions.server.spec.ts`](../../src/lib/buildServerSentryInitOptions.server.spec.ts).
- **Edge** — [`sentry.edge.config.ts`](../../sentry.edge.config.ts) uses shared init only (no tunnel integration).
- **Vercel tunnel handler** — [`src/app/sentry-tunnel/route.ts`](../../src/app/sentry-tunnel/route.ts) calls **`handleTunnelRequest`** from **`@sentry/core`**. Optional **`SENTRY_TUNNEL_MAX_BODY_BYTES`** (default **5 MiB**) returns **413** before forwarding. Spec: [`sentry-tunnel/route.spec.ts`](../../src/app/sentry-tunnel/route.spec.ts). Production Vercel builds may rewrite **`application/x-sentry-envelope`** POSTs to this route when the browser tunnel path is not an App Router page.
- **Build** — [`withSentryConfig`](../../next.config.ts): uploads source maps when **`SENTRY_AUTH_TOKEN`** is set (**`sourcemaps.delete: true`** after upload); otherwise **`sourcemaps.upload: false`** and **`injectDebugIds: false`**. Prefer this over deprecated **`tunnelRoute`**, **`sourcemaps.disable`**, and **`sourcemaps.deleteSourcemapsAfterUpload`**.

## `next.config.ts` highlights

- **Images**: **`localPatterns`** for **`/api/image-proxy`** (query strings — mosaic canvas / any future **`next/image`** + proxy) plus **`/**`** without search (public assets); remote patterns for **`i.discogs.com`**, **`i.ytimg.com`** (**`/vi/**`** — YouTube override dialog previews), and placeholders. Header avatars use plain **`<img>`** via the proxy (see [conventions.md](conventions.md)).
- **`serverExternalPackages: ["sharp"]`**: keeps the image-proxy native module out of the bundler so Vercel can include **`@img/sharp-linux-*`** binaries.
- **Security headers**: CSP (tighter in production), HSTS, frame options, etc. on `/`, `/api/*`, and static paths. Production CSP restricts **`connect-src`**, **`frame-src`**, and **`img-src`**; development keeps broader directives for local debugging. **`img-src`** includes **`https://i.ytimg.com`** for YouTube thumbnail previews in **`TrackYoutubeOverrideDialog`**. Playback embeds use **`youtube-nocookie.com`** — both **`*.youtube.com`** and **`*.youtube-nocookie.com`** must stay in **`frame-src`** / **`child-src`**. Landing **`LoginPreviewDemo`** (**`youtube-video-element`**) loads **`youtube.com/iframe_api`** on the page — keep **`*.youtube.com`** in **`script-src`** and **`connect-src`** (see [`next.config.ts`](../../next.config.ts)). Vercel preview **`script-src`** also allows **`vercel.live`** for the Live feedback widget. **`@vercel/analytics`** / **`@vercel/speed-insights`** load from **`https://va.vercel-scripts.com`** (**`script-src`**) and post to **`https://vitals.vercel-insights.com`** (**`connect-src`** in production).
- **`productionBrowserSourceMaps`**: `false` unless **`SENTRY_AUTH_TOKEN`** or **`E2E_COVERAGE=1`** (coverage builds need maps to remap Playwright/V8 hits onto **`src/`**). **`experimental.serverSourceMaps`** is on only for **`E2E_COVERAGE=1`**. **`withSentryConfig`** still uploads build artifacts to Sentry when **`SENTRY_AUTH_TOKEN`** is set — see [Error monitoring → SDK wiring](#sdk-wiring-nextjs).
- **`transpilePackages`**: **`@faker-js/faker`** (ESM-only), **`@tanstack/react-table`** / **`@tanstack/table-core`**, and **`@tanstack/charts`** (ESM dashboard charts — scales and React adapter via **`@tanstack/charts/scales/*`**, **`@tanstack/charts/react/*`** subpaths), plus **`d3-shape`** for pie layouts, and **`msw`** / **`@msw/url`** (MSW 3) / **`@mswjs/interceptors`** / **`rettime`** / **`until-async`** / **`@open-draft/deferred-promise`** / **`@open-draft/until`** for Jest endpoint mocking — required so Next/Jest can transpile them.
- **PostCSS**: [`postcss.config.cjs`](../../postcss.config.cjs) (not `.js`) — Turbopack 16.3 treats `postcss.config.js` as an async module and can fail with `__turbopack_context__.a is not a function` on large CSS builds; `.cjs` avoids the broken loader path.
- **SVGR**: [`turbopack.rules`](../../next.config.ts) for SVG-as-React components in dev/build (Turbopack is the default; no **`webpack()`** hook). Type declarations for `*.svg` imports live in root [`cssprops.d.ts`](../../cssprops.d.ts) (included by [`tsconfig.json`](../../tsconfig.json)).
- **`experimental.optimizePackageImports`**: tree-shaking for TanStack (**`@tanstack/charts`** on dashboard) and **`@dnd-kit/*`**.
- **Cache Components** (`cacheComponents: true`): enables Partial Prerendering (PPR) and the `"use cache"` directive. Required for Instant Navigations prefetching.
- **Partial Prefetching** (`partialPrefetching: true`): prefetches only the static shell for linked routes so navigations can feel instant before dynamic data resolves.
- **TypeScript**: **`typescript@^7`** with Next.js 16.3+ (native TS 7 support in `next build`). TS 7 is a Go-native **`tsc`** — the npm package no longer ships **`lib/tsserver.js`**, so editors cannot use workspace **`node_modules/typescript/lib`** for the language service and fall back to a bundled TS 6 with a warning. **`pnpm tsc:ci`** / CI still use TS 7. For IDE type-checking that matches the repo, the devDependency **`typescript-langservice`** (pnpm alias to **`typescript@6.0.3`**) ships a TS 6 **`tsserver.js`**. **Zed** (team editor): [`.zed/settings.json`](../../.zed/settings.json) sets **`lsp.vtsls.settings.typescript.tsdk`** and CSS **`customData`** for [`css-modules-custom-data.json`](../../src/styles/css-modules-custom-data.json) so CSS Modules **`composes`** is not flagged as unknown. Reload the window after **`pnpm install`**. Confirm in **LSP → vtsls** logs: **`Using tsserver from: …/typescript-langservice/lib/tsserver.js`**. Until editors ship native TS 7 LSP support, that split (TS 7 build + TS 6 editor) is expected.
- **React Compiler** (`reactCompiler.compilationMode: "annotation"`): opt-in per component via **`"use memo"`**. The experimental Rust Turbopack port is **off** for now — it triggered dev Instant Insights validation bugs (`moduleLoading` / work-store invariants on routes like **`/legal`**). Re-enable **`experimental.turbopackRustReactCompiler`** after a Next.js patch. Annotated components: [`ReleaseCardGrid`](../../src/components/ReleaseCardGrid/ReleaseCardGrid.component.tsx), [`CrateLayoutList`](../../src/components/Crates/CrateLayoutList.component.tsx), [`ReleaseMiniPlayer`](../../src/components/ReleaseMiniPlayer/ReleaseMiniPlayer.component.tsx).
- **Bundle analysis**: **`pnpm analyze`** wraps [`next.config.ts`](../../next.config.ts) with **`@next/bundle-analyzer`** when **`ANALYZE=true`** and runs **`next build --webpack`** — Turbopack production builds do not emit webpack stats yet.

If you add a new third-party script domain, update **CSP** in the same change.

## Cache Components and Instant Navigations

Next.js 16.3 **Cache Components** (PPR + `"use cache"`) are enabled in [`next.config.ts`](../../next.config.ts).

### Turbopack and Sharp

Dev and production use **Turbopack** (no **`--webpack`** in [`package.json`](../../package.json)). Keep **`serverExternalPackages: ["sharp"]`** so [`/api/image-proxy`](../../src/app/api/image-proxy/route.ts) and **`next/image`** trace **`@img/sharp-*`** / **`@img/sharp-libvips-*`** native binaries on Vercel. Next.js 16.3+ fixed Turbopack file tracing for Sharp 0.35+. After deploy, smoke-test **`/api/image-proxy`** and mosaic export on the preview URL.

### Instant Navigations (app-wide)

The codemod **`@next/codemod cache-components-instant-false`** added **`export const instant = false`** during the Cache Components migration. Those opt-outs are **removed app-wide** (including root [`layout.tsx`](../../src/app/layout.tsx)). Routes show **◐ Partial Prerender** in **`next build`** output where applicable.

When adding routes or root-level client components, use **Next DevTools → Instant Insights** to confirm shells prefetch cleanly.

### PPR and blocking client hooks

Cache Components prerender static shells. Client hooks that depend on request-time data (**`usePathname`**, **`useSearchParams`**, **`useMediaQuery`**, etc.) must sit inside a **`<Suspense>`** boundary or the build fails with **`CLIENT_HOOK_DYNAMIC`**.

| Component | Pattern |
|-----------|---------|
| [`ThemeProvider`](../../src/context/theme.context.tsx) | **`ThemeProviderInner`** (uses **`useMediaQuery`** + **`usePathname`**) wrapped in **`<Suspense>`**; fallback exposes a static theme context while **`/theme-init.js`** keeps the correct **`data-theme`** on **`html`** |
| [`AuthCheckingToast`](../../src/components/AuthCheckingToast/AuthCheckingToast.component.tsx) | Inner component with **`usePathname`** wrapped in **`<Suspense fallback={null}>`** |
| [`AuthenticatedProvidersGate`](../../src/components/AuthenticatedProvidersGate.component.tsx) | Inner gate with **`usePathname`** wrapped in **`<Suspense fallback={children}>`** so protected routes keep an instant shell while pathname resolves; prefetches **`AuthenticatedProviders`** when the authenticated shell is needed |
| [`AnalyticsPageViewTracker`](../../src/components/GoogleTagManagerLoader/AnalyticsPageViewTracker.component.tsx) | Inner component with **`usePathname`** wrapped in **`<Suspense fallback={null}>`** |
| [`SupportProjectToast`](../../src/components/SupportProjectToast/SupportProjectToast.component.tsx) / [`SupportProjectNavLink`](../../src/components/SupportProjectNavLink/SupportProjectNavLink.component.tsx) | Read **`window.location.pathname`** inside click handlers when calling [`navigateToPathHash`](../../src/utils/hashNavigation.ts) — no **`usePathname`** at render (mounted from global **`Providers`** / footer without Suspense) |
| Authenticated clients ([`ReleasesClient`](../../src/components/ReleasesClient/ReleasesClient.component.tsx), [`DashboardClient`](../../src/components/Dashboard/DashboardClient.component.tsx), [`MosaicClient`](../../src/components/MosaicClient/MosaicClient.component.tsx)) | While **`isCheckingAuth`**, render **`AppPageLoading`** (or dashboard skeleton) — not **`null`** — so Instant Navigations can validate the route shell; only **`shouldRedirectHome`** returns **`null`** before redirect |
| Dynamic **`params`** on [`/crates/[id]`](../../src/app/crates/[id]/page.tsx) | **`await params`** in an inner async server component wrapped in **`<Suspense>`** with **`AppPageLoading`** fallback — keeps the route shell instant |
| [`/crate/[id]`](../../src/app/crate/[id]/page.tsx) (public share) | **`await params`** on the page and render **[`PublicCrateClient`](../../src/components/PublicCrate/PublicCrateClient.component.tsx)** directly — no route **`Suspense`** (client **`main`** + MSW/e2e must not sit behind **`PageLoader`** while RSC streams); loading/error stay inside the client tree |

Do not re-add **`export const instant = false`** on the root layout to paper over missing Suspense boundaries — fix the hook site instead. When pathname is only needed on user interaction, prefer **`window.location.pathname`** in the handler (see **`SupportProjectToast`** / **`SupportProjectNavLink`**) over **`usePathname`** at render.

Public legal copy lives in the server component [`LegalPageContent.server.tsx`](../../src/components/Legal/LegalPageContent.server.tsx) (Terms, Privacy, and data-management lists); auth-only **Clear All Data** UI is in [`LegalDataManagementActions.client.tsx`](../../src/components/Legal/LegalDataManagementActions.client.tsx) inside **`<Suspense>`** so the instant shell can prerender the policy text.

### Cached helpers (prerender-safe)

| Location | Pattern |
|----------|---------|
| [`PageFooter.server.tsx`](../../src/components/Page/PageFooter.server.tsx) | `getCopyrightYear()` with `"use cache"` + `cacheLife("max")` — avoids `new Date()` breaking static prerender |
| [`sitemap.ts`](../../src/app/sitemap.ts) | `buildSitemap()` with `"use cache"` + `cacheLife("days")` |
| [`/api/og/crate/[id]`](../../src/app/api/og/crate/[id]/route.tsx) | Cached OG image helper with `"use cache"` + `cacheLife({ revalidate: 300 })` |

Do not call **`new Date()`** (or other non-deterministic APIs) directly in components that must prerender as static — wrap in a `"use cache"` helper or move to a dynamic boundary.

**`/admin`** server gate ([`AdminDashboardGate.server.tsx`](../../src/components/AdminDashboard/AdminDashboardGate.server.tsx)) calls Discogs OAuth (signing uses unstable values). With **`cacheComponents`**, wrap it in **`<Suspense>`** on [`admin/page.tsx`](../../src/app/admin/page.tsx) and **`await io()`** from **`next/dist/server/request/io`** (same runtime export as **`next/cache`**, but the Next.js TypeScript plugin omits **`io`** on the public entry) before **`verifyAdminFromCookies`** so prerender suspends instead of hitting the blocking-route error.

### Test mocks

[`createMockAppRouter`](../../src/tests/mocks/mockAppRouter.mock.ts) includes **`bfcacheId: ""`** — required by Next.js 16.3 **`AppRouterInstance`** typing in Jest.

### Playwright instant navigation tests

Playwright: **PR CI** runs the **smoke** list ([`smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts), chromium only); **push to `staging`** runs the full matrix below. User-facing flows and gap rows: [user-touchpoints.md](user-touchpoints.md). Specs under [`e2e/`](../../e2e/):

| File | Coverage |
|------|----------|
| [`instant-navigation.spec.ts`](../../e2e/instant-navigation.spec.ts) | Public About/Legal shells via **`instant()`** from **`@next/playwright`** |
| [`theme-init.spec.ts`](../../e2e/theme-init.spec.ts) | Pre-hydration **`data-theme`** on **`/`** for OS light vs dark (**`dark`** when dark) |
| [`theme-contrast.spec.ts`](../../e2e/theme-contrast.spec.ts) | WCAG contrast on palette token pairs |
| [`a11y-axe.spec.ts`](../../e2e/a11y-axe.spec.ts) | **[axe-core](https://github.com/dequelabs/axe-core)** via **`@axe-core/playwright`** ([`expectNoAxeViolations`](../../e2e/helpers/axeAudit.ts)) — **`@full-suite`** harness on a minimal document; add **`page.goto`** route audits as violations are cleared |
| [`axeAudit.ts`](../../e2e/helpers/axeAudit.ts) | Shared axe analyze helper — sets **`prefers-reduced-motion: reduce`** before **`analyze()`** so **`ScrollRevealOnce`** content is not still at **`opacity: 0`** during route audits |
| [`a11y-axe-audit.spec.ts`](../../e2e/a11y-axe-audit.spec.ts) | Route axe audit (public shell, public share MSW, authenticated MSW) — **`pnpm a11y:audit`** (chromium); waits for route-ready landmarks (**[`publicMarketingPages.ts`](../../e2e/helpers/publicMarketingPages.ts)** — **`expectLegalPageReady`** targets **`:visible`** **`fmdLegal`** when PPR leaves a hidden duplicate, **`expectE2eSettingsPageReady`**, etc.) before **`analyze`** so loading shells are not scanned; **`AppPageLoading`** / root **`loading.tsx`** expose **`<main>`** + sr-only **`<h1>`** during segment load; logs + Playwright attachments; set **`A11Y_AUDIT_STRICT=1`** to fail on violations (**`@full-suite`**, report-only by default) |
| [`public-routes.spec.ts`](../../e2e/public-routes.spec.ts) | Home **`200`** + login landing; **`404`** not-found + **Go home**; **`/faq`** + Legal related link; **`/legal`** terms; cookie **Essential only**; **`/contact`** form shell (**`CONTACT_FORM_PAGE_TITLE`**, **`h2`** lede via **`CONTACT_FORM_PAGE_LEDE_LINES`**, **`fmdContactForm`** + signed-out **`fmdContactFormLoginGate`**); About bento **`main`** (no OAuth) |
| [`public-crate.spec.ts`](../../e2e/public-crate.spec.ts) | Demo public crate (**`LOGIN_DEMO_PUBLIC_CRATE_PATH`**) — grid smoke + **`runPublicShareReleaseModalSmoke`** via release card + modal track play ([`publicShareReleaseModalSmoke.ts`](../../e2e/helpers/publicShareReleaseModalSmoke.ts), [`publicMsw.fixture.ts`](../../e2e/fixtures/publicMsw.fixture.ts)) |
| [`public-playlist.spec.ts`](../../e2e/public-playlist.spec.ts) | Demo public playlist — tracklist / Play All / first row play dock elapsed + scrub / row click switches now-playing and keeps dock scrub / second row with a distinct upload loads that embed id ([`createE2eDemoPublicPlaylistDistinctRowUploadHandlers`](../../src/tests/msw/handlers/publicPlaylist.ts)) / second row on another upload shows elapsed + scrubber and the new upload duration ([`createE2eDemoPublicPlaylistDistinctUploadsHandlers`](../../src/tests/msw/handlers/publicPlaylist.ts); mock **`loadVideoById`** of a new upload does not start playback, **`cueVideoById`** does; **`e2eNorm0002`** duration **3:00**) / active main row pauses / **Report** wrong video (helpers in [`publicPlaylist.ts`](../../e2e/helpers/publicPlaylist.ts)) / batch resilience + **`runPublicShareReleaseModalSmoke`** from track artwork ([`openPublicReleaseModalByArtwork`](../../e2e/helpers/releaseModal.ts)); listed in [`smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts) |
| [`public-release.spec.ts`](../../e2e/public-release.spec.ts) | Catalog **`/release/900001`** listen page + Play All; row click starts that track; row click switches now-playing; active main row pauses; Play All then Next starts the following track; invalid id → **Release not found** (e2e SSR loader when **`NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1`**) |
| [`public-share-unavailable.spec.ts`](../../e2e/public-share-unavailable.spec.ts) | Unknown crate/playlist ids → unavailable page, demo sample link, Return to home |
| [`authenticated-releases.spec.ts`](../../e2e/authenticated-releases.spec.ts) | **`/releases`** workspace smoke plus **`ReleaseCrateMenu`** interactions — mobile portaled menu + active-crate membership toggle, desktop grid inline menu while scrolling **`[data-releases-scroll-root]`**, desktop **list table** portaled menu (outside clipped **`.dataCell`**) + scroll visibility ([`releaseCrateMenu.ts`](../../e2e/helpers/releaseCrateMenu.ts), [`releasesCollection.ts`](../../e2e/helpers/releasesCollection.ts), [`releasesWorkspace.ts`](../../e2e/helpers/releasesWorkspace.ts); MSW **`POST/DELETE …/releases`** + **`PUT …/membership`** in [`handlers/crates.ts`](../../src/tests/msw/handlers/crates.ts)) |
| [`authenticated-release-modal.spec.ts`](../../e2e/authenticated-release-modal.spec.ts) | Release card → **`fmdReleaseModal`** + MSW **`GET /api/release/:id`** two-track album tracklist ([`releaseModal.ts`](../../e2e/helpers/releaseModal.ts) **`expectReleaseModalShowsE2eTracklist`**, [`e2eTrackPlayButtonLabel`](../../src/tests/msw/e2eReleaseDetailData.ts) / **`e2eTrackPlayButtonLabelB`** on **`trackMainButton`**) |
| [`authenticated-release-modal-similar-pagination.spec.ts`](../../e2e/authenticated-release-modal-similar-pagination.spec.ts) | Similar sidebar pool count, page **1 of 2** → **2 of 2**, anchor **`similarPageIndex`** restore via **`?instance=`**; peer open via [`openSimilarReleaseFromModal`](../../e2e/helpers/releaseModal.ts) + [`releaseModalSimilar.ts`](../../e2e/helpers/releaseModalSimilar.ts) MSW shuffle (`withSimilarModalPeers`) — full matrix (**`phone`** / **`tablet`** inline similar) |
| [`authenticated-releases-collection.spec.ts`](../../e2e/authenticated-releases-collection.spec.ts) | Search (desktop bar + mobile **`FiltersDrawer`**), desktop **Genre & Style** combobox, view toggle card ↔ **`fmdReleasesTable`** ([`releasesCollection.ts`](../../e2e/helpers/releasesCollection.ts), [`filtersBar.ts`](../../e2e/helpers/filtersBar.ts)) |
| [`authenticated-crate-drawer.spec.ts`](../../e2e/authenticated-crate-drawer.spec.ts) | Desktop crate sidebar + phone **`fmdReleaseCrateFab`** → **`fmdBottomDrawer`** with **`fmdCrateDrawerReleaseItem`** rows ([`crateDrawer.ts`](../../e2e/helpers/crateDrawer.ts)) |
| [`authenticated-crate-packing.spec.ts`](../../e2e/authenticated-crate-packing.spec.ts) | Crate detail **Edit crate** → gig packing checklist → **`Mark … as packed for gig`** ([`cratePacking.ts`](../../e2e/helpers/cratePacking.ts); MSW **`PUT /api/crates/:id`** + **`PATCH …/releases/:id`** in [`handlers/crates.ts`](../../src/tests/msw/handlers/crates.ts)) |
| [`authenticated-crate-layout.spec.ts`](../../e2e/authenticated-crate-layout.spec.ts) | Crate detail **Add section** → blur-save → confirm **Remove section** — no **Failed to update crate layout** / migration toast; **`PUT /api/crates/:id/layout`** applies marker rows in MSW via [`e2eCrateLayoutPut.ts`](../../src/tests/msw/e2eCrateLayoutPut.ts) ([`crateLayoutSection.ts`](../../e2e/helpers/crateLayoutSection.ts); smoke — **`@desktop-only`**) |
| [`authenticated-playlist-drawer.spec.ts`](../../e2e/authenticated-playlist-drawer.spec.ts) | Desktop playlists side panel → default E2E playlist track row ([`playlistDrawer.ts`](../../e2e/helpers/playlistDrawer.ts)) |
| [`authenticated-playlist-playback.spec.ts`](../../e2e/authenticated-playlist-playback.spec.ts) | Drawer row/footer **Play** with MSW playlist row **`youtube_id`** stale vs Discogs mock embed — dock elapsed advances; unplayable first row skip-forwards to the next playable row ([`e2ePlaylistData.ts`](../../src/tests/msw/e2ePlaylistData.ts), [`playlistDrawer.ts`](../../e2e/helpers/playlistDrawer.ts); smoke — [`smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts)) |
| [`authenticated-playlist-multi-track.spec.ts`](../../e2e/authenticated-playlist-multi-track.spec.ts) | Owner playlist **`E2E_PLAYLIST_MULTI_ID`** via **`selectE2eMultiTrackPlaylistInDrawer`** — three collection rows (stale auto-sync, **`youtube_id_user_set`**, null **`youtube_id`**): user-set row play, footer **Queue** (first-track Discogs embed + **`expectQueueTrackOrder`** on **upcoming** rows — mini-player **Open playback queue, N tracks** counts upcoming only, not now playing), footer **Play** → **Next** to user-set embed; **Next** during delayed album-three Discogs enrich must leave upcoming as album three only. Same-album regression: **`E2E_PLAYLIST_SAME_ALBUM_ID`** queues album-one positions **A** then **B** with distinct Discogs embeds ([`buildE2eSameAlbumPlaylistDetail`](../../src/tests/msw/e2ePlaylistData.ts), [`buildE2eAlbumOneDualTrackDistinctVideosReleaseDetail`](../../src/tests/msw/e2eReleaseDetailData.ts)); **Next** must load track B’s upload (**`expectE2eMockEmbedVideoId`** — same-album **`loadVideoById`** does not rewrite iframe **`src`**). [`playlistDrawer.ts`](../../e2e/helpers/playlistDrawer.ts), [`playbackQueue.ts`](../../e2e/helpers/playbackQueue.ts), [`playbackQueueAdvance.ts`](../../e2e/helpers/playbackQueueAdvance.ts); full suite — filename omits **`playback`** so PR smoke stays lean; see [conventions.md → Testing → Playwright](conventions.md#testing) |
| [`authenticated-collection-ask.spec.ts`](../../e2e/authenticated-collection-ask.spec.ts) | Collection Ask palette open (desktop filter-bar chip / **Ctrl+Shift+K** / mobile header sparkles); Escape closes; filter interpret → **Apply filters** on desktop and mobile; desktop set-list interpret → **Create set crate**; mobile palette layout above playback dock while playing (**`@desktop-only`** / **`@mobile-only`**; smoke chromium runs desktop filter cases only) ([`collectionCommand.ts`](../../e2e/helpers/collectionCommand.ts), [`playbackDockLayout.ts`](../../e2e/helpers/playbackDockLayout.ts), [`handlers/collectionCommand.ts`](../../src/tests/msw/handlers/collectionCommand.ts), [`e2eCollectionCommandSetListData.ts`](../../src/tests/msw/e2eCollectionCommandSetListData.ts)) |
| [`authenticated-collection-gaps.spec.ts`](../../e2e/authenticated-collection-gaps.spec.ts) | Empty search, Format Type, Release Year, save/apply/reset a filter view (**`@desktop-only`**) |
| [`authenticated-release-modal-history.spec.ts`](../../e2e/authenticated-release-modal-history.spec.ts) | Escape and browser Back close the collection release modal |
| [`authenticated-create-crate.spec.ts`](../../e2e/authenticated-create-crate.spec.ts) | Create-crate dialog from **`ReleaseCrateMenu`** → new crate on **`/crates`** (MSW **`POST /api/crates`**) |
| [`authenticated-settings.spec.ts`](../../e2e/authenticated-settings.spec.ts) | **`/settings?section=playback`** preference toggle + **Preferences saved** toast (stateful MSW **`PATCH /api/user/preferences`** in [`handlers/user.ts`](../../src/tests/msw/handlers/user.ts)) |
| [`authenticated-settings-sections.spec.ts`](../../e2e/authenticated-settings-sections.spec.ts) | Appearance Light theme, Filters empty saved-views copy, Account email field |
| [`authenticated-whats-new.spec.ts`](../../e2e/authenticated-whats-new.spec.ts) | User menu and **`?whatsnew=1`** open the What’s New dialog |
| [`authenticated-app-nav.spec.ts`](../../e2e/authenticated-app-nav.spec.ts) | Phone app menu → **Mosaic** and **Crates** ([`appNavigation.ts`](../../e2e/helpers/appNavigation.ts)) |
| [`authenticated-release-playback.spec.ts`](../../e2e/authenticated-release-playback.spec.ts) | Release modal **Add all to queue** → mini player visible (smoke — [`smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts)) |
| [`authenticated-playback-transport-sync.spec.ts`](../../e2e/authenticated-playback-transport-sync.spec.ts) | Mock embed **infoDelivery** pause syncs mini player + playlist drawer active row ([`embedTransportSync.ts`](../../e2e/helpers/embedTransportSync.ts); smoke) |
| [`authenticated-embed-watchdog.spec.ts`](../../e2e/authenticated-embed-watchdog.spec.ts) | Mock iframe watchdog / skip paths; **`embed150`** skip on track A advances to track B’s playable upload; **`playingStateOnly`** (**`e2eStOnly01`** / **`e2eStOnly02`**) ReleaseModal first play and in-modal track switch without **`infoDelivery`** — no false watchdog skip ([`embedWatchdog.ts`](../../e2e/helpers/embedWatchdog.ts); [`youtube-embed-mock.html`](../../public/e2e/youtube-embed-mock.html) updates mock mode on **`cueVideoById`** and **`loadVideoById`**; smoke omits **`@full-suite`** cases via [`e2eProjectTags.constants.ts`](../../e2e/e2eProjectTags.constants.ts)) |
| [`authenticated-collection-playback-dock-layout.spec.ts`](../../e2e/authenticated-collection-playback-dock-layout.spec.ts) | Mobile grid playback: dock below collection toolbar and pinned to viewport bottom ([`playbackDockLayout.ts`](../../e2e/helpers/playbackDockLayout.ts); smoke — [`smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts); **`@mobile-only`**) |
| [`authenticated-playback-dock-controls.spec.ts`](../../e2e/authenticated-playback-dock-controls.spec.ts) | Mock embed dock dig scrub + volume, elapsed/duration after **reload**, ±10s skip ([`playbackDockControls.ts`](../../e2e/helpers/playbackDockControls.ts); smoke — [`smokeSpecs.constants.ts`](../../e2e/smokeSpecs.constants.ts)) |
| [`authenticated-playback-queue.spec.ts`](../../e2e/authenticated-playback-queue.spec.ts) | Desktop queue drawer lists **Add to queue** order for two-track albums — upcoming rows are album-one **B**, then album-two **A/B**, then album-three **A/B** ([`playbackQueue.ts`](../../e2e/helpers/playbackQueue.ts); smoke — **`@desktop-only`**) |
| [`authenticated-playback-queue-advance.spec.ts`](../../e2e/authenticated-playback-queue-advance.spec.ts) | **`playNext`** on default two-track albums — now-playing title, mock embed upload for the next track, dock scrub enabled + elapsed resync; after queueing album two, **Next** advances album-one **B** before album two; release modal stays open — track **A** → **B** switches mock upload + now-playing, first play keeps dock scrub visible ([`playbackQueueAdvance.ts`](../../e2e/helpers/playbackQueueAdvance.ts); smoke) |
| [`authenticated-manual-queue-playback.spec.ts`](../../e2e/authenticated-manual-queue-playback.spec.ts) | Manual queue curation — card overlay **Add to queue**, drawer reorder ([`playbackQueue.ts`](../../e2e/helpers/playbackQueue.ts), [playback-manual-queue.md](playback-manual-queue.md); smoke omits **`@full-suite`**) |
| [`authenticated-similar-queue-playback.spec.ts`](../../e2e/authenticated-similar-queue-playback.spec.ts) | Similar-release tail extends queue without watchdog false skip ([`similarQueuePlayback.ts`](../../e2e/helpers/similarQueuePlayback.ts); smoke omits **`@full-suite`**) |
| [`authenticated-release-modal-routes.spec.ts`](../../e2e/authenticated-release-modal-routes.spec.ts) | **`/mosaic`** tile and desktop **`/dashboard`** **In your crates** row open the release modal (**`getByRole('region', { name: 'In your crates' })`**) |
| [`authenticated-dashboard.spec.ts`](../../e2e/authenticated-dashboard.spec.ts) | **`/dashboard`** **`main`**, hero **`status`** count, hero metrics via **`complementary`** **Collection snapshot** + **`Estimated value`** text, **Collection health** **`group`**s (e.g. **Exact Duplicates** **`fieldset`**), **On repeat** track buttons, **In your crates** release + crate-count **`status`** (MSW collection + dashboard APIs) |
| [`authenticated-instant-navigation.spec.ts`](../../e2e/authenticated-instant-navigation.spec.ts) | App nav **Releases ↔ Dashboard** via **`instant()`** with populated MSW session |
| [`authenticated-crates.spec.ts`](../../e2e/authenticated-crates.spec.ts) | **`/crates`** hub + **`/crates/crate-1`** detail **`main`**, labeled release **`list`**, **Crate actions** menu trigger (MSW **`crate-1`** aligned with E2E collection; reorder handles + section insert controls; stateful **`PUT /api/crates/:id/layout`** in [`handlers/crates.ts`](../../src/tests/msw/handlers/crates.ts) — section add/remove flows in [`authenticated-crate-layout.spec.ts`](../../e2e/authenticated-crate-layout.spec.ts)) |
| [`authenticated-mosaic.spec.ts`](../../e2e/authenticated-mosaic.spec.ts) | **`/mosaic`** grid, download control, and 3 cover tiles from the mocked collection |

Authenticated browser specs extend Playwright with **`@msw/playwright`** ([`e2e/fixtures/msw.fixture.ts`](../../e2e/fixtures/msw.fixture.ts)): **`defineNetworkFixture`** routes **`fetch`** through shared MSW handlers from [`createAuthenticatedE2eHandlers`](../../src/tests/msw/createAuthenticatedE2eHandlers.ts), including a **three-release** collection from [`buildE2eCollectionReleases`](../../src/tests/msw/e2eCollectionData.ts) with stable numeric Discogs release ids **`900001–900003`** (**`placehold.co`** cover URLs match [`next.config.ts`](../../next.config.ts) **`images.remotePatterns`**), **`GET /api/release/:id`** stubs from [`handlers/release.ts`](../../src/tests/msw/handlers/release.ts) / [`e2eReleaseDetailData.ts`](../../src/tests/msw/e2eReleaseDetailData.ts) (default two-track albums **A**/**B**), **`GET /api/tracks/stats`**, **`POST /api/tracks/record`**, and **`PATCH /api/tracks/youtube`** stubs in [`handlers/tracks.ts`](../../src/tests/msw/handlers/tracks.ts), **`GET /api/playlists`** (default **`E2E_PLAYLIST_ID`**, multi **`E2E_PLAYLIST_MULTI_ID`**, same-album **`E2E_PLAYLIST_SAME_ALBUM_ID`**, and skip-forward **`E2E_PLAYLIST_SKIP_FORWARD_ID`** detail from [`e2ePlaylistData.ts`](../../src/tests/msw/e2ePlaylistData.ts)) in [`handlers/playlists.ts`](../../src/tests/msw/handlers/playlists.ts), **`crate-1`** list/detail wired to those releases in [`handlers/crates.ts`](../../src/tests/msw/handlers/crates.ts) (including stateful **`PUT`** crate updates and **`PATCH`** packed **`found`** flags), **`POST /api/collection/interpret-prompt`** stub in [`handlers/collectionCommand.ts`](../../src/tests/msw/handlers/collectionCommand.ts), plus dashboard list endpoints ([`handlers/dashboard.ts`](../../src/tests/msw/handlers/dashboard.ts)) fed by [`buildE2eDashboardMostCrated`](../../src/tests/msw/e2eDashboardData.ts) / [`buildE2eDashboardTopTracks`](../../src/tests/msw/e2eDashboardData.ts) on the dashboard stack layer. Prefer **`getByRole`** in e2e helpers/specs; shared accessible names live in [`accessibilityLabels.constants.ts`](../../src/constants/accessibilityLabels.constants.ts) (sign-in region, page **`main`** labels for dashboard/about/mosaic/releases/crate detail, public crate **`main`**, now-playing region, tracklist/queue/crate-release list labels, **Crate actions** menu **`aria-label`**). Product surfaces expose matching roles (**`status`** for collection summary, dashboard hero record count, and most-crated crate counts; **`alert`/`status`** on toasts; **`aside`** **Collection snapshot** (**`complementary`**) with **`<dl>`** metric clusters in **`div.metricItem`** on **[`DashboardHero`](../../src/components/Dashboard/DashboardHero.component.tsx)**; **`fieldset`** + **`aria-label`** on **[`CollectionHealth`](../../src/components/Dashboard/CollectionHealth.component.tsx)** tiles — queried as **`group`** in Playwright). Release modal row play controls: visible position + title on **`trackMainButton`** — use **[`e2eTrackPlayButtonLabel`](../../src/tests/msw/e2eReleaseDetailData.ts)** in helpers, not title-only strings (avoids matching **Actions for …** menu triggers). Scope dashboard rows that repeat the same release under **`getByRole('region', { name: 'In your crates' })`** ([`DashboardSection`](../../src/components/Dashboard/DashboardSection.component.tsx) **`aria-labelledby`**). Public crate specs import [`publicMsw.fixture.ts`](../../e2e/fixtures/publicMsw.fixture.ts) instead of **`test.use({ handlers })`** on the base fixture. Stateful MSW in [`handlers/auth.ts`](../../src/tests/msw/handlers/auth.ts) (logout / clear-data → unauthenticated **`/api/auth/check`**) and [`handlers/user.ts`](../../src/tests/msw/handlers/user.ts) (**`PATCH /api/user/preferences`**). Shared assertions live in [`e2e/helpers/authenticatedExpectations.ts`](../../e2e/helpers/authenticatedExpectations.ts) (**`expectNotOnLogin`**, **`expectE2eCollectionLoaded`**, **`e2eReleaseCards`** — desktop **`fmdReleaseCard`** or mobile **`fmdMobileReleaseCard`**); collection toolbar copy uses **`toHaveAccessibleName`** in [`collectionReleaseCountStatus.ts`](../../e2e/helpers/collectionReleaseCountStatus.ts) (**`expectCollectionReleaseCountAccessibleName`**) with labels from [`e2eSession.constants.ts`](../../src/tests/msw/e2eSession.constants.ts) (**`e2eCollectionSummaryAccessibleLabel()`**); release flows use [`releaseCrateMenu.ts`](../../e2e/helpers/releaseCrateMenu.ts), [`releaseModal.ts`](../../e2e/helpers/releaseModal.ts), [`releasesCollection.ts`](../../e2e/helpers/releasesCollection.ts), and [`releasesWorkspace.ts`](../../e2e/helpers/releasesWorkspace.ts); responsive nav uses [`appNavigation.ts`](../../e2e/helpers/appNavigation.ts) and [`viewportLayout.ts`](../../e2e/helpers/viewportLayout.ts) (breakpoints from [`layoutMediaQueries.ts`](../../src/constants/layoutMediaQueries.ts): app chrome **≥1024**, public marketing nav **≥768**); instant nav uses [`instantNavOptions`](../../e2e/helpers/instantNavOptions.ts). Label constants for MSW + specs: [`e2eSession.constants.ts`](../../src/tests/msw/e2eSession.constants.ts). **`onUnhandledFrame`** uses **`defaults.error()`** only for unhandled same-origin **`/api/*`**; other intercepted frames call **`frame.passthrough()`**; [`installClearClientStorage`](../../e2e/helpers/clearClientStorage.ts) clears persisted collection cache before each test and seeds analytics consent **`denied`** so the cookie banner does not block bottom FAB clicks. Override per test with **`network.use(...)`** like **`setupServer`**. Dev dependency **`@msw/playwright`** — no service worker in the browser for these specs.

**Six-second budget:** each chromium test should finish in **≤6s** on **CI** unless it is listed in [`e2e/README.md`](../../e2e/README.md) (timeouts in [`e2eTimeouts.constants.ts`](../../e2e/e2eTimeouts.constants.ts) — **30s** default test timeout when **`CI`** is set, **120s** locally for cold **`next dev`** compiles; wall-clock helpers in [`e2eWallClockWaits.ts`](../../e2e/helpers/e2eWallClockWaits.ts)).

Config: [`playwright.config.ts`](../../playwright.config.ts) — deletes **`NO_COLOR`** at load when present ([`scripts/run-playwright-test.sh`](../../scripts/run-playwright-test.sh) **`unset NO_COLOR`** too) so Playwright worker **`FORCE_COLOR`** does not trigger Node **`NO_COLOR` env is ignored** warnings; when **`E2E_SMOKE=1`**, only **`testMatch`** files from **`smokeSpecs.constants.ts`** and the **`chromium`** project; otherwise projects **`chromium`** (desktop), **`phone`** and **`tablet`** ([`RESPONSIVE_VIEWPORT_PRESETS`](../../src/constants/layoutMediaQueries.ts)) with every spec. Many specs use **`test.skip`** when the viewport is the wrong layout (desktop vs phone menu, inline queue drawer, etc.) — expect on the order of **~25 skipped** lines in a full run; **skipped is not a failure**. Helpers account for mobile menu vs desktop nav. **CI** runs **`pnpm build:e2e:coverage`** (sets **`NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1`**, placeholder Discogs OAuth env, and **`E2E_COVERAGE=1`** source maps, then **`pnpm build`**) before Playwright; **`webServer`** serves **`pnpm exec next start -p 6767`** so routes are precompiled (Turbopack **`next dev`** on Actions was too slow to SSR **`/crate/[id]`** reliably). Locally **`webServer`** uses **`next dev -p 6767`** with **`stdout`/`stderr`: **`ignore`** unless **`E2E_COVERAGE=1`** (then inspector logs are piped); **`reuseExistingServer`** reuses an existing dev server on **6767** when coverage is off. **`pnpm test:e2e`** runs [`scripts/run-playwright-test.sh`](../../scripts/run-playwright-test.sh) preflight first: if **6767** is taken, it **`curl`**s the demo public crate and requires **`E2E Public Demo Crate`** in the HTML (**`NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1`** at build/dev time). Listen detection uses **`lsof`**, then **`ss`**, then **`curl`**, so Cloud Agent images without **`lsof`** still fail closed. The demo-crate title check matches the HTML body directly so **`pipefail`** cannot treat a successful **`grep -q`** as a miss. Plain **`pnpm dev`** on **6767** without that flag makes demo share URLs **not found** and will fail preflight (or Playwright reuses the wrong server if preflight is skipped). Prefer **`pnpm test:e2e:ci`** when validating the full suite. In **CI**, **`workers: 4`** when coverage is off (**`workers: 2`** for **`E2E_COVERAGE=1`** full-matrix runs so the instrumented Next server stays under runner memory; override with **`E2E_CI_WORKERS`**), **`retries: 1`**. Cloud Agent VMs also use **4** workers, capped at CPU count (override with **`E2E_WORKERS`**), because watchdog waits leave cores idle under Playwright’s local default of ~50% of CPUs. Cloud detection accepts **`CURSOR_AGENT=1`** or **`CURSOR_AGENT_SOCKET`**, since tmux sessions on the VM often keep the socket and drop **`CURSOR_AGENT`**. Local non-cloud runs keep Playwright’s default worker count. The webServer injects placeholder **`DISCOGS_CONSUMER_*`** values from [`discogsOAuthTestEnv.ts`](../../src/tests/discogsOAuthTestEnv.ts) when unset (same as Jest [`.jest/setEnvVars.ts`](../../.jest/setEnvVars.ts)) so **`/api/auth/check`** can load without **`Discogs OAuth credentials not configured`** errors on public pages. Public-route e2e does **not** require real Discogs app credentials or **`DATABASE_URL`** — footer community stats skip when unset ([`getPublicCommunityStats`](../../src/lib/public-stats.server.ts)). The testing API is available in development by default; production **`next start`** e2e requires **`experimental.exposeTestingApiInProductionBuild`** (preview/CI only — never enable on live production).

Jest [`requiredPrimitiveSpecs.spec.ts`](../../src/tests/utils/requiredPrimitiveSpecs.spec.ts) fails if contract specs for shared primitives (filter controls, overlay stack, theme init, MSW infra, stacking-content smoke) are removed. [`stackingContentSmoke.contract.spec.ts`](../../src/tests/utils/stackingContentSmoke.contract.spec.ts) locks the portal/stacking smoke titles listed in [`stackingContentSmoke.registry.ts`](../../src/tests/utils/stackingContentSmoke.registry.ts). [`mswInfraContract.spec.ts`](../../src/tests/utils/mswInfraContract.spec.ts) locks MSW 3 Jest/Playwright wiring (**`jest-fixed-jsdom`**, **`onUnhandledFrame`**, relative **`fetch`** patch).

## Private session API responses

Cookie-authenticated **`/api/auth/*`** and authenticated **`/api/crates/*`** routes (not **`/api/crates/public`**) must not be cached at the CDN or edge.

| Mechanism | Location | Role |
|-----------|----------|------|
| Route handlers | [`src/lib/private-route-response.ts`](../../src/lib/private-route-response.ts) (uses shared headers in [`private-route-cache.ts`](../../src/lib/private-route-cache.ts)) | Return JSON via **`privateRouteJson`**, redirects via **`privateRouteRedirect`** (`Cache-Control: private, no-store`, **`Vary: Cookie`**) |
| Error bodies | [`createErrorResponse`](../../src/lib/api-helpers.ts) in [`src/lib/api-helpers.ts`](../../src/lib/api-helpers.ts) | Sanitized errors wrapped in **`privateRouteJson`** |
| Dynamic rendering | Cookie / `searchParams` access in handlers | With **`cacheComponents`**, routes that read **`request.cookies`** or **`nextUrl.searchParams`** bail out of prerender automatically — do **not** add **`export const dynamic = "force-dynamic"`** (incompatible with Cache Components). Route **`catch`** blocks must call **`rethrowNextInternalError`** at the top (or use **`createErrorResponse`**, which rethrows first) so Next.js prerender bailouts are not logged as application errors |
| Edge pass-through | [`src/proxy.ts`](../../src/proxy.ts) | Next.js 16 network proxy; imports header helpers from [`private-route-cache.ts`](../../src/lib/private-route-cache.ts) only (not **`private-route-response.ts`**, which pulls **`next/server`**) and applies private cache headers on auth and authenticated crate API routes when a handler omits them |

Do **not** use bare **`NextResponse.json`** on private session routes—use **`privateRouteJson`** (or **`createErrorResponse`** in `catch` blocks). Public crate reads keep their own cache policy in [`/api/crates/public/[id]`](../../src/app/api/crates/public/[id]/route.ts).

Authenticated **collection** routes (`/api/collection`, `/api/collection/fields`, `/api/collection/value`) return success responses with **`Cache-Control: private, max-age=…`** plus **`Vary: Cookie`** (browser-private cache keyed by session). Auth failures still return **`privateRouteJson`** via **`requireAuthenticatedDiscogsUser`**. Client helpers for these routes send **`credentials: "include"`**.

## Production deploy notifications

[`DeploymentUpdateToast`](../../src/components/DeploymentUpdateToast/DeploymentUpdateToast.component.tsx) mounts in global **`Providers`**, uses **[`useBuildVersionQuery`](../../src/hooks/queries/useBuildVersionQuery.ts)** with **`refetchInterval`** (one minute when enabled) and **`refetchOnWindowFocus`**, and shows a toast via [`src/utils/toast.ts`](../../src/utils/toast.ts) when the live version differs from **`NEXT_PUBLIC_APP_BUILD_VERSION`**. Polling disables after the toast fires once. Refresh reloads the current URL with **`fmd_dr`** and must keep the Discogs session: **`GET /api/auth/check`** does not clear cookies when **`discogs_session`** is missing, and **`checkAuthStatus`** retries once while **`discogs_username`** remains — including collection/crate **401** rechecks through [`syncAuthQueryCache`](../../src/utils/syncAuthQueryCache.ts). Production only unless **`NEXT_PUBLIC_E2E_DEPLOYMENT_UPDATE_POLLING=1`** (Playwright **`webServer`** env). Version strings come from **`VERCEL_GIT_COMMIT_SHA`** (preferred) or **`VERCEL_DEPLOYMENT_ID`**, exposed in [`next.config.ts`](../../next.config.ts). Authenticated Playwright MSW defaults **`GET /api/build-version`** to **[`E2E_SERVER_LATEST_BUILD_VERSION`](../../src/tests/msw/e2eBuildVersion.constants.ts)** while the client bundle mounts **`E2E_CLIENT_MOUNTED_BUILD_VERSION`** — [`gotoReleasesWorkspace`](../../e2e/helpers/releasesWorkspace.ts) dismisses post-deploy overlays via **[`dismissPostDeployOverlays`](../../e2e/helpers/deploymentUpdateToast.ts)** (scoped **`.fmd-action-toast`** dismiss for **Resume previous session?** then **Update available** — never a bare **Not now** click that could clear the wrong toast); [**`clickAppNavLink`](../../e2e/helpers/appNavigation.ts)** and **[`clickE2eNextTrack`](../../e2e/helpers/playbackQueueAdvance.ts)** call the same helper before nav / dock **Next** clicks so persistent action toasts do not intercept Playwright pointer events. [**`authenticated-deployment-update.spec.ts`**](../../e2e/authenticated-deployment-update.spec.ts) opts out to assert on the deployment toast.

## Jest

[`jest.config.ts`](../../jest.config.ts) uses **`next/jest`** with **`jest-fixed-jsdom`** (Node **`fetch`** / **`Response`** streams for MSW 3; not plain **`jest-environment-jsdom`**) and:

- **`test-utils`** alias → [`src/tests/utils/test-utils.tsx`](../../src/tests/utils/test-utils.tsx)
- **`src/`** path alias
- SVG and CSS mocks under **`.jest/`**
- Custom **`transformIgnorePatterns`** for pnpm layout + **`@faker-js/faker`**, **`jotai`**, TanStack packages, **`d3-shape`**, **`msw`** / **`@msw`** / **`@mswjs`**, and email/HTML selector ESM deps (**`domutils`**, **`htmlparser2`**, **`html-to-text`**, **`css-select`**, **`domhandler`**, **`domelementtype`** — paired with **`domutils@4`** overrides; see [`jest.config.ts`](../../jest.config.ts))
- **`moduleNameMapper`**: stubs for **`@tanstack/charts`** (ESM-only exports) and **`d3-shape`** pie helpers used by [`tanstackCharts.ts`](../../src/utils/tanstackCharts.ts) — see [`.jest/__mocks__/tanstackChartsCore.js`](../../.jest/__mocks__/tanstackChartsCore.js) and chart specs under **`src/utils/tanstackCharts.spec.ts`** / **`TanstackChart.spec.tsx`**. **`tanstackCharts.spec.ts`** is the util anchor for chart definition factories: growth tooltip totals (including **`yValue`** fallback), dual-series count vs percent copy, pie legend percents, and horizontal bar margin for long category labels. JSON-LD uses [`serializeJsonLd.ts`](../../src/utils/structuredData/serializeJsonLd.ts) (`JSON.stringify` + **`<` → `\\u003c`** — no **jsdom**).
- **MSW setup**: [`.jest/mswPolyfills.ts`](../../.jest/mswPolyfills.ts) in **`setupFiles`** (Web Streams, **`Response.error`**, and a **`fetch`** wrapper so relative **`/api/*`** URLs resolve under **`jest-fixed-jsdom`**’s Node **`fetch`**); [`.jest/setupMswForApiSpecs.ts`](../../.jest/setupMswForApiSpecs.ts) in **`setupFilesAfterEnv`** registers MSW for **`src/api/endpoints/*.spec.ts`** only (route handler specs mock server deps, not **`fetch`**); regenerated **[`public/mockServiceWorker.js`](../../public/mockServiceWorker.js)** stays in repo for **`msw init`** / **`package.json`** **`msw.workerDirectory`** and is excluded from Biome ([`biome.json`](../../biome.json))
- **`verbose: false`** by default (pass **`--verbose`** when debugging a single suite)
- **`workerIdleMemoryLimit: "512MB"`** so parallel workers recycle before idle heap grows without bound
- **`NODE_OPTIONS='--max-old-space-size=4096'`** on **`pnpm test`**, **`pnpm test:ci`**, and coverage. **`pnpm test:ci`** / **`test:ci:shard`** use parallel workers (**`--maxWorkers=50%`**). **`pnpm test`** / **`test:file`** / **`test:coverage`** keep **`--runInBand --detectOpenHandles`** for local leak debugging (slower full-suite run).
- **Global setup memory**: [`.jest/setupTests.ts`](../../.jest/setupTests.ts) mocks **`HTMLElement.prototype.getBoundingClientRect`** once in **`beforeAll`** (not **`beforeEach`**). Per-test **`spyOn`** on prototypes stacked ~1.3k wrappers and OOM’d parallel runs; do not move shared prototype mocks back into **`beforeEach`** without **`restoreAllMocks`** / a non-stacking pattern (see **`setupMockMatchMedia`**).
- **Local sharding (optional)**: **`pnpm test:ci:shard`** with **`JEST_SHARD=1/3`** … **`3/3`** splits ~274 suites across processes when debugging memory or comparing to CI. CI runs the full **`pnpm test:ci`** in the **Unit gates** job. Do not pass **`--shard`** via **`pnpm test:ci -- …`** — pnpm inserts **`--`**, which Jest treats as end-of-options.

Faker, Jotai, TanStack Table, TanStack Charts, and MSW transpilation depends on **`transpilePackages`** in `next.config.ts` **and** excluding those packages from the custom ignore pattern.

## Analytics

Google Tag Manager (`GOOGLE_TAG_MANAGER_ID` in [`analytics.ts`](../../src/constants/analytics.ts), currently `GTM-NCP5CSG`) loads only after the visitor opts in to analytics cookies. Consent is hybrid:

| Storage | Role |
|---------|------|
| **`localStorage`** (`filtermydiscogs_analytics_consent`: `granted` \| `denied`; absent = pending) | Source of truth for whether GTM may load on this browser (logged-out visitors included) |
| **`User.preferences.analyticsConsent`** | Syncs choice across devices when signed in; seeded from local on first login |

- **`AnalyticsConsentProvider`** ([`analyticsConsent.context.tsx`](../../src/context/analyticsConsent.context.tsx)) + **`CookieConsentBanner`** show a bottom bar while consent is pending. The banner uses theme tokens (**`--card`**, **`--foreground`**, **`--border`**, **`--primary`**, **`--muted-foreground`**) and matches the fixed-bottom chrome of **`ReleaseMiniPlayer`** (blurred **`--card`** surface, **`border-top`**). Its upward outer shadow is light-mode only (**`light-dark(..., transparent)`**, same rule as **`theme-surface-elevated`** — never shadow with **`--foreground`** on dark palettes); dark themes rely on **`border-top`** only.
- **`GoogleTagManagerLoader`** ([`GoogleTagManagerLoader.component.tsx`](../../src/components/GoogleTagManagerLoader/GoogleTagManagerLoader.component.tsx)) imperatively injects the GTM script inside **`Providers`** once when consent is **`granted`** (never unmounts via React—avoids `removeChild` errors from conditional **`next/script`** cleanup). Root [`layout.tsx`](../../src/app/layout.tsx) does **not** load GTM unconditionally.
- **`trackEvent`** ([`analytics.ts`](../../src/analytics/analytics.ts)) no-ops unless local consent is **`granted`** ([`analyticsConsentStorage.ts`](../../src/utils/analyticsConsentStorage.ts)). When consent is granted, events also queue to **`POST /api/usage/events`** ([`PRODUCT_ANALYTICS_INGEST_PATH`](../../src/types/productAnalytics.types.ts) — neutral path name to reduce ad-block false positives) via [`productAnalyticsClient.ts`](../../src/analytics/productAnalyticsClient.ts) (batched **`fetch`** with **`keepalive`**, up to **3** retries on failure then the batch is dropped) and land in **`product_analytics_events`** (page path, event metadata, optional signed-in **`user_id`**) for admin product-usage reporting—same consent gate as GTM.
- **Semantic product events** — all product telemetry goes through named helpers in [`productAnalyticsEvents.ts`](../../src/analytics/productAnalyticsEvents.ts); do not call **`trackEvent`** from UI or hooks except inside that module and [`analytics.spec.ts`](../../src/analytics/analytics.spec.ts). Wire from context/hook success paths (not button **`onClick`** wrappers) so analytics stays tied to completed actions. **Keep** (completed actions with product signal): **crate** (`crateReleaseAdded`, `crateCreated`, `crateLayoutUpdated`, `crateSync` manual via **`trackCrateSyncManual`**, …), **playback** (`playbackStarted`, `playbackQueued`, `playbackVideoOpened`), **auth** (`loginStarted`, `loginCompleted`), **consent** (`analyticsConsentGranted`), **account** (`userDataCleared`), **collection** (`viewModeChanged`, `releaseNoteSaved`, `releaseRatingSaved`), **filters** (`filterViewSaved` via **`trackFilterViewSaved`**), **mosaic** (`trackMosaicDownload`, `trackMosaicError`), **navigation** (`trackPageView`). **Do not track** high-volume UI noise: per-filter tweaks, pill clicks, release/artist/label link clicks, nav menu clicks (use **`trackPageView`** on route change), filter drawer open, logout, auto crate sync, or search keystrokes. Saved-view adoption counts come from **`User.preferences.filterViews`** on **`/admin`**, not apply/rename/clear events.
- **`AnalyticsPageViewTracker`** ([`GoogleTagManagerLoader/AnalyticsPageViewTracker.component.tsx`](../../src/components/GoogleTagManagerLoader/AnalyticsPageViewTracker.component.tsx)) records **`pageView`** on App Router navigations when **`useAnalyticsConsent`** reports analytics enabled and consent is ready; it re-tracks the current page when consent is newly granted (banner accept or server prefs sync) without requiring a navigation.
- **Product analytics retention**: raw events live **90 days** in **`product_analytics_events`**; a daily cron incrementally rolls completed UTC days into **`product_analytics_daily_rollups`** (from the last stored rollup through yesterday, re-rolling yesterday each run), then deletes expired raw rows ([`product-analytics-maintenance.server.ts`](../../src/lib/product-analytics-maintenance.server.ts), [`vercel.json`](../../vercel.json)). **`/admin`** feature-usage panels read **7d/30d** totals from rollups plus raw events since yesterday (UTC) so pre-cron days stay accurate.
- Settings → **Data** toggle updates consent and persists when authenticated; revoking reloads the page so injected GTM scripts stop.
- **Clear all stored data** clears analytics consent (user is re-prompted). Normal logout does **not** reset consent.

Manual follow-up (out of repo): configure **Google Consent Mode v2** in the GTM container to default-deny until consent.

## Herdr and Zed (maintainer workflow)

**Herdr** runs **Cursor `agent`** in terminal panes. Herdr config (`~/.config/herdr-app/`) is **UI only** — not handbook or token rules. Agent instructions for this repo come from **`AGENTS.md`** and **`.cursor/`** in the clone when the pane’s folder is the **repo root**.

| Topic | What to do |
| ----- | ---------- |
| Token / handbook routing | Automatic via repo **`.cursor/hooks.json`** **sessionStart** ([maintainer-cursor-settings.md](../../.cursor/prompts/maintainer-cursor-settings.md)) |
| **Stop** hook nudges | Often **do not run** from Herdr — use [`.githooks/pre-push`](../../.githooks/README.md) (`git config core.hooksPath .githooks`) or **`mise run prep-push`** / **`fmd_prep`** ([`scripts/dev-shell-aliases.sh`](../../scripts/dev-shell-aliases.sh)) before push |
| **Zed** | Human editor only; [`.zed/settings.json`](../../.zed/settings.json) for TS/CSS LSP, [`.zed/tasks.json`](../../.zed/tasks.json) for project tasks — not the coding agent |

“User Rules” on a Cursor account are **optional** and **not** edited in Herdr; see maintainer prompt above.

## Cursor (agents)

| Surface | Location |
|---------|----------|
| Hooks | [`.cursor/hooks.json`](../../.cursor/hooks.json), [`.cursor/hooks/README.md`](../../.cursor/hooks/README.md) |
| Always-on rule | [`.cursor/rules/filtermydiscogs-handbook.mdc`](../../.cursor/rules/filtermydiscogs-handbook.mdc) |
| Glob rules | [`.cursor/rules/css-modules.mdc`](../../.cursor/rules/css-modules.mdc), [`api-routes.mdc`](../../.cursor/rules/api-routes.mdc), [`hook-specs.mdc`](../../.cursor/rules/hook-specs.mdc), [`msw-jest.mdc`](../../.cursor/rules/msw-jest.mdc) |
| Slash commands | [`.cursor/commands/`](../../.cursor/commands/) — **`/handbook-review`**, **`/pre-merge-review`**, **`/create-pr`** ([agent-workflow.md](agent-workflow.md)) |
| Maintainer cost (Herdr + `agent`) | [maintainer-cursor-settings.md](../../.cursor/prompts/maintainer-cursor-settings.md) — repo root cwd, **`composer-2.5`**, [Herdr and Zed](#herdr-and-zed-maintainer-workflow) |
| Scheduled automations | [`.cursor/automations/`](../../.cursor/automations/) — policy in git; index [agent-workflow.md → Cursor automations](agent-workflow.md#cursor-automations-scheduled-agents); [automation-session-start.md](../../.cursor/automations/automation-session-start.md) + **Run path** + [templates/](../../.cursor/automations/templates/); trigger JSON [automation-trigger-scope.md](../../.cursor/automations/automation-trigger-scope.md); models [automation-model-tier.md](../../.cursor/automations/automation-model-tier.md) (**Composer 2.5** only — dashboard default + each Automation; not `environment.json`); PR dedup [automation-pr-dedup.md](../../.cursor/automations/automation-pr-dedup.md); [secrets for pulse / cron](#cursor-automation-secrets) |
| Project skills | [`.cursor/skills/README.md`](../../.cursor/skills/README.md) — load **one** skill when **llms.md** routes there |
| Vercel Next.js global skills | [`.cursor/skills/nextjs-agent-skills/SKILL.md`](../../.cursor/skills/nextjs-agent-skills/SKILL.md) — install **`mise run agent-skills-install`** (global **`~/.agents/skills/`**, not committed) |
| Fallow MCP | [`.cursor/mcp.json`](../../.cursor/mcp.json) — wire-up under [Fallow vs Knip](#fallow-vs-knip) |
| Zed (human editor) | [`.zed/settings.json`](../../.zed/settings.json) — vtsls **`tsdk`**, CSS **`composes`** custom data |
| Codebase index exclusions | [`.cursorignore`](../../.cursorignore) — semantic search scope (see below) |
| Cloud VM image + install | [`.cursor/Dockerfile`](../../.cursor/Dockerfile), [`.cursor/environment.json`](../../.cursor/environment.json), [`scripts/cloud-agent-install.sh`](../../scripts/cloud-agent-install.sh) — [Cloud agent enablement](#cloud-agent-enablement) |

### Cloud agent enablement

**Goal:** interactive Cloud Agents and scheduled automations can run the same **pre-PR** and optional **§9** gates as maintainers, without a separate Herdr checkout.

| Layer | What to do |
| ----- | ---------- |
| **Image** | Rebuild the **filtermydiscogs** Cloud Agent environment after [`.cursor/Dockerfile`](../../.cursor/Dockerfile) changes (Node + pnpm from [`.tool-versions`](../../.tool-versions); Node 26 images no longer ship **corepack**, so the image installs **pnpm** with **npm**. Also **`jq`**, **`zsh`**, **`tmux`**, **`sudo`**, local **PostgreSQL**, gist-backed **`st`** on **`PATH`**, Chromium OS libs for Playwright). |
| **Install** | [`environment.json`](../../.cursor/environment.json) runs [`cloud-agent-install.sh`](../../scripts/cloud-agent-install.sh): **`pnpm install`**, **`pnpm contract:emit`**, Playwright Chromium only (no **`install-deps`** — libs are in the image; **`CLOUD_AGENT_SKIP_PLAYWRIGHT=1`** to skip browsers). The install command `cd`s into the clone first so it works from `/agent`. |
| **Start** | [`cloud-agent-start.sh`](../../scripts/cloud-agent-start.sh) starts local PostgreSQL, resolves the app DB URL as **`DIRECT_URL`**, then **`POSTGRES_URL`**, then **`DATABASE_URL`** (same order as [`readMainDatabaseUrlFromEnv`](../../src/lib/databaseUrlEnv.ts)), writes `.env.local` when missing, runs **`pnpm db:push`** only against the local Cloud Agent DB, logs and continues if that push fails, and launches `pnpm dev` on port **6767** in tmux with the Playwright E2E env (**`NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1`**, playlist override, placeholder Discogs OAuth) so **`pnpm test:e2e`** can reuse the warm server. |
| **Secrets** | [Cloud Agents → Secrets](https://cursor.com/dashboard/cloud-agents): mirror [README](../../README.md) / [environment variables](#environment-variables) (e.g. **`DATABASE_URL`**) plus [automation secrets](#cursor-automation-secrets). Re-select the environment on each automation after rotating secrets. |
| **MCP** | Sentry via **Cursor plugin** (not a second entry in [`.cursor/mcp.json`](../../.cursor/mcp.json)); Slack for triage automations; Vercel / Resend / Fallow per [`.cursor/mcp.json`](../../.cursor/mcp.json). |
| **Verify** | Pre-PR: **`pnpm verify:agent-pr-ready`** or **`mise run pr-ready`** ([`verify-agent-pr-ready.sh`](../../scripts/verify-agent-pr-ready.sh)). §9: **`pnpm verify:agent-pr-ready -- --e2e`** when Chromium installed; else **`subscribe_github_ci`** + documented deferral ([agent-workflow.md → Verification loops](agent-workflow.md#verification-loops-canonical)). |
| **Stack / PR** | **`st view --json`**; never feature **`git checkout -b`** off **`staging`** ([stacked PRs](#stacked-pull-requests-st)). Automations: **`open_git_pr`**, not **`gh pr create`**; then **`pnpm verify:pr-head`** ([`verify-pr-head-matches-branch.sh`](../../scripts/verify-pr-head-matches-branch.sh)). |

**Not in the cloud image:** **`mise`** (tasks fall back to **`pnpm`** — see **`verify-agent-pr-ready.sh`**). Optional global Next.js skills: **`mise run agent-skills-install`** on a maintainer machine only.

### Cursor automation secrets

Scheduled **Automations** have **no Secrets tab of their own**. They inherit env vars from the **Cloud Agent environment** you pick on the automation ([Cloud setup](https://cursor.com/docs/cloud-agent/setup) → Secrets; [security](https://cursor.com/docs/cloud-agent/security)).

**Where to add `CRON_SECRET`**

1. [Cloud Agents → Secrets](https://cursor.com/dashboard/cloud-agents) (or your **filtermydiscogs** environment → Secrets).
2. Add **`CRON_SECRET`** with the **same value** as Vercel production (mark as **Runtime Secret** so it stays out of transcripts). Prefer **environment-scoped** on the env your morning brief uses; **team** scope also works if that env is selected.
3. Open the **morning brief** automation → **Environment** → select that Cloud environment → **Save** (re-selecting clears stale “skip install” configs that block secret injection — see [Cursor forum](https://forum.cursor.com/t/automation-launched-cloud-agents-get-none-of-their-environments-secrets-env-vars-api-launches-into-the-same-environment-get-all-of-them-multi-repo-environments/163026)).
4. **New runs only** — secrets inject at agent start; trigger a manual run or wait for the next schedule.

Automations do **not** read Vercel project env automatically.

| Secret | Required for | Source |
| ------ | ------------ | ------ |
| **`CRON_SECRET`** | [Morning brief](../../.cursor/automations/morning-production-health-brief.md) **Product pulse** — [`scripts/fetch-morning-brief-pulse.sh`](../../scripts/fetch-morning-brief-pulse.sh) | Vercel **`filtermydiscogs`** → Environment Variables → **Production** `CRON_SECRET` |
| **`VERCEL_AUTOMATION_BYPASS_SECRET`** (optional) | Same fetch when Vercel **deployment protection** still blocks headless `curl` after the Playwright User-Agent bypass | Vercel → Deployment Protection → [Protection bypass for Automation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) |
| **`DEPENDABOT_GITHUB_TOKEN`** | [Weekly ops](../../.cursor/automations/weekly-ops-health.md) / [`scripts/ops-health-check.sh`](../../scripts/ops-health-check.sh) Dependabot listing when the Cloud Agent GitHub integration token **403**s | Fine-grained PAT on this repo with **Dependabot alerts: Read** (classic PAT: **`security_events`**). Mark as a Runtime Secret. Do **not** set it as global **`GH_TOKEN`**. |

After rotating on Vercel, **redeploy production** and update the Cloud Agents secret. Preflight on a new agent run: `bash scripts/fetch-morning-brief-pulse.sh --check` then run without `--check`. After saving **`DEPENDABOT_GITHUB_TOKEN`**, a new run’s `bash scripts/ops-health-check.sh --json` should return `dependabot_error: null` when the PAT can read alerts.

Production **Bot Protection** challenges default `curl` with the Vercel Security Checkpoint. The project firewall already bypasses User-Agents that contain **`Playwright`**. [`scripts/fetch-morning-brief-pulse.sh`](../../scripts/fetch-morning-brief-pulse.sh) sends `Playwright/filtermydiscogs-morning-brief` so morning-brief automations can read `/api/cron/morning-brief-pulse` with **`CRON_SECRET`** and without a bypass secret.

### Codebase indexing

Cursor builds a **semantic search** index when you open the repo ([overview](https://cursor.com/blog/secure-codebase-indexing): Merkle-tree sync, chunk embeddings, optional **team index reuse** when clones are similar). That is **Cursor product infrastructure** — nothing in **`src/`** runs it — but maintainers can keep indexing fast and relevant:

1. **Same Cursor team** — Teammates on similar clones can reuse an existing index; first person to open the project after a large clone should let indexing finish (semantic search is limited until most files are embedded).
2. **Open the repo root** — One workspace root per checkout; avoid parenting multiple clones in a single window unless you intend to index all of them.
3. **Committed [`.cursorignore`](../../.cursorignore)** — Excludes deps, build output, **`pnpm-lock.yaml`**, coverage/playwright artifacts, **`public/images/`**, generated **`src/prisma/contract.json`**, and local Cursor/Fallow dumps from the index. Edit the schema in **`prisma/schema.prisma`**, not the generated contract, for search and agents. Scheduled automation clones still benefit from smaller index rebuilds on maintainer machines.
4. **Agent context** — Handbook routing ([`llms.md`](llms.md), [agent-workflow.md](agent-workflow.md)) limits how much of **`.cursor/skills/`** agents load per turn; **`.cursorignore`** does not remove committed skills from the index — trim patterns there only when a path is never needed in semantic search.

**`sessionStart`** ([`session-handbook-routing.sh`](../../.cursor/hooks/session-handbook-routing.sh)) injects handbook routing + **token budget** (Grep-before-Read, no whole **conventions.md**/**patterns.md**, **test:changed** while iterating, **lint:all** + **test:e2e** before commit/PR-ready/**`st ss`**). Full task map stays in **`llms.md`** — not injected whole. Per-prompt and per-edit handbook/skills nudges are **off** in [`.cursor/hooks.json`](../../.cursor/hooks.json); **`AGENTS.md`** and the always-on [`.cursor/rules/filtermydiscogs-handbook.mdc`](../../.cursor/rules/filtermydiscogs-handbook.mdc) rule still apply. **`preToolUse`** / **`postToolUse`** enforce conventions (CSS, scaffold/factory placement, no comments/barrels). **`beforeShellExecution`** requires [`scripts/git-commit.sh`](../../scripts/git-commit.sh) for commits and blocks destructive git ([`block-destructive-git.sh`](../../.cursor/hooks/block-destructive-git.sh)). **Stop** hooks may follow up once on handbook/README drift ([`handbook-drift-check.sh`](../../.cursor/hooks/handbook-drift-check.sh) — **`src/`**, **`.jest/`**, **`jest.config.ts`**, **`e2e/`**, **`playwright.config.ts`**, **`next.config.ts`**; suggests **`docs/handbook/*.md`** chapters from changed paths; agents must update docs or cite verified section headings), targeted Jest checks, **`prisma/schema.prisma`** → **`pnpm db:generate`** ([`prisma-generate-nudge.sh`](../../.cursor/hooks/prisma-generate-nudge.sh)), or **`pnpm lint:all`** ([`lint-all-check.sh`](../../.cursor/hooks/lint-all-check.sh)) when meaningful source changed. CI runs [`scripts/handbook-sync-check.sh`](../../scripts/handbook-sync-check.sh) and [`scripts/spec-pair-check.sh`](../../scripts/spec-pair-check.sh) via **`pnpm handbook:check`**. The **stop** hook also nudges when playback production files changed locally without any spec file in the working tree. Hooks resolve **`pnpm`** through **mise** ([`run_pnpm`](../../.cursor/hooks/_lib.sh)). Requires `jq`, **mise** (or **`pnpm`** on `PATH`), and executable hook scripts.

## Releases

Production promotion is **tag-driven**, not a merge into **`main`**:

1. Merge and validate work on **`staging`** (CI green on the PR).
2. If the release includes **Prisma contract or migration** changes, read [database.md → Production / preview database (releases)](database.md#production--preview-database-releases) **before** tagging. **`pnpm release`** / **`scripts/release-local.sh`** runs read-only **`pnpm db:release-preflight:production`** and **blocks the tag** when **`db migrate --dry-run`** fails (deploy runs **`migrate-deploy.sh`** then **`db-verify-build.sh`** for verify). **Do not run `prisma db update` or local `db migrate` against production** — Vercel **`pnpm build`** applies **`prisma db migrate --to production --permit-policy-change`** and **`db verify`** in the same deployment as the app.
3. Push a calendar **`v*`** tag on the commit you want in production — locally **`pnpm release`** from **`staging`** ([`release-local.sh`](../../scripts/release-local.sh); **`make release`** is a thin alias), or **Actions → `release-tag` → Run workflow** / **`gh workflow run release-tag.yml`** ([`release-tag.yml`](../../.github/workflows/release-tag.yml)) — see [Release tag naming](#release-tag-naming-calendar-us-eastern).
4. [`.github/workflows/release.yml`](../../.github/workflows/release.yml) (**`create-release`**) on tag push: updates **`main`** to that ref, generates changelog, creates the GitHub Release.

Vercel Production then builds **`main`** with **`pnpm contract:emit`**, **`migrate-deploy.sh`**, **`db-verify-build.sh`**, and **`next build`** — no manual production DDL between preflight and that build.

See [Branching and GitHub rulesets](#branching-and-github-rulesets) for protecting **`main`**.

### Release tag naming (calendar, US Eastern)

New production tags use the **calendar date in `America/New_York` (ET)**, not semver:

| Order that ET day | Tag example |
| ----------------- | ----------- |
| First release | **`v2026.12.15`** |
| Second same day | **`v2026.12.15.1`** |
| Third same day | **`v2026.12.15.2`** |

Legacy tags (**`v8.*`**, **`v9.0.0`**, …) stay on **`main`** history; **new** tags must match **`vYYYY.MM.DD`** or **`vYYYY.MM.DD.N`** (**`N ≥ 1`**). Validation and “next tag” logic live in [`releaseTag.mjs`](../../scripts/releaseTag.mjs) (**`pnpm release:tag:suggest`** / [`suggest-release-tag.sh`](../../scripts/suggest-release-tag.sh)).

**Automated next tag**

- Local: **`pnpm release`** suggests the next ET-day tag, prints it, validates, then pushes ([`release-local.sh`](../../scripts/release-local.sh)).
- Explicit tag: **`RELEASE_TAG=v2026.12.15.1 pnpm release`** or **`pnpm release v2026.12.15.1`** (must pass [`validate-release-tag.sh`](../../scripts/validate-release-tag.sh)).
- **`make release`** / **`make release tag=…`** delegates to **`pnpm release`** ([`Makefile`](../../Makefile)).
- Actions / phone: **`release-tag`** with **empty `tag` input** resolves the same way; or pass a specific calendar tag.
- Preview: **`pnpm release:tag:suggest`**.

**Examples**

```bash
pnpm release                         # next tag for today (ET)
pnpm release v2026.12.15.1
RELEASE_TAG=v2026.12.15.1 pnpm release
pnpm release:tag:suggest
gh workflow run release-tag.yml -f ref=staging          # auto tag
gh workflow run release-tag.yml -f tag=v2026.12.15.1 -f ref=<sha>
```

### Mobile hotfix vs canonical release

Two intentional paths when you are away from your desk:

| Phase | What to do | Git / Vercel truth |
| ----- | ---------- | ------------------ |
| **Urgent — prod must move now** | Merge fix to **`staging`**, confirm preview, **Promote to Production** in Vercel for that deployment | Users see the preview SHA; **`main`** and **`v*`** tags are **behind** until you reconcile |
| **Reconcile (canonical)** | Tag the **same commit** you shipped (or **`staging`** tip if unchanged): **`make release`**, **`release-tag`**, or **`gh workflow run`** | **`main`**, GitHub Release, and Vercel Production align again |

**Checklist before Vercel promote (hotfix):** CI green on **`staging`** for that commit; no pending **Prisma/migration** work unless you already ran the [production database checklist](database.md#production--preview-database-releases).

**Checklist when reconciling:** Note the promoted deployment’s **commit SHA**; run **`release-tag`** with **`ref=<sha>`** and a new **`tag=v…`** (or checkout **`staging`**, pull, **`make release`**) so **`create-release`** fast-forwards **`main`** to that ref. If you only promoted and never tag, the next production build from **`main`** can overwrite the hotfix.

**Repo secrets for `release-tag`:** **`RELEASE_PUSH_TOKEN`** (required — same PAT as **`create-release`** Reset Main); **`VERCEL_TOKEN`** (required unless **`skip_vercel_verify`** — team **Member+** on **`worldwadeweb`** per [`verify-vercel-for-release.sh`](../../scripts/verify-vercel-for-release.sh)).
