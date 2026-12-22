# Public marketing touchpoints

Hub: [user-touchpoints.md](../user-touchpoints.md). Specs: [`public-routes.spec.ts`](../../../e2e/public-routes.spec.ts), [`instant-navigation.spec.ts`](../../../e2e/instant-navigation.spec.ts), [`theme-init.spec.ts`](../../../e2e/theme-init.spec.ts).

| Touchpoint | Happy path | Edge / anti-pattern | E2E |
| ---------- | ---------- | ------------------- | --- |
| `/` landing | Sign-in region and Discogs connect | OS dark/light sets `data-theme` before paint | `public-routes`, `theme-init` |
| `/` login features | Feature rows and demo share links | Signed-in visit to `/` | **gap** (signed-in redirect) |
| `/about` | Bento `main` and tagline | Instant nav from home | `public-routes`, `instant-navigation` |
| `/faq` | FAQ `main`, every question, More help links | Accordion open/close; related Contact/About/Legal | `public-routes` (first question + Legal link) |
| `/legal` | Terms and privacy `main` | `#cookies` from consent banner; data-management actions | `public-routes` (terms heading); `#cookies` / data-management **gap** |
| `/contact` signed out | Form shell + login gate | Submit without signing in | `public-routes` (gate only) |
| `/contact` signed in | Fill and send | Empty/invalid fields; double submit | **gap** |
| Unknown URL | 404 + Go home | Deep-link junk paths | `public-routes` |
| Cookie consent | Accept or reject analytics | Banner vs FAB overlap; revisit after choice | `public-routes` (Essential only + reload); Accept **gap** |
| Public nav | About / FAQ / Legal / Contact | Phone menu vs desktop | instant + a11y audit |
| Theme contrast | Palette token pairs meet WCAG AA | Custom palettes | `theme-contrast` |
| Footer community stats | Counts when DB is configured | Missing `DATABASE_URL` skips stats | **jest** / smoke HTML |

OAuth start (`Connect with Discogs`) is **blocked** in Playwright: e2e uses MSW session cookies, not a live Discogs handshake.
