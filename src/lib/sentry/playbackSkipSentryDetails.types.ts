import type { YoutubeEmbeddableProbeResult } from "src/utils/probeYoutubeVideoEmbeddable.client";

export type PlaybackSkipSurface =
  | "collection"
  | "dock"
  | "public_playlist"
  | "public_release"
  | "release_modal"
  | "release_preview"
  | "unknown";

export type PlaybackEmbedProbeReport =
  YoutubeEmbeddableProbeResult | "skipped_no_video_id";

export type PlaybackWatchdogSkipKind =
  | "confirm_gate_missing"
  | "hidden_tab"
  | "id_mismatch"
  | "loading_rearmed"
  | "slow_network"
  | "unknown";

export type InfoDeliveryCurrentTimeBucket = "none" | "positive" | "zero";

export type PlaybackQueueLengthBucket = "1" | "2-5" | "6+";

export type PlaybackSkipYoutubeIdSource =
  | "active_embed"
  | "discogs_matched"
  | "unknown"
  | "user_override"
  | "watchdog_ref";
