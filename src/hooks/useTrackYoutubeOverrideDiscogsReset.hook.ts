"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type { TrackYoutubeOverrideTarget } from "src/components/TrackYoutubeOverrideDialog/TrackYoutubeOverrideDialog.component";
import {
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_CLEARED_TOAST,
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_FETCH_ERROR_TOAST,
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_SUCCESS_TOAST,
  TRACK_YOUTUBE_OVERRIDE_SAVE_ERROR_TOAST,
} from "src/constants/trackYoutubeOverrideCopy.constants";
import { useSaveTrackYoutubeOverrideMutation } from "src/hooks/mutations/useTrackStatsMutations";
import type { UserTrackYoutubeOverrideBody } from "src/lib/validation/userTrack.schemas";
import { resolveDiscogsEmbedForPlaylistTrack } from "src/utils/buildPlaylistTrackYoutubeOverrideTarget";
import { toast } from "src/utils/toast";

export const useTrackYoutubeOverrideDiscogsReset = ({
  target,
  open,
  buildMutationBody,
  onSaved,
  onClose,
}: {
  target: TrackYoutubeOverrideTarget | null;
  open: boolean;
  buildMutationBody: (
    youtubeId: string | null,
  ) => UserTrackYoutubeOverrideBody | null;
  onSaved?: (youtubeId: string | null) => void;
  onClose: () => void;
}) => {
  const queryClient = useQueryClient();
  const { mutate: saveOverride, isPending: isSavePending } =
    useSaveTrackYoutubeOverrideMutation();
  const [isFetchingDiscogs, setIsFetchingDiscogs] = useState(false);

  const discogsReleaseId = target?.discogsReleaseId ?? null;
  const canResetToDiscogs = discogsReleaseId != null && open;

  const resetToDiscogsMatch = useCallback(async () => {
    if (discogsReleaseId == null || !target) {
      return;
    }

    setIsFetchingDiscogs(true);

    try {
      const youtubeId = await resolveDiscogsEmbedForPlaylistTrack(queryClient, {
        discogs_release_id: discogsReleaseId,
        track_position: target.trackPosition,
      });

      const body = buildMutationBody(youtubeId);

      if (!body) {
        return;
      }

      saveOverride(body, {
        onSuccess: () => {
          onSaved?.(youtubeId);

          if (youtubeId) {
            toast.success(TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_SUCCESS_TOAST);
          } else {
            toast.success(TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_CLEARED_TOAST);
          }

          onClose();
        },
        onError: () => {
          toast.error(TRACK_YOUTUBE_OVERRIDE_SAVE_ERROR_TOAST);
        },
      });
    } catch {
      toast.error(TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_FETCH_ERROR_TOAST);
    } finally {
      setIsFetchingDiscogs(false);
    }
  }, [
    buildMutationBody,
    discogsReleaseId,
    onClose,
    onSaved,
    queryClient,
    saveOverride,
    target,
  ]);

  return {
    canResetToDiscogs,
    resetToDiscogsMatch,
    isResetToDiscogsPending: isFetchingDiscogs || isSavePending,
  };
};
