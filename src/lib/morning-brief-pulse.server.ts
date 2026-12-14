import { db, queryRawRows, sqlTimestamp } from "src/lib/db";
import {
  MORNING_BRIEF_PULSE_WINDOW_HOURS,
  type MorningBriefPulse,
  type MorningBriefPulseActivity,
} from "src/types/morning-brief-pulse.types";

const maintainerTimeZone = "America/New_York";

type MorningBriefPulseRow = {
  new_users: number;
  new_crates: number;
  new_releases: number;
  new_public_crates: number;
  new_set_markers: number;
  new_packed_releases: number;
  new_playlists: number;
  new_user_tracks: number;
  active_playback_users: number;
  tracks_with_recent_play_24h: number;
  tracks_with_recent_listen_24h: number;
};

const formatEtDateLabel = (date: Date): string =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: maintainerTimeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);

const mapRow = (row: MorningBriefPulseRow): MorningBriefPulseActivity => ({
  newUsers: row.new_users,
  newCrates: row.new_crates,
  newReleases: row.new_releases,
  newPublicCrates: row.new_public_crates,
  newSetMarkers: row.new_set_markers,
  newPackedReleases: row.new_packed_releases,
  newPlaylists: row.new_playlists,
  newUserTracks: row.new_user_tracks,
  activePlaybackUsers: row.active_playback_users,
  tracksWithRecentPlay24h: row.tracks_with_recent_play_24h,
  tracksWithRecentListen24h: row.tracks_with_recent_listen_24h,
});

export const fetchMorningBriefPulse = async (): Promise<MorningBriefPulse> => {
  const asOf = new Date();
  const windowStart = new Date(
    asOf.getTime() - MORNING_BRIEF_PULSE_WINDOW_HOURS * 60 * 60 * 1000,
  );
  const windowTimestamp = sqlTimestamp(windowStart);

  const rows = await queryRawRows<MorningBriefPulseRow>(
    db.raw.sql`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE created_at >= ${windowTimestamp}::timestamptz) AS new_users,
        (SELECT COUNT(*)::int FROM crates WHERE created_at >= ${windowTimestamp}::timestamptz) AS new_crates,
        (SELECT COUNT(*)::int FROM crate_releases WHERE added_at >= ${windowTimestamp}::timestamptz) AS new_releases,
        (SELECT COUNT(*)::int FROM crates WHERE private = false AND created_at >= ${windowTimestamp}::timestamptz) AS new_public_crates,
        (SELECT COUNT(*)::int FROM crate_set_markers WHERE created_at >= ${windowTimestamp}::timestamptz) AS new_set_markers,
        (SELECT COUNT(*)::int FROM crate_releases WHERE found_at >= ${windowTimestamp}::timestamptz) AS new_packed_releases,
        (SELECT COUNT(*)::int FROM playlists WHERE created_at >= ${windowTimestamp}::timestamptz) AS new_playlists,
        (SELECT COUNT(*)::int FROM user_tracks WHERE first_played_at >= ${windowTimestamp}::timestamptz) AS new_user_tracks,
        (SELECT COUNT(DISTINCT user_id)::int FROM user_tracks WHERE
          last_played_at >= ${windowTimestamp}::timestamptz
          OR last_listened_at >= ${windowTimestamp}::timestamptz
        ) AS active_playback_users,
        (SELECT COUNT(*)::int FROM user_tracks WHERE last_played_at >= ${windowTimestamp}::timestamptz) AS tracks_with_recent_play_24h,
        (SELECT COUNT(*)::int FROM user_tracks WHERE last_listened_at >= ${windowTimestamp}::timestamptz) AS tracks_with_recent_listen_24h
    `
      .returnsRow({
        new_users: "pg/int4@1",
        new_crates: "pg/int4@1",
        new_releases: "pg/int4@1",
        new_public_crates: "pg/int4@1",
        new_set_markers: "pg/int4@1",
        new_packed_releases: "pg/int4@1",
        new_playlists: "pg/int4@1",
        new_user_tracks: "pg/int4@1",
        active_playback_users: "pg/int4@1",
        tracks_with_recent_play_24h: "pg/int4@1",
        tracks_with_recent_listen_24h: "pg/int4@1",
      })
      .build(),
  );

  const row = rows[0];

  if (!row) {
    throw new Error("Failed to load morning brief pulse stats");
  }

  return {
    asOf: asOf.toISOString(),
    windowHours: MORNING_BRIEF_PULSE_WINDOW_HOURS,
    etDateLabel: formatEtDateLabel(asOf),
    activity: mapRow(row),
  };
};
