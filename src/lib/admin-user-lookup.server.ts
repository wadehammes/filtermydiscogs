import { and } from "@prisma/orm-postgres/orm-client";
import { fetchCrateReleaseCountsByCrateId } from "src/lib/crate-release-counts.server";
import {
  countRows,
  db,
  type JsonValue,
  orm,
  ormTimestamp,
  queryRawRows,
} from "src/lib/db";
import { parseUserPreferences } from "src/lib/user-preferences.server";
import type { AdminUserLookupStats } from "src/types/adminUserLookup.types";
import { addUtcDays, startOfUtcDay } from "src/utils/dateHelpers";

const toIsoFromOrm = (value: unknown): string =>
  new Date(value as string | Date).toISOString();

const toIsoString = (value: unknown | null | undefined): string | null =>
  value ? toIsoFromOrm(value) : null;

const formatAnalyticsConsent = (
  value: boolean | undefined,
): AdminUserLookupStats["preferences"]["analyticsConsent"] => {
  if (value === true) {
    return "enabled";
  }

  if (value === false) {
    return "disabled";
  }

  return "unset";
};

type AdminUserLookupRow = {
  discogs_user_id: number;
  username: string;
  preferences: unknown;
  login_count: number;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
  email: string | null;
  marketing_emails_opt_in: boolean;
  welcome_email_sent: boolean;
};

type AdminUserLookupPlaybackRow = {
  track_rows: number;
  total_plays: number;
  total_listens: number;
  tracks_with_overrides: number;
  last_played_at: string | null;
  last_listened_at: string | null;
};

export const getAdminUserLookup = async (
  username: string,
): Promise<AdminUserLookupStats | null> => {
  const normalizedUsername = username.trim();

  if (normalizedUsername.length === 0) {
    return null;
  }

  const userRows = await queryRawRows<AdminUserLookupRow>(
    db.raw.sql`
      SELECT
        discogs_user_id,
        username,
        preferences,
        login_count,
        last_seen_at,
        created_at,
        updated_at,
        email,
        marketing_emails_opt_in,
        welcome_email_sent
      FROM users
      WHERE LOWER(username) = LOWER(${normalizedUsername})
      LIMIT 1
    `
      .returnsRow({
        discogs_user_id: "pg/int4@1",
        username: "pg/text@1",
        preferences: "pg/jsonb@1",
        login_count: "pg/int4@1",
        last_seen_at: "pg/timestamp-string@1",
        created_at: "pg/timestamp-string@1",
        updated_at: "pg/timestamp-string@1",
        email: "pg/text@1",
        marketing_emails_opt_in: "pg/bool@1",
        welcome_email_sent: "pg/bool@1",
      })
      .build(),
  );

  const user = userRows[0];

  if (!user) {
    return null;
  }

  const userId = user.discogs_user_id;
  const now = startOfUtcDay(new Date());
  const sevenDaysAgo = addUtcDays(now, -7);
  const thirtyDaysAgo = addUtcDays(now, -30);
  const preferences = parseUserPreferences(user.preferences as JsonValue);

  const [
    totalCrates,
    publicCrates,
    packedEnabledCrates,
    cratesWithNotes,
    totalReleases,
    packedReleases,
    setMarkers,
    releasesAddedLast7Days,
    releasesAddedLast30Days,
    lastCrateUpdate,
    lastReleaseAdded,
    lastPlaylistUpdate,
    totalPlaylists,
    totalPlaylistTracks,
    playbackAggregatesRows,
    tracksWithOverrides,
    crates,
    playlists,
  ] = await Promise.all([
    countRows(orm.Crates.where({ userId })),
    countRows(orm.Crates.where({ userId, private: false })),
    countRows(orm.Crates.where({ userId, packedEnabled: true })),
    countRows(
      orm.Crates.where({ userId }).where((crate) =>
        and(crate.notes.isNotNull(), crate.notes.neq("")),
      ),
    ),
    countRows(orm.CrateReleases.where({ userId })),
    countRows(
      orm.CrateReleases.where({ userId }).where((release) =>
        release.foundAt.isNotNull(),
      ),
    ),
    countRows(orm.CrateSetMarkers.where({ userId })),
    countRows(
      orm.CrateReleases.where({ userId }).where((release) =>
        release.addedAt.gte(ormTimestamp(sevenDaysAgo)),
      ),
    ),
    countRows(
      orm.CrateReleases.where({ userId }).where((release) =>
        release.addedAt.gte(ormTimestamp(thirtyDaysAgo)),
      ),
    ),
    orm.Crates.where({ userId }).aggregate((aggregate) => ({
      updatedAt: aggregate.max("updatedAt"),
    })),
    orm.CrateReleases.where({ userId }).aggregate((aggregate) => ({
      addedAt: aggregate.max("addedAt"),
    })),
    orm.Playlists.where({ userId }).aggregate((aggregate) => ({
      updatedAt: aggregate.max("updatedAt"),
    })),
    countRows(orm.Playlists.where({ userId })),
    countRows(orm.PlaylistTracks.where({ userId })),
    queryRawRows<AdminUserLookupPlaybackRow>(
      db.raw.sql`
        SELECT
          COUNT(*)::int AS track_rows,
          COALESCE(SUM(play_count), 0)::int AS total_plays,
          COALESCE(SUM(listen_count), 0)::int AS total_listens,
          COUNT(*) FILTER (
            WHERE youtube_id IS NOT NULL AND btrim(youtube_id) <> ''
          )::int AS tracks_with_overrides,
          MAX(last_played_at) AS last_played_at,
          MAX(last_listened_at) AS last_listened_at
        FROM user_tracks
        WHERE user_id = ${userId}
      `
        .returnsRow({
          track_rows: "pg/int4@1",
          total_plays: "pg/int4@1",
          total_listens: "pg/int4@1",
          tracks_with_overrides: "pg/int4@1",
          last_played_at: "pg/timestamp-string@1",
          last_listened_at: "pg/timestamp-string@1",
        })
        .build(),
    ),
    countRows(
      orm.UserTracks.where({ userId }).where((track) =>
        and(track.youtubeId.isNotNull(), track.youtubeId.neq("")),
      ),
    ),
    orm.Crates.where({ userId })
      .include("crateSetMarkers", (markers) => markers.count())
      .orderBy((crate) => crate.updatedAt.desc())
      .limit(25)
      .all(),
    orm.Playlists.where({ userId })
      .include("playlistTracks", (tracks) => tracks.count())
      .orderBy((playlist) => playlist.updatedAt.desc())
      .limit(25)
      .all(),
  ]);

  const playbackAggregates = playbackAggregatesRows[0] ?? {
    track_rows: 0,
    total_plays: 0,
    total_listens: 0,
    tracks_with_overrides: 0,
    last_played_at: null,
    last_listened_at: null,
  };

  const releaseCountByCrateId = await fetchCrateReleaseCountsByCrateId({
    userId,
    crateIds: crates.map((crate) => crate.id),
  });

  return {
    user: {
      discogsUserId: user.discogs_user_id,
      username: user.username,
      createdAt: toIsoFromOrm(user.created_at),
      updatedAt: toIsoFromOrm(user.updated_at),
      lastSeenAt: toIsoString(user.last_seen_at),
      loginCount: user.login_count,
    },
    contact: {
      email:
        user.email != null && user.email.trim().length > 0
          ? user.email.trim()
          : null,
      marketingEmailsOptIn: user.marketing_emails_opt_in,
      welcomeEmailSent: user.welcome_email_sent,
    },
    preferences: {
      theme: preferences.theme,
      defaultView: preferences.view.currentView,
      defaultCollectionSidePanel: preferences.defaultCollectionSidePanel,
      persistFilters: preferences.persistFilters,
      autoPlayOnQueueAdd: preferences.autoPlayOnQueueAdd,
      extendQueueWithSimilarReleases:
        preferences.extendQueueWithSimilarReleases,
      analyticsConsent: formatAnalyticsConsent(preferences.analyticsConsent),
      savedViewsCount: preferences.filterViews.length,
    },
    totals: {
      crates: totalCrates,
      releases: totalReleases,
      publicCrates,
      packedEnabledCrates,
      cratesWithNotes,
      setMarkers,
      packedReleases,
      playlists: totalPlaylists,
      playlistTracks: totalPlaylistTracks,
    },
    activity: {
      lastCrateUpdateAt: toIsoString(lastCrateUpdate.updatedAt),
      lastReleaseAddedAt: toIsoString(lastReleaseAdded.addedAt),
      lastPlaylistUpdateAt: toIsoString(lastPlaylistUpdate.updatedAt),
      releasesAddedLast7Days,
      releasesAddedLast30Days,
    },
    playback: {
      trackRows: playbackAggregates.track_rows,
      totalPlays: playbackAggregates.total_plays,
      totalListens: playbackAggregates.total_listens,
      tracksWithOverrides,
      lastPlayedAt: toIsoString(playbackAggregates.last_played_at),
      lastListenedAt: toIsoString(playbackAggregates.last_listened_at),
    },
    crates: crates.map((crate) => ({
      id: crate.id,
      name: crate.name,
      releaseCount: releaseCountByCrateId.get(crate.id) ?? 0,
      markerCount: crate.crateSetMarkers,
      private: crate.private,
      packedEnabled: crate.packedEnabled,
      hasNotes: Boolean(crate.notes && crate.notes.trim().length > 0),
      createdAt: toIsoFromOrm(crate.createdAt),
      updatedAt: toIsoFromOrm(crate.updatedAt),
    })),
    playlists: playlists.map((playlist) => ({
      id: playlist.id,
      name: playlist.name,
      trackCount: playlist.playlistTracks,
      private: playlist.private,
      publicViewCount: playlist.publicViewCount,
      publicPlayCount: playlist.publicPlayCount,
      updatedAt: toIsoFromOrm(playlist.updatedAt),
    })),
  };
};
