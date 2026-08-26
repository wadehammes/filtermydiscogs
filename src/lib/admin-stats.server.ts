import { and, not, or } from "@prisma/orm-postgres/orm-client";
import { cacheLife, cacheTag } from "next/cache";
import { fetchAdminUserTrackStats } from "src/lib/admin-user-track-stats.server";
import {
  countRows,
  db,
  orm,
  ormTimestamp,
  queryRawRows,
  sqlDate,
  sqlTimestamp,
} from "src/lib/db";
import type {
  AdminStats,
  AdminStatsDailyCountPoint,
  AdminStatsGrowthDataPoint,
  AdminStatsRecentActivityPeriod,
  AdminStatsReturningUsersTimeSeries,
  AdminStatsTopUser,
  AdminStatsUserTrackPlaybackWindow,
} from "src/types/dashboard.types";
import { addUtcDays, startOfUtcDay } from "src/utils/dateHelpers";

export const ADMIN_STATS_CACHE_SECONDS = 60;
export const RETURNING_USERS_SERIES_DAYS = 90;

type WindowCountRow = {
  last_7d: number;
  last_30d: number;
};

type UserOverviewRow = WindowCountRow & {
  total: number;
};

type CrateOverviewRow = WindowCountRow & {
  total: number;
  public_crates: number;
  packed_enabled_crates: number;
  crates_with_notes: number;
  public_last_7d: number;
  public_last_30d: number;
};

type ReleaseOverviewRow = WindowCountRow & {
  total: number;
  packed_total: number;
  packed_last_7d: number;
  packed_last_30d: number;
};

type SetMarkerOverviewRow = WindowCountRow & {
  total: number;
};

type PlaylistOverviewRow = WindowCountRow & {
  total_playlists: number;
  public_playlists: number;
  users_with_playlists: number;
  public_views: number;
  public_plays: number;
};

type AccountPreferencesBreakdownRow = {
  key: string;
  count: number;
};

type AccountPreferencesAnalyticsRow = {
  status: "enabled" | "disabled" | "unset";
  count: number;
};

type AccountPreferencesSavedViewsOverviewRow = {
  users_with_saved_views: number;
  total_saved_views: number;
};

const SAVED_VIEW_COUNT_BUCKETS = ["0", "1", "2-5", "6+"] as const;

const normalizeSavedViewsBreakdown = (
  rows: AccountPreferencesBreakdownRow[],
): AccountPreferencesBreakdownRow[] => {
  const counts = new Map(rows.map((row) => [row.key, row.count]));

  return SAVED_VIEW_COUNT_BUCKETS.map((key) => ({
    key,
    count: counts.get(key) ?? 0,
  }));
};

type TopUserRow = AdminStatsTopUser;

type GrowthRow = AdminStatsGrowthDataPoint;

const roundAverage = (numerator: number, denominator: number): number => {
  if (denominator === 0) {
    return 0;
  }

  return Math.round((numerator / denominator) * 10) / 10;
};

const countDistinctActiveUsers = async (since: Date): Promise<number> => {
  const rows = await queryRawRows<{ count: number }>(
    db.raw.sql`
      SELECT COUNT(*)::int AS count
      FROM (
        SELECT user_id FROM crates WHERE updated_at >= ${sqlTimestamp(since)}::timestamptz
        UNION
        SELECT user_id FROM crate_releases WHERE added_at >= ${sqlTimestamp(since)}::timestamptz
      ) active_users
    `
      .returnsRow({ count: "pg/int4@1" })
      .build(),
  );

  return rows[0]?.count ?? 0;
};

const fetchReturningUsersTimeSeries =
  async (): Promise<AdminStatsReturningUsersTimeSeries> => {
    const end = startOfUtcDay(new Date());
    const start = addUtcDays(end, -(RETURNING_USERS_SERIES_DAYS - 1));

    const rows = await queryRawRows<{
      date: string;
      count_7d: number;
      count_30d: number;
      count_90d: number;
    }>(
      db.raw.sql`
        WITH days AS (
          SELECT day::date AS day
          FROM generate_series(
            ${sqlDate(start)}::date,
            ${sqlDate(end)}::date,
            INTERVAL '1 day'
          ) AS day
        )
        SELECT
          to_char(days.day, 'YYYY-MM-DD') AS date,
          COUNT(*) FILTER (
            WHERE u.created_at < days.day - INTERVAL '7 days'
              AND u.updated_at >= days.day - INTERVAL '7 days'
              AND u.updated_at < days.day + INTERVAL '1 day'
          )::int AS count_7d,
          COUNT(*) FILTER (
            WHERE u.created_at < days.day - INTERVAL '30 days'
              AND u.updated_at >= days.day - INTERVAL '30 days'
              AND u.updated_at < days.day + INTERVAL '1 day'
          )::int AS count_30d,
          COUNT(*) FILTER (
            WHERE u.created_at < days.day - INTERVAL '90 days'
              AND u.updated_at >= days.day - INTERVAL '90 days'
              AND u.updated_at < days.day + INTERVAL '1 day'
          )::int AS count_90d
        FROM days
        CROSS JOIN users u
        GROUP BY days.day
        ORDER BY days.day
      `
        .returnsRow({
          date: "pg/text@1",
          count_7d: "pg/int4@1",
          count_30d: "pg/int4@1",
          count_90d: "pg/int4@1",
        })
        .build(),
    );

    const last7Days: AdminStatsDailyCountPoint[] = [];
    const last30Days: AdminStatsDailyCountPoint[] = [];
    const last90Days: AdminStatsDailyCountPoint[] = [];

    for (const row of rows) {
      last7Days.push({ date: row.date, count: row.count_7d });
      last30Days.push({ date: row.date, count: row.count_30d });
      last90Days.push({ date: row.date, count: row.count_90d });
    }

    return { last7Days, last30Days, last90Days };
  };

export const fetchAdminEngagementStats = async ({
  sevenDaysAgo,
  thirtyDaysAgo,
  ninetyDaysAgo,
  totalCrates,
  totalReleases,
}: {
  sevenDaysAgo: Date;
  thirtyDaysAgo: Date;
  ninetyDaysAgo: Date;
  totalCrates: number;
  totalReleases: number;
}) => {
  const [
    seenUsersLast7Days,
    seenUsersLast30Days,
    activeUsersLast7Days,
    activeUsersLast30Days,
    returningUsersLast7Days,
    returningUsersLast30Days,
    usersWithNoCrates,
    usersWithCrates,
    staleAccounts,
    returningUsersTimeSeries,
  ] = await Promise.all([
    countRows(
      orm.Users.where((user) =>
        user.lastSeenAt.gte(ormTimestamp(sevenDaysAgo)),
      ),
    ),
    countRows(
      orm.Users.where((user) =>
        user.lastSeenAt.gte(ormTimestamp(thirtyDaysAgo)),
      ),
    ),
    countDistinctActiveUsers(sevenDaysAgo),
    countDistinctActiveUsers(thirtyDaysAgo),
    countRows(
      orm.Users.where((user) =>
        and(
          user.lastSeenAt.gte(ormTimestamp(sevenDaysAgo)),
          user.createdAt.lt(ormTimestamp(sevenDaysAgo)),
        ),
      ),
    ),
    countRows(
      orm.Users.where((user) =>
        and(
          user.lastSeenAt.gte(ormTimestamp(thirtyDaysAgo)),
          user.createdAt.lt(ormTimestamp(thirtyDaysAgo)),
        ),
      ),
    ),
    countRows(orm.Users.where((user) => user.crates.none())),
    countRows(orm.Users.where((user) => user.crates.some())),
    countRows(
      orm.Users.where((user) =>
        and(
          user.crates.some(),
          not(
            or(
              user.crates.some((crate) =>
                crate.updatedAt.gte(ormTimestamp(ninetyDaysAgo)),
              ),
              user.crates.some((crate) =>
                crate.crateReleases.some((release) =>
                  release.addedAt.gte(ormTimestamp(ninetyDaysAgo)),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
    fetchReturningUsersTimeSeries(),
  ]);

  return {
    seenUsers: {
      last7Days: seenUsersLast7Days,
      last30Days: seenUsersLast30Days,
    },
    activeUsers: {
      last7Days: activeUsersLast7Days,
      last30Days: activeUsersLast30Days,
    },
    returningUsers: {
      last7Days: returningUsersLast7Days,
      last30Days: returningUsersLast30Days,
    },
    returningUsersTimeSeries,
    signupFunnel: {
      usersWithNoCrates,
      usersWithCrates,
    },
    averages: {
      cratesPerUser: roundAverage(totalCrates, usersWithCrates),
      releasesPerCrate: roundAverage(totalReleases, totalCrates),
    },
    staleAccounts,
  };
};

const buildRecentActivityPeriod = ({
  users,
  crates,
  releases,
  publicCrates,
  setMarkers,
  packedReleases,
  playlists,
  userTracksActivity,
  window,
}: {
  users: UserOverviewRow;
  crates: CrateOverviewRow;
  releases: ReleaseOverviewRow;
  publicCrates: Pick<CrateOverviewRow, "public_last_7d" | "public_last_30d">;
  setMarkers: SetMarkerOverviewRow;
  packedReleases: Pick<
    ReleaseOverviewRow,
    "packed_last_7d" | "packed_last_30d"
  >;
  playlists: Pick<PlaylistOverviewRow, "last_7d" | "last_30d">;
  userTracksActivity: AdminStatsUserTrackPlaybackWindow;
  window: "last_7d" | "last_30d";
}): AdminStatsRecentActivityPeriod => ({
  newUsers: users[window],
  newCrates: crates[window],
  newReleases: releases[window],
  newPublicCrates: publicCrates[`public_${window}`],
  newSetMarkers: setMarkers[window],
  newPackedReleases: packedReleases[`packed_${window}`],
  newPlaylists: playlists[window],
  newUserTracks: userTracksActivity.newUserTracks,
  activePlaybackUsers: userTracksActivity.activePlaybackUsers,
});

type AccountContactOverviewRow = {
  users_with_email: number;
  marketing_opt_in: number;
  welcome_email_sent: number;
};

export const fetchAdminAccountContactStats = async (): Promise<
  AdminStats["accountContact"]
> => {
  const rows = await queryRawRows<AccountContactOverviewRow>(
    db.raw.sql`
      SELECT
        COUNT(*) FILTER (
          WHERE email IS NOT NULL AND btrim(email) <> ''
        )::int AS users_with_email,
        COUNT(*) FILTER (WHERE marketing_emails_opt_in = true)::int AS marketing_opt_in,
        COUNT(*) FILTER (WHERE welcome_email_sent = true)::int AS welcome_email_sent
      FROM users
    `
      .returnsRow({
        users_with_email: "pg/int4@1",
        marketing_opt_in: "pg/int4@1",
        welcome_email_sent: "pg/int4@1",
      })
      .build(),
  );
  const overview = rows[0];

  return {
    usersWithEmail: overview?.users_with_email ?? 0,
    marketingOptInEnabled: overview?.marketing_opt_in ?? 0,
    welcomeEmailSent: overview?.welcome_email_sent ?? 0,
  };
};

const mapAnalyticsConsentCounts = (
  rows: AccountPreferencesAnalyticsRow[],
): AdminStats["accountPreferences"]["analyticsConsent"] => {
  const counts = {
    enabled: 0,
    disabled: 0,
    unset: 0,
  };

  for (const row of rows) {
    counts[row.status] = row.count;
  }

  return counts;
};

export const fetchAdminAccountPreferencesStats = async (): Promise<
  AdminStats["accountPreferences"]
> => {
  const [
    persistFiltersRows,
    analyticsRows,
    autoPlayRows,
    similarQueueRows,
    themeRows,
    viewRows,
    sidePanelRows,
    savedViewsOverviewRows,
    savedViewsBreakdownRows,
  ] = await Promise.all([
    queryRawRows<{ count: number }>(
      db.raw.sql`
        SELECT COUNT(*)::int AS count
        FROM users
        WHERE COALESCE((preferences->>'persistFilters')::boolean, true) = true
      `
        .returnsRow({ count: "pg/int4@1" })
        .build(),
    ),
    queryRawRows<AccountPreferencesAnalyticsRow>(
      db.raw.sql`
        SELECT
          CASE
            WHEN preferences->'analyticsConsent' IS NULL THEN 'unset'
            WHEN (preferences->>'analyticsConsent')::boolean = true THEN 'enabled'
            ELSE 'disabled'
          END AS status,
          COUNT(*)::int AS count
        FROM users
        GROUP BY 1
      `
        .returnsRow({
          status: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<{ count: number }>(
      db.raw.sql`
        SELECT COUNT(*)::int AS count
        FROM users
        WHERE COALESCE((preferences->>'autoPlayOnQueueAdd')::boolean, true) = true
      `
        .returnsRow({ count: "pg/int4@1" })
        .build(),
    ),
    queryRawRows<{ count: number }>(
      db.raw.sql`
        SELECT COUNT(*)::int AS count
        FROM users
        WHERE COALESCE((preferences->>'extendQueueWithSimilarReleases')::boolean, false) = true
      `
        .returnsRow({ count: "pg/int4@1" })
        .build(),
    ),
    queryRawRows<AccountPreferencesBreakdownRow>(
      db.raw.sql`
        SELECT
          CASE
            WHEN preferences->>'theme' IN (
              'light',
              'dim',
              'sepia',
              'forest',
              'amber',
              'slate',
              'dark',
              'midnight',
              'codex',
              'discogs',
              'wine',
              'futuristic',
              'high-contrast',
              'system'
            ) THEN preferences->>'theme'
            ELSE 'light'
          END AS key,
          COUNT(*)::int AS count
        FROM users
        GROUP BY 1
        ORDER BY count DESC, key ASC
      `
        .returnsRow({
          key: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<AccountPreferencesBreakdownRow>(
      db.raw.sql`
        SELECT
          CASE
            WHEN preferences->'view'->>'currentView' IN ('card', 'list', 'random')
            THEN preferences->'view'->>'currentView'
            ELSE 'card'
          END AS key,
          COUNT(*)::int AS count
        FROM users
        GROUP BY 1
        ORDER BY count DESC, key ASC
      `
        .returnsRow({
          key: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<AccountPreferencesBreakdownRow>(
      db.raw.sql`
        SELECT
          CASE
            WHEN preferences->>'defaultCollectionSidePanel' = 'playlists'
            THEN 'playlists'
            ELSE 'crates'
          END AS key,
          COUNT(*)::int AS count
        FROM users
        GROUP BY 1
        ORDER BY count DESC, key ASC
      `
        .returnsRow({
          key: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<AccountPreferencesSavedViewsOverviewRow>(
      db.raw.sql`
        SELECT
          COUNT(*) FILTER (
            WHERE CASE
              WHEN jsonb_typeof(preferences->'filterViews') = 'array'
              THEN jsonb_array_length(preferences->'filterViews')
              ELSE 0
            END > 0
          )::int AS users_with_saved_views,
          COALESCE(
            SUM(
              CASE
                WHEN jsonb_typeof(preferences->'filterViews') = 'array'
                THEN jsonb_array_length(preferences->'filterViews')
                ELSE 0
              END
            ),
            0
          )::int AS total_saved_views
        FROM users
      `
        .returnsRow({
          users_with_saved_views: "pg/int4@1",
          total_saved_views: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<AccountPreferencesBreakdownRow>(
      db.raw.sql`
        WITH view_counts AS (
          SELECT
            CASE
              WHEN jsonb_typeof(preferences->'filterViews') = 'array'
              THEN jsonb_array_length(preferences->'filterViews')
              ELSE 0
            END AS view_count
          FROM users
        )
        SELECT
          CASE
            WHEN view_count = 0 THEN '0'
            WHEN view_count = 1 THEN '1'
            WHEN view_count BETWEEN 2 AND 5 THEN '2-5'
            ELSE '6+'
          END AS key,
          COUNT(*)::int AS count
        FROM view_counts
        GROUP BY 1
        ORDER BY MIN(view_count)
      `
        .returnsRow({
          key: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
  ]);

  const savedViewsOverview = savedViewsOverviewRows[0];

  return {
    persistFiltersEnabled: persistFiltersRows[0]?.count ?? 0,
    analyticsConsent: mapAnalyticsConsentCounts(analyticsRows),
    autoPlayOnQueueAddEnabled: autoPlayRows[0]?.count ?? 0,
    extendQueueWithSimilarReleasesEnabled: similarQueueRows[0]?.count ?? 0,
    themes: themeRows,
    defaultViews: viewRows,
    defaultSidePanels: sidePanelRows,
    savedViews: {
      usersWithSavedViews: savedViewsOverview?.users_with_saved_views ?? 0,
      totalSavedViews: savedViewsOverview?.total_saved_views ?? 0,
      countBreakdown: normalizeSavedViewsBreakdown(savedViewsBreakdownRows),
    },
  };
};

const fetchAdminStatsUncached = async (): Promise<AdminStats> => {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  const [
    usersOverview,
    cratesOverview,
    releasesOverview,
    setMarkersOverview,
    playlistsOverview,
    totalPlaylistTracks,
    topUsersByCrates,
    topUsersByReleases,
    userGrowth,
    crateGrowth,
    releaseGrowth,
    publicCrateGrowth,
    setMarkerGrowth,
    accountContact,
    accountPreferences,
    userTrackStats,
  ] = await Promise.all([
    queryRawRows<UserOverviewRow>(
      db.raw.sql`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(sevenDaysAgo)}::timestamptz)::int AS last_7d,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(thirtyDaysAgo)}::timestamptz)::int AS last_30d
        FROM users
      `
        .returnsRow({
          total: "pg/int4@1",
          last_7d: "pg/int4@1",
          last_30d: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<CrateOverviewRow>(
      db.raw.sql`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE private = false)::int AS public_crates,
          COUNT(*) FILTER (WHERE packed_enabled = true)::int AS packed_enabled_crates,
          COUNT(*) FILTER (WHERE notes IS NOT NULL AND notes <> '')::int AS crates_with_notes,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(sevenDaysAgo)}::timestamptz)::int AS last_7d,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(thirtyDaysAgo)}::timestamptz)::int AS last_30d,
          COUNT(*) FILTER (WHERE private = false AND created_at >= ${sqlTimestamp(sevenDaysAgo)}::timestamptz)::int AS public_last_7d,
          COUNT(*) FILTER (WHERE private = false AND created_at >= ${sqlTimestamp(thirtyDaysAgo)}::timestamptz)::int AS public_last_30d
        FROM crates
      `
        .returnsRow({
          total: "pg/int4@1",
          public_crates: "pg/int4@1",
          packed_enabled_crates: "pg/int4@1",
          crates_with_notes: "pg/int4@1",
          last_7d: "pg/int4@1",
          last_30d: "pg/int4@1",
          public_last_7d: "pg/int4@1",
          public_last_30d: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<ReleaseOverviewRow>(
      db.raw.sql`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE added_at >= ${sqlTimestamp(sevenDaysAgo)}::timestamptz)::int AS last_7d,
          COUNT(*) FILTER (WHERE added_at >= ${sqlTimestamp(thirtyDaysAgo)}::timestamptz)::int AS last_30d,
          COUNT(*) FILTER (WHERE found_at IS NOT NULL)::int AS packed_total,
          COUNT(*) FILTER (WHERE found_at >= ${sqlTimestamp(sevenDaysAgo)}::timestamptz)::int AS packed_last_7d,
          COUNT(*) FILTER (WHERE found_at >= ${sqlTimestamp(thirtyDaysAgo)}::timestamptz)::int AS packed_last_30d
        FROM crate_releases
      `
        .returnsRow({
          total: "pg/int4@1",
          last_7d: "pg/int4@1",
          last_30d: "pg/int4@1",
          packed_total: "pg/int4@1",
          packed_last_7d: "pg/int4@1",
          packed_last_30d: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<SetMarkerOverviewRow>(
      db.raw.sql`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(sevenDaysAgo)}::timestamptz)::int AS last_7d,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(thirtyDaysAgo)}::timestamptz)::int AS last_30d
        FROM crate_set_markers
      `
        .returnsRow({
          total: "pg/int4@1",
          last_7d: "pg/int4@1",
          last_30d: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<PlaylistOverviewRow>(
      db.raw.sql`
        SELECT
          COUNT(*)::int AS total_playlists,
          COUNT(*) FILTER (WHERE private = false)::int AS public_playlists,
          COUNT(DISTINCT user_id)::int AS users_with_playlists,
          COALESCE(SUM(public_view_count), 0)::int AS public_views,
          COALESCE(SUM(public_play_count), 0)::int AS public_plays,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(sevenDaysAgo)}::timestamptz)::int AS last_7d,
          COUNT(*) FILTER (WHERE created_at >= ${sqlTimestamp(thirtyDaysAgo)}::timestamptz)::int AS last_30d
        FROM playlists
      `
        .returnsRow({
          total_playlists: "pg/int4@1",
          public_playlists: "pg/int4@1",
          users_with_playlists: "pg/int4@1",
          public_views: "pg/int4@1",
          public_plays: "pg/int4@1",
          last_7d: "pg/int4@1",
          last_30d: "pg/int4@1",
        })
        .build(),
    ),
    countRows(orm.PlaylistTracks),
    queryRawRows<TopUserRow>(
      db.raw.sql`
        SELECT
          c.user_id,
          u.username,
          COUNT(*)::int AS count
        FROM crates c
        INNER JOIN users u ON u.discogs_user_id = c.user_id
        GROUP BY c.user_id, u.username
        ORDER BY count DESC
        LIMIT 10
      `
        .returnsRow({
          user_id: "pg/int4@1",
          username: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<TopUserRow>(
      db.raw.sql`
        SELECT
          cr.user_id,
          u.username,
          COUNT(*)::int AS count
        FROM crate_releases cr
        INNER JOIN users u ON u.discogs_user_id = cr.user_id
        GROUP BY cr.user_id, u.username
        ORDER BY count DESC
        LIMIT 10
      `
        .returnsRow({
          user_id: "pg/int4@1",
          username: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<GrowthRow>(
      db.raw.sql`
        SELECT
          to_char(date_trunc('month', created_at), 'YYYY-MM') AS month,
          COUNT(*)::int AS count
        FROM users
        GROUP BY 1
        ORDER BY 1
      `
        .returnsRow({
          month: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<GrowthRow>(
      db.raw.sql`
        SELECT
          to_char(date_trunc('month', created_at), 'YYYY-MM') AS month,
          COUNT(*)::int AS count
        FROM crates
        GROUP BY 1
        ORDER BY 1
      `
        .returnsRow({
          month: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<GrowthRow>(
      db.raw.sql`
        SELECT
          to_char(date_trunc('month', added_at), 'YYYY-MM') AS month,
          COUNT(*)::int AS count
        FROM crate_releases
        GROUP BY 1
        ORDER BY 1
      `
        .returnsRow({
          month: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<GrowthRow>(
      db.raw.sql`
        SELECT
          to_char(date_trunc('month', created_at), 'YYYY-MM') AS month,
          COUNT(*)::int AS count
        FROM crates
        WHERE private = false
        GROUP BY 1
        ORDER BY 1
      `
        .returnsRow({
          month: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    queryRawRows<GrowthRow>(
      db.raw.sql`
        SELECT
          to_char(date_trunc('month', created_at), 'YYYY-MM') AS month,
          COUNT(*)::int AS count
        FROM crate_set_markers
        GROUP BY 1
        ORDER BY 1
      `
        .returnsRow({
          month: "pg/text@1",
          count: "pg/int4@1",
        })
        .build(),
    ),
    fetchAdminAccountContactStats(),
    fetchAdminAccountPreferencesStats(),
    fetchAdminUserTrackStats({
      sevenDaysAgo,
      thirtyDaysAgo,
    }),
  ]);

  const users = usersOverview[0];
  const crates = cratesOverview[0];
  const releases = releasesOverview[0];
  const setMarkers = setMarkersOverview[0];
  const playlists = playlistsOverview[0];

  if (!(users && crates && releases && setMarkers && playlists)) {
    throw new Error("Failed to load admin overview stats");
  }

  const engagement = await fetchAdminEngagementStats({
    sevenDaysAgo,
    thirtyDaysAgo,
    ninetyDaysAgo,
    totalCrates: crates.total,
    totalReleases: releases.total,
  });

  return {
    overview: {
      totalUsers: users.total,
      totalCrates: crates.total,
      totalReleases: releases.total,
      crateFeatures: {
        publicCrates: crates.public_crates,
        packedEnabledCrates: crates.packed_enabled_crates,
        cratesWithNotes: crates.crates_with_notes,
        totalSetMarkers: setMarkers.total,
        packedReleases: releases.packed_total,
      },
      playlists: {
        totalPlaylists: playlists.total_playlists,
        totalPlaylistTracks,
        usersWithPlaylists: playlists.users_with_playlists,
        publicPlaylists: playlists.public_playlists,
        publicViews: playlists.public_views,
        publicPlays: playlists.public_plays,
      },
    },
    engagement,
    accountContact,
    accountPreferences,
    recentActivity: {
      last7Days: buildRecentActivityPeriod({
        users,
        crates,
        releases,
        publicCrates: crates,
        setMarkers,
        packedReleases: releases,
        playlists,
        userTracksActivity: userTrackStats.playbackActivity.last7Days,
        window: "last_7d",
      }),
      last30Days: buildRecentActivityPeriod({
        users,
        crates,
        releases,
        publicCrates: crates,
        setMarkers,
        packedReleases: releases,
        playlists,
        userTracksActivity: userTrackStats.playbackActivity.last30Days,
        window: "last_30d",
      }),
    },
    userTracks: userTrackStats.userTracks,
    topUsers: {
      byCrates: topUsersByCrates,
      byReleases: topUsersByReleases,
    },
    growth: {
      users: userGrowth,
      crates: crateGrowth,
      releases: releaseGrowth,
      publicCrates: publicCrateGrowth,
      setMarkers: setMarkerGrowth,
    },
  };
};

const getCachedAdminStats = async (): Promise<AdminStats> => {
  "use cache";
  cacheLife({ revalidate: ADMIN_STATS_CACHE_SECONDS });
  cacheTag("admin-stats");

  return fetchAdminStatsUncached();
};

export const getAdminStats = async (): Promise<AdminStats> =>
  getCachedAdminStats();
