import { orm, ormTimestamp } from "src/lib/db";
import type {
  UserTrackMetadataBody,
  UserTrackRecordBody,
  UserTrackYoutubeOverrideBody,
} from "src/lib/validation/userTrack.schemas";
import type { DiscogsRelease } from "src/types";
import type {
  TopUserTrack,
  TopUserTracksResponse,
} from "src/types/dashboard.types";

const metadataFromRecordBody = (
  body: Pick<
    UserTrackRecordBody,
    | "track_title"
    | "track_position"
    | "instance_id"
    | "artist"
    | "release_title"
  > & {
    youtube_id?: string | null | undefined;
  },
  now: Date,
  options?: { youtubeIdUserSet?: boolean },
) => ({
  trackTitle: body.track_title,
  trackPosition: body.track_position,
  instanceId: body.instance_id,
  ...(body.youtube_id !== undefined ? { youtubeId: body.youtube_id } : {}),
  ...(body.youtube_id !== undefined && options?.youtubeIdUserSet !== undefined
    ? { youtubeIdUserSet: options.youtubeIdUserSet }
    : {}),
  ...(body.artist !== undefined ? { artist: body.artist } : {}),
  ...(body.release_title !== undefined
    ? { releaseTitle: body.release_title }
    : {}),
  updatedAt: ormTimestamp(now),
});

export const recordUserTrackEvent = async (
  userId: number,
  body: UserTrackRecordBody,
): Promise<void> => {
  const now = new Date();
  const sharedData = metadataFromRecordBody(body, now);
  const where = { userId, trackKey: body.track_key };
  const existing = await orm.UserTracks.where(where).first();

  if (body.event === "play") {
    if (existing) {
      await orm.UserTracks.where(where).updateFirst({
        ...sharedData,
        playCount: existing.playCount + 1,
        lastPlayedAt: ormTimestamp(now),
      });
      return;
    }

    await orm.UserTracks.create({
      userId,
      trackKey: body.track_key,
      ...sharedData,
      playCount: 1,
      listenCount: 0,
      lastPlayedAt: ormTimestamp(now),
      firstPlayedAt: ormTimestamp(now),
    });
    return;
  }

  if (existing) {
    await orm.UserTracks.where(where).updateFirst({
      ...sharedData,
      listenCount: existing.listenCount + 1,
      lastListenedAt: ormTimestamp(now),
    });
    return;
  }

  await orm.UserTracks.create({
    userId,
    trackKey: body.track_key,
    ...sharedData,
    playCount: 0,
    listenCount: 1,
    lastListenedAt: ormTimestamp(now),
    firstPlayedAt: ormTimestamp(now),
  });
};

export type UserTrackStatsRow = {
  play_count: number;
  listen_count: number;
  youtube_id: string | null;
  youtube_id_user_set: boolean;
};

export const ensureUserTrackMetadata = async (
  userId: number,
  body: UserTrackMetadataBody | UserTrackYoutubeOverrideBody,
  options?: { youtubeIdUserSet?: boolean },
): Promise<void> => {
  const now = new Date();
  const youtubeIdUserSet =
    options?.youtubeIdUserSet ??
    ("youtube_id_user_set" in body && body.youtube_id_user_set !== undefined
      ? body.youtube_id_user_set
      : undefined);
  const sharedData = metadataFromRecordBody(body, now, {
    ...(youtubeIdUserSet !== undefined ? { youtubeIdUserSet } : {}),
  });

  await orm.UserTracks.upsert({
    create: {
      userId,
      trackKey: body.track_key,
      ...sharedData,
      playCount: 0,
      listenCount: 0,
      firstPlayedAt: ormTimestamp(now),
      youtubeIdUserSet: youtubeIdUserSet ?? false,
    },
    update: sharedData,
    conflictOn: { userId, trackKey: body.track_key },
  });
};

export const saveUserTrackYoutubeOverride = async (
  userId: number,
  body: UserTrackYoutubeOverrideBody,
): Promise<void> => {
  let youtubeIdUserSet = true;

  if (body.youtube_id === null) {
    youtubeIdUserSet = false;
  } else if (body.youtube_id_user_set === false) {
    youtubeIdUserSet = false;
  }

  await ensureUserTrackMetadata(userId, body, {
    youtubeIdUserSet,
  });
};

export const fetchUserTrackStats = async (
  userId: number,
  trackKeys: string[],
): Promise<Record<string, UserTrackStatsRow>> => {
  if (trackKeys.length === 0) {
    return {};
  }

  const rows = await orm.UserTracks.where({ userId })
    .where((track) => track.trackKey.in(trackKeys))
    .select(
      "trackKey",
      "playCount",
      "listenCount",
      "youtubeId",
      "youtubeIdUserSet",
    )
    .all();

  const stats: Record<string, UserTrackStatsRow> = {};

  for (const key of trackKeys) {
    stats[key] = {
      play_count: 0,
      listen_count: 0,
      youtube_id: null,
      youtube_id_user_set: false,
    };
  }

  for (const row of rows) {
    stats[row.trackKey] = {
      play_count: row.playCount,
      listen_count: row.listenCount,
      youtube_id: row.youtubeId,
      youtube_id_user_set: row.youtubeIdUserSet,
    };
  }

  return stats;
};

type TopUserTrackRow = Omit<TopUserTrack, "release_thumb">;

const mapTopUserTrackRow = (row: {
  trackKey: string;
  instanceId: string;
  trackTitle: string;
  trackPosition: string;
  artist: string | null;
  releaseTitle: string | null;
  playCount: number;
  listenCount: number;
}): TopUserTrackRow => ({
  track_key: row.trackKey,
  instance_id: row.instanceId,
  track_title: row.trackTitle,
  track_position: row.trackPosition,
  artist: row.artist,
  release_title: row.releaseTitle,
  play_count: row.playCount,
  listen_count: row.listenCount,
});

const topUserTrackSelect = [
  "trackKey",
  "instanceId",
  "trackTitle",
  "trackPosition",
  "artist",
  "releaseTitle",
  "playCount",
  "listenCount",
] as const;

const thumbUrlFromReleaseData = (releaseData: unknown): string | null => {
  const release = releaseData as DiscogsRelease;
  const basic = release?.basic_information;

  if (!basic) {
    return null;
  }

  return basic.cover_image || basic.thumb || null;
};

const loadThumbByInstanceId = async (
  userId: number,
  instanceIds: string[],
): Promise<Map<string, string>> => {
  const thumbByInstanceId = new Map<string, string>();

  if (instanceIds.length === 0) {
    return thumbByInstanceId;
  }

  const crateRows = await orm.CrateReleases.where({ userId })
    .where((release) => release.instanceId.in(instanceIds))
    .select("instanceId", "releaseData")
    .all();

  for (const row of crateRows) {
    if (thumbByInstanceId.has(row.instanceId)) {
      continue;
    }

    const thumb = thumbUrlFromReleaseData(row.releaseData);

    if (thumb) {
      thumbByInstanceId.set(row.instanceId, thumb);
    }
  }

  return thumbByInstanceId;
};

const withReleaseThumbs = (
  tracks: TopUserTrackRow[],
  thumbByInstanceId: Map<string, string>,
): TopUserTrack[] =>
  tracks.map((track) => ({
    ...track,
    release_thumb: thumbByInstanceId.get(track.instance_id) ?? null,
  }));

export const fetchTopUserTracks = async (
  userId: number,
  limit: number,
): Promise<TopUserTracksResponse> => {
  const [mostPlayed, mostListened] = await Promise.all([
    orm.UserTracks.where({ userId })
      .where((track) => track.playCount.gt(0))
      .orderBy((track) => track.playCount.desc())
      .orderBy((track) => track.lastPlayedAt.desc())
      .limit(limit)
      .select(...topUserTrackSelect)
      .all(),
    orm.UserTracks.where({ userId })
      .where((track) => track.listenCount.gt(0))
      .orderBy((track) => track.listenCount.desc())
      .orderBy((track) => track.lastListenedAt.desc())
      .limit(limit)
      .select(...topUserTrackSelect)
      .all(),
  ]);

  const instanceIds = [
    ...new Set(
      [...mostPlayed, ...mostListened].map((track) => track.instanceId),
    ),
  ];
  const thumbByInstanceId = await loadThumbByInstanceId(userId, instanceIds);

  return {
    most_played: withReleaseThumbs(
      mostPlayed.map(mapTopUserTrackRow),
      thumbByInstanceId,
    ),
    most_listened: withReleaseThumbs(
      mostListened.map(mapTopUserTrackRow),
      thumbByInstanceId,
    ),
  };
};
