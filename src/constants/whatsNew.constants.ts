export const WHATS_NEW_SHORTCUT_PLACEHOLDER = "%shortcut%";

export type WhatsNewBulletBadge = "new" | "fixed" | "improved" | "removed";

export const WHATS_NEW_BULLET_BADGE_LABEL: Record<WhatsNewBulletBadge, string> =
  {
    new: "New",
    fixed: "Fixed",
    improved: "Improved",
    removed: "Removed",
  };

export type WhatsNewBullet = {
  id: string;
  text: string;
  badge: WhatsNewBulletBadge;
};

export type WhatsNewRelease = {
  version: string;
  highlights: readonly WhatsNewBullet[];
};

export const WHATS_NEW_NAV_LABEL = "What's New?";

export const WHATS_NEW_MODAL_TITLE = "What's New";

export const WHATS_NEW_OPEN_QUERY_PARAM = "whatsnew";

export const WHATS_NEW_OPEN_QUERY_VALUE = "1";

export const WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY =
  "fmd:whats-new-open-after-reload";

export const WHATS_NEW_OTHER_IMPROVEMENTS =
  "Other bug fixes and performance improvements";

export const resolveWhatsNewBulletText = (
  bullet: WhatsNewBullet,
  shortcutLabel: string,
): string =>
  bullet.text.includes(WHATS_NEW_SHORTCUT_PLACEHOLDER)
    ? bullet.text.replaceAll(WHATS_NEW_SHORTCUT_PLACEHOLDER, shortcutLabel)
    : bullet.text;

export const WHATS_NEW_RELEASES: readonly WhatsNewRelease[] = [
  {
    version: "v2026.12.23",
    highlights: [
      {
        id: "collection-grid-pagination",
        badge: "new",
        text: "Collection: browse your grid 50 releases at a time with header and footer page controls, ?page= in the URL for bookmarks and browser back/forward, and tap the page counter to jump straight to another page.",
      },
    ],
  },
  {
    version: "v2026.12.22",
    highlights: [
      {
        id: "playback-modal-dock-embed-sync",
        badge: "fixed",
        text: "Playback: starting or switching tracks from the release modal stays in sync with the YouTube embed and dock scrubber, including right after a deploy or refresh.",
      },
      {
        id: "playlists-public-and-queue-load",
        badge: "fixed",
        text: "Playlists: tapping a track on a public shared playlist plays from that row; the queue no longer skips ahead while your collection is still loading.",
      },
      {
        id: "release-modal-similar-loading-shell",
        badge: "improved",
        text: "Release modal: Similar in your collection shows a steady loading state until pagination finishes, instead of flickering partial matches.",
      },
    ],
  },
  {
    version: "v2026.12.19",
    highlights: [
      {
        id: "playlist-usertrack-youtube",
        badge: "improved",
        text: "Playlists: tracks you add from a release save their YouTube match; edit a row's video from the drawer menu; playlist playback works even when that release is not in your loaded collection.",
      },
      {
        id: "playback-dock-next-prefetch",
        badge: "fixed",
        text: "Playback: pressing Next in the dock no longer leaves the clock and scrub stuck when the upcoming video was prefetched ahead of what you hear.",
      },
      {
        id: "crate-layout-release-row-grid",
        badge: "fixed",
        text: "Crates: release rows on your layout page line up again, with notes in the middle and bag/remove actions on the right.",
      },
    ],
  },
  {
    version: "v2026.12.17",
    highlights: [
      {
        id: "playback-dock-progress-play-all",
        badge: "fixed",
        text: "Playback: after a refresh, Play All, collection tracklist play, and the dock clock/scrub stay in sync with the YouTube embed instead of hanging or skipping as unavailable.",
      },
    ],
  },
  {
    version: "v2026.12.15",
    highlights: [
      {
        id: "public-crate-release-tracklist",
        badge: "fixed",
        text: "Public crate pages: opening a release from a shared link shows the full tracklist again, including when you are still signed in.",
      },
      {
        id: "public-share-release-modal-layout",
        badge: "fixed",
        text: "Public crate and playlist shares: release modals size and stack correctly above the mini player on mobile.",
      },
      {
        id: "public-share-release-loading",
        badge: "improved",
        text: "Public release pages: release details keep loading when an outdated sign-in cookie would previously have blocked the request.",
      },
    ],
  },
  {
    version: "v2026.12.13",
    highlights: [
      {
        id: "accessibility-improvements",
        badge: "improved",
        text: "Accessibility: screen reader names match on-screen labels across main nav, release tracks, the mini player, dashboard collection filters, and playback volume; active nav tabs, What's New badges, and the account Theme menu are easier to read in light and dark mode.",
      },
      {
        id: "public-playlist-voting-removed",
        badge: "removed",
        text: "Public playlists: track thumbs up and down are no longer on the share page; playlist Stats in the drawer shows views and plays only.",
      },
    ],
  },
  {
    version: "v2026.12.05",
    highlights: [
      {
        id: "collection-ask-reliability",
        badge: "improved",
        text: `Ask (${WHATS_NEW_SHORTCUT_PLACEHOLDER}): fewer failed interprets when the primary AI model is unavailable; filter and set-list requests can fall back automatically.`,
      },
    ],
  },
  {
    version: "v2026.12.04",
    highlights: [
      {
        id: "release-preview-listen-attribution",
        badge: "fixed",
        text: "Release modal: playing an extra release video (not matched to a track) records listens on that video, not the first album track; listen counts show on those rows when signed in.",
      },
    ],
  },
  {
    version: "v2026.12.03",
    highlights: [
      {
        id: "track-view-on-youtube",
        badge: "new",
        text: "Release track menu: View on YouTube opens the matched video in a new tab when one is linked.",
      },
      {
        id: "release-modal-open",
        badge: "improved",
        text: "Release modal: opens faster when browsing your collection.",
      },
      {
        id: "ask-set-list-listening-briefs",
        badge: "improved",
        text: "Ask set lists: improved matching for mood and style briefs.",
      },
      {
        id: "collection-refetch-cache",
        badge: "improved",
        text: "Collection keeps your cached grid when a background sync fails; errors only when nothing is loaded yet.",
      },
      {
        id: "discogs-partial-batch",
        badge: "improved",
        text: "When Discogs rate-limits, release detail batches can still return partial results instead of failing entirely.",
      },
      {
        id: "release-modal-mobile-stack",
        badge: "fixed",
        text: "Release modal sizing, stacking above the mobile crate drawer, sticky crate packing header, and playback dock clearance.",
      },
    ],
  },
  {
    version: "v2026.11.29",
    highlights: [
      {
        id: "collection-command-pick-report",
        badge: "new",
        text: "Ask set lists: Report pick on each row when role, fit, or brief is wrong. Reports train Ask on your collection. Notes optional.",
      },
    ],
  },
  {
    version: "v2026.11.28",
    highlights: [
      {
        id: "collection-command-set-list",
        badge: "new",
        text: `Ask (${WHATS_NEW_SHORTCUT_PLACEHOLDER}): describe a DJ-style set, review the ordered preview, and create a set crate in one step.`,
      },
      {
        id: "collection-command-set-crate-loading",
        badge: "improved",
        text: "Ask: creating a set crate shows progress while each release is added.",
      },
      {
        id: "mobile-dock-in-scroll",
        badge: "fixed",
        text: "Mobile collection: the playback bar lives in the release scroll column (sticky at the bottom of that list) instead of a fixed overlay on the whole screen. Use the header control to hide it.",
      },
      {
        id: "landing-public-polish",
        badge: "improved",
        text: "Landing and public share: mobile layout polish and clearer collection wording on small screens.",
      },
    ],
  },
  {
    version: "v2026.11.27",
    highlights: [
      {
        id: "whats-new-modal",
        badge: "new",
        text: "What's New? in the account menu lists each release. After a deploy refresh, the dialog may open once if you have not seen the latest notes.",
      },
      {
        id: "collection-command-palette",
        badge: "new",
        text: `Ask (${WHATS_NEW_SHORTCUT_PLACEHOLDER}, filters bar, or mobile header): describe filters, then apply them, save a view, or create a crate.`,
      },
      {
        id: "facet-excludes",
        badge: "new",
        text: "Genre & Style, Format Type, and Release Year: row Exclude → Not chips on the filter bar and mobile drawer. Ask accepts genre & style negation. Release year is include or exclude, not both; other facets cannot include and exclude the same value.",
      },
      {
        id: "collection-radio-removed",
        badge: "removed",
        text: "Collection radio is off for now. I may ship a revised version later.",
      },
      {
        id: "mobile-playback-header-dock",
        badge: "improved",
        text: "Mobile: hide the playback bar; play and pause remain in the header.",
      },
    ],
  },
  {
    version: "v2026.11.26",
    highlights: [
      {
        id: "mosaic-export-menus",
        badge: "new",
        text: "Export a mosaic from crate and playlist menus.",
      },
      {
        id: "bottom-drawer-footers",
        badge: "improved",
        text: "Mobile drawer footers match Queue, Play, and More.",
      },
      {
        id: "collection-load-cache",
        badge: "improved",
        text: "Collection opens faster with smoother filters, sidebar, and cover art while sync runs.",
      },
    ],
  },
  {
    version: "v2026.11.25",
    highlights: [
      {
        id: "marketing-email-verification",
        badge: "fixed",
        text: "Marketing mail needs a verified email in Settings.",
      },
      {
        id: "toast-manager",
        badge: "improved",
        text: "Promotional toasts share one manager so support and email prompts do not fight for space.",
      },
    ],
  },
  {
    version: "v2026.11.24",
    highlights: [
      {
        id: "mono-font-spots",
        badge: "improved",
        text: "Mono type in more labels and meta lines across the app.",
      },
    ],
  },
  {
    version: "v2026.11.23",
    highlights: [
      {
        id: "resend-errors",
        badge: "improved",
        text: "Clearer errors when verification or welcome email fails to send.",
      },
    ],
  },
  {
    version: "v2026.11.22",
    highlights: [
      {
        id: "welcome-email-login",
        badge: "fixed",
        text: "Welcome email runs reliably after login when your account is eligible.",
      },
    ],
  },
  {
    version: "v2026.11.19",
    highlights: [
      {
        id: "image-skeletons",
        badge: "improved",
        text: "Skeleton placeholders while cover art loads.",
      },
    ],
  },
  {
    version: "v2026.11.18",
    highlights: [
      {
        id: "public-playlist-ssr",
        badge: "improved",
        text: "Public playlists paint from database snapshots before Discogs catches up.",
      },
      {
        id: "discogs-throttle",
        badge: "improved",
        text: "Collection fetches win over background batch jobs when rate limits bite.",
      },
    ],
  },
  {
    version: "v2026.11.16",
    highlights: [
      {
        id: "build-version-poll",
        badge: "fixed",
        text: "Client refresh after deploy detects new builds sooner.",
      },
    ],
  },
  {
    version: "v2026.11.15",
    highlights: [
      {
        id: "bottom-drawer-render",
        badge: "fixed",
        text: "Mobile bottom drawer renders consistently when opened.",
      },
    ],
  },
  {
    version: "v2026.11.14",
    highlights: [
      {
        id: "similar-toolbar-mobile",
        badge: "new",
        text: "Sticky similar-release actions on mobile release pages.",
      },
    ],
  },
  {
    version: "v2026.11.12",
    highlights: [
      {
        id: "release-performance",
        badge: "improved",
        text: "Collection and release views feel snappier on large libraries.",
      },
    ],
  },
  {
    version: "v2026.11.10",
    highlights: [
      {
        id: "create-crate-409",
        badge: "fixed",
        text: "Creating a crate no longer errors when the name already exists.",
      },
    ],
  },
  {
    version: "v2026.11.06",
    highlights: [
      {
        id: "public-release-pages",
        badge: "new",
        text: "Public release pages anyone can open from a link.",
      },
      {
        id: "mobile-release-page",
        badge: "improved",
        text: "Mobile release layout polish.",
      },
    ],
  },
  {
    version: "v2026.11.05",
    highlights: [
      {
        id: "public-crate-header",
        badge: "fixed",
        text: "Public crate header spacing on small screens.",
      },
    ],
  },
  {
    version: "v2026.11.03",
    highlights: [
      {
        id: "sort-titles",
        badge: "improved",
        text: "Sort options show clearer titles in menus.",
      },
    ],
  },
  {
    version: "v2026.11.01",
    highlights: [
      {
        id: "public-playlist-qa",
        badge: "improved",
        text: "Public playlist share pages behave more like owner playlists.",
      },
    ],
  },
  {
    version: "v2026.10.27",
    highlights: [
      {
        id: "playlist-share-stats",
        badge: "new",
        text: "View and play counts on public playlist share links.",
      },
    ],
  },
  {
    version: "v2026.10.25-9",
    highlights: [
      {
        id: "public-share-revalidate",
        badge: "improved",
        text: "Public crates and playlists refresh shared cache more reliably.",
      },
    ],
  },
  {
    version: "v2026.10.25",
    highlights: [
      {
        id: "playlist-drawer-padding",
        badge: "fixed",
        text: "Playlist drawer padding with the mini player visible.",
      },
    ],
  },
  {
    version: "v2026.10.23",
    highlights: [
      {
        id: "player-bar-add",
        badge: "fixed",
        text: "Add-to-queue control on the playback bar works when expected.",
      },
    ],
  },
  {
    version: "v2026.10.22",
    highlights: [
      {
        id: "playlist-qa",
        badge: "improved",
        text: "Playlist drawer and playback edge cases from QA passes.",
      },
    ],
  },
  {
    version: "v2026.10.19",
    highlights: [
      {
        id: "admin-playback-stats",
        badge: "new",
        text: "Admin dashboard playback stats for support and debugging.",
      },
    ],
  },
  {
    version: "v2026.10.17",
    highlights: [
      {
        id: "queue-advance-regression",
        badge: "fixed",
        text: "Background queue advances correctly after a regression.",
      },
    ],
  },
  {
    version: "v2026.10.16",
    highlights: [
      {
        id: "watchdog-play-next",
        badge: "fixed",
        text: "Watchdog no longer skips the next track when embeds load slowly.",
      },
    ],
  },
  {
    version: "v2026.10.15",
    highlights: [
      {
        id: "card-hover-paint",
        badge: "improved",
        text: "Less paint work when hovering release cards and crate controls.",
      },
    ],
  },
  {
    version: "v2026.10.14",
    highlights: [
      {
        id: "next-production-hardening",
        badge: "improved",
        text: "Hardened production Next.js config and headers.",
      },
    ],
  },
  {
    version: "v2026.10.13",
    highlights: [
      {
        id: "release-loading-shell",
        badge: "fixed",
        text: "Release modal shell while detail loads.",
      },
    ],
  },
  {
    version: "v2026.10.12",
    highlights: [
      {
        id: "sentry-copy",
        badge: "improved",
        text: "Clearer copy in the bug report dialog.",
      },
    ],
  },
  {
    version: "v2026.10.11",
    highlights: [
      {
        id: "sentry-feedback",
        badge: "improved",
        text: "Bug report flow and screenshots behave more reliably.",
      },
    ],
  },
  {
    version: "v2026.10.10",
    highlights: [
      {
        id: "sentry-config",
        badge: "fixed",
        text: "Sentry client config loads in production builds.",
      },
    ],
  },
  {
    version: "v2026.10.08",
    highlights: [
      {
        id: "delete-account",
        badge: "improved",
        text: "Delete account flow with clearer confirmation and data wipe.",
      },
    ],
  },
  {
    version: "v2026.10.01",
    highlights: [
      {
        id: "collection-fetch-error",
        badge: "fixed",
        text: "Collection fetch errors surface without breaking the page.",
      },
    ],
  },
  {
    version: "v2026.09.30",
    highlights: [
      {
        id: "on-this-day-order",
        badge: "fixed",
        text: "On this day dashboard ordering matches the selected range.",
      },
    ],
  },
  {
    version: "v2026.09.27",
    highlights: [
      {
        id: "pip-queue-end",
        badge: "fixed",
        text: "Queue keeps playing when picture-in-picture closes.",
      },
    ],
  },
  {
    version: "v2026.09.26",
    highlights: [
      {
        id: "ui-tweaks",
        badge: "improved",
        text: "Miscellaneous spacing and control polish.",
      },
    ],
  },
  {
    version: "v2026.09.24-5",
    highlights: [
      {
        id: "queue-new-release",
        badge: "fixed",
        text: "Starting a new release does not leave the queue in a bad state.",
      },
    ],
  },
  {
    version: "v2026.09.24",
    highlights: [
      {
        id: "login-style",
        badge: "improved",
        text: "Login page layout and copy refresh.",
      },
    ],
  },
  {
    version: "v2026.09.22",
    highlights: [
      {
        id: "up-next-duplicate",
        badge: "fixed",
        text: "Up next no longer duplicates the same track.",
      },
    ],
  },
  {
    version: "v2026.09.20",
    highlights: [
      {
        id: "background-skip-watchdog",
        badge: "fixed",
        text: "Background playback skip watchdog tracks embed state better.",
      },
    ],
  },
  {
    version: "v2026.09.18-13",
    highlights: [
      {
        id: "custom-fields",
        badge: "new",
        text: "Custom collection field improvements in filters and cards.",
      },
    ],
  },
  {
    version: "v2026.09.18",
    highlights: [
      {
        id: "rating-save-invalidate",
        badge: "fixed",
        text: "Collection ratings refresh after you save in the release modal.",
      },
    ],
  },
  {
    version: "v2026.09.17",
    highlights: [
      {
        id: "youtube-skip-toast",
        badge: "improved",
        text: "Toasts when YouTube skips private or missing tracks.",
      },
      {
        id: "player-loading-overlay",
        badge: "improved",
        text: "Loading overlay while the embed prepares.",
      },
    ],
  },
  {
    version: "v2026.09.16",
    highlights: [
      {
        id: "pip-queue-close",
        badge: "fixed",
        text: "Queue playback survives closing picture-in-picture.",
      },
      {
        id: "queue-add-polish",
        badge: "improved",
        text: "Smoother add-to-queue and similar-tail behavior.",
      },
    ],
  },
  {
    version: "v2026.09.15",
    highlights: [
      {
        id: "crate-selector-resize",
        badge: "improved",
        text: "Crate selector layout when the drawer is narrow.",
      },
    ],
  },
  {
    version: "v2026.09.13",
    highlights: [
      {
        id: "discogs-queue-throttle",
        badge: "fixed",
        text: "Discogs rate limits interrupt queue fetches less often.",
      },
    ],
  },
  {
    version: "v2026.09.12",
    highlights: [
      {
        id: "skeleton-pulse",
        badge: "fixed",
        text: "Skeleton pulse animation regression on loading cards.",
      },
    ],
  },
  {
    version: "v2026.09.11",
    highlights: [
      {
        id: "highlighted-card",
        badge: "fixed",
        text: "Random and filtered highlight cards render correctly again.",
      },
    ],
  },
  {
    version: "v2026.09.10",
    highlights: [
      {
        id: "cache-loading",
        badge: "improved",
        text: "Collection cache loading strategy and UI fixes.",
      },
    ],
  },
  {
    version: "v2026.09.09",
    highlights: [
      {
        id: "favicon",
        badge: "fixed",
        text: "Favicon and app icons load on all routes.",
      },
    ],
  },
  {
    version: "v2026.09.04",
    highlights: [
      {
        id: "drawer-height-mobile",
        badge: "fixed",
        text: "Drawer height on phones with the mini player open.",
      },
    ],
  },
  {
    version: "v2026.09.03",
    highlights: [
      {
        id: "video-playback",
        badge: "fixed",
        text: "YouTube playback regressions from dependency updates.",
      },
    ],
  },
  {
    version: "v17.23.0",
    highlights: [
      {
        id: "scroll-jank",
        badge: "fixed",
        text: "Janky scrolling on collection and crate views.",
      },
    ],
  },
  {
    version: "v17.21.2",
    highlights: [
      {
        id: "rating-decimal",
        badge: "improved",
        text: "Half-star ratings display consistently.",
      },
    ],
  },
  {
    version: "v17.20.0",
    highlights: [
      {
        id: "stripe-donation",
        badge: "new",
        text: "Optional Stripe donation on About and in Settings.",
      },
    ],
  },
  {
    version: "v17.17.6",
    highlights: [
      {
        id: "track-bpm-key",
        badge: "new",
        text: "Track BPM and key on release detail when Discogs provides them.",
      },
    ],
  },
  {
    version: "v17.17.0",
    highlights: [
      {
        id: "saved-views",
        badge: "new",
        text: "Saved filter views on the collection page.",
      },
    ],
  },
  {
    version: "v17.15.13",
    highlights: [
      {
        id: "security-audit",
        badge: "improved",
        text: "Security and dependency hardening across the stack.",
      },
    ],
  },
] as const;

export const WHATS_NEW_LATEST_VERSION = WHATS_NEW_RELEASES[0]?.version ?? "";
