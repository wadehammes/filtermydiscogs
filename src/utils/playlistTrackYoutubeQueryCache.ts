import type { QueryClient } from "@tanstack/react-query";
import { PlaylistQueryKeys } from "src/hooks/queries/querykeys.constants";
import type {
  PlaylistDetail,
  PlaylistTrackRow,
} from "src/types/playlist.types";
import { patchTrackStatsInQueryCache } from "src/utils/trackStatsQueryCache";

export const patchPlaylistTrackRowsYoutubeId = (
  tracks: PlaylistTrackRow[],
  trackKey: string,
  youtubeId: string | null,
  youtubeIdUserSet?: boolean,
): PlaylistTrackRow[] =>
  tracks.map((row) =>
    row.track_key === trackKey
      ? {
          ...row,
          youtube_id: youtubeId,
          ...(youtubeIdUserSet !== undefined
            ? { youtube_id_user_set: youtubeIdUserSet }
            : {}),
        }
      : row,
  );

export const patchPlaylistTrackYoutubeInUserPlaylistCaches = (
  queryClient: QueryClient,
  userId: string | number,
  trackKey: string,
  youtubeId: string | null,
  youtubeIdUserSet?: boolean,
): void => {
  queryClient.setQueriesData<PlaylistDetail>(
    { queryKey: [...PlaylistQueryKeys.all(), userId] },
    (previous) => {
      if (!previous?.tracks.some((row) => row.track_key === trackKey)) {
        return previous;
      }

      return {
        ...previous,
        tracks: patchPlaylistTrackRowsYoutubeId(
          previous.tracks,
          trackKey,
          youtubeId,
          youtubeIdUserSet,
        ),
      };
    },
  );
};

export const applyPlaylistTrackYoutubePersistToCaches = (
  queryClient: QueryClient,
  userId: string | number,
  trackKey: string,
  youtubeId: string | null,
  youtubeIdUserSet: boolean,
): void => {
  patchPlaylistTrackYoutubeInUserPlaylistCaches(
    queryClient,
    userId,
    trackKey,
    youtubeId,
    youtubeIdUserSet,
  );
  patchTrackStatsInQueryCache(queryClient, userId, trackKey, (previous) => ({
    ...previous,
    youtube_id: youtubeId,
    youtube_id_user_set: youtubeIdUserSet,
  }));
};

export const findPlaylistTrackRowInUserCaches = (
  queryClient: QueryClient,
  userId: string | number,
  trackKey: string,
): PlaylistTrackRow | null => {
  const entries = queryClient.getQueriesData<PlaylistDetail>({
    queryKey: [...PlaylistQueryKeys.all(), userId],
  });

  for (const [, data] of entries) {
    const row = data?.tracks.find((track) => track.track_key === trackKey);

    if (row) {
      return row;
    }
  }

  return null;
};
