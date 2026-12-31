<p align="center">
  <a href="https://www.filtermydisco.gs">
    <img src="./src/app/icon.png" width="128" height="128" alt="FilterMyDisco.gs app icon" />
  </a>
</p>

<h1 align="center">FilterMyDisco.gs</h1>

<p align="center">
  <a href="https://github.com/wadehammes/filtermydiscogs/actions/workflows/ci.yml"><img src="https://github.com/wadehammes/filtermydiscogs/actions/workflows/ci.yml/badge.svg?branch=staging" alt="CI" /></a>
  <a href="https://github.com/wadehammes/filtermydiscogs/actions/workflows/e2e-full.yml?query=branch%3Astaging"><img src="https://img.shields.io/badge/E2E%20full-staging%20matrix-2ea043?style=flat-square&logo=githubactions&logoColor=white" alt="E2E full on staging (see Actions for live status)" /></a>
  <a href="https://codecov.io/gh/wadehammes/filtermydiscogs/branch/staging"><img src="https://codecov.io/gh/wadehammes/filtermydiscogs/branch/staging/graph/badge.svg" alt="Combined Jest and Playwright line coverage on staging" /></a>
</p>

<p align="center">
  <a href="https://www.filtermydisco.gs"><strong>Live app</strong></a>
  ·
  <a href="https://youtu.be/GIn5MjOrmbE"><strong>Demo</strong></a>
  ·
  <a href="https://github.com/wadehammes/filtermydiscogs"><strong>GitHub</strong></a>
</p>

Search, filter, and play your Discogs collection. Crates, playlists, dashboard stats, and public share links. Sign in with Discogs OAuth; pages cache collection data locally for faster return visits.

## Features

- Collection: genre, style, format, and year filters; saved views; search across title, artist, label, and notes; grid, list, table, and random views; IndexedDB cache
- Collection Ask: natural-language commands on `/collection` (default ⌘⇧K) to apply filters, save a view, or start a crate ([guide](docs/handbook/feature-guides/collection-command-palette.md))
- Release modal: tracklist, similar releases, rating, Discogs notes; in-app queue; Discogs and YouTube playback with per-track overrides
- Playlists: cross-release lists in the side panel; reorder and play; public `/playlist/[id]` for logged-out listeners; report wrong embeds on public pages
- Crates: stage releases from collection; owner hub at `/crates`; packing checklist; public `/crate/[id]`
- Public release page: `/release/[id]` without signing in
- Dashboard and mosaic: collection insights; cover grids with JPEG/PNG export
- Settings: theme, layout, sync, playback options, verified email, optional Stripe donation, analytics consent, delete account
- When Discogs or deploys misbehave: outage toast ([status](https://status.discogs.com)), “new build” refresh toast, consent-gated analytics

## Setup

You need Node 26+, pnpm ([mise](https://mise.jdx.dev/) + [`.tool-versions`](./.tool-versions)), a Discogs API application, and Postgres (Prisma Postgres on Vercel for deployed environments).

```bash
mise trust        # once per clone, if prompted
mise bootstrap    # tools, pnpm install, contract:emit
pnpm dev          # http://localhost:6767
```

| Task                     | Command               |
| ------------------------ | --------------------- |
| CI parity locally        | `mise run ci`         |
| Full E2E matrix          | `mise run ci-full`    |
| Before opening a PR      | `mise run pr-prep`    |
| Security / deps snapshot | `mise run ops-health` |

Register OAuth at [Discogs Developers](https://www.discogs.com/settings/developers) with callback `http://localhost:6767/api/auth/callback`, then copy the consumer key and secret.

Copy variables into `.env.local` (mise loads it). Full list: [`platform.md`](./docs/handbook/platform.md#environment-variables).

```bash
DISCOGS_CONSUMER_KEY=
DISCOGS_CONSUMER_SECRET=
DISCOGS_CALLBACK_URL=http://localhost:6767/api/auth/callback
NEXT_PUBLIC_SITE_URL=http://localhost:6767
DATABASE_URL=                    # direct Postgres URL (local dev)
# DATABASE_URL_POOLED=           # optional pooled URL (prod parity)
ADMIN_USER_ID=                   # optional, for /admin
CRON_SECRET=
# STRIPE_API_KEY=                # optional donations
# RESEND_API_KEY=                # optional email verify / welcome / contact form
# SLACK_CONTACT_FORM_WEBHOOK_URL= # optional Slack incoming webhook for /contact submissions
# NEXT_PUBLIC_SENTRY_DSN=        # optional, see platform.md
# NEXT_PUBLIC_AXE_DEV=0          # optional, silence axe in pnpm dev
# AI_GATEWAY_API_KEY=            # optional, Collection Ask
```

Database: `pnpm contract:emit`, then `pnpm db:push` or `pnpm db:migrate:deploy` on **preview/local** only. **Production DDL runs in Vercel `pnpm build`** (`prisma db migrate --to production` + verify) — not via laptop `db:push` after `db:pull:prod`. Pull preview with `pnpm db:pull:staging`; before a production tag run read-only **`pnpm db:release-preflight:production`**. Full runbook: [database.md → Production database release runbook](./docs/handbook/database.md#production-database-release-runbook). Agents: [`.cursor/skills/production-database-release/SKILL.md`](./.cursor/skills/production-database-release/SKILL.md) or Cursor slash **`/production-database-release`**.

Editors: day-to-day in Zed ([`.zed/settings.json`](.zed/settings.json) for LSP, [`.zed/tasks.json`](.zed/tasks.json) for project tasks). Cursor agents use [`.cursor/environment.json`](./.cursor/environment.json) (secrets mirror `.env.local`; builds target `staging`). Details: [platform.md → Cursor](./docs/handbook/platform.md#cursor-agents).

## Routes

| Path                                             | Purpose                                                    |
| ------------------------------------------------ | ---------------------------------------------------------- |
| `/`                                              | Landing / Discogs login                                    |
| `/collection`                                    | Browse, filter, sort; crates and playlists side panel      |
| `/crates`, `/crates/[id]`                        | Crate hub and owner workspace                              |
| `/crate/[id]`, `/playlist/[id]`, `/release/[id]` | Public share (no login)                                    |
| `/dashboard`                                     | Collection analytics                                       |
| `/mosaic`                                        | Cover grid and export                                      |
| `/settings`                                      | Account, theme, sync, privacy, donate                      |
| `/about`, `/contact`, `/faq`, `/legal`           | About, contact form (Discogs sign-in), FAQ, terms, privacy |
| `/admin`                                         | Stats when `ADMIN_USER_ID` is set                          |

## Tech stack

Next.js 16 (App Router), React 19, TypeScript 7, CSS Modules, Base UI. Client state mixes Jotai (filters and view), React context (auth, collection metadata, crates, playback), and TanStack Query for server data ([decisions](docs/handbook/decisions.md#client-state-and-data)). Postgres via Prisma 8 contract; Discogs OAuth API; optional Vercel AI Gateway for Collection Ask. Tooling: pnpm, Biome, Stylelint, Jest + MSW, Playwright, Knip; optional Fallow ([architecture](docs/handbook/architecture.md)).

## Development

```bash
pnpm dev:webpack     # if Turbopack lazy-chunk issues
pnpm lint:all        # Biome (changed vs staging), Stylelint, tsc, Knip
pnpm handbook:check  # handbook sync, spec-pair, endpoint MSW factory gate, audit
pnpm test            # Jest; CI uses pnpm test:ci:coverage
pnpm test:coverage   # local coverage; pnpm coverage:gap for sub-90% lines (readable table; --full-paths for copy/paste)
pnpm test:e2e        # full Playwright locally; smoke: pnpm test:e2e:smoke:ci
pnpm test:e2e:coverage  # Playwright + lcov for Codecov (after pnpm build:e2e:coverage in CI)
pnpm a11y:audit      # axe route report (A11Y_AUDIT_STRICT=1 to fail on violations)
pnpm build && pnpm start
pnpm scaffold <Name>
```

Trunk branch is `staging`. Stacked PRs use the [`st` wrapper](https://gist.github.com/wadehammes/1bcc3aad88f876e3ac68e642df2899b5) on [`github/gh-stack`](https://github.com/github/gh-stack) (`gh extension install github/gh-stack`, then source `~/.gh-stack.zsh` or `st upgrade`). Workflow: `mise run pr-prep`, then `st ss --auto`. See [stacked PRs](./docs/handbook/platform.md#stacked-pull-requests-st), [test conventions](./docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents), and [Playwright](./docs/handbook/platform.md#playwright-instant-navigation-tests).

## Contributing

Open PRs against `staging`. CI runs Jest and Playwright smoke with coverage (Codecov flags `unit` and `e2e`, combined for the staging badge), plus quality gates; pushes to `staging` also run the full E2E matrix and upload that coverage. Install the [Codecov GitHub app](https://github.com/apps/codecov) for OIDC uploads. If you set `CODECOV_TOKEN`, use the short upload token from codecov.io, not a long-lived PAT ([details](./docs/handbook/platform.md#codecov-jest-coverage-badge)). Release promotion and `main`: [branching](./docs/handbook/platform.md#branching-and-github-rulesets).

## Docs

Handbook: [`docs/handbook/`](./docs/handbook/) — humans start at [for-humans.md](./docs/handbook/for-humans.md); index in [README](./docs/handbook/README.md). Feature essays: [feature-guides](./docs/handbook/feature-guides/README.md). Agents: [llms.txt](./llms.txt), [AGENTS.md](./AGENTS.md), [llms.md](./docs/handbook/llms.md).

---

Source under the [Elastic License 2.0](./LICENSE) (not OSI open source): use, study, and contribute; do not offer this software as a hosted service to others. © Wade Hammes. FilterMyDisco.gs name and branding are reserved; not registered trademarks.
