<p align="center">
  <a href="https://www.filtermydisco.gs">
    <img src="./src/app/icon.png" width="128" height="128" alt="FilterMyDisco.gs app icon" />
  </a>
</p>

<h1 align="center">FilterMyDisco.gs</h1>

<p align="center">
  <strong>Discover and play your collection</strong>
</p>

<p align="center">
  Search and filter your Discogs collection, queue playback, build crates and playlists, and browse stats. Vinyl, CDs, tapes, and the rest.
</p>

<p align="center">
  <a href="https://www.filtermydisco.gs"><strong>Live app</strong></a>
  ·
  <a href="https://youtu.be/8g-4ydF1A7U"><strong>Watch demo</strong></a>
  ·
  <a href="https://github.com/wadehammes/filtermydiscogs"><strong>GitHub</strong></a>
</p>

## Features

- **Discogs OAuth**: Sign in with your Discogs account
- **Flexible filters**: Combine genre, style, format, and year filters, or leave categories out. Saved views pick up where you left off
- **Collection Ask**: On Collection, describe what you want (default **⌘⇧K**), then apply filters, save a view, or start a crate
- **Search & browse**: Search title, artist, label, or notes; full collection sync with IndexedDB cache for faster return visits
- **Sorting & views**: Primary sort (label, artist, title, date added, year, rating, …) plus optional **Then by** tie-breaker; card, list (table on desktop), or random view
- **Release details**: In-app modal with tracklist, similar releases, personal rating, and Discogs-synced collection notes
- **In-app playback**: Mini player and queue while you browse; **View on YouTube** from the track row menu when a Discogs embed or your saved link resolves; per-track **YouTube** overrides when Discogs has no embed; optional similar-release queue tail in Settings; listen counts on tracklists and play/listen stats on the dashboard
- **Playlists**: Cross-release track lists from the Collection side panel; reorder, play, share a public link (listeners can play without signing in); **Add all to…** from tracklists; on public playlist and public release listen pages, listeners can **Report** a wrong YouTube embed (same Sentry flow as unavailable-embed skips)
- **Public release listen**: Open **`/release/{discogsReleaseId}`** to hear a release without signing in (shareable link, like public crates and playlists)
- **Crates**: Stage picks from Collection in the side panel; gig lists and themed sets; reorder, sections, set notes, packing checklist, public share
- **Collection insights**: Dashboard milestones, style evolution, growth and artist/label charts, most-crated releases, on-this-day adds, weekly recap, and On repeat
- **Mosaic generator**: Cover grids from your collection, crates, or playlists; export JPEG or PNG
- **Settings**: Theme, square corners, default side panel, playback queue options, collection sync, filter persistence, analytics consent, optional account email (verification link by mail), marketing mail after verify, optional Stripe donation, delete account
- **Responsive UI**: Desktop sidebar and mobile drawers; fast route transitions on authenticated pages
- **Discogs outage notice**: Stay signed in with a link to [Discogs status](https://status.discogs.com); collection loads when Discogs is back
- **Deploy refresh**: Toast to reload when a newer production build is available
- **Core Web Vitals**: Vercel Speed Insights; optional GTM `webVital` events when analytics cookies are on

## Setup

### Prerequisites

- Node.js 26+ and pnpm (via [mise](https://mise.jdx.dev/) recommended — versions in [`.tool-versions`](./.tool-versions))
- A Discogs account
- Discogs API credentials
- A Postgres database (Vercel / Prisma Postgres for deployed envs)

With mise:

```bash
mise trust          # once per clone, if prompted
mise bootstrap      # tools + pnpm install + Prisma generate
mise run ci         # PR CI: tsc, lint, handbook:check, Jest, Knip, Playwright smoke (build:e2e)
mise run ci-full    # same unit gates + full Playwright (all specs × desktop/phone/tablet)
mise run pr-prep    # lighter pre-PR: lint:all + handbook:check + test:changed + fallow:audit
mise run prep-push    # fast push gates (Herdr/Zed); see docs/handbook/platform.md → Herdr and Zed
mise run prep-changed # path-aware Jest vs staging (used by prep-push / pr-ritual)
mise run ops-health # Dependabot + pnpm audit snapshot (pair with Sentry MCP — .cursor/skills/ops-health-check)
```

**Zed:** Open the repo as a folder so [`.zed/settings.json`](./.zed/settings.json) applies — **`vtsls`** uses the **`typescript-langservice`** devDependency (TS 6 **`tsserver`**; builds use **TypeScript 7** **`tsc`**). Reload after **`pnpm install`**. In **LSP → vtsls** logs, confirm **`Using tsserver from: …/typescript-langservice/lib/tsserver.js`**.

**Cursor Cloud Agents:** Committed config at [`.cursor/environment.json`](./.cursor/environment.json) (enter that path as “config as code” when creating the environment). Mirror **`.env.local`** vars in the Cloud environment secrets; Builds use **`staging`**. See [platform.md → Cursor (agents)](./docs/handbook/platform.md#cursor-agents).

### Discogs OAuth Setup

1. Go to [Discogs Settings > Developers](https://www.discogs.com/settings/developers)
2. Create a new application
3. Set the callback URL to `http://localhost:6767/api/auth/callback` for development
4. Copy your Consumer Key and Consumer Secret

### Environment Variables

Create a `.env.local` file in the root directory (mise loads it automatically in this repo):

```bash
# Discogs OAuth Credentials
DISCOGS_CONSUMER_KEY=your_consumer_key_here
DISCOGS_CONSUMER_SECRET=your_consumer_secret_here

# OAuth Callback URL (optional, defaults to http://localhost:6767/api/auth/callback)
DISCOGS_CALLBACK_URL=http://localhost:6767/api/auth/callback

# Site URL (optional, defaults to https://www.filtermydisco.gs)
NEXT_PUBLIC_SITE_URL=http://localhost:6767

# Database (Prisma Postgres) — per Vercel target (Preview/Development ≠ Production):
# POSTGRES_URL — integration direct (db.prisma.io); migrate / prisma CLI / next build
# DATABASE_URL — same credentials as POSTGRES_URL (direct); optional if POSTGRES_URL is set
# DATABASE_URL_POOLED — same credentials, pooled.db.prisma.io (runtime preferred; omit locally to use in-app rewrite from DATABASE_URL)
# POSTGRES_URL=your_postgres_url_here
DATABASE_URL=your_direct_database_url_here
# DATABASE_URL_POOLED=your_pooled_database_url_here
# DIRECT_URL=your_direct_database_url_here

# Admin User ID (optional, for /admin)
# Discogs user ID — available after login (discogs_user_id cookie)
ADMIN_USER_ID=your_discogs_user_id_here
CRON_SECRET=generate_a_long_random_secret_for_vercel_cron

# Stripe (optional, About page donations)
STRIPE_API_KEY=sk_test_your_stripe_secret_key_here

# Resend (optional: welcome on first signup + verification links when Settings email changes)
# RESEND_API_KEY=re_your_resend_api_key_here
# RESEND_FROM_EMAIL=FilterMyDisco.gs <no-reply@updates.filtermydisco.gs>
# RESEND_REPLY_TO=noise@filtermydiscogs
# EMAIL_ASSET_BASE_URL=https://www.filtermydisco.gs  # optional; absolute icon URLs in dev email preview
# Preview templates: pnpm email:dev | smoke send: pnpm email:send:test (delivered@resend.dev)

# Sentry (optional — Session Replay, bug reports, /monitoring tunnel; see docs/handbook/platform.md)
# NEXT_PUBLIC_SENTRY_DSN=https://examplePublicKey@o0.ingest.sentry.io/0
# SENTRY_ENABLE_DEV=1               # local next dev (mirrored to browser via next.config env)
# NEXT_PUBLIC_SENTRY_ENABLE_DEV=1   # optional override if you do not use SENTRY_ENABLE_DEV
# SENTRY_ENVIRONMENT=development    # recommended locally so Sentry is not tagged preview from Vercel env
# SENTRY_ORG=filtermydiscogs
# SENTRY_PROJECT=fmd-nextjs
# SENTRY_AUTH_TOKEN=your_build_auth_token

# Playlists (optional — force on/off locally without the Vercel adapter)
# PLAYLISTS_FEATURE_OVERRIDE=1

# Collection Ask (optional — natural-language filter interpret)
# AI_GATEWAY_API_KEY=your_vercel_ai_gateway_key
# COLLECTION_COMMAND_AI_MODEL=openai/gpt-4o-mini
# COLLECTION_COMMAND_SET_LIST_AI_MODEL=openai/gpt-4.1-mini
# COLLECTION_COMMAND_AI_MODEL_FALLBACKS=google/gemini-2.5-flash
# COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS=google/gemini-2.5-flash,anthropic/claude-sonnet-4.6
# Recommended production values: scripts/recommend-collection-command-gateway-env.sh
# COLLECTION_COMMAND_GATEWAY_DEBUG=1

```

Full variable list: [`docs/handbook/platform.md`](./docs/handbook/platform.md).

### Database Setup

1. Connect **Prisma Postgres** to the Vercel project (Marketplace), then `pnpm db:pull:dev` or `db:pull:staging`. On Vercel, keep the three-var contract aligned per target (**`POSTGRES_URL`** direct → migrate; **`DATABASE_URL_POOLED`** pooled → runtime; see [platform.md → Environment variables](./docs/handbook/platform.md)). If env drifted after an incident: `pnpm db:apply-vercel-database-env preview|development|production` (maintainers).
2. Install and apply schema:

```bash
pnpm install          # or: mise bootstrap (runs contract:emit via postinstall)
pnpm contract:emit    # regenerate src/prisma/contract.{json,d.ts} from contract.prisma
pnpm db:push          # apply contract to the DB (local prototype; prisma db update)
pnpm migration:plan   # plan graph migrations when the contract changes
pnpm db:migrate:deploy  # apply pending graph migrations (.env.local)
```

Helpers: `pnpm db:pull:dev` / `db:pull:staging` / `db:pull:prod` pull env from Vercel into `.env.local`. Use **`db:pull:staging`** or **`db:pull:dev`** for local work — **`db:pull:prod`** only when you intentionally need production. Local **`next dev`** can use a direct **`DATABASE_URL`** alone (the app rewrites `db.prisma.io` → pooled at runtime) or an explicit **`DATABASE_URL_POOLED`** for prod parity. After contract changes: **`pnpm db:sign`** / **`pnpm db:verify`**. Full CLI map: [database.md → Prisma 8 workflow](./docs/handbook/database.md#prisma-8-workflow).

### Installation

```bash
mise bootstrap   # recommended
# or: pnpm install && pnpm contract:emit

pnpm dev
```

The app will be available at `http://localhost:6767`.

## Usage

1. Click **Connect with Discogs** on the home page and authorize the app
2. Browse **Collection** — filter, search, sort, or try random view; use **Collection Ask** when you want to describe a subset; open release details; preview tracks; queue or playlist from track menus; open **View on YouTube** for linked tracks; **Add all to…** from the tracklist toolbar; set per-track YouTube links when needed
3. On **Collection**, use the side panel — **Crates** or **Playlists** — stage albums into crates or add tracks to playlists while you browse
4. Open **Crates** for the full crate hub and owner workspace (reorder, sections, packing, public share); manage, play, and share playlists from the playlists panel on Collection
5. Check **Dashboard** for collection insights; **Mosaic** to browse cover grids (click a tile for release details) or download an export
6. Adjust theme, playback queue, sync options, verified contact email, donations, privacy cookies, or delete account in **Settings**; sign out from the user menu

## Pages

| Path             | Purpose                                                                            |
| ---------------- | ---------------------------------------------------------------------------------- |
| `/`              | Public landing / login                                                             |
| `/collection`    | Browse, filter, sort collection; crates/playlists side panel                       |
| `/crates`        | Crate hub (your crates)                                                            |
| `/crates/[id]`   | Owner crate workspace                                                              |
| `/crate/[id]`    | Public shared crate (no login)                                                     |
| `/playlist/[id]` | Public shared playlist (no login)                                                  |
| `/release/[id]`  | Public release listen by Discogs release id (no login)                             |
| `/dashboard`     | Collection analytics                                                               |
| `/mosaic`        | Cover-art mosaic grid (click tiles for release details; export download)           |
| `/settings`      | Theme, sync, account email (verify), donate, privacy cookies, delete account       |
| `/about`         | About (why + companion overview), donations (Stripe), contact, GitHub, legal links |
| `/legal`         | Terms of Service and Privacy Policy                                                |
| `/admin`         | Admin stats (requires `ADMIN_USER_ID`)                                             |

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack) + React 19 + TypeScript 7
- **UI**: CSS Modules, Base UI (dialogs, menus, selects, toasts), TanStack Table / Charts / Virtual, youtube-video-element (landing demo)
- **State**: Jotai (filters, view) + React Context (auth, collection meta, crates, theme, playback)
- **Playlists env override**: **`PLAYLISTS_FEATURE_OVERRIDE=0`** for a local/CI kill switch ([platform.md → Playlists env override](./docs/handbook/platform.md#playlists-env-override))
- **Data**: TanStack Query, **Prisma 8 contract** ([`src/prisma/contract.prisma`](./src/prisma/contract.prisma)) + **`@prisma/orm-postgres`** runtime ([`src/lib/db.ts`](./src/lib/db.ts)), PostgreSQL, Discogs OAuth 1.0a API; optional **Vercel AI Gateway** + AI SDK for collection command interpret (`cmdk` palette UI)
- **Email (optional)**: React Email + Resend for a one-time welcome on first signup and address-verification mail when you change email in Settings (`pnpm email:dev`, `pnpm email:send:test`)
- **Forms**: React Hook Form + Zod 4
- **Tooling**: pnpm 12, mise (Node 26 — [`.tool-versions`](./.tool-versions)), Biome, Stylelint, Jest (`jest-fixed-jsdom`) + Testing Library, **MSW 3** (Jest API specs + Playwright E2E via `@msw/playwright`), Playwright, Knip; optional **Fallow** (`pnpm fallow:*`, [AGENTS.md](./AGENTS.md))
- **Analytics**: Vercel Web Analytics + Speed Insights (Vercel dashboard) + Google Tag Manager product events (consent-aware; CWV also to GTM when opted in)
- **Error monitoring**: Sentry 11 ([`@sentry/nextjs`](./package.json); optional via env — Session Replay, in-app bug report, **`/monitoring`** tunnel). Production **`pnpm build`** applies SDK **`bundleSizeOptimizations`** in [`next.config.ts`](./next.config.ts) (see [platform.md → Error monitoring](./docs/handbook/platform.md#error-monitoring-sentry)).

Deeper stack and folder map: [`docs/handbook/architecture.md`](./docs/handbook/architecture.md).

## Development

```bash
pnpm dev              # http://localhost:6767 (Turbopack)
pnpm dev:inspect      # same with Node --inspect
pnpm dev:webpack      # fallback if Turbopack hits lazy-chunk issues
pnpm clean:artifacts  # remove .next, coverage, test-results, tsbuildinfo, etc. (not .env.local)
# NEXT_FETCH_LOG=1 pnpm dev  # verbose Next server fetch URLs (off by default)

mise run ci           # PR CI: tsc, lint, handbook:check, Jest, Knip, Playwright smoke (build:e2e + next start)
mise run ci-full      # same unit gates + full Playwright (all specs; phone/tablet/desktop)
mise run pr-prep      # lint:all + handbook:check + test:changed + fallow:audit (before opening a PR)
mise run ops-health   # security snapshot: Dependabot, pnpm audit (agents add Sentry via ops-health-check skill)
mise run lint-all     # pnpm lint:all

pnpm lint:all         # Biome (changed vs staging), Stylelint fix, tsc:ci, Knip
pnpm handbook:audit   # Jest full-repo handbook convention gate (included in handbook:check)
pnpm handbook:check   # handbook sync + spec-pair (TDD) vs origin/staging + handbook:audit
pnpm test:changed     # Jest for files changed vs staging (incl. uncommitted); full gate: pnpm test:ci
pnpm prep:changed     # same idea + Ask/playback extras (PREP_CHANGED_WORKTREE=1; see scripts/prep-changed.sh)

pnpm test             # Jest (--runInBand --detectOpenHandles; CI: pnpm test:ci)
pnpm test:file        # Jest watch for one file
pnpm test:e2e         # full Playwright suite (auto-installs Chromium if missing; reuses :6767 if running)
pnpm test:e2e:smoke   # smoke list only (E2E_SMOKE=1; chromium)
pnpm test:e2e:install # download Chromium only (test:e2e runs this when browsers are missing)
pnpm build:e2e        # prod build for CI E2E: mock YouTube embed, test OAuth, playlists flag override, deployment-update toast polling + pinned build id (DB optional)
pnpm test:e2e:smoke:ci  # PR-parity smoke: install-playwright-chromium-ci.sh (install only if browsers missing) + build:e2e + smoke list
pnpm test:e2e:ci      # full E2E matrix (same install script + build:e2e; matches push to staging)
pnpm generate:theme-init  # regenerate public/theme-init.js after palette changes
pnpm email:dev            # React Email preview (src/components/Email)
pnpm email:send:test      # local Resend smoke test (needs RESEND_API_KEY in .env.local)

pnpm lint             # Biome check
pnpm lint:fix        # Biome autofix
pnpm lint:css         # Stylelint
pnpm format           # Biome format (check)
pnpm format:fix      # Biome format write
pnpm type-check
pnpm knip             # CI dead-code gate (unused exports/files)
pnpm fallow:health    # optional — project health score (see AGENTS.md; fallow:health:full for detail)

# Stacked PRs (required for substantive work): gh extension install github/gh-stack; source ~/.gh-stack.zsh; use `st` — see docs/handbook/platform.md#stacked-pull-requests-st

pnpm build && pnpm start
pnpm analyze          # bundle analyzer (ANALYZE=true, webpack build — e.g. after Sentry bundleSizeOptimizations changes)
pnpm scaffold         # new component scaffold

pnpm contract:emit    # emit contract types (also runs before build/tsc)
pnpm db:push          # apply contract to DB (prisma db update)
pnpm migration:plan   # plan graph migrations
pnpm db:migrate:deploy  # apply pending migrations (.env.local)
pnpm db:sign          # sign DB after contract changes
pnpm db:verify        # verify marker + schema
pnpm db:pull:dev      # Vercel Development env → .env.local
pnpm db:pull:staging  # Vercel Preview env → .env.local
# Repair (env drift): pnpm db:sync-pooled-url | pnpm db:apply-vercel-database-env <target>
```

### Testing

| Layer              | Command                                   | What it runs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit / integration | `pnpm test` / `pnpm test:ci`              | Jest; API client specs use MSW ([`.jest/setupMswForApiSpecs.ts`](./.jest/setupMswForApiSpecs.ts))                                                                                                                                                                                                                                                                                                                                                                                                                       |
| E2E smoke (PR)     | `pnpm test:e2e:smoke:ci` or `mise run ci` | [`install-playwright-chromium-ci.sh`](./scripts/install-playwright-chromium-ci.sh): when [`ensure-playwright-chromium.mjs`](./scripts/ensure-playwright-chromium.mjs) **`check`** passes (Actions cache restored), **skips** `playwright install`; otherwise **`playwright install chromium`** ( **`--force`** if needed; OS deps skipped on Actions **`ubuntu-24.04`**). Then [`build:e2e`](./package.json) and smoke specs in [`e2e/smokeSpecs.constants.ts`](./e2e/smokeSpecs.constants.ts) against **`next start`** |
| E2E full           | `pnpm test:e2e:ci` or `mise run ci-full`  | Same install script + build, then every spec × desktop, phone, and tablet (push to **`staging`**)                                                                                                                                                                                                                                                                                                                                                                                                                       |

Authenticated Playwright specs import [`e2e/fixtures/msw.fixture.ts`](./e2e/fixtures/msw.fixture.ts): **MSW intercepts `/api/*`** with a **fresh handler stack per test** and **factory-backed** data under [`src/tests/msw/`](./src/tests/msw/) and [`src/tests/factories/`](./src/tests/factories/) — no live Discogs collection sync or YouTube embeds in CI. The Playwright **`webServer`** and **`build:e2e`** set **`PLAYLISTS_FEATURE_OVERRIDE`** for playlist UI smoke and **`NEXT_PUBLIC_E2E_DEPLOYMENT_UPDATE_POLLING`** / **`NEXT_PUBLIC_APP_BUILD_VERSION`** so smoke can exercise the production **Update available → Refresh** path (MSW **`GET /api/build-version`**). Public-route E2E does not require **`DATABASE_URL`**. Spec catalog and embed mock: [`docs/handbook/platform.md` → Playwright](./docs/handbook/platform.md#playwright-instant-navigation-tests) and [Playlists env override](./docs/handbook/platform.md#playlists-env-override).

Test data conventions (factories, TDD, E2E MSW): [`docs/handbook/factories.md`](./docs/handbook/factories.md), [`docs/handbook/conventions.md`](./docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents).

## Contributing

Send PRs to **`staging`**. [CI](.github/workflows/ci.yml) runs unit checks and Playwright smoke on PRs; [`e2e-full.yml`](.github/workflows/e2e-full.yml) runs the full matrix on push to **`staging`**.

Use **`st`** ([gh-stack](https://github.com/github/gh-stack); trunk **`staging`**) for substantive work — see [conventions → Non-negotiables §8](./docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents). Then **`mise run pr-prep`** (or **`pnpm lint:all`**, **`pnpm handbook:check`**, **`pnpm test:changed`**) before **`st ss --auto`**. Release tags, production **`main`**, and **`make release`** are documented in [platform.md → Branching and GitHub rulesets](./docs/handbook/platform.md#branching-and-github-rulesets) for maintainers only.

## Cursor (optional)

Agent wiring for this repo (also documented in [`docs/handbook/platform.md` → Cursor](./docs/handbook/platform.md#cursor-agents)):

- **Hooks** — [`.cursor/hooks.json`](./.cursor/hooks.json): brief session handbook pointer, convention guards on edits, commit via [`scripts/git-commit.sh`](./scripts/git-commit.sh), optional session-end drift/lint/tests (see [platform.md → Cursor](./docs/handbook/platform.md#cursor-agents)).
- **Rules / skills** — [`.cursor/rules/`](./.cursor/rules/), [`.cursor/skills/README.md`](./.cursor/skills/README.md) (task checklists; handbook stays canonical).
- **MCP (Cursor)** — [`.cursor/mcp.json`](./.cursor/mcp.json): **Fallow** (local `pnpm exec fallow-mcp`; optional `pnpm fallow:health`), **Sentry**, **Resend**, and **Vercel** (hosted URLs — OAuth in Cursor **Settings → MCP**; Vercel CLI/agents: `agent mcp login vercel`). See [platform.md → Cursor](./docs/handbook/platform.md#cursor-agents).
  Use **mise** so hooks resolve the same **pnpm** as your shell (`mise bootstrap`). Day-to-day editing is **Zed** (see **Setup**); Cursor is for agents only.

## Handbook

[`docs/handbook/`](./docs/handbook/) holds conventions, Discogs/Prisma patterns, and platform notes. Update the matching chapter when behavior changes. Start at [`docs/handbook/README.md`](./docs/handbook/README.md).

[Feature guides](./docs/handbook/feature-guides/README.md) cover product areas (collection, playback, public sharing, radio, crates/playlists, client state, API) with rationale and short code excerpts. Tables and route maps stay in [patterns.md](./docs/handbook/patterns.md) and [database.md](./docs/handbook/database.md).

**Agents:** [llms.txt](./llms.txt) (index), [AGENTS.md](./AGENTS.md), [llms.md](./docs/handbook/llms.md) (task → chapter map).

**Suggested reading order**

- **New to the project:** [architecture.md](./docs/handbook/architecture.md), then [conventions.md](./docs/handbook/conventions.md), then [patterns.md](./docs/handbook/patterns.md).
- **Feature area (why & how):** [feature-guides/README.md](./docs/handbook/feature-guides/README.md).
- **Agents / task routing:** [llms.md](./docs/handbook/llms.md).
- **Discogs OAuth or API:** [discogs.md](./docs/handbook/discogs.md).
- **Crates, playlists, or database:** [database.md](./docs/handbook/database.md).
- **Test factories / Faker data:** [factories.md](./docs/handbook/factories.md).
- **Adding or changing UI:** [components.md](./docs/handbook/components.md) and [conventions.md](./docs/handbook/conventions.md).
- **Client state (Jotai/context vs React Query layers):** [decisions.md](./docs/handbook/decisions.md) · [patterns.md](./docs/handbook/patterns.md).
- **CI, mise, Knip, env, security headers:** [platform.md](./docs/handbook/platform.md).
- **Finding a file:** [source-layout.md](./docs/handbook/source-layout.md).

## License

MIT
