import type { QueryClient } from "@tanstack/react-query";
import type { DiscogsRelease } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import type { ReleasePlaybackState } from "src/types/releasePlaybackContext.types";
import {
  resolveCachedDiscogsEmbedForPlaylistTrack,
  resolvePlaylistTrackRowForDiscogsEmbed,
} from "src/utils/buildPlaylistTrackYoutubeOverrideTarget";
import { createQueueItem, getQueueItemKey } from "src/utils/playbackQueue";
import { buildStubReleaseForPlaylistTrack } from "src/utils/playlistTrackStubRelease";
import { resolvePlaylistTrackQueueYoutubeVideoId } from "src/utils/playlistTrackYoutubePersist";
import { findReleaseByInstanceId } from "src/utils/releaseNotes";

export const orderPlaylistTracks = (
  tracks: PlaylistTrackRow[],
): PlaylistTrackRow[] =>
  [...tracks].sort((left, right) => left.sort_order - right.sort_order);

export const resolvePlaylistPlaybackActiveTrackPosition = (
  playback: Pick<
    ReleasePlaybackState,
    "activeTrackPosition" | "pendingTrackPosition" | "isReleasePreview"
  >,
): string | null => {
  if (playback.isReleasePreview) {
    return null;
  }

  return playback.activeTrackPosition ?? playback.pendingTrackPosition;
};

export const isPlaylistTrackActiveInPlayback = (
  track: Pick<PlaylistTrackRow, "instance_id" | "track_position">,
  playback: Pick<
    ReleasePlaybackState,
    | "release"
    | "activeTrackPosition"
    | "pendingTrackPosition"
    | "isReleasePreview"
  >,
): boolean => {
  if (!playback.release || playback.isReleasePreview) {
    return false;
  }

  const activeTrackPosition =
    resolvePlaylistPlaybackActiveTrackPosition(playback);

  return (
    String(playback.release.instance_id) === String(track.instance_id) &&
    activeTrackPosition !== null &&
    activeTrackPosition === track.track_position
  );
};

export const findActivePlaylistTrackKey = (
  orderedTracks: PlaylistTrackRow[],
  playback: Pick<
    ReleasePlaybackState,
    | "release"
    | "activeTrackPosition"
    | "pendingTrackPosition"
    | "isReleasePreview"
  >,
): string | null => {
  const match = orderedTracks.find((row) =>
    isPlaylistTrackActiveInPlayback(row, playback),
  );

  return match?.track_key ?? null;
};

export type PlaylistPlaybackStartPlan = {
  startRow: PlaylistTrackRow;
  startItem: PlaybackQueueItem;
  upcomingItems: PlaybackQueueItem[];
};

export const planPlaylistPlaybackStart = (
  orderedTracks: PlaylistTrackRow[],
  startTrackKey: string,
  releases: DiscogsRelease[],
  youtubeOmitOverride: PlaylistQueueYoutubeOmitRowOverride = defaultPlaylistQueueYoutubeOmitRowOverride,
): PlaylistPlaybackStartPlan | null => {
  const startIndex = orderedTracks.findIndex(
    (row) => row.track_key === startTrackKey,
  );

  if (startIndex < 0) {
    return null;
  }

  for (let index = startIndex; index < orderedTracks.length; index += 1) {
    const row = orderedTracks[index];

    if (!row) {
      continue;
    }

    const startItem = resolvePlaylistTrackToQueueItem(
      row,
      releases,
      youtubeOmitOverride,
    );

    if (!startItem) {
      continue;
    }

    return {
      startRow: row,
      startItem,
      upcomingItems: buildPlaylistUpcomingAfterTrackKey(
        orderedTracks,
        row.track_key,
        releases,
        youtubeOmitOverride,
      ),
    };
  }

  return null;
};

export const buildPlaylistUpcomingAfterTrackKey = (
  orderedTracks: PlaylistTrackRow[],
  startTrackKey: string,
  releases: DiscogsRelease[],
  youtubeOmitOverride: PlaylistQueueYoutubeOmitRowOverride = defaultPlaylistQueueYoutubeOmitRowOverride,
): PlaybackQueueItem[] => {
  const startIndex = orderedTracks.findIndex(
    (row) => row.track_key === startTrackKey,
  );

  if (startIndex < 0) {
    return [];
  }

  const items: PlaybackQueueItem[] = [];

  for (let index = startIndex + 1; index < orderedTracks.length; index += 1) {
    const row = orderedTracks[index];

    if (!row) {
      continue;
    }

    const item = resolvePlaylistTrackToQueueItem(
      row,
      releases,
      youtubeOmitOverride,
    );

    if (item) {
      items.push(item);
    }
  }

  return items;
};

export const areUpcomingQueuesEqual = (
  left: PlaybackQueueItem[],
  right: PlaybackQueueItem[],
): boolean =>
  left.length === right.length &&
  left.every(
    (item, index) =>
      getQueueItemKey(item) ===
      getQueueItemKey(right[index] as PlaybackQueueItem),
  );

const areUpcomingQueueYoutubeIdsEqual = (
  left: PlaybackQueueItem[],
  right: PlaybackQueueItem[],
): boolean =>
  left.length === right.length &&
  left.every(
    (item, index) =>
      item.youtubeVideoId ===
      (right[index] as PlaybackQueueItem).youtubeVideoId,
  );

const applyEnrichedYoutubeIdsToQueue = (
  queue: PlaybackQueueItem[],
  enrichedUpcoming: PlaybackQueueItem[],
): PlaybackQueueItem[] => {
  const youtubeByKey = new Map(
    enrichedUpcoming.map((item) => [
      getQueueItemKey(item),
      item.youtubeVideoId,
    ]),
  );

  return queue.map((item) => {
    const youtubeVideoId = youtubeByKey.get(getQueueItemKey(item));

    if (!youtubeVideoId) {
      return item;
    }

    return applyYoutubeVideoIdToQueueItem(item, youtubeVideoId);
  });
};

export type ResolveUpcomingQueueAfterPlaylistEnrichParams = {
  currentQueue: PlaybackQueueItem[];
  plannedUpcoming: PlaybackQueueItem[];
  queueBeforeStart: PlaybackQueueItem[];
  enrichedUpcoming: PlaybackQueueItem[];
};

export const resolveUpcomingQueueAfterPlaylistEnrich = ({
  currentQueue,
  plannedUpcoming,
  queueBeforeStart,
  enrichedUpcoming,
}: ResolveUpcomingQueueAfterPlaylistEnrichParams):
  | PlaybackQueueItem[]
  | null => {
  const shouldApplyFullEnrichedUpcoming =
    areUpcomingQueuesEqual(currentQueue, plannedUpcoming) ||
    areUpcomingQueuesEqual(currentQueue, enrichedUpcoming) ||
    areUpcomingQueuesEqual(currentQueue, queueBeforeStart);

  const nextQueue = shouldApplyFullEnrichedUpcoming
    ? enrichedUpcoming
    : applyEnrichedYoutubeIdsToQueue(currentQueue, enrichedUpcoming);

  if (
    areUpcomingQueuesEqual(nextQueue, currentQueue) &&
    areUpcomingQueueYoutubeIdsEqual(nextQueue, currentQueue)
  ) {
    return null;
  }

  return nextQueue;
};

export const shouldSyncUpcomingQueueToPlaylistOrder = (
  orderedTrackKeys: string[],
  activeTrackKey: string | null,
  upcomingQueue: PlaybackQueueItem[],
): boolean => {
  if (!activeTrackKey) {
    return false;
  }

  const indexByTrackKey = new Map(
    orderedTrackKeys.map((trackKey, index) => [trackKey, index]),
  );
  const activeIndex = indexByTrackKey.get(activeTrackKey);

  if (activeIndex === undefined) {
    return false;
  }

  const indices: number[] = [activeIndex];

  for (const item of upcomingQueue) {
    const queueIndex = indexByTrackKey.get(getQueueItemKey(item));

    if (queueIndex === undefined) {
      return false;
    }

    indices.push(queueIndex);
  }

  for (let index = 1; index < indices.length; index += 1) {
    const previous = indices[index - 1];
    const current = indices[index];

    if (
      previous === undefined ||
      current === undefined ||
      current <= previous
    ) {
      return false;
    }
  }

  return true;
};

export type PlaylistQueueYoutubeOmitRowOverride = {
  omitRowYoutubeWhenReleaseInMap: boolean;
};

const defaultPlaylistQueueYoutubeOmitRowOverride: PlaylistQueueYoutubeOmitRowOverride =
  { omitRowYoutubeWhenReleaseInMap: true };

export const resolvePlaylistTrackToQueueItem = (
  track: PlaylistTrackRow,
  releases: DiscogsRelease[],
  youtubeOmitOverride: PlaylistQueueYoutubeOmitRowOverride = defaultPlaylistQueueYoutubeOmitRowOverride,
): PlaybackQueueItem | null => {
  const resolvedRelease =
    findReleaseByInstanceId(releases, track.instance_id) ??
    buildStubReleaseForPlaylistTrack(track);

  if (!resolvedRelease) {
    return null;
  }

  const release = resolvedRelease;

  const youtubeVideoId = resolvePlaylistTrackYoutubeVideoIdForQueue(
    track,
    releases,
    youtubeOmitOverride,
  );

  return createQueueItem({
    release,
    trackPosition: track.track_position,
    trackTitle: track.track_title,
    artist: track.artist,
    releaseTitle: track.release_title,
    ...(youtubeVideoId ? { youtubeVideoId } : {}),
  });
};

export type PlayablePlaylistEntry = {
  row: PlaylistTrackRow;
  item: PlaybackQueueItem;
};

export const collectPlayablePlaylistEntries = (
  tracks: PlaylistTrackRow[],
  releases: DiscogsRelease[],
  youtubeOmitOverride: PlaylistQueueYoutubeOmitRowOverride = defaultPlaylistQueueYoutubeOmitRowOverride,
): PlayablePlaylistEntry[] => {
  const orderedTracks = orderPlaylistTracks(tracks);
  const entries: PlayablePlaylistEntry[] = [];

  for (const row of orderedTracks) {
    const item = resolvePlaylistTrackToQueueItem(
      row,
      releases,
      youtubeOmitOverride,
    );

    if (item) {
      entries.push({ row, item });
    }
  }

  return entries;
};

export const resolvePlaylistTracksToQueueItems = (
  tracks: PlaylistTrackRow[],
  releases: DiscogsRelease[],
  youtubeOmitOverride: PlaylistQueueYoutubeOmitRowOverride = defaultPlaylistQueueYoutubeOmitRowOverride,
): PlaybackQueueItem[] => {
  const items: PlaybackQueueItem[] = [];

  for (const track of tracks) {
    const item = resolvePlaylistTrackToQueueItem(
      track,
      releases,
      youtubeOmitOverride,
    );

    if (item) {
      items.push(item);
    }
  }

  return items;
};

export const findPlaylistTrackRowForQueueItem = (
  orderedTracks: PlaylistTrackRow[],
  item: Pick<PlaybackQueueItem, "instanceId" | "trackPosition">,
): PlaylistTrackRow | undefined =>
  orderedTracks.find(
    (row) =>
      String(row.instance_id) === String(item.instanceId) &&
      row.track_position === item.trackPosition,
  );

export const applyYoutubeVideoIdToQueueItem = (
  item: PlaybackQueueItem,
  youtubeVideoId: string | undefined,
): PlaybackQueueItem =>
  youtubeVideoId
    ? {
        ...item,
        youtubeVideoId,
      }
    : item;

export const resolvePlaylistTrackYoutubeVideoIdForQueue = (
  track: PlaylistTrackRow,
  releases: DiscogsRelease[],
  youtubeOmitOverride: PlaylistQueueYoutubeOmitRowOverride = defaultPlaylistQueueYoutubeOmitRowOverride,
  discogsEmbedVideoId?: string | null,
): string | undefined => {
  const inCollection = Boolean(
    findReleaseByInstanceId(releases, track.instance_id),
  );
  const omitStalePersistedId =
    youtubeOmitOverride.omitRowYoutubeWhenReleaseInMap &&
    inCollection &&
    !track.youtube_id_user_set;

  if (omitStalePersistedId && !discogsEmbedVideoId?.trim()) {
    return undefined;
  }

  return resolvePlaylistTrackQueueYoutubeVideoId(track, discogsEmbedVideoId);
};

export const resolvePlaylistTrackStartYoutubeVideoIdSync = (
  row: PlaylistTrackRow,
  planStartItem: PlaybackQueueItem,
  releases: readonly DiscogsRelease[],
  queryClient: QueryClient,
  youtubeOmitOverride: PlaylistQueueYoutubeOmitRowOverride = defaultPlaylistQueueYoutubeOmitRowOverride,
): string | undefined => {
  const fromPlan = planStartItem.youtubeVideoId?.trim();

  if (fromPlan) {
    return fromPlan;
  }

  const rowForEmbed = resolvePlaylistTrackRowForDiscogsEmbed(row, releases);
  const cachedEmbed = resolveCachedDiscogsEmbedForPlaylistTrack(
    queryClient,
    rowForEmbed,
  );

  return resolvePlaylistTrackYoutubeVideoIdForQueue(
    row,
    [...releases],
    youtubeOmitOverride,
    cachedEmbed,
  );
};
