# API routes (agent map)

**App Router** API map for agents: **auth tiers**, **`api.*`**, validation and errors. Crate/playlist/Prisma behavior: [database.md → API routes](database.md#api-routes).

## Auth tiers

| Tier | Helper | Typical routes |
| ---- | ------ | -------------- |
| **Public read** | None or IP rate limit only | `GET /api/crates/public/[id]`, `GET /api/playlists/public/[id]`, `GET /api/build-version`, `GET /api/public/community-stats`, public OG routes |
| **Optional session** | `getOptionalVerifiedUserFromRequest` | Some playlist engagement (`/view`, `/play`) |
| **Verified Discogs session** | `getVerifiedUserFromRequest` / **`getVerifiedUserFromRequestWithRateLimit`** | Crate/playlist mutations, prefs, release proxy, dashboard, tracks |
| **Admin** | `verifyAdminFromRequest` (`ADMIN_USER_ID`) | `/api/admin/*`, `GET /api/crates/health` |
| **Cron** | `$CRON_SECRET` or admin OAuth | `GET /api/cron/morning-brief-pulse` |

Mutating crate and playlist handlers scope data by **`identity.id`** from verified OAuth—never by the **`discogs_user_id`** cookie alone ([database.md](database.md)).

## Client integration: `api.*` → handler

Browser code should call **[`api`](../../src/api/urls.ts)** only; implementations live in [`src/api/endpoints/`](../../src/api/endpoints/).

| `api` method | HTTP route (summary) |
| ------------ | -------------------- |
| `checkAuth`, `logout`, `clearData` | `/api/auth/check`, `/api/auth/logout`, `/api/auth/clear-data` |
| `discogsCollection`, `collectionFields`, `collectionValue`, `updateCollectionNote`, `updateReleaseRating`, `clearReleaseRating` | `/api/collection/*` |
| `discogsRelease`, `discogsReleaseBatch`, `discogsSearch` | `/api/release/[id]`, `/api/release/batch`, `/api/search` |
| `crates`, `crate`, `createCrate`, `updateCrate`, `deleteCrate`, `addReleaseToCrate`, `removeReleaseFromCrate`, `updateCrateLayout`, `syncCrates`, `migrateLegacyCrate`, `publicCrate`, `releaseCrateMembership`, `setReleaseCrateMembership`, `setReleasePackedInCrate`, `clearAllPackedInCrate` | `/api/crates/*` |
| `playlists`, `playlist`, `createPlaylist`, `updatePlaylist`, `deletePlaylist`, `addTrackToPlaylist`, `removeTrackFromPlaylist`, `reorderPlaylistTracks`, `publicPlaylist`, `recordPublicPlaylistView`, `recordPublicPlaylistPlay` | `/api/playlists/*` |
| `userPreferences`, `updateUserPreferences`, `userContact`, `updateUserContact`, `dismissSupportProjectToast`, `notifyBugReportReceipt` | `/api/user/preferences`, `/api/user/contact`, `/api/user/support-toast/dismiss`, `POST /api/user/bug-report-notification` (Resend after Sentry feedback; **`reply_to`** when body **`email`** matches stored contact — [`resolveBugReportReporterContact.server.ts`](../../src/lib/resolveBugReportReporterContact.server.ts); verify: **`GET /api/user/email-verification/confirm?token=`**) |
| `submitPublicContactForm` | `POST /api/public/contact` — verified OAuth ([`getVerifiedUserFromRequest`](../../src/lib/auth-request.ts)), IP rate limit, [`sendContactFormEmails.server.ts`](../../src/lib/sendContactFormEmails.server.ts) + optional Slack ([`sendContactFormSlackNotification.server.ts`](../../src/lib/sendContactFormSlackNotification.server.ts), **`SLACK_CONTACT_FORM_WEBHOOK_URL`**); UI [components.md](components.md#client-page-shells) |
| `interpretCollectionCommand`, `submitCollectionCommandFeedback` | `POST /api/collection/interpret-prompt`, `POST /api/collection/command-feedback` ([`collectionCommand.ts`](../../src/api/endpoints/collectionCommand.ts), [`collectionCommandFeedback.ts`](../../src/api/endpoints/collectionCommandFeedback.ts)) |
| `recordTrackEvent`, `fetchTrackStats`, `saveTrackYoutubeOverride`, `fetchYoutubeOembed` | `/api/tracks/*`, `/api/youtube/oembed` |
| `mostCratedReleases`, `topUserTracks`, `adminStats`, `adminUserLookup`, `adminWelcomeEmailPending`, `sendAdminWelcomeEmail` | [`dashboard.ts`](../../src/api/endpoints/dashboard.ts) → `/api/dashboard/*` and `/api/admin/*` (stats, user lookup, welcome email queue) |
| `buildVersion` | `/api/build-version` |

When you add a **`api.newMethod`**, add the endpoint module, wire it in **`urls.ts`**, add a route under `src/app/api/`, Zod schema if needed, and update [database.md](database.md) (or this table) in the same PR.

## Routes without a `api.*` wrapper

These are used via **navigation**, **`<form action>`**, **Stripe redirect**, or **server-only** fetch—not via `src/api/urls.ts`.

| Route | Role |
| ----- | ---- |
| `/api/auth/discogs`, `/api/auth/callback` | OAuth 1.0a redirect dance |
| `/api/image-proxy` | Mosaic / avatar image proxy (rate-limited) |
| `/api/public/community-stats` | Home footer community totals (`PageFooterStatsClient` `fetch`; IP rate limit + CDN cache) |
| `/api/donate/checkout` | Stripe checkout session |
| `/api/og/crate/[id]`, `/api/og/playlist/[id]` | OG image generation |

Auth flow details: [discogs.md](discogs.md).

## Validation and errors

- **Schemas:** [`src/lib/validation/*.ts`](../../src/lib/validation/) — extend existing schemas; see [database.md → Request validation](database.md#api-routes).
- **Bodies:** [`parseRequestBody`](../../src/lib/validation/parseRequestBody.ts) in routes where the handbook already uses it.
- **Private JSON:** [`privateRouteJson`](../../src/lib/private-route-response.ts) for authenticated session API responses ([platform.md → Private session API responses](platform.md)).
- **Errors:** [`sanitizeError`](../../src/lib/api-helpers.ts) + Prisma helpers — co-located specs under `src/lib/*.spec.ts`.

## Rate limits (defaults)

Per-IP and per-user limits are env-tunable; see [platform.md → Environment variables](platform.md) (`IP_RATE_LIMIT_*`, `DB_RATE_LIMIT_*`, `AUTH_ROUTE_RATE_LIMIT_*`, etc.).

## Testing routes

Every **`src/app/api/**/route.ts`** needs co-located **`route.spec.ts`** (not MSW endpoint specs). Handler bindings, OAuth redirects, Prisma mocks, coverage backfill vs TDD, and Playwright MSW: [conventions → Testing](conventions.md#testing) and [factories → Prisma / ORM row factories](factories.md#prisma--orm-row-factories).
