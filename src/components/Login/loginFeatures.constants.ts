export type LoginFeature = {
  eyebrow: string;
  title: string;
  description: string;
  imageBase?: string;
  imageAlt?: string;
  themeIndependent?: boolean;
};

export const LOGIN_FEATURES: LoginFeature[] = [
  {
    eyebrow: "Filter",
    title: "Search and filter your collection",
    description:
      "Filter by genre, style, format, and year, or leave categories out. Search, saved views, random shuffle, in-app preview, queues, playlists, and notes synced with Discogs.",
    imageBase: "releases",
    imageAlt:
      "Collection page with search, filters, saved views, tracklist, in-app player, and release cards",
  },
  {
    eyebrow: "Ask",
    title: "Collection Ask",
    description:
      "Describe what you want in natural language: filters, a saved view, a crate, or a DJ-style set list from your collection.",
    imageBase: "ask",
    imageAlt: "Collection Ask with a natural language prompt",
  },
  {
    eyebrow: "Insights",
    title: "Collection insights dashboard",
    description:
      "Milestones, style evolution, and growth charts, plus on-this-day adds and a weekly recap. See which releases show up in the most crates and which tracks you play most.",
    imageBase: "dashboard",
    imageAlt:
      "Collection insights dashboard with stats, charts, on-repeat leaders, and milestones",
  },
  {
    eyebrow: "Playlists",
    title: "Build and share playlists",
    description:
      "Pull tracks from across your collection into a playlist. Reorder, play through the in-app queue, and publish a public page. Listeners can hit play without signing in.",
    imageBase: "playlist",
    imageAlt:
      "Public playlist page with a cover collage, Play All, and a numbered track list",
  },
  {
    eyebrow: "Crates",
    title: "Organize and share crates",
    description:
      "Build crates for gigs, themed lists, or favorites. Stage albums while you browse, then reorder, add sections, set notes, and check off gig packing. Publish a public page when you want someone else to browse your picks.",
    imageBase: "crates",
    imageAlt:
      "Crate page with drag reorder, section groups, set notes, and gig packing checklist",
  },
  {
    eyebrow: "Mosaics",
    title: "Cover-art mosaics",
    description:
      "Build a cover-art collage from your Discogs collection, a crate, or playlist: a collection visualizer for social or print. Pick a size and export JPEG or PNG.",
    imageBase: "mosaic",
    imageAlt:
      "Cover-art mosaic grid generated from a collection of release artwork",
    themeIndependent: true,
  },
];
