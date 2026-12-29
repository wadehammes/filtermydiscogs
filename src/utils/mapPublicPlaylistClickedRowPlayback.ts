import type { DiscogsRelease } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import { resolvePlaylistTrackToQueueItem } from "src/utils/playlistPlayback";

const publicPlaylistQueueYoutubeOmitOverride = {
  omitRowYoutubeWhenReleaseInMap: false,
};

export type PublicPlaylistClickedRowPlayback = {
  startItem: PlaybackQueueItem;
  upcomingQueue: PlaybackQueueItem[];
};

export type MapPublicPlaylistClickedRowPlaybackParams = {
  orderedTracks: PlaylistTrackRow[];
  clickedTrackKey: string;
  releases: DiscogsRelease[];
};

export type MapPublicPlaylistPlayAllPlaybackParams = {
  orderedTracks: PlaylistTrackRow[];
  releases: DiscogsRelease[];
};

type MapRemainingPayloadRowsParams = {
  orderedTracks: PlaylistTrackRow[];
  startIndex: number;
  releases: DiscogsRelease[];
};

const mapRemainingPayloadRows = ({
  orderedTracks,
  startIndex,
  releases,
}: MapRemainingPayloadRowsParams): PlaybackQueueItem[] => {
  const upcomingQueue: PlaybackQueueItem[] = [];

  for (let index = startIndex + 1; index < orderedTracks.length; index += 1) {
    const row = orderedTracks[index];

    if (!row) {
      continue;
    }

    const item = resolvePlaylistTrackToQueueItem(
      row,
      releases,
      publicPlaylistQueueYoutubeOmitOverride,
    );

    if (item) {
      upcomingQueue.push(item);
    }
  }

  return upcomingQueue;
};

export const mapPublicPlaylistClickedRowPlayback = ({
  orderedTracks,
  clickedTrackKey,
  releases,
}: MapPublicPlaylistClickedRowPlaybackParams): PublicPlaylistClickedRowPlayback | null => {
  const startIndex = orderedTracks.findIndex(
    (row) => row.track_key === clickedTrackKey,
  );
  const startRow = orderedTracks[startIndex];

  if (startIndex < 0 || !startRow) {
    return null;
  }

  const startItem = resolvePlaylistTrackToQueueItem(
    startRow,
    releases,
    publicPlaylistQueueYoutubeOmitOverride,
  );

  if (!startItem) {
    return null;
  }

  return {
    startItem,
    upcomingQueue: mapRemainingPayloadRows({
      orderedTracks,
      startIndex,
      releases,
    }),
  };
};

export const mapPublicPlaylistPlayAllPlayback = ({
  orderedTracks,
  releases,
}: MapPublicPlaylistPlayAllPlaybackParams): PublicPlaylistClickedRowPlayback | null => {
  for (const row of orderedTracks) {
    const mapped = mapPublicPlaylistClickedRowPlayback({
      orderedTracks,
      clickedTrackKey: row.track_key,
      releases,
    });

    if (mapped) {
      return mapped;
    }
  }

  return null;
};
