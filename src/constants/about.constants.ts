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
  "I stepped away from DJing and collecting for a while. When I came back, Discogs had every release cataloged, but opening my collection felt overwhelming. It is not built for the digging I wanted, and I'd scroll past records I forgot I owned without playing them.",
  "I built FilterMyDisco.gs for that. I wanted to narrow my collection with more granular filtering controls into a short list worth listening to, surface records I'd forgotten I owned, and keep listening from a queue while I browse. I hope it helps you too.",
] as const;

export const ABOUT_WHY_SIGNOFF = `-- Wade, Creator of ${SITE_NAME}`;

export const ABOUT_LEGAL_TILE_BODY =
  "Terms, privacy, software license, cookies, and delete account.";

export const ABOUT_DONATION_BODY =
  "The app is free. One-time donations cover hosting and ongoing development.";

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
