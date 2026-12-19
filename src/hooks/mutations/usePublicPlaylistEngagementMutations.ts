import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "src/api/urls";
import { useAuth } from "src/context/auth.context";
import { reportPublicShareClientFailure } from "src/lib/sentry/reportPublicShareClientFailure";
import type { PublicPlaylistEngagementResponse } from "src/types/playlist.types";
import { patchPublicPlaylistShareStatsInQueryCache } from "src/utils/publicPlaylistShareStatsQueryCache";

const usePublicPlaylistEngagementMutation = (
  mutationFn: (playlistId: string) => Promise<PublicPlaylistEngagementResponse>,
  operation: "record_view" | "record_play",
) => {
  const queryClient = useQueryClient();
  const {
    state: { userId },
  } = useAuth();

  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: (response, playlistId) => {
      patchPublicPlaylistShareStatsInQueryCache(
        queryClient,
        playlistId,
        response.shareStats,
        userId,
      );
    },
    onError: (error, playlistId) => {
      reportPublicShareClientFailure("public_playlist", operation, error, {
        playlistId,
      });
    },
  });
};

export const useRecordPublicPlaylistViewMutation = () =>
  usePublicPlaylistEngagementMutation(
    api.recordPublicPlaylistView,
    "record_view",
  );

export const useRecordPublicPlaylistPlayMutation = () =>
  usePublicPlaylistEngagementMutation(
    api.recordPublicPlaylistPlay,
    "record_play",
  );
