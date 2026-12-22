"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DrawerPanelBody } from "src/components/DrawerPanelBody/DrawerPanelBody.component";
import { drawerPanelBodyClassNames } from "src/components/DrawerPanelBody/drawerPanelBodyClassNames";
import { EmptyState } from "src/components/EmptyState/EmptyState.component";
import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import { usePlaylistDrawerContext } from "src/components/PlaylistDrawer/usePlaylistDrawerContext.hook";
import { PlaylistDrawerSortableTrackRow } from "src/components/PlaylistDrawerTracks/PlaylistDrawerSortableTrackRow.component";
import {
  TrackYoutubeOverrideDialog,
  type TrackYoutubeOverrideTarget,
} from "src/components/TrackYoutubeOverrideDialog/TrackYoutubeOverrideDialog.component";
import { BELOW_DESKTOP_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import {
  PLAYLIST_DRAWER_EMPTY_TRACKS_DESCRIPTION,
  PLAYLIST_DRAWER_EMPTY_TRACKS_TITLE,
} from "src/constants/playlistDrawerCopy.constants";
import { useAuth } from "src/context/auth.context";
import {
  useRemoveTrackFromPlaylistMutation,
  useReorderPlaylistTracksMutation,
} from "src/hooks/mutations/usePlaylistMutations";
import { useActivePlaylistDetail } from "src/hooks/useActivePlaylistDetail.hook";
import { useAllReleases } from "src/hooks/useFilterAtoms.hook";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { usePlaylistPlayback } from "src/hooks/usePlaylistPlayback.hook";
import drawerSortableListStyles from "src/styles/modules/drawer-sortable-list.module.css";
import type { DiscogsRelease } from "src/types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import {
  buildPlaylistTrackYoutubeOverrideTarget,
  resolveCachedDiscogsEmbedForPlaylistTrack,
  resolveDiscogsEmbedForPlaylistTrack,
  resolvePlaylistTrackRowForDiscogsEmbed,
} from "src/utils/buildPlaylistTrackYoutubeOverrideTarget";
import { writeLastPlayedPlaylistId } from "src/utils/lastPlayedPlaylistStorage";
import { applyPlaylistTrackOrder } from "src/utils/playlistTrackOrder";
import {
  applyPlaylistTrackYoutubePersistToCaches,
  patchPlaylistTrackRowsYoutubeId,
} from "src/utils/playlistTrackYoutubeQueryCache";

const playlistTrackDragModifiers = [restrictToVerticalAxis];

export const PlaylistDrawerTracks = () => {
  const queryClient = useQueryClient();
  const isBelowDesktopLayout = useMediaQuery(BELOW_DESKTOP_LAYOUT_MEDIA_QUERY);
  const { activePlaylistId, onReleaseClick } = usePlaylistDrawerContext();
  const {
    state: { userId },
  } = useAuth();
  const allReleases = useAllReleases();
  const releaseByInstanceId = useMemo(() => {
    const map = new Map<string, DiscogsRelease>();

    for (const release of allReleases) {
      map.set(String(release.instance_id), release);
    }

    return map;
  }, [allReleases]);
  const { data: playlist, isLoading } = useActivePlaylistDetail();
  const playlistId = activePlaylistId ?? "";
  const removeTrackMutation = useRemoveTrackFromPlaylistMutation(playlistId);
  const reorderTracksMutation = useReorderPlaylistTracksMutation(playlistId);
  const {
    playPlaylistTrack,
    syncPlaylistQueueToTrackOrder,
    warmPlaylistTrackPlayback,
  } = usePlaylistPlayback();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const [displayTracks, setDisplayTracks] = useState<PlaylistTrackRow[] | null>(
    null,
  );
  const [youtubeOverrideOpen, setYoutubeOverrideOpen] = useState(false);
  const [youtubeOverrideTarget, setYoutubeOverrideTarget] =
    useState<TrackYoutubeOverrideTarget | null>(null);
  const skipPlaylistSyncRef = useRef(false);
  const visibleTracks = displayTracks ?? playlist?.tracks ?? [];

  useLayoutEffect(() => {
    if (skipPlaylistSyncRef.current) {
      skipPlaylistSyncRef.current = false;
      return;
    }

    if (playlist) {
      setDisplayTracks(playlist.tracks);
    } else {
      setDisplayTracks(null);
    }
  }, [playlist]);

  const trackKeys = useMemo(
    () => visibleTracks.map((track) => track.track_key),
    [visibleTracks],
  );

  const openTrackYoutubeOverride = useCallback(
    (track: PlaylistTrackRow) => {
      const rowForEmbed = resolvePlaylistTrackRowForDiscogsEmbed(
        track,
        allReleases,
      );
      const discogsEmbedVideoId = resolveCachedDiscogsEmbedForPlaylistTrack(
        queryClient,
        rowForEmbed,
      );

      setYoutubeOverrideTarget(
        buildPlaylistTrackYoutubeOverrideTarget(track, {
          discogsEmbedVideoId,
          discogsReleaseIdForTarget: rowForEmbed.discogs_release_id,
        }),
      );
      setYoutubeOverrideOpen(true);

      if (!discogsEmbedVideoId && rowForEmbed.discogs_release_id != null) {
        void resolveDiscogsEmbedForPlaylistTrack(queryClient, rowForEmbed).then(
          (resolvedEmbed) => {
            setYoutubeOverrideTarget(
              buildPlaylistTrackYoutubeOverrideTarget(track, {
                discogsEmbedVideoId: resolvedEmbed,
                discogsReleaseIdForTarget: rowForEmbed.discogs_release_id,
              }),
            );
          },
        );
      }
    },
    [allReleases, queryClient],
  );

  const closeTrackYoutubeOverride = useCallback(() => {
    setYoutubeOverrideOpen(false);
  }, []);

  const handlePlaylistTrackYoutubeSaved = useCallback(
    (youtubeId: string | null) => {
      const trackKey = youtubeOverrideTarget?.trackKey;

      if (!trackKey) {
        return;
      }

      if (userId) {
        applyPlaylistTrackYoutubePersistToCaches(
          queryClient,
          userId,
          trackKey,
          youtubeId,
          true,
        );
      }

      setDisplayTracks((current) =>
        current
          ? patchPlaylistTrackRowsYoutubeId(current, trackKey, youtubeId, true)
          : current,
      );
    },
    [queryClient, userId, youtubeOverrideTarget?.trackKey],
  );

  const handlePlayTrack = useCallback(
    (track: PlaylistTrackRow) => {
      if (userId && activePlaylistId) {
        writeLastPlayedPlaylistId(userId, activePlaylistId);
      }

      playPlaylistTrack(track, visibleTracks);
    },
    [activePlaylistId, playPlaylistTrack, userId, visibleTracks],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (!(over && playlist) || active.id === over.id) {
        return;
      }

      const oldIndex = visibleTracks.findIndex(
        (track) => track.track_key === active.id,
      );
      const newIndex = visibleTracks.findIndex(
        (track) => track.track_key === over.id,
      );

      if (oldIndex < 0 || newIndex < 0) {
        return;
      }

      const previousPlaylist = playlist;
      const reordered = arrayMove(visibleTracks, oldIndex, newIndex);
      const trackKeys = reordered.map((track) => track.track_key);
      const reorderedPlaylist = applyPlaylistTrackOrder(
        previousPlaylist,
        trackKeys,
      );

      skipPlaylistSyncRef.current = true;
      flushSync(() => {
        setDisplayTracks(reorderedPlaylist.tracks);
      });

      syncPlaylistQueueToTrackOrder(reorderedPlaylist.tracks);
      reorderTracksMutation.mutate({
        trackKeys,
        previousPlaylist,
        optimisticPlaylist: reorderedPlaylist,
      });
    },
    [
      visibleTracks,
      playlist,
      reorderTracksMutation,
      syncPlaylistQueueToTrackOrder,
    ],
  );

  if (!activePlaylistId) {
    return (
      <DrawerPanelBody testId="fmdPlaylistDrawerTracks">
        <EmptyState
          variant="panel"
          title="No playlist selected"
          description="Create a playlist or pick one from the menu above."
          className={drawerPanelBodyClassNames.emptyState}
        />
      </DrawerPanelBody>
    );
  }

  if (isLoading) {
    return (
      <DrawerPanelBody testId="fmdPlaylistDrawerTracks">
        <div className={drawerPanelBodyClassNames.loadingState}>
          <PageLoader message="Loading playlist..." />
        </div>
      </DrawerPanelBody>
    );
  }

  if (!playlist) {
    return (
      <DrawerPanelBody testId="fmdPlaylistDrawerTracks">
        <EmptyState
          variant="panel"
          title="Playlist not found"
          description="Choose another playlist or create a new one."
          className={drawerPanelBodyClassNames.emptyState}
        />
      </DrawerPanelBody>
    );
  }

  if (playlist.tracks.length === 0) {
    return (
      <DrawerPanelBody testId="fmdPlaylistDrawerTracks">
        <EmptyState
          variant="panel"
          title={PLAYLIST_DRAWER_EMPTY_TRACKS_TITLE}
          description={PLAYLIST_DRAWER_EMPTY_TRACKS_DESCRIPTION}
          className={drawerPanelBodyClassNames.emptyState}
        />
      </DrawerPanelBody>
    );
  }

  return (
    <>
      <DrawerPanelBody testId="fmdPlaylistDrawerTracks">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={playlistTrackDragModifiers}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={trackKeys}
            strategy={verticalListSortingStrategy}
          >
            <ul className={drawerSortableListStyles.list}>
              {visibleTracks.map((track) => (
                <PlaylistDrawerSortableTrackRow
                  key={track.track_key}
                  track={track}
                  release={
                    releaseByInstanceId.get(String(track.instance_id)) ?? null
                  }
                  onPlayTrack={handlePlayTrack}
                  onWarmPlaylistTrackPlayback={warmPlaylistTrackPlayback}
                  onEditYoutube={() => {
                    openTrackYoutubeOverride(track);
                  }}
                  {...(onReleaseClick ? { onReleaseClick } : {})}
                  isRemovePending={
                    removeTrackMutation.isPending &&
                    removeTrackMutation.variables === track.track_key
                  }
                  onRemove={() => {
                    removeTrackMutation.mutate(track.track_key);
                  }}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </DrawerPanelBody>
      <TrackYoutubeOverrideDialog
        open={youtubeOverrideOpen}
        target={youtubeOverrideTarget}
        onClose={closeTrackYoutubeOverride}
        onSaved={handlePlaylistTrackYoutubeSaved}
        aboveBottomDrawer={isBelowDesktopLayout}
      />
    </>
  );
};
