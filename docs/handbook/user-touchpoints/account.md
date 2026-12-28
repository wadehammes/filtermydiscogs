# Account, settings, and session touchpoints

Hub: [user-touchpoints.md](../user-touchpoints.md).

| Touchpoint | Happy path | Edge / anti-pattern | E2E |
| ---------- | ---------- | ------------------- | --- |
| User menu logout | Returns to landing | Logout during playback | `authenticated-logout` (desktop) |
| Settings playback | Toggle preference + saved toast | Reload keeps preference | `authenticated-settings` |
| Settings appearance | Theme + default view | Palette switch mid-session | `authenticated-settings-sections` (Light theme); default view **gap** |
| Settings filters | Saved views list, rename, delete | Empty list copy | `authenticated-settings-sections` (empty copy); rename/delete **gap** |
| Settings account | Email save / verify / marketing | Invalid email | `authenticated-settings-sections` (email field); save/verify **gap** |
| Settings collection | Crate sync tools | Sync while collection loading | **gap** |
| Settings support | Donation checkout | Stripe missing | **blocked** (Stripe) |
| Settings privacy | Analytics consent; delete account | Wrong confirm phrase | delete: `authenticated-logout`; consent **gap** |
| Clear all data | Confirm phrase signs out | Cancel dialog | `authenticated-logout` |
| What’s New | User menu opens dialog | `?whatsnew=1`; dismiss then reload | `authenticated-whats-new`; dismiss/reload **gap** |
| Deploy refresh toast | Refresh keeps session | Dismiss Not now | `authenticated-deployment-update` |
| Collection 401 session recheck | Stay signed in when the first recheck is unauthenticated but `discogs_username` remains | Redirect home only after the retry also fails | `authenticated-collection-auth-recheck` |
| Resume previous session | Toast after reload during play | | dismissed in workspace helper; dedicated **gap** |
| Discogs outage toast | 502 surfaces toast | | **gap** |
| `/admin` | Stats when `ADMIN_USER_ID` matches | Non-admin forbidden | **blocked** |
| Phone logout | Same as desktop | Menu path | **gap** (`authenticated-logout` is desktop-only) |
| Signed-in `/faq` `/legal` | App chrome vs marketing | | **gap** |

Live Discogs OAuth callback, email verification links, and Stripe checkout stay **blocked** in Playwright. Cover those with route specs and component POs, and keep the **blocked** mark until a fake IdP exists.
