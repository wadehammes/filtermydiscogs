# Handbook task routes (detail)

Granular **task → chapter** map for agents and search. **Session start:** [non-negotiables.md](non-negotiables.md), then matching rows in **[llms.md](llms.md)** (core table). Open **one section below** when the core row points here or keyword search lands on this file.

Paths are relative to **`docs/handbook/`**.

## Pattern choice (X vs Y)

| Task or question | Read first |
| ---------------- | ---------- |
| Wrong either/or (Query vs Jotai, MSW vs PO, …) | [decisions/false-choices.md](decisions/false-choices.md) |
| IndexedDB, optimistic collection saves, prefs | [decisions/data-and-cache.md](decisions/data-and-cache.md) |
| Portals, `BrowserOnly`, lazy chunks, `page.tsx` | [decisions/app-router-and-rendering.md](decisions/app-router-and-rendering.md) |
| RHF vs controlled toggle | [decisions/forms.md](decisions/forms.md) |
| `st`, Sentry, handbook finish | [decisions/ops-and-review.md](decisions/ops-and-review.md) |
| Step-by-step feature touch order | [decisions/playbooks.md](decisions/playbooks.md) |

## API, auth, and storage

| Task or question | Read first |
| ---------------- | ---------- |
| New or changed App Route / `api.*` / auth on handlers | [api-routes.md](api-routes.md) → [database.md](database.md#api-routes) |
| API route request validation (Zod) | [database.md](database.md) (Request validation) |
| localStorage, IndexedDB, clear-data, privacy copy | [data-storage.md](data-storage.md) + [patterns.md](patterns.md) (Delete account) |
| Delete account / clear-data (Settings / About / Legal) | [discogs.md](discogs.md) + [patterns.md](patterns.md) (Delete account) + [data-storage.md](data-storage.md) |
| Private session API cache headers, `proxy.ts`, `privateRouteJson` | [platform.md](platform.md) + [database.md](database.md) (crate routes) |
| Debug OAuth or session locally | [discogs.md](discogs.md) + [api-routes.md](api-routes.md) (auth tiers) |

## Data and Discogs

| Task or question | Read first |
| ---------------- | ---------- |
| OAuth login, Discogs API, username format, cookies | [discogs.md](discogs.md) |
| Crates, Prisma, Postgres, crate API routes | [database.md](database.md) |
| Production/preview DB release, `db:release-preflight`, migrate-only policy | [database.md → Production database release runbook](database.md#production-database-release-runbook) + [production-database-release/SKILL.md](../../.cursor/skills/production-database-release/SKILL.md) · slash **`/production-database-release`** |
| Playlists, playlist drawer, playlist API | [database.md](database.md) (Playlists), [patterns.md](patterns.md) (Playlists) |
| Owner crate layout DnD, section groups, packed hide | [database.md](database.md) (`CrateSetMarker` / layout lib) + [source-layout.md](source-layout.md) + [conventions.md](conventions.md) (Testing → `@dnd-kit`) + [factories.md](factories.md) (`crateLayoutItemFactory`) |
| Collection notes (read/write, card UI, search) | [discogs.md](discogs.md) + [patterns.md](patterns.md) (provider) + [components.md](components.md) (`ReleaseNotes/`) |

## Client state and features

| Task or question | Read first |
| ---------------- | ---------- |
| Filters, view mode, Jotai, contexts, React Query, auth, public crates | [decisions/client-state.md](decisions/client-state.md) · [patterns.md](patterns.md) · [architecture.md](architecture.md) |
| Public share playback vs authenticated gate | [patterns.md → Public share vs authenticated app](patterns.md#public-share-vs-authenticated-app) + [`PublicSharePlaybackShell`](../../src/components/PublicSharePlaybackShell/PublicSharePlaybackShell.component.tsx) |
| Crate drawer defaults, login drawer reset | [patterns.md](patterns.md) (Crates) + [conventions.md](conventions.md) (Testing → `setupMockMatchMedia`) |
| Dashboard / collection analytics | [patterns.md](patterns.md) (Dashboard analytics) + [components.md](components.md) (`Dashboard/`) |
| Mosaic generator / image proxy | [patterns.md](patterns.md) (Mosaic generator) |
| Settings (theme, sync, email, donate, delete) | [patterns.md](patterns.md) + [components.md](components.md) (`Settings/`, `DonationCheckoutForm/`) |
| What's New modal | [patterns.md → Settings](patterns.md#settings) + [`whatsNew.constants.ts`](../../src/constants/whatsNew.constants.ts) |
| Site metadata, sitemap, robots | [patterns.md](patterns.md) (Metadata and OG images) |
| Admin dashboard / user lookup | [patterns.md](patterns.md) (Admin dashboard) + [components.md](components.md) (`AdminDashboard/`) |
| Collection command palette (Ask) | [feature-guides/collection-command-palette.md](feature-guides/collection-command-palette.md); set-list: [collection-command-set-list-prompt-scenarios.md](feature-guides/collection-command-set-list-prompt-scenarios.md); filters: [collection-command-prompt-scenarios.md](feature-guides/collection-command-prompt-scenarios.md) + [patterns.md → Filtering](patterns.md#filtering-and-sorting) |

## Playback

| Task or question | Read first |
| ---------------- | ---------- |
| Release detail / tracklist / in-app playback | [discogs.md](discogs.md) + [components.md](components.md) (`ReleaseModal/`, `ReleaseTracklist/`, `GlobalPlaybackDock/`) + [patterns.md](patterns.md) (`ReleasePlaybackProvider`) + [source-layout.md](source-layout.md) |
| Embed refactor / watchdog / hidden tab / **prod false skip** triage | [agent-workflow.md → Production triage](agent-workflow.md#production-triage-user-facing-behavior) + [playback-embed-invariants.md → Playback prod triage](playback-embed-invariants.md#playback-prod-triage-false-skip--missing-sentry) + [playback-embed-simplification.md](playback-embed-simplification.md) |
| Manual queue / pending album rebuild / drawer reorder | [playback-manual-queue.md](playback-manual-queue.md) + [patterns.md → Release playback queue](patterns.md#release-playback-queue) |

## UI and components

| Task or question | Read first |
| ---------------- | ---------- |
| Component folders, naming, tests | [components.md](components.md) + [components-testing.md](components-testing.md) |
| Shared primitives / providers / public shells (dense lists) | [components-catalog.md](components-catalog.md) |
| Icon-only buttons, `IconButton` | [components.md](components.md) (Icon buttons) + [conventions.md](conventions.md) (shared style modules) |
| Segmented toggles | [components.md](components.md) (Segmented controls) + [patterns.md](patterns.md) (Dashboard → Card chrome) |
| Empty states | [components.md](components.md) (Empty states) |
| View on Discogs / text-action buttons | [components.md](components.md) (Links and media) |
| Base UI dialogs, popovers, modals | [components-catalog.md](components-catalog.md) + [conventions.md](conventions.md) (modal / portal) |
| Base UI Menu (header, crate menus) | [conventions.md](conventions.md) (modal / portal) + [components-features.md](components-features.md) (`ReleaseCrateMenu`) + [`UserActions`](../../src/components/StickyHeaderBar/UserActions.tsx) |
| Select / Combobox / filter controls | [conventions.md](conventions.md) (mobile filter controls) + [`Select/`](../../src/components/Select/) + [`AutocompleteSelect/`](../../src/components/AutocompleteSelect/) |
| Public landing, login, `PublicAuthLayout` | [components-catalog.md](components-catalog.md) + [patterns.md](patterns.md) (auth flow) |
| Add release to crate / multi-crate UI | [components-features.md](components-features.md) (`ReleaseCrateMenu`) + [patterns.md](patterns.md) (Crates) |
| Release/crate/playback UI tables | [components-features.md](components-features.md) |
| Responsive `matchMedia` / viewport presets | [conventions.md](conventions.md) (Mobile-first breakpoints) + [`layoutMediaQueries.ts`](../../src/constants/layoutMediaQueries.ts) |
| Runtime verify after `src/app` / layout edits (`pnpm dev`) | [nextjs-agent-skills skill](../../.cursor/skills/nextjs-agent-skills/SKILL.md) → `vercel/next.js@next-dev-loop` |
| Client bundle size / dynamic imports | [nextjs-agent-skills skill](../../.cursor/skills/nextjs-agent-skills/SKILL.md) → `next-bundle-optimizer` + `pnpm analyze` |
| Server waterfalls, caching, slow navigations | [nextjs-agent-skills skill](../../.cursor/skills/nextjs-agent-skills/SKILL.md) → `next-performance` + [app-router-and-rendering.md](decisions/app-router-and-rendering.md) |
| RSC boundaries, parallel fetches, minimize `use client` | [nextjs-agent-skills skill](../../.cursor/skills/nextjs-agent-skills/SKILL.md) → `vercel-react-best-practices` + [typescript-react-guardrails skill](../../.cursor/skills/typescript-react-guardrails/SKILL.md) |

## Code style and testing

| Task or question | Read first |
| ---------------- | ---------- |
| TypeScript / React / Biome / Stylelint / CSS | [conventions.md](conventions.md) |
| RHF + Zod forms (`zodResolver`, no `z.coerce` on fields) | [conventions.md](conventions.md#react-hook-form--zod-typing-non-negotiable) |
| Hook specs (TDD, factories, flat `describe`) | [conventions.md](conventions.md#hook-and-feature-spec-checklist) + [factories.md](factories.md) |
| CSS Modules, mobile-first, modern CSS | [conventions.md](conventions.md#css-and-styling) |
| Test factories | [factories.md](factories.md) |
| Jest, PO mocks, `TestProviders`, `route.spec.ts`, `ormSelectRow` | [conventions.md](conventions.md#testing) + [api-routes.md](api-routes.md#testing-routes) + [factories.md](factories.md#prisma--orm-row-factories) |
| MSW, Playwright `msw.fixture`, new `/api/*` E2E stubs | [conventions.md](conventions.md) (MSW) + [platform.md](platform.md#e2e-msw-register-new-client-api-fetches) + [factories.md](factories.md) |
| User journey / missing e2e for a screen or control | [user-touchpoints.md](user-touchpoints.md) (one area map) |

## Platform, agents, and ops

| Task or question | Read first |
| ---------------- | ---------- |
| CI, Knip, Fallow, scripts, mise, `next.config`, env, CSP | [platform.md](platform.md) |
| Branches (`staging` / `main`), rulesets, releases | [platform.md](platform.md) (Branching, Releases) |
| Stacked PRs (`st` / gh-stack) | [platform.md](platform.md#stacked-pull-requests-st) + [conventions.md §8](conventions.md#non-negotiables-substantive-work-and-agents) |
| Agent workflow, docs sync, `llms.txt` | [agent-workflow.md](agent-workflow.md) + [handbook-routing skill](../../.cursor/skills/handbook-routing/SKILL.md) |
| Avoid duplicate fixes / repeat automation mistakes | [MEMORIES.md](../../.cursor/automations/MEMORIES.md) + **Grep** [decisions/agent-lessons.md](decisions/agent-lessons.md) |
| Fix failing CI / `handbook:check` / spec-pair | [platform.md](platform.md) (CI) + [agent-workflow.md](agent-workflow.md) |
| Sentry / prod errors / Vercel CWV | [platform.md#error-monitoring-sentry](platform.md#error-monitoring-sentry) + [sentry skill](../../.cursor/skills/sentry/SKILL.md) |
| Dependabot / `pnpm audit` | [ops-health-check skill](../../.cursor/skills/ops-health-check/SKILL.md), `mise run ops-health` |
| Cursor hooks, skills, MCP, `.cursorignore` | [platform.md#cursor-agents](platform.md#cursor-agents) + [`.cursor/skills/README.md`](../../.cursor/skills/README.md) |
| Vercel Next.js global skills (`next-dev-loop`, bundle, perf) | [nextjs-agent-skills skill](../../.cursor/skills/nextjs-agent-skills/SKILL.md) · `mise run agent-skills-install` |
| Where files live under `src/` | [source-layout.md](source-layout.md) |