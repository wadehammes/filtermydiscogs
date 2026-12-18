DROP TABLE IF EXISTS "playlist_track_votes";

ALTER TABLE "playlist_tracks" DROP COLUMN IF EXISTS "up_count";
ALTER TABLE "playlist_tracks" DROP COLUMN IF EXISTS "down_count";