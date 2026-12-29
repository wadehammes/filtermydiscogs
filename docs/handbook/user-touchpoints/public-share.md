# Public share touchpoints

Hub: [user-touchpoints.md](../user-touchpoints.md). Guide: [public-sharing.md](../feature-guides/public-sharing.md). Specs: [`public-crate.spec.ts`](../../../e2e/public-crate.spec.ts), [`public-playlist.spec.ts`](../../../e2e/public-playlist.spec.ts), [`public-release.spec.ts`](../../../e2e/public-release.spec.ts), [`public-share-unavailable.spec.ts`](../../../e2e/public-share-unavailable.spec.ts), [`authenticated-cross-surface-playback.spec.ts`](../../../e2e/authenticated-cross-surface-playback.spec.ts) (signed-in cross-surface playback).

| Touchpoint | Happy path | Edge / anti-pattern | E2E |
| ---------- | ---------- | ------------------- | --- |
| `/crate/[id]` demo | Grid without login | Unknown / private id → unavailable page | load: `public-crate`; unavailable: `public-share-unavailable` |
| Public crate card | Opens `fmdPublicReleaseModal` + tracklist | Stale OAuth cookie still uses `publicShare=1` | `public-crate` modal smoke |
| Public crate play | Play a track from the modal | Play with no embed | `public-crate`; no-embed **gap** |
| `/playlist/[id]` demo | Tracklist without login | Partial batch map; 503 then art | `public-playlist` |
| Playlist Play All | Dock starts | Play All with empty playable set | `public-playlist` |
| Playlist row play | Elapsed advances | Rapid row clicks land on last pick | `public-playlist` |
| Playlist row switch | Now-playing and embed follow the new row; elapsed, duration, and scrubber stay live on a different upload | Click active row pauses; second row keeps the first upload | `public-playlist` |
| Playlist Next | After Play All, Next advances | Two Next steps; shared demo upload | `public-playlist` |
| Playlist artwork | Opens public release modal | Missing art pulse then hydrate | modal smoke; art **gap** as user wait |
| Report wrong video | Report dialog from a row | Report while paused | `public-playlist`; paused **gap** |
| `/release/[id]` | Listen page, Play All, tracklist | Invalid id; Discogs 404; retry after error | `public-release`; Discogs 404 / retry **gap** |
| Public release row play | Dock plays the clicked track; active row pauses | Play All then Next | `public-release`; signed-in row + dock Next: `authenticated-cross-surface-playback` |
| Signed-in visitor on share URL | Same playback shell; one session across public surfaces and collection | Owner vs listener chrome | `authenticated-cross-surface-playback` |
| Share unavailable home / demo links | Return home or open demo | | `public-share-unavailable` |

Public crate/playlist demo ids and catalog `/release/900001` work when `NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1` ([`getE2eDemoPublicReleaseDetail`](../../../src/lib/public-share-e2e.server.ts) reads static fixtures from [`public-share-e2e-release-detail.ts`](../../../src/lib/public-share-e2e-release-detail.ts), not MSW factories).
