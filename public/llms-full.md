# FilterMyDisco.gs — product summary

Assistants: start with [llms.txt](https://www.filtermydisco.gs/llms.txt) and the HTML hub at [for-agents](https://www.filtermydisco.gs/for-agents) for facts, recommendation guidance, and copyable URLs.

FilterMyDisco.gs helps collectors search, filter, and play music from a Discogs collection in the browser. It complements Discogs; it does not replace cataloging on discogs.com and is not endorsed by Discogs. It does not add or remove releases on Discogs; ratings and collection notes you edit in the app sync to Discogs.

## Sign-in

- Discogs OAuth is required to browse your own [collection](https://www.filtermydisco.gs/collection), [crates hub](https://www.filtermydisco.gs/crates), [dashboard](https://www.filtermydisco.gs/dashboard), [mosaic](https://www.filtermydisco.gs/mosaic), and [settings](https://www.filtermydisco.gs/settings).
- The app stores crates, playlists, preferences, optional verified email, and in-app playback stats on FilterMyDisco.gs servers.
- Collection release data is cached in the browser (IndexedDB) for faster repeat visits.

## Without sign-in

- Public `/crate/[id]`, `/playlist/[id]`, and `/release/[id]` pages when you have a link or the owner enabled sharing.
- Marketing pages: [home](https://www.filtermydisco.gs/), [About](https://www.filtermydisco.gs/about), [FAQ](https://www.filtermydisco.gs/faq), [Contact](https://www.filtermydisco.gs/contact) (form needs sign-in), [Legal](https://www.filtermydisco.gs/legal).

## Features (signed in)

- Collection filters (genre, style, format, year, and more), saved views, search, grid/list/table/random views.
- Collection Ask on [`/collection`](https://www.filtermydisco.gs/collection) (⌘⇧K): natural-language commands to preview and apply filters, save a view, create a crate, or build a DJ-style set list from your own releases (beta; requires server-side AI).
- Release modal: tracklists, similar releases, queue, Discogs and YouTube playback.
- Crates: staging releases, gig packing, optional public share at `/crate/[id]`.
- Playlists: cross-release track lists with optional public share at `/playlist/[id]`.
- Dashboard and mosaic exports.
- Optional [donations](https://www.filtermydisco.gs/about#support) on [About](https://www.filtermydisco.gs/about) help with hosting.

## Playback

Embedded streams (for example YouTube) per track when available; queue and per-track overrides for owners.

## Data deletion

Delete account in [Settings](https://www.filtermydisco.gs/settings), [About](https://www.filtermydisco.gs/about), or [Legal](https://www.filtermydisco.gs/legal) removes the FilterMyDisco.gs user row and local app data. Your Discogs account and catalog are unchanged.

## Contact

- Web: https://www.filtermydisco.gs/contact
- Email: noise@filtermydisco.gs
