# Workspace touchpoints (crates, playlists, dashboard, mosaic)

Hub: [user-touchpoints.md](../user-touchpoints.md).

| Touchpoint | Happy path | Edge / anti-pattern | E2E |
| ---------- | ---------- | ------------------- | --- |
| `/crates` hub | Default crate card | Empty crate list | `authenticated-crates` |
| `/crates/[id]` | Release list, actions menu | Missing crate id | `authenticated-crates` |
| Crate drawer desktop | Staged releases in sidebar | Close/open panel | `authenticated-crate-drawer` |
| Crate FAB phone | Bottom drawer rows | FAB vs dock vs consent | `authenticated-crate-drawer` |
| Create crate | From card menu → `/crates` | Empty name | `authenticated-create-crate` |
| Packing checklist | Edit crate → mark packed | Unpack | `authenticated-crate-packing` |
| Crate sections | Add, blur-save, remove | Layout migration toast | `authenticated-crate-layout` |
| Crate reorder | Handles on detail | Drag cancel | smoke presence; drag **gap** |
| Share / copy link | Copy public crate URL | Private crate | **gap** |
| Rename / delete crate | From crate actions | Delete last crate | **gap** |
| Remove release from crate | Drawer or detail | Remove while playing | **gap** |
| Playlist drawer | Lists default playlist track | Switch playlist | `authenticated-playlist-drawer` |
| New playlist | Create from selector | Duplicate name | **gap** (MSW has no `POST /api/playlists`) |
| Add track to playlist | From track row menu | Add duplicate track | **gap** |
| Reorder / remove playlist tracks | Drawer row menu | Remove now-playing row | **gap** |
| Playlist share | Copy public URL | | **gap** |
| `/dashboard` | Hero, health, on repeat, crates | Value 503; duplicates modal | `authenticated-dashboard` |
| Dashboard row | Opens release modal | | `authenticated-release-modal-routes` |
| On repeat play | Track button starts dock | | **gap** (section visible only) |
| `/mosaic` | Grid + download | Empty filtered mosaic | `authenticated-mosaic`; modal from tile: `authenticated-release-modal-routes` |
| Mosaic download | Starts generation | Cancel / fail | start: `authenticated-mosaic`; fail **gap** |

Owner crate layout drag-and-drop is asserted in Jest with `@dnd-kit` helpers; e2e currently checks handles exist.
