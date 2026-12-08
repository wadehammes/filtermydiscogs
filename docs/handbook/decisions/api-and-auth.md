# API, auth, and surfaces

## API and server

| If you need… | Use | Not |
| ------------ | --- | --- |
| Browser calls our App Router APIs | **`api.*`** in [`src/api/urls.ts`](../../src/api/urls.ts) | Undocumented inline `/api/...` in components (documented exceptions: [api-routes.md § Routes without `api.*`](../api-routes.md#routes-without-a-api-wrapper) — e.g. footer community stats) |
| New authenticated JSON response | **`privateRouteJson`** / **`createErrorResponse`** | Ad-hoc `Response.json` shapes |
| Request body/query validation on routes | Zod in [`src/lib/validation/`](../../src/lib/validation/) + [`parseRequestBody`](../../src/lib/validation/parseRequestBody.ts) | Inline validation in the handler |
| Discogs upstream calls | [`discogs-oauth.service.ts`](../../src/services/discogs-oauth.service.ts) | Unsigned `fetch` to Discogs |
| Username validation in routes | **`isValidDiscogsUsername`** | Copy-paste regex |
| User-scoped crates/rows | Verified OAuth user id from route helpers | Cookie-only display id |

Details: [api-routes.md](../api-routes.md), [database.md → API routes](../database.md#api-routes), [discogs.md](../discogs.md).

## Public vs authenticated surfaces

| Surface | Playback | Crate/playlist data |
| ------- | -------- | ------------------- |
| Authenticated app (`/collection`, `/crates/…`) | [`AuthenticatedProvidersGate`](../../src/components/AuthenticatedProvidersGate.component.tsx) → shell on all routes when signed in | Full OAuth + private APIs |
| Public share (`/crate/[id]`, `/playlist/[id]`, `/release/[id]`) | [`PublicSharePlaybackShell`](../../src/components/PublicSharePlaybackShell/PublicSharePlaybackShell.component.tsx) when logged out | Public GET + SSR helpers |
| Marketing (home, about, legal) | No global playback shell | N/A |

Details: [patterns.md → Public share vs authenticated app](../patterns.md#public-share-vs-authenticated-app), [feature-guides/public-sharing.md](../feature-guides/public-sharing.md).