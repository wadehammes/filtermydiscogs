import type { DiscogsRelease } from "src/types";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import { resolveDiscogsReleaseIdForPlaylistTrack } from "src/utils/discogsReleaseArt";
import { findTrackIndexByPosition } from "src/utils/releasePlayback";
import { parseTrackDurationToSeconds } from "src/utils/releasePlaybackTrackVideoMatching";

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

const formatPlaylistDurationClock = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    const paddedMinutes = minutes.toString().padStart(2, "0");
    const paddedSeconds = seconds.toString().padStart(2, "0");

    return `${hours}:${paddedMinutes}:${paddedSeconds}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

export const formatPlaylistTracksTotalDuration = ({
  tracks,
  durationByTrackKey,
}: {
  tracks: PlaylistTrackRow[];
  durationByTrackKey: Map<string, string>;
}): string | null => {
  let totalSeconds = 0;
  let countedTracks = 0;

  for (const track of tracks) {
    const durationSeconds = parseTrackDurationToSeconds(
      durationByTrackKey.get(track.track_key),
    );

    if (durationSeconds === null) {
      continue;
    }

    totalSeconds += durationSeconds;
    countedTracks += 1;
  }

  if (countedTracks === 0) {
    return null;
  }

  return formatPlaylistDurationClock(totalSeconds);
};
