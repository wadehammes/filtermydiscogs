import { SITE_GITHUB_URL, SITE_NAME } from "src/constants/siteMetadata";

export const ABOUT_SUPPORT_EMAIL = "noise@filtermydisco.gs";

export const ABOUT_PAGE_BODY =
  "FilterMyDisco.gs is a free companion to Discogs. Your collection stays yours; we sync what you need to search, filter, play, and share crates or playlists.";

export const ABOUT_GITHUB_TILE_TITLE = "Source code";

export const ABOUT_GITHUB_TILE_BODY =
  "Source is public under the Elastic License 2.0. You can read the code, open issues, and send pull requests. You may not offer this app as a hosted or managed service to others.";

export const ABOUT_ELASTIC_LICENSE_URL =
  "https://www.elastic.co/licensing/elastic-license";

export const ABOUT_GITHUB_LICENSE_URL = `${SITE_GITHUB_URL}/blob/staging/LICENSE`;

export const ABOUT_WHY_HEADING = "Why";

export const ABOUT_WHY_PARAGRAPHS = [
  "I took a break from DJing and collecting for a few years. When I came back, my collection felt overwhelming before I even put on a record. It has always lived in Discogs, but using it there for filtering and discovering hit a wall fast: it lacked the basic features I needed to dig deep and find the releases I had long forgotten about.",
  "I built FilterMyDisco.gs for that. Same Discogs collection underneath, but the point is the listening session: narrow what you have, ask in your own words when that is faster than clicking around, and stay with the music while you keep exploring. If you have ever opened your collection and still not known what to play, I built this for you. Happy digging.",
] as const;

export const ABOUT_WHY_SIGNOFF = `-- Wade, Creator of ${SITE_NAME}`;

export const ABOUT_LEGAL_TILE_BODY =
  "Terms, privacy, software license, cookies, and delete account.";

export const ABOUT_DONATION_BODY =
  "The app is free and solo-maintained. One-time donations cover hosting and ongoing development.";

export const ABOUT_GITHUB_LINKS = {
  repo: SITE_GITHUB_URL,
  discussions: `${SITE_GITHUB_URL}/discussions`,
  issues: `${SITE_GITHUB_URL}/issues`,
} as const;

export const ABOUT_DATA_DELETION_ITEMS = [
  "All auth tokens and session cookies",
  "Every crate, playlist, and their release or track membership (permanent Postgres delete)",
  "In-app playback stats (per-track play and listen counts on our server)",
  "Saved account preferences, saved views, filter memory, playback settings, Collection Ask reports you submit, and email contact (including marketing opt-in, any unconfirmed address, and in-progress email verification)",
  "Local preferences, recent Collection Ask prompts, playback queue, and IndexedDB collection cache",
] as const;
