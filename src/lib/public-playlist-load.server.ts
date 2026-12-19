import { DISCOGS_THROTTLE_CALLERS } from "src/constants/discogsThrottleCaller.constants";
import { backfillDiscogsReleaseIdsForPlaylistTracks } from "src/lib/backfill-user-track-discogs-release-id.server";
import { backfillPlaylistTrackDiscogsReleaseIds } from "src/lib/backfill-user-track-discogs-release-id-search.server";
import { orm } from "src/lib/db";
import { mapPlaylistEngagementCounts } from "src/lib/playlist-engagement.server";
import {
  loadPlaylistReleaseSnapshots,
  persistPlaylistReleaseSnapshots,
} from "src/lib/playlist-release-snapshot.server";
import { mapPlaylistTrackRow } from "src/lib/playlist-track-map.server";
import {
  backfillMissingDisplayArtInSnapshotMap,
  buildPublicPlaylistReleasesFromSnapshots,
  hydratePublicPlaylistReleases,
} from "src/lib/public-playlist-discogs.server";
import {
  findPublicPlaylistById,
  type PublicPlaylistRow,
} from "src/lib/public-playlist-query.server";
import { resolvePublicShareUsername } from "src/lib/public-share-username.server";
import { toValidatedPublicPlaylistRelease } from "src/lib/release-data-validation";
import { reportInfrastructureFailure } from "src/lib/sentry/reportInfrastructureFailure";
import type { DiscogsRelease } from "src/types";
import type {
  PlaylistTrackRow,
  PublicPlaylistResponse,
} from "src/types/playlist.types";
import {
  playlistReleaseHasDisplayArt,
  resolveMergedPublicPlaylistReleaseSnapshot,
} from "src/utils/discogsReleaseArt";
import { buildPlaylistMosaicThumbUrls } from "src/utils/playlistMosaic";

const loadOwnerReleaseSnapshots = async (
  userId: number,
  instanceIds: string[],
): Promise<DiscogsRelease[]> => {
  if (instanceIds.length === 0) {
    return [];
  }

  const rows = await orm.CrateReleases.where({ userId })
    .where((release) => release.instanceId.in(instanceIds))
    .select("instanceId", "releaseData", "addedAt")
    .orderBy((release) => release.addedAt.desc())
    .all();

  const byInstance = new Map<string, DiscogsRelease>();

  for (const row of rows) {
    if (byInstance.has(row.instanceId)) {
      continue;
    }

    const snapshot = toValidatedPublicPlaylistRelease(row.releaseData);
    if (!snapshot) {
      continue;
    }

    byInstance.set(row.instanceId, snapshot);
  }

  return instanceIds
    .map((id) => byInstance.get(id))
    .filter((release): release is DiscogsRelease => release !== undefined);
};

export type PublicPlaylistDiscogsHydration = "full" | "snapshotsOnly";

export type LoadPublicPlaylistOptions = {
  playlist?: PublicPlaylistRow;
  discogsHydration?: PublicPlaylistDiscogsHydration;
};

export const loadPublicPlaylist = async (
  playlistId: string,
  options?: LoadPublicPlaylistOptions,
): Promise<PublicPlaylistResponse | null> => {
  const playlist =
    options?.playlist ?? (await findPublicPlaylistById(playlistId));

  if (!playlist) {
    return null;
  }

  const trackRows = await orm.PlaylistTracks.where({
    userId: playlist.user_id,
    playlistId: playlist.id,
  })
    .include("userTrack", (userTrack) =>
      userTrack.select(
        "trackTitle",
        "trackPosition",
        "instanceId",
        "artist",
        "releaseTitle",
        "youtubeId",
        "youtubeIdUserSet",
        "discogsReleaseId",
      ),
    )
    .orderBy((track) => track.sortOrder.asc())
    .all();

  let tracks: PlaylistTrackRow[] = trackRows.map(mapPlaylistTrackRow);
  const instanceIds = [...new Set(tracks.map((track) => track.instance_id))];
  const [crateSnapshots, playlistSnapshots] = await Promise.all([
    loadOwnerReleaseSnapshots(playlist.user_id, instanceIds),
    loadPlaylistReleaseSnapshots({
      userId: playlist.user_id,
      playlistId: playlist.id,
      instanceIds,
    }),
  ]);
  const crateSnapshotsByInstanceId = new Map(
    crateSnapshots.map((release) => [String(release.instance_id), release]),
  );
  const snapshotsToBackfill: DiscogsRelease[] = [];

  for (const instanceId of instanceIds) {
    const merged = resolveMergedPublicPlaylistReleaseSnapshot(
      crateSnapshotsByInstanceId.get(instanceId),
      playlistSnapshots.get(instanceId),
    );

    if (!merged) {
      continue;
    }

    crateSnapshotsByInstanceId.set(instanceId, merged);

    const playlistSnapshot = playlistSnapshots.get(instanceId);
    if (
      playlist.private === false &&
      !(playlistSnapshot && playlistReleaseHasDisplayArt(playlistSnapshot)) &&
      playlistReleaseHasDisplayArt(merged)
    ) {
      snapshotsToBackfill.push(merged);
    }
  }

  if (snapshotsToBackfill.length > 0) {
    void persistPlaylistReleaseSnapshots({
      userId: playlist.user_id,
      playlistId: playlist.id,
      releases: snapshotsToBackfill,
    }).catch((error: unknown) => {
      reportInfrastructureFailure("public_playlist", error, {
        operation: "persist_playlist_release_snapshots_from_crate",
        playlistId: playlist.id,
      });
    });
  }
  const discogsHydration = options?.discogsHydration ?? "snapshotsOnly";

  if (discogsHydration === "snapshotsOnly" && playlist.private === false) {
    const backfilledReleases = await backfillMissingDisplayArtInSnapshotMap({
      tracks,
      snapshotsByInstanceId: crateSnapshotsByInstanceId,
      throttleCaller: DISCOGS_THROTTLE_CALLERS.publicPlaylistHydrate,
    });

    if (backfilledReleases.length > 0) {
      void persistPlaylistReleaseSnapshots({
        userId: playlist.user_id,
        playlistId: playlist.id,
        releases: backfilledReleases,
      }).catch((error: unknown) => {
        reportInfrastructureFailure("public_playlist", error, {
          operation: "persist_playlist_release_snapshots_missing_art",
          playlistId: playlist.id,
        });
      });
    }
  }

  if (discogsHydration === "full") {
    tracks = await backfillPlaylistTrackDiscogsReleaseIds({
      userId: playlist.user_id,
      tracks,
      crateSnapshotsByInstanceId,
    });
  } else {
    tracks = await backfillDiscogsReleaseIdsForPlaylistTracks({
      userId: playlist.user_id,
      tracks,
      crateSnapshotsByInstanceId,
    });
  }

  const releases =
    discogsHydration === "snapshotsOnly"
      ? buildPublicPlaylistReleasesFromSnapshots({
          tracks,
          snapshotsByInstanceId: crateSnapshotsByInstanceId,
        })
      : await hydratePublicPlaylistReleases({
          tracks,
          crateSnapshotsByInstanceId,
        });

  if (
    discogsHydration === "full" &&
    playlist.private === false &&
    releases.length > 0
  ) {
    void persistPlaylistReleaseSnapshots({
      userId: playlist.user_id,
      playlistId: playlist.id,
      releases,
    }).catch((error: unknown) => {
      reportInfrastructureFailure("public_playlist", error, {
        operation: "persist_playlist_release_snapshots",
        playlistId: playlist.id,
      });
    });
  }

  const releaseByInstanceId = new Map(
    releases.map((release) => [String(release.instance_id), release]),
  );
  const mosaicThumbUrls = buildPlaylistMosaicThumbUrls({
    tracks,
    releaseByInstanceId,
  });

  const username = await resolvePublicShareUsername(
    playlist.user_id,
    playlist.username,
  );

  return {
    playlist: {
      id: playlist.id,
      name: playlist.name,
      username,
      private: playlist.private,
      publicDescription: playlist.public_description,
      created_at: playlist.created_at.toISOString(),
      updated_at: playlist.updated_at.toISOString(),
    },
    shareStats: mapPlaylistEngagementCounts(playlist),
    tracks,
    releases,
    mosaicThumbUrls,
  };
};
