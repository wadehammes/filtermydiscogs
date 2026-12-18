#!/usr/bin/env -S node
import {
  col,
  fn,
  lit,
  Migration,
  MigrationCLI,
  primaryKey,
  sql,
} from "@prisma/orm-postgres/migration";
import type { Contract as End } from "../../snapshots/cf893bfaabf4bef5e3a3a2a386208c2ab23ef95675d562881dabd76e6a4f3e24/contract";
import endContract from "../../snapshots/cf893bfaabf4bef5e3a3a2a386208c2ab23ef95675d562881dabd76e6a4f3e24/contract.json" with {
  type: "json",
};

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: "public" }),
      this.createTable({
        schema: "public",
        table: "_prisma_migrations",
        columns: [
          col("applied_steps_count", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("checksum", "character varying(64)", {
            notNull: true,
            codecRef: { codecId: "sql/varchar@1", typeParams: { length: 64 } },
          }),
          col("finished_at", "timestamptz", {
            codecRef: { codecId: "pg/timestamptz-string@1" },
          }),
          col("id", "character varying(36)", {
            notNull: true,
            codecRef: { codecId: "sql/varchar@1", typeParams: { length: 36 } },
          }),
          col("logs", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("migration_name", "character varying(255)", {
            notNull: true,
            codecRef: { codecId: "sql/varchar@1", typeParams: { length: 255 } },
          }),
          col("rolled_back_at", "timestamptz", {
            codecRef: { codecId: "pg/timestamptz-string@1" },
          }),
          col("started_at", "timestamptz", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: "pg/timestamptz-string@1" },
          }),
        ],
        constraints: [primaryKey(["id"], { name: "_prisma_migrations_pkey" })],
      }),
      this.createTable({
        schema: "public",
        table: "collection_command_feedback",
        columns: [
          col("category", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("created_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("details", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("mode", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("model_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("output_snapshot", "jsonb", {
            notNull: true,
            codecRef: { codecId: "pg/jsonb@1" },
          }),
          col("output_snapshot_version", "int4", {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("pick_position", "int4", { codecRef: { codecId: "pg/int4@1" } }),
          col("pick_rationale", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("pick_role", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("prompt", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("release_id", "int4", { codecRef: { codecId: "pg/int4@1" } }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [
          primaryKey(["id"], { name: "collection_command_feedback_pkey" }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "crate_releases",
        columns: [
          col("added_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("crate_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("found_at", "timestamp(3)", {
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("instance_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("release_data", "jsonb", {
            notNull: true,
            codecRef: { codecId: "pg/jsonb@1" },
          }),
          col("section_id", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("sort_order", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [
          primaryKey(["user_id", "crate_id", "instance_id"], {
            name: "crate_releases_pkey",
          }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "crate_set_markers",
        columns: [
          col("accent_key", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("crate_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("created_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("label", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("parent_id", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("sort_order", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("updated_at", "timestamp(3)", {
            notNull: true,
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [
          primaryKey(["user_id", "crate_id", "id"], {
            name: "crate_set_markers_pkey",
          }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "crates",
        columns: [
          col("created_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("is_default", "bool", {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: "pg/bool@1" },
          }),
          col("name", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("notes", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("packed_enabled", "bool", {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: "pg/bool@1" },
          }),
          col("private", "bool", {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: "pg/bool@1" },
          }),
          col("updated_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("username", "text", { codecRef: { codecId: "pg/text@1" } }),
        ],
        constraints: [primaryKey(["user_id", "id"], { name: "crates_pkey" })],
      }),
      this.createTable({
        schema: "public",
        table: "playlist_release_snapshots",
        columns: [
          col("instance_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("playlist_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("release_data", "jsonb", {
            notNull: true,
            codecRef: { codecId: "pg/jsonb@1" },
          }),
          col("updated_at", "timestamp(3)", {
            notNull: true,
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [
          primaryKey(["user_id", "playlist_id", "instance_id"], {
            name: "playlist_release_snapshots_pkey",
          }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "playlist_tracks",
        columns: [
          col("playlist_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("sort_order", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("track_key", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [
          primaryKey(["user_id", "playlist_id", "track_key"], {
            name: "playlist_tracks_pkey",
          }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "playlists",
        columns: [
          col("created_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("name", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("private", "bool", {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: "pg/bool@1" },
          }),
          col("public_description", "text", {
            codecRef: { codecId: "pg/text@1" },
          }),
          col("public_play_count", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("public_view_count", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("updated_at", "timestamp(3)", {
            notNull: true,
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("username", "text", { codecRef: { codecId: "pg/text@1" } }),
        ],
        constraints: [
          primaryKey(["user_id", "id"], { name: "playlists_pkey" }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "user_tracks",
        columns: [
          col("artist", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("discogs_release_id", "int4", {
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("first_played_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("instance_id", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("last_listened_at", "timestamp(3)", {
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("last_played_at", "timestamp(3)", {
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("listen_count", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("play_count", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("release_title", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("track_key", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("track_position", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("track_title", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("updated_at", "timestamp(3)", {
            notNull: true,
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("youtube_id", "text", { codecRef: { codecId: "pg/text@1" } }),
        ],
        constraints: [
          primaryKey(["user_id", "track_key"], { name: "user_tracks_pkey" }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "users",
        columns: [
          col("created_at", "timestamp(3)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("discogs_user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("email", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("email_pending", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("email_verification_expires_at", "timestamp(3)", {
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("email_verification_token_hash", "text", {
            codecRef: { codecId: "pg/text@1" },
          }),
          col("email_verified_at", "timestamp(3)", {
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("last_seen_at", "timestamp(3)", {
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("login_count", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("marketing_emails_opt_in", "bool", {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: "pg/bool@1" },
          }),
          col("preferences", "jsonb", {
            notNull: true,
            default: fn(sql`'{}'::jsonb`),
            codecRef: { codecId: "pg/jsonb@1" },
          }),
          col("support_toast_dismissed", "bool", {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: "pg/bool@1" },
          }),
          col("support_toast_pending", "bool", {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: "pg/bool@1" },
          }),
          col("updated_at", "timestamp(3)", {
            notNull: true,
            codecRef: {
              codecId: "pg/timestamp-string@1",
              typeParams: { precision: 3 },
            },
          }),
          col("username", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("welcome_email_sent", "bool", {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: "pg/bool@1" },
          }),
        ],
        constraints: [primaryKey(["discogs_user_id"], { name: "users_pkey" })],
      }),
      this.createIndex({
        schema: "public",
        table: "collection_command_feedback",
        index: "collection_command_feedback_user_id_created_at_idx",
        columns: ["user_id", "created_at"],
      }),
      this.createIndex({
        schema: "public",
        table: "collection_command_feedback",
        index: "collection_command_feedback_user_id_idx_6c952402",
        columns: ["user_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "crate_releases",
        index: "crate_releases_added_at_idx",
        columns: ["added_at"],
      }),
      this.createIndex({
        schema: "public",
        table: "crate_releases",
        index: "crate_releases_user_id_crate_id_added_at_idx",
        columns: ["user_id", "crate_id", "added_at"],
      }),
      this.createIndex({
        schema: "public",
        table: "crate_releases",
        index: "crate_releases_user_id_crate_id_idx",
        columns: ["user_id", "crate_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "crate_releases",
        index: "crate_releases_user_id_crate_id_sort_order_idx",
        columns: ["user_id", "crate_id", "sort_order"],
      }),
      this.createIndex({
        schema: "public",
        table: "crate_releases",
        index: "crate_releases_user_id_instance_id_idx",
        columns: ["user_id", "instance_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "crate_set_markers",
        index: "crate_set_markers_user_id_crate_id_sort_order_idx",
        columns: ["user_id", "crate_id", "sort_order"],
      }),
      this.createIndex({
        schema: "public",
        table: "crates",
        index: "crates_id_private_idx",
        columns: ["id", "private"],
      }),
      this.createIndex({
        schema: "public",
        table: "crates",
        index: "crates_user_id_idx",
        columns: ["user_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "crates",
        index: "crates_user_id_is_default_idx",
        columns: ["user_id", "is_default"],
      }),
      this.createIndex({
        schema: "public",
        table: "playlist_release_snapshots",
        index: "playlist_release_snapshots_user_id_playlist_id_idx",
        columns: ["user_id", "playlist_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "playlist_tracks",
        index: "playlist_tracks_user_id_playlist_id_idx_69361f54",
        columns: ["user_id", "playlist_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "playlist_tracks",
        index: "playlist_tracks_user_id_playlist_id_sort_order_idx",
        columns: ["user_id", "playlist_id", "sort_order"],
      }),
      this.createIndex({
        schema: "public",
        table: "playlist_tracks",
        index: "playlist_tracks_user_id_track_key_idx_afc73da8",
        columns: ["user_id", "track_key"],
      }),
      this.createIndex({
        schema: "public",
        table: "playlists",
        index: "playlists_id_private_idx",
        columns: ["id", "private"],
      }),
      this.createIndex({
        schema: "public",
        table: "playlists",
        index: "playlists_user_id_idx",
        columns: ["user_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "user_tracks",
        index: "user_tracks_user_id_idx_6c952402",
        columns: ["user_id"],
      }),
      this.createIndex({
        schema: "public",
        table: "user_tracks",
        index: "user_tracks_user_id_last_listened_at_idx",
        columns: ["user_id", "last_listened_at"],
      }),
      this.createIndex({
        schema: "public",
        table: "user_tracks",
        index: "user_tracks_user_id_last_played_at_idx",
        columns: ["user_id", "last_played_at"],
      }),
      this.createIndex({
        schema: "public",
        table: "users",
        index: "users_email_verification_token_hash_idx",
        columns: ["email_verification_token_hash"],
      }),
      this.addForeignKey({
        schema: "public",
        table: "collection_command_feedback",
        foreignKey: {
          name: "collection_command_feedback_user_id_fkey",
          columns: ["user_id"],
          references: {
            schema: "public",
            table: "users",
            columns: ["discogs_user_id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "crate_releases",
        foreignKey: {
          name: "crate_releases_user_id_crate_id_fkey",
          columns: ["user_id", "crate_id"],
          references: {
            schema: "public",
            table: "crates",
            columns: ["user_id", "id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "crate_set_markers",
        foreignKey: {
          name: "crate_set_markers_user_id_crate_id_fkey",
          columns: ["user_id", "crate_id"],
          references: {
            schema: "public",
            table: "crates",
            columns: ["user_id", "id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "crates",
        foreignKey: {
          name: "crates_user_id_fkey",
          columns: ["user_id"],
          references: {
            schema: "public",
            table: "users",
            columns: ["discogs_user_id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "playlist_release_snapshots",
        foreignKey: {
          name: "playlist_release_snapshots_user_id_playlist_id_fkey",
          columns: ["user_id", "playlist_id"],
          references: {
            schema: "public",
            table: "playlists",
            columns: ["user_id", "id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "playlist_tracks",
        foreignKey: {
          name: "playlist_tracks_user_id_playlist_id_fkey",
          columns: ["user_id", "playlist_id"],
          references: {
            schema: "public",
            table: "playlists",
            columns: ["user_id", "id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "playlist_tracks",
        foreignKey: {
          name: "playlist_tracks_user_id_track_key_fkey",
          columns: ["user_id", "track_key"],
          references: {
            schema: "public",
            table: "user_tracks",
            columns: ["user_id", "track_key"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "playlists",
        foreignKey: {
          name: "playlists_user_id_fkey",
          columns: ["user_id"],
          references: {
            schema: "public",
            table: "users",
            columns: ["discogs_user_id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "user_tracks",
        foreignKey: {
          name: "user_tracks_user_id_fkey",
          columns: ["user_id"],
          references: {
            schema: "public",
            table: "users",
            columns: ["discogs_user_id"],
          },
          onDelete: "cascade",
          onUpdate: "cascade",
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
