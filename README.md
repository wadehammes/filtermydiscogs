<p align="center">
  <a href="https://www.filtermydisco.gs">
    <img src="./src/app/icon.png" width="128" height="128" alt="FilterMyDisco.gs app icon" />
  </a>
</p>

<h1 align="center">FilterMyDisco.gs</h1>

<p align="center">
  <a href="https://github.com/wadehammes/filtermydiscogs/actions/workflows/ci.yml"><img src="https://github.com/wadehammes/filtermydiscogs/actions/workflows/ci.yml/badge.svg?branch=staging" alt="CI" /></a>
  <a href="https://github.com/wadehammes/filtermydiscogs/actions/workflows/e2e-full.yml"><img src="https://github.com/wadehammes/filtermydiscogs/actions/workflows/e2e-full.yml/badge.svg?branch=staging" alt="E2E full" /></a>
  <a href="https://codecov.io/gh/wadehammes/filtermydiscogs"><img src="https://codecov.io/gh/wadehammes/filtermydiscogs/branch/staging/graph/badge.svg" alt="Jest coverage" /></a>
</p>

<p align="center">
  <a href="https://www.filtermydisco.gs"><strong>Live app</strong></a>
  ·
  <a href="https://youtu.be/8g-4ydF1A7U"><strong>Demo</strong></a>
  ·
  <a href="https://github.com/wadehammes/filtermydiscogs"><strong>GitHub</strong></a>
</p>

Search, filter, and play your Discogs collection—crates, playlists, dashboard stats, and public share links. Sign in with Discogs OAuth; collection data caches locally for faster return visits.

## Features

- **Collection** — Genre/style/format/year filters, saved views, search (title, artist, label, notes), card/list/table/random views, IndexedDB cache
- **Collection Ask** — Natural-language filters on Collection (**⌘⇧K** by default): apply filters, save a view, or start a crate ([handbook](docs/handbook/feature-guides/collection-command-palette.md))
- **Release modal** — Tracklist, similar releases, rating, Discogs collection notes; in-app queue and YouTube playback (Discogs embed, per-track overrides, optional similar-release tail in Settings)
- **Playlists** — Cross-release lists in the side panel; reorder, play, public **`/playlist/[id]`** (listeners can play logged out); **Report** wrong embeds on public playlist/release pages
- **Crates** — Stage from Collection; hub at **`/crates`**, owner workspace, sections, packing checklist, public **`/crate/[id]`**
- **Public listen** — **`/release/{discogsReleaseId}`** without signing in
- **Dashboard & mosaic** — Collection insights; cover grids from collection, crates, or playlists (export JPEG/PNG)
- **Settings** — Theme, layout, sync, filter persistence, playback options, verified email, optional donation (Stripe), analytics consent, delete account
- **Resilience** — Discogs outage toast + [status link](https://status.discogs.com); production “new build” refresh toast; Speed Insights / consent-gated GTM vitals

## Setup

**Prerequisites:** Node 26+, pnpm ([mise](https://mise.jdx.dev/) + [`.tool-versions`](./.tool-versions)), Discogs API app, Postgres (Prisma Postgres on Vercel for deployed envs).

```bash
mise trust        # once per clone, if prompted
mise bootstrap    # tools, pnpm install, contract:emit
pnpm dev          # http://localhost:6767
```

| Maintainer / CI     | Command               |
| ------------------- | --------------------- |
| PR parity           | `mise run ci`         |
| Full E2E matrix     | `mise run ci-full`    |
| Before opening a PR | `mise run pr-prep`    |
| Security snapshot   | `mise run ops-health` |

**Discogs OAuth:** [Developers](https://www.discogs.com/settings/developers) → callback `http://localhost:6767/api/auth/callback` → copy consumer key/secret.

**Env:** Copy into `.env.local` (mise loads it). Full list: [`docs/handbook/platform.md`](./docs/handbook/platform.md#environment-variables).

```bash
DISCOGS_CONSUMER_KEY=
DISCOGS_CONSUMER_SECRET=
DISCOGS_CALLBACK_URL=http://localhost:6767/api/auth/callback
NEXT_PUBLIC_SITE_URL=http://localhost:6767
DATABASE_URL=                    # direct Postgres URL (local dev)
# DATABASE_URL_POOLED=           # optional pooled URL (prod parity)
ADMIN_USER_ID=                   # optional — /admin
CRON_SECRET=
# STRIPE_API_KEY=                # optional donations
# RESEND_API_KEY=                # optional email verify / welcome
# NEXT_PUBLIC_SENTRY_DSN=        # optional — see platform.md
# AI_GATEWAY_API_KEY=            # optional — Collection Ask
```

**Database:** `pnpm contract:emit` → `pnpm db:push` (local) or `pnpm db:migrate:deploy` (migrations). Pull Vercel env: `pnpm db:pull:dev` / `db:pull:staging`. Details: [database.md → Prisma 8](./docs/handbook/database.md#prisma-8-workflow).

**Editors:** Day-to-day **Zed** ([`.zed/settings.json`](./.zed/settings.json)). **Cursor** agents: [`.cursor/environment.json`](./.cursor/environment.json), secrets mirror `.env.local`, builds target **`staging`** — [platform.md → Cursor](./docs/handbook/platform.md#cursor-agents).

## Routes

| Path                                             | Purpose                                             |
| ------------------------------------------------ | --------------------------------------------------- |
| `/`                                              | Landing / Discogs login                             |
| `/collection`                                    | Browse, filter, sort; crates & playlists side panel |
| `/crates`, `/crates/[id]`                        | Crate hub and owner workspace                       |
| `/crate/[id]`, `/playlist/[id]`, `/release/[id]` | Public share (no login)                             |
| `/dashboard`                                     | Collection analytics                                |
| `/mosaic`                                        | Cover grid and export                               |
| `/settings`                                      | Account, theme, sync, privacy, donate               |
| `/about`, `/legal`                               | About, terms, privacy                               |
| `/admin`                                         | Stats (`ADMIN_USER_ID`)                             |

## Tech stack

- **App:** Next.js 16 (App Router), React 19, TypeScript 7, CSS Modules, Base UI
- **Client state:** Jotai (filters/view) + context (auth, collection meta, crates, playback) + TanStack Query (server data) — [decisions.md](./docs/handbook/decisions.md#client-state-and-data)
- **Data:** Prisma 8 contract + Postgres, Discogs OAuth API; optional Vercel AI Gateway for Collection Ask
- **Quality:** pnpm, Biome, Stylelint, Jest + MSW, Playwright, Knip; optional Fallow — [architecture.md](./docs/handbook/architecture.md)

## Development

```bash
pnpm dev:webpack     # if Turbopack lazy-chunk issues
pnpm lint:all        # Biome (changed vs staging), Stylelint, tsc, Knip
pnpm handbook:check  # handbook sync + spec-pair + endpoint MSW factory gate + audit
pnpm test            # Jest — CI: pnpm test:ci:coverage
pnpm test:coverage   # local coverage; pnpm coverage:gap — lines still below 90%
pnpm test:e2e        # full Playwright (local); smoke: pnpm test:e2e:smoke:ci
pnpm build && pnpm start
pnpm scaffold <Name>
```

**Stacked PRs:** trunk **`staging`**. Use the maintainer **[`st` wrapper](https://gist.github.com/wadehammes/1bcc3aad88f876e3ac68e642df2899b5)** around the [**`github/gh-stack`**](https://github.com/github/gh-stack) **`gh`** extension — not an npm/pnpm package. Install once: **`gh extension install github/gh-stack`**, then source **`~/.gh-stack.zsh`** (or run **`st upgrade`** to refresh from the gist); more in [platform.md → Stacked pull requests](./docs/handbook/platform.md#stacked-pull-requests-st). Substantive work: **`mise run pr-prep`**, then **`st ss --auto`**. Tests: [conventions.md](./docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents), [platform.md → Playwright](./docs/handbook/platform.md#playwright-instant-navigation-tests).

## Contributing

PRs target **`staging`**. CI runs unit gates (**`pnpm test:ci:coverage`** + Codecov upload; **90%** line coverage goal, regression floor in Jest), Playwright smoke, and quality gates; push to **`staging`** runs the full E2E matrix. Install the [Codecov GitHub app](https://github.com/apps/codecov) (OIDC upload). If you use **`CODECOV_TOKEN`**, it must be the short upload token from codecov.io — not a long PAT (see [platform.md → Codecov](./docs/handbook/platform.md#codecov-jest-coverage-badge)). Releases and **`main`**: [platform.md → Branching](./docs/handbook/platform.md#branching-and-github-rulesets).

## Docs

Handbook: [`docs/handbook/`](./docs/handbook/) — start at [README](./docs/handbook/README.md). Feature-area essays: [feature-guides](./docs/handbook/feature-guides/README.md).

**Agents:** [llms.txt](./llms.txt), [AGENTS.md](./AGENTS.md), [llms.md](./docs/handbook/llms.md).

---

Source available under the [Elastic License 2.0](./LICENSE) (not OSI open source): you may use, study, and contribute; you may not offer this software as a hosted or managed service to others. © Wade Hammes. The FilterMyDisco.gs name and branding are reserved, not registered trademarks.
