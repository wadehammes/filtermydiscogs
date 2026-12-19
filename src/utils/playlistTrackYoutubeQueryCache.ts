import type { QueryClient } from "@tanstack/react-query";
import { PlaylistQueryKeys } from "src/hooks/queries/querykeys.constants";
import type { PlaylistDetail } from "src/types/playlist.types";

export const patchPlaylistTrackYoutubeInUserPlaylistCaches = (
  queryClient: QueryClient,
  userId: string | number,
  trackKey: string,
  youtubeId: string | null,
): void => {
  queryClient.setQueriesData<PlaylistDetail>(
    { queryKey: [...PlaylistQueryKeys.all(), userId] },
    (previous) => {
      if (!previous?.tracks.some((row) => row.track_key === trackKey)) {
        return previous;
      }

      return {
        ...previous,
        tracks: previous.tracks.map((row) =>
          row.track_key === trackKey ? { ...row, youtube_id: youtubeId } : row,
        ),
      };
    },
  );
};
