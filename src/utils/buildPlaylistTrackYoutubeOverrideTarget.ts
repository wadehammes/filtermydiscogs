import type { TrackYoutubeOverrideTarget } from "src/components/TrackYoutubeOverrideDialog/TrackYoutubeOverrideDialog.component";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import { definedProps } from "src/utils/definedProps";

export const buildPlaylistTrackYoutubeOverrideTarget = (
  track: PlaylistTrackRow,
): TrackYoutubeOverrideTarget => {
  const trimmedYoutube = track.youtube_id?.trim() || null;
  const releaseTitle =
    track.release_title?.trim() || track.track_title?.trim() || "";

  return {
    trackKey: track.track_key,
    trackPosition: track.track_position,
    trackTitle: track.track_title,
    instanceId: String(track.instance_id),
    ...definedProps({
      artist: track.artist?.trim() || undefined,
      releaseTitle: releaseTitle || undefined,
      discogsReleaseId: track.discogs_release_id ?? undefined,
    }),
    initialYoutubeId: trimmedYoutube,
    hasDefaultYoutubeEmbed: Boolean(trimmedYoutube),
    initialPreviewVideoId: trimmedYoutube,
  };
};
