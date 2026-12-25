"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { PLAYLIST_TRACK_NOT_PLAYABLE_TOAST } from "src/constants/playlistPlaybackCopy.constants";
import { useAuth } from "src/context/auth.context";
import { useReleasePlayback } from "src/context/releasePlayback.context";
import { useRecordPublicPlaylistPlayMutation } from "src/hooks/mutations/usePublicPlaylistEngagementMutations";
import { useSaveTrackYoutubeOverrideMutation } from "src/hooks/mutations/useTrackStatsMutations";
import { discogsReleaseQueryOptions } from "src/hooks/queries/useDiscogsReleaseQuery";
import { useAllReleases } from "src/hooks/useFilterAtoms.hook";
import { setPlaybackPublicEngagementPlaylistId } from "src/lib/sentry/playbackPublicEngagementPlaylistId.client";
import type { DiscogsRelease } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import {
  createDiscogsEmbedResolver,
  resolvePlaylistTrackRowForDiscogsEmbed,
} from "src/utils/buildPlaylistTrackYoutubeOverrideTarget";
import { definedProps } from "src/utils/definedProps";
import { getQueueItemKey } from "src/utils/playbackQueue";
import { showPlaybackQueueSuccessToast } from "src/utils/playbackQueueToast";
import {
  applyYoutubeVideoIdToQueueItem,
  buildPlaylistUpcomingAfterTrackKey,
  collectPlayablePlaylistEntries,
  findActivePlaylistTrackKey,
  findPlaylistTrackRowForQueueItem,
  orderPlaylistTracks,
  type PlayablePlaylistEntry,
  planPlaylistPlaybackStart,
  resolvePlaylistTrackStartYoutubeVideoIdSync,
  resolvePlaylistTracksToQueueItems,
  resolveUpcomingQueueAfterPlaylistEnrich,
  shouldSyncUpcomingQueueToPlaylistOrder,
} from "src/utils/playlistPlayback";
import { showPlaylistSkippedNotInCollectionToast } from "src/utils/playlistToast";
import {
  buildUserTrackYoutubeOverrideBodyFromPlaylistTrack,
  resolvePlaylistTrackQueueYoutubeVideoId,
  resolveYoutubeIdToSyncOnPlaylistPlay,
} from "src/utils/playlistTrackYoutubePersist";
import {
  applyPlaylistTrackYoutubePersistToCaches,
  findPlaylistTrackRowInUserCaches,
} from "src/utils/playlistTrackYoutubeQueryCache";
import { toast } from "src/utils/toast";

export const usePlaylistPlayback = (options?: {
  releases?: DiscogsRelease[];
  publicEngagementPlaylistId?: string;
}) => {
  const playback = useReleasePlayback();
  const queryClient = useQueryClient();
  const {
    state: { userId },
  } = useAuth();
  const { mutate: saveTrackYoutubeOverride } =
    useSaveTrackYoutubeOverrideMutation();
  const allReleasesFromCollection = useAllReleases();
  const allReleases = options?.releases ?? allReleasesFromCollection;
  const playlistQueueYoutubeOmitOverride = useMemo(
    () => ({
      omitRowYoutubeWhenReleaseInMap: !options?.publicEngagementPlaylistId,
    }),
    [options?.publicEngagementPlaylistId],
  );
  const { mutate: recordPublicPlaylistPlay } =
    useRecordPublicPlaylistPlayMutation();
  const playlistPlaybackGenerationRef = useRef(0);
  const playlistUpcomingSyncGenerationRef = useRef(0);
  const playlistPlayIntentRef = useRef<{
    generation: number;
    trackKey: string;
  } | null>(null);
  const playbackQueueRef = useRef(playback.queue);
  playbackQueueRef.current = playback.queue;

  const beginPlaylistPlaybackGeneration = useCallback(() => {
    const generation = playlistPlaybackGenerationRef.current + 1;
    playlistPlaybackGenerationRef.current = generation;
    return generation;
  }, []);

  const beginPlaylistUpcomingSyncGeneration = useCallback(() => {
    const generation = playlistUpcomingSyncGenerationRef.current + 1;
    playlistUpcomingSyncGenerationRef.current = generation;
    return generation;
  }, []);

  const isCurrentPlaylistPlaybackGeneration = useCallback(
    (generation: number) =>
      generation === playlistPlaybackGenerationRef.current,
    [],
  );

  const isCurrentPlaylistUpcomingSyncGeneration = useCallback(
    (generation: number) =>
      generation === playlistUpcomingSyncGenerationRef.current,
    [],
  );

  const claimPlaylistPlayIntent = useCallback(
    (generation: number, trackKey: string) => {
      playlistPlayIntentRef.current = { generation, trackKey };
    },
    [],
  );

  const isCurrentPlaylistPlayIntent = useCallback(
    (generation: number, trackKey: string) => {
      const intent = playlistPlayIntentRef.current;

      return (
        intent !== null &&
        intent.generation === generation &&
        intent.trackKey === trackKey
      );
    },
    [],
  );

  useEffect(() => {
    setPlaybackPublicEngagementPlaylistId(
      options?.publicEngagementPlaylistId ?? null,
    );
    return () => {
      setPlaybackPublicEngagementPlaylistId(null);
    };
  }, [options?.publicEngagementPlaylistId]);

  const resolveFreshPlaylistRow = useCallback(
    (row: PlaylistTrackRow) => {
      if (userId == null) {
        return row;
      }

      return (
        findPlaylistTrackRowInUserCaches(queryClient, userId, row.track_key) ??
        row
      );
    },
    [queryClient, userId],
  );

  const orderPlaylistTracksWithFreshRows = useCallback(
    (tracks: PlaylistTrackRow[]) =>
      orderPlaylistTracks(tracks).map(resolveFreshPlaylistRow),
    [resolveFreshPlaylistRow],
  );

  const persistPlaylistTrackYoutubeFromEmbed = useCallback(
    (row: PlaylistTrackRow, discogsEmbedVideoId: string | null) => {
      if (userId == null) {
        return;
      }

      const rowForSync =
        findPlaylistTrackRowInUserCaches(queryClient, userId, row.track_key) ??
        row;
      const youtubeId = resolveYoutubeIdToSyncOnPlaylistPlay(
        rowForSync,
        discogsEmbedVideoId,
      );

      if (!youtubeId) {
        return;
      }

      applyPlaylistTrackYoutubePersistToCaches(
        queryClient,
        userId,
        rowForSync.track_key,
        youtubeId,
        false,
      );

      saveTrackYoutubeOverride(
        buildUserTrackYoutubeOverrideBodyFromPlaylistTrack(
          rowForSync,
          youtubeId,
          false,
        ),
        {
          onError: () => {
            applyPlaylistTrackYoutubePersistToCaches(
              queryClient,
              userId,
              rowForSync.track_key,
              rowForSync.youtube_id,
              rowForSync.youtube_id_user_set,
            );
          },
        },
      );
    },
    [queryClient, saveTrackYoutubeOverride, userId],
  );

  const resolveQueueYoutubeIdForRow = useCallback(
    async (
      resolveEmbed: ReturnType<typeof createDiscogsEmbedResolver>,
      row: PlaylistTrackRow,
    ): Promise<string | undefined> => {
      const freshRow = resolveFreshPlaylistRow(row);
      const embed = await resolveEmbed(freshRow);

      return resolvePlaylistTrackQueueYoutubeVideoId(freshRow, embed);
    },
    [resolveFreshPlaylistRow],
  );

  const enrichPlayableEntriesForQueue = useCallback(
    async (entries: PlayablePlaylistEntry[]) => {
      const resolveEmbed = createDiscogsEmbedResolver(queryClient, allReleases);
      return Promise.all(
        entries.map(async (entry) => {
          const freshRow = resolveFreshPlaylistRow(entry.row);
          const embed = await resolveEmbed(freshRow);
          persistPlaylistTrackYoutubeFromEmbed(freshRow, embed);
          const youtubeVideoId = resolvePlaylistTrackQueueYoutubeVideoId(
            freshRow,
            embed,
          );

          return { entry, youtubeVideoId };
        }),
      );
    },
    [
      allReleases,
      persistPlaylistTrackYoutubeFromEmbed,
      queryClient,
      resolveFreshPlaylistRow,
    ],
  );

  const enrichPlaylistUpcomingQueue = useCallback(
    async (
      orderedTracks: PlaylistTrackRow[],
      items: PlaybackQueueItem[],
    ): Promise<PlaybackQueueItem[]> => {
      const resolveEmbed = createDiscogsEmbedResolver(queryClient, allReleases);

      return Promise.all(
        items.map(async (item) => {
          const row = findPlaylistTrackRowForQueueItem(orderedTracks, item);

          if (!row) {
            return item;
          }

          const youtubeVideoId = await resolveQueueYoutubeIdForRow(
            resolveEmbed,
            row,
          );

          return applyYoutubeVideoIdToQueueItem(item, youtubeVideoId);
        }),
      );
    },
    [allReleases, queryClient, resolveQueueYoutubeIdForRow],
  );

  const toastPlaylistStartFailed = useCallback(() => {
    toast.error(
      options?.releases
        ? "This track is not available to play from this playlist."
        : PLAYLIST_TRACK_NOT_PLAYABLE_TOAST,
    );
  }, [options?.releases]);

  const recordPublicPlaylistPlayIfNeeded = useCallback(() => {
    const playlistId = options?.publicEngagementPlaylistId?.trim();

    if (!playlistId) {
      return;
    }

    recordPublicPlaylistPlay(playlistId);
  }, [options?.publicEngagementPlaylistId, recordPublicPlaylistPlay]);

  const startPlaylistAtTrackKey = useCallback(
    async (
      orderedTracks: PlaylistTrackRow[],
      startTrackKey: string,
      playlistPlaybackGeneration?: number,
    ): Promise<"started" | "unplayable" | "superseded"> => {
      const generation =
        playlistPlaybackGeneration ?? beginPlaylistPlaybackGeneration();

      if (!isCurrentPlaylistPlaybackGeneration(generation)) {
        return "superseded";
      }

      const plan = planPlaylistPlaybackStart(
        orderedTracks,
        startTrackKey,
        allReleases,
        playlistQueueYoutubeOmitOverride,
      );

      if (!plan) {
        return "unplayable";
      }

      claimPlaylistPlayIntent(generation, plan.startRow.track_key);

      if (!isCurrentPlaylistPlaybackGeneration(generation)) {
        return "superseded";
      }

      const startRow = resolveFreshPlaylistRow(plan.startRow);
      const resolveEmbed = createDiscogsEmbedResolver(queryClient, allReleases);
      const immediateYoutube = resolvePlaylistTrackStartYoutubeVideoIdSync(
        startRow,
        plan.startItem,
        allReleases,
        queryClient,
        playlistQueueYoutubeOmitOverride,
      );

      let queueBeforeStart = playbackQueueRef.current;

      const runStartPlayback = (
        startYoutube: string | undefined,
        startEmbed: string | null,
      ): "started" | "superseded" => {
        if (!isCurrentPlaylistPlaybackGeneration(generation)) {
          return "superseded";
        }

        if (startEmbed !== null) {
          persistPlaylistTrackYoutubeFromEmbed(startRow, startEmbed);
        }

        const youtubeVideoId =
          startYoutube ??
          resolvePlaylistTrackQueueYoutubeVideoId(startRow, startEmbed);

        if (!isCurrentPlaylistPlaybackGeneration(generation)) {
          return "superseded";
        }

        if (!isCurrentPlaylistPlayIntent(generation, startRow.track_key)) {
          return "superseded";
        }

        queueBeforeStart = playbackQueueRef.current;
        playback.clearQueue();
        playback.startPlayback({
          release: plan.startItem.release,
          trackPosition: plan.startItem.trackPosition,
          trackTitle: plan.startItem.trackTitle,
          startQueueItem: plan.startItem,
          rebuildAlbumQueue: false,
          startPaused: false,
          playbackSurface: "collection",
          upcomingQueue: plan.upcomingItems,
          ...definedProps({
            artist: plan.startItem.artist,
            releaseTitle: plan.startItem.releaseTitle,
            youtubeVideoId,
          }),
        });

        return "started";
      };

      if (immediateYoutube) {
        if (runStartPlayback(immediateYoutube, null) === "superseded") {
          return "superseded";
        }

        void resolveEmbed(startRow).then((startEmbed) => {
          if (!isCurrentPlaylistPlaybackGeneration(generation)) {
            return;
          }

          persistPlaylistTrackYoutubeFromEmbed(startRow, startEmbed);
        });
      } else {
        const startEmbed = await resolveEmbed(startRow);

        if (!isCurrentPlaylistPlaybackGeneration(generation)) {
          return "superseded";
        }

        const startYoutube = resolvePlaylistTrackQueueYoutubeVideoId(
          startRow,
          startEmbed,
        );

        if (runStartPlayback(startYoutube, startEmbed) === "superseded") {
          return "superseded";
        }
      }

      void enrichPlaylistUpcomingQueue(orderedTracks, plan.upcomingItems).then(
        (enrichedUpcoming) => {
          if (!isCurrentPlaylistPlaybackGeneration(generation)) {
            return;
          }

          const nextQueue = resolveUpcomingQueueAfterPlaylistEnrich({
            currentQueue: playbackQueueRef.current,
            plannedUpcoming: plan.upcomingItems,
            queueBeforeStart,
            enrichedUpcoming,
          });

          if (!nextQueue) {
            return;
          }

          playback.replaceUpcomingQueue(nextQueue);
        },
      );

      return "started";
    },
    [
      allReleases,
      beginPlaylistPlaybackGeneration,
      claimPlaylistPlayIntent,
      enrichPlaylistUpcomingQueue,
      isCurrentPlaylistPlaybackGeneration,
      isCurrentPlaylistPlayIntent,
      persistPlaylistTrackYoutubeFromEmbed,
      playback,
      playlistQueueYoutubeOmitOverride,
      queryClient,
      resolveFreshPlaylistRow,
    ],
  );

  const addPlaylistToQueue = useCallback(
    (tracks: PlaylistTrackRow[]) => {
      void (async () => {
        const orderedTracks = orderPlaylistTracksWithFreshRows(tracks);
        const playableEntries = collectPlayablePlaylistEntries(
          orderedTracks,
          allReleases,
          playlistQueueYoutubeOmitOverride,
        );

        if (playableEntries.length === 0) {
          toast.error(
            "No playlist tracks are in your collection or ready to play.",
          );
          return;
        }

        const generation = beginPlaylistPlaybackGeneration();
        const enrichedEntries =
          await enrichPlayableEntriesForQueue(playableEntries);

        if (!isCurrentPlaylistPlaybackGeneration(generation)) {
          return;
        }

        const canAppendToActivePlayback =
          playback.isMiniPlayerVisible && playback.isPlaying;

        if (canAppendToActivePlayback) {
          for (const { entry, youtubeVideoId } of enrichedEntries) {
            playback.addToQueue({
              release: entry.item.release,
              trackPosition: entry.item.trackPosition,
              trackTitle: entry.item.trackTitle,
              ...definedProps({
                artist: entry.item.artist,
                releaseTitle: entry.item.releaseTitle,
                youtubeVideoId,
              }),
            });
          }
        } else {
          const firstEnriched = enrichedEntries[0];

          if (!firstEnriched) {
            return;
          }

          playback.startPlayback({
            release: firstEnriched.entry.item.release,
            trackPosition: firstEnriched.entry.item.trackPosition,
            trackTitle: firstEnriched.entry.item.trackTitle,
            rebuildAlbumQueue: false,
            playbackSurface: "collection",
            ...(playback.autoPlayOnQueueAdd ? {} : { startPaused: true }),
            ...definedProps({
              artist: firstEnriched.entry.item.artist,
              releaseTitle: firstEnriched.entry.item.releaseTitle,
              youtubeVideoId: firstEnriched.youtubeVideoId,
            }),
          });

          for (const enriched of enrichedEntries.slice(1)) {
            playback.addToQueue({
              release: enriched.entry.item.release,
              trackPosition: enriched.entry.item.trackPosition,
              trackTitle: enriched.entry.item.trackTitle,
              ...definedProps({
                artist: enriched.entry.item.artist,
                releaseTitle: enriched.entry.item.releaseTitle,
                youtubeVideoId: enriched.youtubeVideoId,
              }),
            });
          }
        }

        const skippedCount = orderedTracks.length - playableEntries.length;

        if (skippedCount > 0) {
          showPlaylistSkippedNotInCollectionToast(skippedCount);
        }

        showPlaybackQueueSuccessToast(playableEntries.length);
      })().catch(() => {
        toast.error(PLAYLIST_TRACK_NOT_PLAYABLE_TOAST);
      });
    },
    [
      allReleases,
      beginPlaylistPlaybackGeneration,
      enrichPlayableEntriesForQueue,
      isCurrentPlaylistPlaybackGeneration,
      orderPlaylistTracksWithFreshRows,
      playback,
      playlistQueueYoutubeOmitOverride,
    ],
  );

  const playPlaylistTracks = useCallback(
    (tracks: PlaylistTrackRow[]) => {
      const orderedTracks = orderPlaylistTracksWithFreshRows(tracks);
      const queueItems = resolvePlaylistTracksToQueueItems(
        orderedTracks,
        allReleases,
        playlistQueueYoutubeOmitOverride,
      );

      if (queueItems.length === 0) {
        toast.error(
          options?.releases
            ? "No tracks on this playlist are available to play."
            : "No playlist tracks are in your collection or ready to play.",
        );
        return;
      }

      const playableTrackKeys = new Set(
        queueItems.map((item) => getQueueItemKey(item)),
      );
      const firstPlayableTrack = orderedTracks.find((row) =>
        playableTrackKeys.has(
          `${String(row.instance_id)}:${row.track_position}`,
        ),
      );
      const startTrackKey = firstPlayableTrack?.track_key;

      if (!startTrackKey) {
        return;
      }

      const generation = beginPlaylistPlaybackGeneration();
      claimPlaylistPlayIntent(generation, startTrackKey);

      void startPlaylistAtTrackKey(orderedTracks, startTrackKey, generation)
        .then((started) => {
          if (started !== "started") {
            return;
          }

          const skippedCount = orderedTracks.length - queueItems.length;

          if (skippedCount > 0) {
            showPlaylistSkippedNotInCollectionToast(skippedCount);
          }

          recordPublicPlaylistPlayIfNeeded();
          showPlaybackQueueSuccessToast(queueItems.length);
        })
        .catch(() => {
          toastPlaylistStartFailed();
        });
    },
    [
      allReleases,
      beginPlaylistPlaybackGeneration,
      claimPlaylistPlayIntent,
      options?.releases,
      orderPlaylistTracksWithFreshRows,
      playlistQueueYoutubeOmitOverride,
      recordPublicPlaylistPlayIfNeeded,
      startPlaylistAtTrackKey,
      toastPlaylistStartFailed,
    ],
  );

  const playPlaylistTrack = useCallback(
    (track: PlaylistTrackRow, playlistTracks: PlaylistTrackRow[]) => {
      const generation = beginPlaylistPlaybackGeneration();
      const orderedTracks = orderPlaylistTracksWithFreshRows(playlistTracks);
      const rowInPlaylist = orderedTracks.find(
        (row) => row.track_key === track.track_key,
      );

      if (!rowInPlaylist) {
        toast.error("This track is not in the playlist.");
        return;
      }

      claimPlaylistPlayIntent(generation, rowInPlaylist.track_key);

      void startPlaylistAtTrackKey(
        orderedTracks,
        rowInPlaylist.track_key,
        generation,
      )
        .then((started) => {
          if (started === "unplayable") {
            toastPlaylistStartFailed();
            return;
          }

          if (started !== "started") {
            return;
          }

          recordPublicPlaylistPlayIfNeeded();
        })
        .catch(() => {
          toastPlaylistStartFailed();
        });
    },
    [
      beginPlaylistPlaybackGeneration,
      claimPlaylistPlayIntent,
      orderPlaylistTracksWithFreshRows,
      recordPublicPlaylistPlayIfNeeded,
      startPlaylistAtTrackKey,
      toastPlaylistStartFailed,
    ],
  );

  const syncPlaylistQueueToTrackOrder = useCallback(
    (tracks: PlaylistTrackRow[]) => {
      const orderedTracks = orderPlaylistTracksWithFreshRows(tracks);
      const orderedTrackKeys = orderedTracks.map((row) => row.track_key);
      const activeTrackKey = findActivePlaylistTrackKey(
        orderedTracks,
        playback,
      );

      if (
        !(
          activeTrackKey &&
          shouldSyncUpcomingQueueToPlaylistOrder(
            orderedTrackKeys,
            activeTrackKey,
            playback.queue,
          )
        )
      ) {
        return;
      }

      const syncGeneration = beginPlaylistUpcomingSyncGeneration();

      const upcomingItems = buildPlaylistUpcomingAfterTrackKey(
        orderedTracks,
        activeTrackKey,
        allReleases,
        playlistQueueYoutubeOmitOverride,
      );
      const queueBeforeStart = playbackQueueRef.current;

      void enrichPlaylistUpcomingQueue(orderedTracks, upcomingItems).then(
        (enrichedUpcoming) => {
          if (!isCurrentPlaylistUpcomingSyncGeneration(syncGeneration)) {
            return;
          }

          const nextQueue = resolveUpcomingQueueAfterPlaylistEnrich({
            currentQueue: playbackQueueRef.current,
            plannedUpcoming: upcomingItems,
            queueBeforeStart,
            enrichedUpcoming,
          });

          if (!nextQueue) {
            return;
          }

          playback.replaceUpcomingQueue(nextQueue);
        },
      );
    },
    [
      allReleases,
      beginPlaylistUpcomingSyncGeneration,
      enrichPlaylistUpcomingQueue,
      isCurrentPlaylistUpcomingSyncGeneration,
      orderPlaylistTracksWithFreshRows,
      playback,
      playlistQueueYoutubeOmitOverride,
    ],
  );

  const warmPlaylistTrackPlayback = useCallback(
    (track: PlaylistTrackRow) => {
      const row = resolveFreshPlaylistRow(track);
      const { discogs_release_id: discogsReleaseId } =
        resolvePlaylistTrackRowForDiscogsEmbed(row, allReleases);

      if (discogsReleaseId == null) {
        return;
      }

      void queryClient.prefetchQuery(
        discogsReleaseQueryOptions(String(discogsReleaseId)),
      );
    },
    [allReleases, queryClient, resolveFreshPlaylistRow],
  );

  return {
    addPlaylistToQueue,
    playPlaylistTracks,
    playPlaylistTrack,
    syncPlaylistQueueToTrackOrder,
    warmPlaylistTrackPlayback,
  };
};
