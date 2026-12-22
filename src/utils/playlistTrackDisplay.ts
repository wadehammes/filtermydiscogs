import type { DiscogsRelease } from "src/types";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import { resolveDiscogsReleaseIdForPlaylistTrack } from "src/utils/discogsReleaseArt";
import { findTrackIndexByPosition } from "src/utils/releasePlayback";

export const resolvePlaylistTrackReleaseMetaLine = (
  track: Pick<PlaylistTrackRow, "release_title">,
  release: DiscogsRelease | null,
): string => {
  const catno = release?.basic_information.labels[0]?.catno?.trim();

  if (catno) {
    return catno;
  }

  return track.release_title?.trim() ?? "";
};

export const resolvePlaylistTrackDurationFromDiscogsDetail = (
  trackPosition: string,
  detail: DiscogsReleaseDetail | null | undefined,
): string | null => {
  if (!detail?.tracklist?.length) {
    return null;
  }

  const index = findTrackIndexByPosition(detail.tracklist, trackPosition);

  if (index < 0) {
    return null;
  }

  const duration = detail.tracklist[index]?.duration?.trim();

  return duration || null;
};

export const buildPlaylistTrackDurationByTrackKey = (
  tracks: PlaylistTrackRow[],
  apiReleaseByInstanceId: Map<string, DiscogsRelease>,
  hydratedReleaseDetails: Map<string, DiscogsReleaseDetail>,
): Map<string, string> => {
  const durations = new Map<string, string>();

  for (const track of tracks) {
    const apiRelease = apiReleaseByInstanceId.get(String(track.instance_id));
    const discogsId = resolveDiscogsReleaseIdForPlaylistTrack(
      track,
      apiRelease,
    );

    if (discogsId === null) {
      continue;
    }

    const detail = hydratedReleaseDetails.get(String(discogsId));
    const duration = resolvePlaylistTrackDurationFromDiscogsDetail(
      track.track_position,
      detail,
    );

    if (duration) {
      durations.set(track.track_key, duration);
    }
  }

  return durations;
};
