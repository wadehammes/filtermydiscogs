import type { DiscogsRelease, DiscogsTrack, DiscogsVideo } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import { findReleaseByInstanceId } from "src/utils/releaseNotes";
import {
  buildReleasePlaybackMatchIndex,
  findTrackIndexByPosition,
  findVideoForTrack,
  getPreviewTrackPosition,
  getPreviewVideoTitle,
  isPreviewTrackPosition,
  parseYoutubeVideoId,
} from "src/utils/releasePlayback";
import type { PersistedQueueItem } from "src/utils/releasePlaybackStorage";

export const getQueueItemKey = (
  item: Pick<PlaybackQueueItem, "instanceId" | "trackPosition">,
): string => `${item.instanceId}:${item.trackPosition}`;

export const getQueueItemListId = (
  item: Pick<PlaybackQueueItem, "instanceId" | "trackPosition">,
  index: number,
): string => `${getQueueItemKey(item)}#${index}`;

export const isSameQueueItem = (
  left: Pick<PlaybackQueueItem, "instanceId" | "trackPosition">,
  right: Pick<PlaybackQueueItem, "instanceId" | "trackPosition">,
): boolean => getQueueItemKey(left) === getQueueItemKey(right);

export const createQueueItem = ({
  release,
  trackPosition,
  trackTitle,
  youtubeVideoId,
  artist,
  releaseTitle,
}: {
  release: DiscogsRelease;
  trackPosition: string;
  trackTitle: string;
  youtubeVideoId?: string;
  artist?: string | null;
  releaseTitle?: string | null;
}): PlaybackQueueItem => ({
  instanceId: String(release.instance_id),
  trackPosition,
  trackTitle,
  release,
  ...(youtubeVideoId?.trim() ? { youtubeVideoId: youtubeVideoId.trim() } : {}),
  ...(artist?.trim() ? { artist: artist.trim() } : {}),
  ...(releaseTitle?.trim() ? { releaseTitle: releaseTitle.trim() } : {}),
});

export const createPreviewQueueItem = ({
  release,
  video,
}: {
  release: DiscogsRelease;
  video: DiscogsVideo;
}): PlaybackQueueItem => ({
  instanceId: String(release.instance_id),
  trackPosition: getPreviewTrackPosition(video),
  trackTitle: getPreviewVideoTitle(video),
  previewVideoUri: video.uri,
  release,
});

export const buildCurrentQueueItem = ({
  release,
  previewVideo,
  activeTrack,
}: {
  release: DiscogsRelease;
  previewVideo: DiscogsVideo | null;
  activeTrack: DiscogsTrack | null;
}): PlaybackQueueItem | null => {
  if (previewVideo) {
    return createPreviewQueueItem({ release, video: previewVideo });
  }

  if (!activeTrack) {
    return null;
  }

  return createQueueItem({
    release,
    trackPosition: activeTrack.position,
    trackTitle: activeTrack.title,
  });
};

export const resolveListenRecordingPreviewVideo = ({
  isReleasePreview,
  activeVideoId,
  activeTrackPosition,
  videos,
}: {
  isReleasePreview: boolean;
  activeVideoId: string | null;
  activeTrackPosition: string | null;
  videos: readonly DiscogsVideo[];
}): DiscogsVideo | null => {
  if (isReleasePreview) {
    if (!activeVideoId) {
      return null;
    }

    return (
      videos.find(
        (video) => parseYoutubeVideoId(video.uri) === activeVideoId,
      ) ?? null
    );
  }

  if (!(activeTrackPosition && isPreviewTrackPosition(activeTrackPosition))) {
    return null;
  }

  return (
    videos.find((video) => activeTrackPosition.endsWith(video.uri)) ?? null
  );
};

export const resolveListenRecordingQueueItem = ({
  isReleasePreview,
  activeTrackPosition,
  release,
  previewVideo,
  activeTrack,
}: {
  release: DiscogsRelease;
  previewVideo: DiscogsVideo | null;
  activeTrack: DiscogsTrack | null;
  isReleasePreview: boolean;
  activeTrackPosition: string | null;
}): PlaybackQueueItem | null => {
  if (isReleasePreview) {
    if (!previewVideo) {
      return null;
    }

    return buildCurrentQueueItem({
      release,
      previewVideo,
      activeTrack: null,
    });
  }

  return buildCurrentQueueItem({
    release,
    previewVideo:
      activeTrackPosition && isPreviewTrackPosition(activeTrackPosition)
        ? previewVideo
        : null,
    activeTrack,
  });
};

export const findQueueItemIndex = (
  queue: PlaybackQueueItem[],
  item: Pick<PlaybackQueueItem, "instanceId" | "trackPosition">,
): number => {
  const key = getQueueItemKey(item);

  return queue.findIndex((queueItem) => getQueueItemKey(queueItem) === key);
};

export const getQueuedTrackPositionsForInstance = (
  queue: PlaybackQueueItem[],
  instanceId: string,
): ReadonlySet<string> => {
  const positions = new Set<string>();

  for (const item of queue) {
    if (item.instanceId === instanceId) {
      positions.add(item.trackPosition);
    }
  }

  return positions;
};

export const isReleaseAlbumTrackQueueItem = (
  item: PlaybackQueueItem,
  instanceId: string,
  trackPositions: ReadonlySet<string>,
): boolean =>
  item.instanceId === instanceId &&
  item.previewVideoUri === undefined &&
  trackPositions.has(item.trackPosition);

export const filterQueueWithoutReleaseAlbumTracks = (
  queue: PlaybackQueueItem[],
  instanceId: string,
  trackPositions: ReadonlySet<string>,
): PlaybackQueueItem[] =>
  queue.filter(
    (item) => !isReleaseAlbumTrackQueueItem(item, instanceId, trackPositions),
  );

export const appendQueueItem = (
  queue: PlaybackQueueItem[],
  item: PlaybackQueueItem,
): PlaybackQueueItem[] => {
  if (findQueueItemIndex(queue, item) >= 0) {
    return queue;
  }

  return [...queue, item];
};

export const prependQueueItem = (
  queue: PlaybackQueueItem[],
  item: PlaybackQueueItem,
): PlaybackQueueItem[] => [item, ...queue];

export const upcomingFromAlbumQueue = (
  albumQueue: PlaybackQueueItem[],
): PlaybackQueueItem[] => albumQueue.slice(1);

export const removeQueueItemAtIndex = (
  queue: PlaybackQueueItem[],
  index: number,
): PlaybackQueueItem[] => {
  if (index < 0 || index >= queue.length) {
    return queue;
  }

  return queue.filter((_, queueIndex) => queueIndex !== index);
};

export const reorderQueueItems = (
  queue: PlaybackQueueItem[],
  fromIndex: number,
  toIndex: number,
): PlaybackQueueItem[] => {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= queue.length ||
    toIndex >= queue.length
  ) {
    return queue;
  }

  const nextQueue = [...queue];
  const [movedItem] = nextQueue.splice(fromIndex, 1);

  if (!movedItem) {
    return queue;
  }

  nextQueue.splice(toIndex, 0, movedItem);

  return nextQueue;
};

export const buildPlayableAlbumQueue = ({
  release,
  tracks,
  videos,
  startPosition,
  matchIndex: providedMatchIndex,
}: {
  release: DiscogsRelease;
  tracks: DiscogsTrack[];
  videos: DiscogsVideo[];
  startPosition: string;
  matchIndex?: ReturnType<typeof buildReleasePlaybackMatchIndex>;
}): PlaybackQueueItem[] => {
  const startIndex = findTrackIndexByPosition(tracks, startPosition);

  if (startIndex < 0) {
    return [
      createQueueItem({
        release,
        trackPosition: startPosition,
        trackTitle: startPosition,
      }),
    ];
  }

  const matchIndex =
    providedMatchIndex ?? buildReleasePlaybackMatchIndex(tracks, videos);
  const items: PlaybackQueueItem[] = [];

  for (let index = startIndex; index < tracks.length; index += 1) {
    const track = tracks[index];

    if (!(track && matchIndex.trackVideoByPosition.has(track.position))) {
      continue;
    }

    items.push(
      createQueueItem({
        release,
        trackPosition: track.position,
        trackTitle: track.title,
      }),
    );
  }

  if (items.length > 0) {
    return items;
  }

  return [];
};

export const buildFullPlayableAlbumQueue = ({
  release,
  tracks,
  videos,
}: {
  release: DiscogsRelease;
  tracks: DiscogsTrack[];
  videos: DiscogsVideo[];
}): PlaybackQueueItem[] => {
  const matchIndex = buildReleasePlaybackMatchIndex(tracks, videos);
  const firstPlayableTrack = tracks.find((track) =>
    matchIndex.trackVideoByPosition.has(track.position),
  );

  if (!firstPlayableTrack) {
    return [];
  }

  return buildPlayableAlbumQueue({
    release,
    tracks,
    videos,
    startPosition: firstPlayableTrack.position,
    matchIndex,
  });
};

export const appendUniqueQueueItems = (
  queue: PlaybackQueueItem[],
  items: PlaybackQueueItem[],
): PlaybackQueueItem[] => {
  const existingKeys = collectQueueItemKeys(queue);
  const uniqueItems = items.filter((item) => {
    const itemKey = getQueueItemKey(item);

    if (existingKeys.has(itemKey)) {
      return false;
    }

    existingKeys.add(itemKey);
    return true;
  });

  return uniqueItems.length === 0 ? queue : [...queue, ...uniqueItems];
};

export const collectQueueItemKeys = (
  queue: readonly PlaybackQueueItem[],
): Set<string> => new Set(queue.map((item) => getQueueItemKey(item)));

export const shuffleQueueItems = <T>(items: readonly T[]): T[] => {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = shuffled[index];
    const swap = shuffled[swapIndex];

    if (current !== undefined && swap !== undefined) {
      shuffled[index] = swap;
      shuffled[swapIndex] = current;
    }
  }

  return shuffled;
};

export const resolveQueueItemYoutubeVideoId = ({
  item,
  tracks,
  videos,
  userYoutubeIdOverride,
}: {
  item: PlaybackQueueItem;
  tracks: DiscogsTrack[];
  videos: DiscogsVideo[];
  userYoutubeIdOverride?: string | null;
}): string | null => {
  const override = userYoutubeIdOverride?.trim();

  if (override) {
    return override;
  }

  if (item.previewVideoUri) {
    return parseYoutubeVideoId(item.previewVideoUri);
  }

  if (tracks.length === 0) {
    return null;
  }

  const index = findTrackIndexByPosition(tracks, item.trackPosition);

  if (index < 0) {
    return null;
  }

  const track = tracks[index];

  if (!track) {
    return null;
  }

  const matchIndex = buildReleasePlaybackMatchIndex(tracks, videos);
  const video = findVideoForTrack({
    track,
    videos,
    matchIndex,
  });

  return video ? parseYoutubeVideoId(video.uri) : null;
};

export const resolvePersistedQueueItems = ({
  items,
  releases,
}: {
  items: PersistedQueueItem[];
  releases: DiscogsRelease[];
}): PlaybackQueueItem[] => {
  const resolved: PlaybackQueueItem[] = [];

  for (const item of items) {
    const release = findReleaseByInstanceId(releases, item.instanceId);

    if (!release) {
      continue;
    }

    resolved.push({
      instanceId: item.instanceId,
      trackPosition: item.trackPosition,
      trackTitle: item.trackTitle,
      release,
      ...(item.previewVideoUri
        ? { previewVideoUri: item.previewVideoUri }
        : {}),
      ...(item.fromSimilarRelease ? { fromSimilarRelease: true } : {}),
    });
  }

  return resolved;
};

export const resolveSimilarTailExtensionContext = ({
  upcomingQueue,
  playingRelease,
  playingQueueItem,
}: {
  upcomingQueue: PlaybackQueueItem[];
  playingRelease: DiscogsRelease | null;
  playingQueueItem: PlaybackQueueItem | null;
}): {
  sourceRelease: DiscogsRelease;
  existingQueue: PlaybackQueueItem[];
} | null => {
  const lastQueuedItem = upcomingQueue[upcomingQueue.length - 1];

  if (lastQueuedItem) {
    return {
      sourceRelease: lastQueuedItem.release,
      existingQueue: upcomingQueue,
    };
  }

  if (!(playingRelease && playingQueueItem)) {
    return null;
  }

  return {
    sourceRelease: playingRelease,
    existingQueue: [playingQueueItem],
  };
};
