import { or } from "@prisma/orm-postgres/orm-client";
import {
  ADMIN_PULSE_FEED_LIMIT,
  ADMIN_PULSE_ONLINE_WINDOW_MS,
  ADMIN_PULSE_PLAYBACK_WINDOW_MS,
} from "src/constants/adminPulse.constants";
import { countRows, orm, ormTimestamp, toOrmDate } from "src/lib/db";
import type { AdminPulse, AdminPulseEvent } from "src/types/dashboard.types";
import { startOfUtcDay } from "src/utils/dateHelpers";

const FEED_PER_SOURCE = 10;

const timestampToIso = (value: unknown): string =>
  toOrmDate(value).toISOString();

const timestampToEpochMs = (value: unknown): number =>
  toOrmDate(value).getTime();

const resolveLatestPlaybackTimestampIso = ({
  lastPlayedAt,
  lastListenedAt,
  fallbackIso,
}: {
  lastPlayedAt: unknown;
  lastListenedAt: unknown;
  fallbackIso: string;
}): string => {
  const lastPlayedMs = lastPlayedAt ? timestampToEpochMs(lastPlayedAt) : 0;
  const lastListenedMs = lastListenedAt
    ? timestampToEpochMs(lastListenedAt)
    : 0;

  if (lastPlayedMs >= lastListenedMs && lastPlayedAt != null) {
    return timestampToIso(lastPlayedAt);
  }

  if (lastListenedAt != null) {
    return timestampToIso(lastListenedAt);
  }

  if (lastPlayedAt != null) {
    return timestampToIso(lastPlayedAt);
  }

  return fallbackIso;
};

const sortPulseEvents = (events: AdminPulseEvent[]): AdminPulseEvent[] =>
  [...events]
    .sort((left, right) => right.occurredAt.localeCompare(left.occurredAt))
    .slice(0, ADMIN_PULSE_FEED_LIMIT);

export const getAdminPulse = async (): Promise<AdminPulse> => {
  const generatedAt = new Date();
  const onlineSince = new Date(
    generatedAt.getTime() - ADMIN_PULSE_ONLINE_WINDOW_MS,
  );
  const playbackSince = new Date(
    generatedAt.getTime() - ADMIN_PULSE_PLAYBACK_WINDOW_MS,
  );
  const todayStart = startOfUtcDay(generatedAt);

  const [
    onlineNow,
    openedToday,
    signupsToday,
    newCratesToday,
    playbackUsersLastHour,
    recentSignups,
    recentOpens,
    recentCrates,
    recentPlaylists,
    recentPlayback,
  ] = await Promise.all([
    countRows(
      orm.Users.where((user) => user.lastSeenAt.gte(ormTimestamp(onlineSince))),
    ),
    countRows(
      orm.Users.where((user) => user.lastSeenAt.gte(ormTimestamp(todayStart))),
    ),
    countRows(
      orm.Users.where((user) => user.createdAt.gte(ormTimestamp(todayStart))),
    ),
    countRows(
      orm.Crates.where((crate) =>
        crate.createdAt.gte(ormTimestamp(todayStart)),
      ),
    ),
    orm.UserTracks.where((track) =>
      or(
        track.lastPlayedAt.gte(ormTimestamp(playbackSince)),
        track.lastListenedAt.gte(ormTimestamp(playbackSince)),
      ),
    )
      .groupBy("userId")
      .aggregate((aggregate) => ({
        count: aggregate.count(),
      }))
      .then((rows) => rows.length),
    orm.Users.where((user) => user.createdAt.gte(ormTimestamp(todayStart)))
      .select("discogsUserId", "username", "createdAt")
      .orderBy((user) => user.createdAt.desc())
      .limit(FEED_PER_SOURCE)
      .all(),
    orm.Users.where((user) => user.lastSeenAt.isNotNull())
      .select("discogsUserId", "username", "lastSeenAt")
      .orderBy((user) => user.lastSeenAt.desc())
      .limit(FEED_PER_SOURCE)
      .all(),
    orm.Crates.select("userId", "name", "createdAt", "username")
      .orderBy((crate) => crate.createdAt.desc())
      .limit(FEED_PER_SOURCE)
      .all(),
    orm.Playlists.select("userId", "name", "createdAt", "username")
      .orderBy((playlist) => playlist.createdAt.desc())
      .limit(FEED_PER_SOURCE)
      .all(),
    orm.UserTracks.where((track) =>
      or(
        track.lastPlayedAt.gte(ormTimestamp(playbackSince)),
        track.lastListenedAt.gte(ormTimestamp(playbackSince)),
      ),
    )
      .select(
        "userId",
        "trackTitle",
        "artist",
        "lastPlayedAt",
        "lastListenedAt",
      )
      .orderBy((track) => track.lastPlayedAt.desc())
      .orderBy((track) => track.lastListenedAt.desc())
      .limit(FEED_PER_SOURCE)
      .all(),
  ]);

  const playbackUserIds = [
    ...new Set(recentPlayback.map((track) => track.userId)),
  ];
  const playbackUserRows =
    playbackUserIds.length > 0
      ? await orm.Users.where((user) => user.discogsUserId.in(playbackUserIds))
          .select("discogsUserId", "username")
          .all()
      : [];
  const usernameByDiscogsId = new Map(
    playbackUserRows.map((user) => [user.discogsUserId, user.username]),
  );

  const signupEvents: AdminPulseEvent[] = recentSignups.map((user) => {
    const occurredAt = timestampToIso(user.createdAt);
    return {
      id: `signup:${user.discogsUserId}:${occurredAt}`,
      kind: "signup",
      occurredAt,
      username: user.username,
      userId: user.discogsUserId,
    };
  });

  const openedEvents: AdminPulseEvent[] = recentOpens
    .filter((user) => user.lastSeenAt != null)
    .map((user) => {
      const occurredAt = timestampToIso(user.lastSeenAt);
      return {
        id: `opened:${user.discogsUserId}:${occurredAt}`,
        kind: "opened_app",
        occurredAt,
        username: user.username,
        userId: user.discogsUserId,
      };
    });

  const crateEvents: AdminPulseEvent[] = recentCrates.map((crate) => {
    const occurredAt = timestampToIso(crate.createdAt);
    return {
      id: `crate:${crate.userId}:${occurredAt}:${crate.name}`,
      kind: "new_crate",
      occurredAt,
      username: crate.username ?? String(crate.userId),
      userId: crate.userId,
      detail: crate.name,
    };
  });

  const playlistEvents: AdminPulseEvent[] = recentPlaylists.map((playlist) => {
    const occurredAt = timestampToIso(playlist.createdAt);
    return {
      id: `playlist:${playlist.userId}:${occurredAt}:${playlist.name}`,
      kind: "new_playlist",
      occurredAt,
      username: playlist.username ?? String(playlist.userId),
      userId: playlist.userId,
      detail: playlist.name,
    };
  });

  const playbackEvents: AdminPulseEvent[] = recentPlayback.map((track) => {
    const occurredAt = resolveLatestPlaybackTimestampIso({
      lastPlayedAt: track.lastPlayedAt,
      lastListenedAt: track.lastListenedAt,
      fallbackIso: generatedAt.toISOString(),
    });
    const detail = [track.trackTitle, track.artist].filter(Boolean).join(" · ");

    return {
      id: `playback:${track.userId}:${track.trackTitle}:${occurredAt}`,
      kind: "playback",
      occurredAt,
      username: usernameByDiscogsId.get(track.userId) ?? String(track.userId),
      userId: track.userId,
      ...(detail.length > 0 ? { detail } : {}),
    };
  });

  const events = sortPulseEvents([
    ...signupEvents,
    ...openedEvents,
    ...crateEvents,
    ...playlistEvents,
    ...playbackEvents,
  ]);

  return {
    generatedAt: generatedAt.toISOString(),
    windows: {
      onlineNow,
      openedToday,
      signupsToday,
      newCratesToday,
      playbackUsersLastHour,
    },
    events,
  };
};
