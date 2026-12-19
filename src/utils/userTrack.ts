import type { DiscogsRelease } from "src/types";
import type { DiscogsTrack } from "src/types/discogs-release-detail.types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import { getQueueItemKey } from "src/utils/playbackQueue";
import { formatArtistNames } from "src/utils/releaseDisplay";
import {
  findTrackIndexByPosition,
  flattenTracklist,
  isPreviewTrackPosition,
  parseYoutubeVideoId,
} from "src/utils/releasePlayback";
import { isValidYoutubeVideoId } from "src/utils/youtubeVideoId";

export const TRACK_LISTEN_MIN_MS = 30_000;

export const USER_TRACK_STATS_KEYS_MAX = 100;

export type NormalizeTrackStatsKeysOptions = {
  max?: number;
  prioritizeKeys?: readonly string[];
};

export const normalizeTrackStatsKeys = (
  trackKeys: readonly string[],
  options?: number | NormalizeTrackStatsKeysOptions,
): string[] => {
  const max =
    typeof options === "number"
      ? options
      : (options?.max ?? USER_TRACK_STATS_KEYS_MAX);
  const prioritizeKeys =
    typeof options === "object" ? options?.prioritizeKeys : undefined;
  const unique = [...new Set(trackKeys)];

  if (unique.length <= max) {
    return unique;
  }

  if (!prioritizeKeys?.length) {
    return unique.slice(0, max);
  }

  const priority = new Set(prioritizeKeys);
  const ordered = [
    ...unique.filter((key) => priority.has(key)),
    ...unique.filter((key) => !priority.has(key)),
  ];

  return ordered.slice(0, max);
};

export type UserTrackStatCounts = {
  play_count: number;
  listen_count: number;
  youtube_id?: string | null;
  youtube_id_user_set?: boolean;
};

export const isUserSetTrackStatsYoutubeId = (
  stats: UserTrackStatCounts,
): boolean => stats.youtube_id_user_set === true;

export interface UserTrackRecordFields {
  track_key: string;
  track_title: string;
  track_position: string;
  instance_id: string;
  youtube_id?: string;
  artist?: string;
  release_title?: string;
}

export const buildTrackKey = (
  instanceId: string | number,
  trackPosition: string,
): string => getQueueItemKey({ instanceId: String(instanceId), trackPosition });

type CatalogTitleTrackRef = {
  track_key: string;
  instance_id: string;
  track_position: string;
};

export const buildCatalogTitleByTrackKey = (
  tracks: readonly CatalogTitleTrackRef[],
  releaseIndex: Map<string, DiscogsRelease>,
  releaseDetailById: Map<string, { tracklist?: DiscogsTrack[] } | undefined>,
): Map<string, string> => {
  const titles = new Map<string, string>();

  for (const track of tracks) {
    const release = releaseIndex.get(String(track.instance_id));
    const releaseId = release?.basic_information?.id;

    if (releaseId == null) {
      continue;
    }

    const detail = releaseDetailById.get(String(releaseId));
    const catalogTitle = detail?.tracklist
      ? findTracklistTitleByPosition(detail.tracklist, track.track_position)
      : null;

    if (catalogTitle) {
      titles.set(track.track_key, catalogTitle);
    }
  }

  return titles;
};

export const findTracklistTitleByPosition = (
  tracklist: DiscogsTrack[],
  position: string,
): string | null => {
  const flat = flattenTracklist(tracklist);
  const index = findTrackIndexByPosition(flat, position);

  if (index < 0) {
    return null;
  }

  const title = flat[index]?.title.trim();

  return title || null;
};

export const resolveTracklistRowDisplay = (
  trackPosition: string,
  trackTitle: string,
): {
  accessibleLabel: string;
  positionLabel: string | null;
  titleLabel: string;
} => {
  const accessibleLabel = formatTrackPositionTitle(trackPosition, trackTitle);
  const trimmedPosition = trackPosition.trim();
  const position =
    trimmedPosition && isPreviewTrackPosition(trimmedPosition)
      ? null
      : trimmedPosition || null;
  const title = trackTitle.trim();

  if (!position) {
    return {
      accessibleLabel,
      positionLabel: null,
      titleLabel: title || "Untitled track",
    };
  }

  if (!title || title === position) {
    return {
      accessibleLabel,
      positionLabel: position,
      titleLabel: "",
    };
  }

  const positionDashPrefix = `${position.toLowerCase()} - `;
  const positionSpacePrefix = `${position.toLowerCase()} `;

  let titleLabel = title;
  if (title.toLowerCase().startsWith(positionDashPrefix)) {
    titleLabel = title.slice(positionDashPrefix.length).trim();
  } else if (title.toLowerCase().startsWith(positionSpacePrefix)) {
    titleLabel = title.slice(positionSpacePrefix.length).trim();
  }

  return {
    accessibleLabel,
    positionLabel: position,
    titleLabel: titleLabel || title,
  };
};

export const formatTrackPositionTitle = (
  trackPosition: string,
  trackTitle: string,
): string => {
  const trimmedPosition = trackPosition.trim();
  const position =
    trimmedPosition && isPreviewTrackPosition(trimmedPosition)
      ? ""
      : trimmedPosition;
  const title = trackTitle.trim();

  if (!position) {
    return title || "Untitled track";
  }

  if (!title || title === position) {
    return position;
  }

  const positionDashPrefix = `${position.toLowerCase()} - `;
  const positionSpacePrefix = `${position.toLowerCase()} `;

  if (
    title.toLowerCase().startsWith(positionDashPrefix) ||
    title.toLowerCase().startsWith(positionSpacePrefix)
  ) {
    return title;
  }

  return `${position} - ${title}`;
};

export const formatTopUserTrackHeadLabel = ({
  track_position,
  track_title,
  catalogTrackTitle,
}: {
  track_position: string;
  track_title: string;
  catalogTrackTitle?: string | null;
}): string => {
  const position = track_position.trim();
  const stored = track_title.trim();
  const catalog = catalogTrackTitle?.trim() ?? "";

  let name = "";

  if (stored && stored !== position) {
    name = stored;
  } else if (catalog && catalog !== position) {
    name = catalog;
  } else if (stored) {
    name = stored;
  } else if (catalog) {
    name = catalog;
  } else {
    return position || "Untitled track";
  }

  return formatTrackPositionTitle(position, name);
};

export const formatUserTrackStatsLabel = (
  stats: UserTrackStatCounts,
): string | null => {
  const parts: string[] = [];

  if (stats.play_count > 0) {
    parts.push(
      `${stats.play_count} ${stats.play_count === 1 ? "play" : "plays"}`,
    );
  }

  if (stats.listen_count > 0) {
    parts.push(
      `${stats.listen_count} ${stats.listen_count === 1 ? "listen" : "listens"}`,
    );
  }

  return parts.length > 0 ? parts.join(" · ") : null;
};

export const formatUserTrackListenLabel = (
  stats: UserTrackStatCounts,
): string | null => {
  if (stats.listen_count <= 0) {
    return null;
  }

  return `${stats.listen_count} ${stats.listen_count === 1 ? "listen" : "listens"}`;
};

export const formatUserTrackListenTooltip = (
  stats: UserTrackStatCounts,
): string => {
  const listenRule =
    "A listen is 30+ seconds in a row, or the full track. Skipping early does not count.";

  if (stats.play_count <= stats.listen_count) {
    return listenRule;
  }

  const playLabel = stats.play_count === 1 ? "play" : "plays";
  const listenLabel = stats.listen_count === 1 ? "listen" : "listens";

  return `${stats.play_count} ${playLabel}, ${stats.listen_count} ${listenLabel}. ${listenRule}`;
};

export const buildYoutubeThumbnailUrl = (videoId: string): string | null => {
  if (!isValidYoutubeVideoId(videoId)) {
    return null;
  }

  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
};

export const normalizeYoutubeVideoInput = (input: string): string | null => {
  const trimmed = input.trim();

  if (!trimmed) {
    return null;
  }

  if (isValidYoutubeVideoId(trimmed)) {
    return trimmed;
  }

  return parseYoutubeVideoId(trimmed);
};

export const mapUserYoutubeIdsByPosition = (
  instanceId: string | number,
  tracks: readonly { position: string }[],
  stats: Record<string, UserTrackStatCounts> | undefined,
): Record<string, string> => {
  if (!stats) {
    return {};
  }

  const byPosition: Record<string, string> = {};

  for (const track of tracks) {
    const row = stats[buildTrackKey(instanceId, track.position)];

    if (!row) {
      continue;
    }

    const youtubeId = row.youtube_id?.trim();

    if (youtubeId && isUserSetTrackStatsYoutubeId(row)) {
      byPosition[track.position] = youtubeId;
    }
  }

  return byPosition;
};

export const mapTrackStatsByPosition = (
  instanceId: string | number,
  tracks: readonly { position: string }[],
  stats: Record<string, UserTrackStatCounts> | undefined,
): Record<string, UserTrackStatCounts> | undefined => {
  if (!stats) {
    return undefined;
  }

  const byPosition: Record<string, UserTrackStatCounts> = {};

  for (const track of tracks) {
    const row = stats[buildTrackKey(instanceId, track.position)];
    if (row && (row.play_count > 0 || row.listen_count > 0)) {
      byPosition[track.position] = row;
    }
  }

  return Object.keys(byPosition).length > 0 ? byPosition : undefined;
};

export const buildUserTrackFieldsFromQueueItem = (
  item: PlaybackQueueItem,
  youtubeId?: string | null,
): UserTrackRecordFields => {
  const { basic_information } = item.release;

  return {
    track_key: getQueueItemKey(item),
    track_title: item.trackTitle,
    track_position: item.trackPosition,
    instance_id: String(item.release.instance_id),
    ...(youtubeId ? { youtube_id: youtubeId } : {}),
    artist: formatArtistNames(item.release),
    release_title: basic_information.title,
  };
};

export const buildUserTrackFieldsFromRelease = ({
  release,
  trackPosition,
  trackTitle,
  youtubeId,
}: {
  release: DiscogsRelease;
  trackPosition: string;
  trackTitle: string;
  youtubeId?: string | null;
}): UserTrackRecordFields =>
  buildUserTrackFieldsFromQueueItem(
    {
      instanceId: String(release.instance_id),
      trackPosition,
      trackTitle,
      release,
    },
    youtubeId,
  );
