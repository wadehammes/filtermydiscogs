# Public share touchpoints

Hub: [user-touchpoints.md](../user-touchpoints.md). Guide: [public-sharing.md](../feature-guides/public-sharing.md). Specs: [`public-crate.spec.ts`](../../../e2e/public-crate.spec.ts), [`public-playlist.spec.ts`](../../../e2e/public-playlist.spec.ts).

| Touchpoint | Happy path | Edge / anti-pattern | E2E |
| ---------- | ---------- | ------------------- | --- |
| `/crate/[id]` demo | Grid without login | Unknown / private id → unavailable page | load: `public-crate`; unavailable **gap** |
| Public crate card | Opens `fmdPublicReleaseModal` + tracklist | Stale OAuth cookie still uses `publicShare=1` | `public-crate` modal smoke |
| Public crate play | Play a track from the modal | Play with no embed | **gap** |
| `/playlist/[id]` demo | Tracklist without login | Partial batch map; 503 then art | `public-playlist` |
| Playlist Play All | Dock starts | Play All with empty playable set | `public-playlist` |
| Playlist row play | Elapsed advances | Rapid row clicks land on last pick | `public-playlist` |
| Playlist row switch | Now-playing follows the new row | Click active row pauses | `public-playlist` |
| Playlist Next | After Play All, Next advances | Two Next steps; shared demo upload | `public-playlist` |
| Playlist artwork | Opens public release modal | Missing art pulse then hydrate | modal smoke; art **gap** as user wait |
| Report wrong video | Report dialog from a row | Report while paused | **gap** |
| `/release/[id]` | Listen page, Play All, tracklist | Invalid id; Discogs 404; retry after error | **gap** (SSR Discogs; no e2e demo loader) |
| Public release row play | Dock plays | Play All then Next | **gap** |
| Signed-in visitor on share URL | Same playback shell | Owner vs listener chrome | **gap** |
| Share unavailable home / demo links | Return home or open demo | | **gap** |

Public crate/playlist demo ids work only when `NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1`. `/release/[id]` currently SSR-fetches Discogs and has no matching e2e loader.
