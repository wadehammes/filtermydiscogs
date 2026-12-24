# Collection touchpoints

Hub: [user-touchpoints.md](../user-touchpoints.md). Specs live under `e2e/authenticated-*.spec.ts`. Workspace helper: [`gotoReleasesWorkspace`](../../../e2e/helpers/releasesWorkspace.ts).

| Touchpoint | Happy path | Edge / anti-pattern | E2E |
| ---------- | ---------- | ------------------- | --- |
| `/collection` load | Three MSW releases, summary count | Empty collection; slow pagination | `authenticated-releases` |
| Grid pagination | 50 cards per page; `?page=` in the URL | Refresh on page 2 while Discogs pages are still loading | `authenticated-collection-grid-pagination` |
| Desktop search | Narrows visible count | No matches; clear restores grid | match: `authenticated-releases-collection`; empty: `authenticated-collection-gaps` |
| Mobile search | Filters drawer search | Close drawer keeps results | `authenticated-releases-collection` |
| Genre & Style | Desktop combobox + mobile drawer | Exclude facet; stacked drawer z-index | genre: collection specs; exclude **gap**; drawer stack: `authenticated-filters-drawer` |
| Format Type | Narrows by format | Exclude format | `authenticated-collection-gaps`; exclude **gap** |
| Release Year | Narrows by year | Year with zero hits | `authenticated-collection-gaps` (2019); zero-hit years are not offered |
| Sort by / Then by | Reorders grid | Opposite date-added hidden | `authenticated-collection-sort` |
| Grid / Table | Toggle card ↔ table | Phone coerces list → card | `authenticated-releases-collection` |
| Random view | One release, then exit | Get another; phone FAB clearance | `authenticated-random-view` (desktop) |
| Saved views | Save current filters, apply, reset | Save with no filters; duplicate name | `authenticated-collection-gaps`; empty/duplicate **gap** |
| Collection Ask | Open, interpret, apply filters / set crate | Empty prompt; keyboard ⌘⇧K; Escape | `authenticated-collection-ask`; empty prompt **gap** |
| Release card open | Modal + tracklist | Keyboard activate; prefetch | `authenticated-release-modal` |
| Crate menu on card | Add / toggle membership | Create crate from menu; portal while scroll | `authenticated-releases`, `authenticated-create-crate` |
| Notes on card | Open notes editor | Empty notes | **gap** |
| Side panel toggle | Crates ↔ playlists | Default panel pending placeholder | crate/playlist drawer smokes |
| Instant nav | Collection ↔ Dashboard | | `authenticated-instant-navigation` |
| Phone app menu | Mosaic and Crates | | `authenticated-app-nav` |
| Collection value 503 | Dashboard outage copy | | `authenticated-dashboard` |

Anti-pattern: type a search, switch to table, then random — view mode should not drop the query. **gap**.
