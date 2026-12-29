# Playback touchpoints

Hub: [user-touchpoints.md](../user-touchpoints.md). Contract: [playback-embed-invariants.md](../playback-embed-invariants.md), [playback-manual-queue.md](../playback-manual-queue.md).

| Touchpoint | Happy path | Edge / anti-pattern | E2E |
| ---------- | ---------- | ------------------- | --- |
| Modal track play | Dock appears, elapsed advances | Modal stays open; first play keeps scrub | `authenticated-playback-queue-advance`, `authenticated-embed-watchdog` |
| Modal track switch | Second upload loads | Switch without closing; browse then close | queue-advance + watchdog |
| Cross-release play | Same persistent iframe cues the new upload and elapsed advances | Phone must not remount YouTube or require a second player start | `authenticated-playback-queue-advance`, `public-playlist` |
| Add all to queue | Mini player visible | Empty playable set | `authenticated-release-playback` |
| Card Add to queue | Manual queue order | Reorder without changing active track | `authenticated-manual-queue-playback` |
| Queue drawer | Upcoming rows in add order | Phone queue UI | `authenticated-playback-queue` (desktop) |
| Dock Next / Previous | Next upload + scrub resync | Same-upload next force-reloads elapsed, including after a delayed detail resolve; onError skip | `authenticated-playback-queue-advance`, `public-playlist` |
| Dock scrub / volume / ±10s | Controls live | Reload restores elapsed; volume persists | `authenticated-playback-dock-controls` |
| Pause sync | Mini player + playlist row follow embed | | `authenticated-playback-transport-sync` |
| Watchdog skip | Unavailable embed skips | Silent, delayed, embed150, playingStateOnly | `authenticated-embed-watchdog` |
| Similar tail | Queue grows without false skip | Partial batch map | `authenticated-similar-queue-playback`, `authenticated-discogs-release-batch-resilience` |
| Similar sidebar | Page 1→2; restore page on reopen | Open peer release | `authenticated-release-modal-similar-pagination` |
| Playlist drawer play | Row/footer play with stale `youtube_id` | Later row wins over slow earlier fetch; unplayable row skip-forwards to the next playable row | `authenticated-playlist-playback` |
| Multi-track playlist | User-set id, Queue, Play, Next | Same-album distinct embeds; refresh then Play All; Next during delayed upcoming enrich | `authenticated-playlist-multi-track` |
| Public playlist transport | See [public-share.md](public-share.md) | Rapid clicks; second row keeps the first upload | `public-playlist` |
| Cross-surface session (signed-in) | Public playlist, release, crate modal, then collection modal; dock Next after each start; same iframe marker survives Collection ↔ Dashboard client nav while playing | Logged-out `PublicSharePlaybackShell` | `authenticated-cross-surface-playback` |
| Escape closes modal | Modal dismisses | Crate menu open needs Close | `authenticated-release-modal-history`; crate-menu Close **gap** |
| Browser Back with modal | URL/modal stay consistent | | `authenticated-release-modal-history` |
| YouTube override | Save a per-track URL | Invalid URL; clear override | **gap** |
| Rating / notes in modal | Persist to Discogs | Offline / 502 | **gap** |
| Mini player open release | Opens modal from dock | | **gap** |
| Hidden tab / background | Embed keeps contract | | **jest** (invariants); e2e **gap** |

Playback regressions from the last few days are already paired with watchdog and queue-advance specs. Remaining gaps are mostly non-transport modal actions and history/keyboard.
