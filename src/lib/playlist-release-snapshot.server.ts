import "server-only";

import { db, orm, ormTimestamp, toOrmJson } from "src/lib/db";
import {
  toValidatedPublicPlaylistRelease,
  validateReleaseDataForStorage,
} from "src/lib/release-data-validation";
import type { DiscogsRelease } from "src/types";

export const loadPlaylistReleaseSnapshots = async ({
  userId,
  playlistId,
  instanceIds,
}: {
  userId: number;
  playlistId: string;
  instanceIds: string[];
}): Promise<Map<string, DiscogsRelease>> => {
  const snapshotsByInstanceId = new Map<string, DiscogsRelease>();

  if (instanceIds.length === 0) {
    return snapshotsByInstanceId;
  }

  const rows = await orm.PlaylistReleaseSnapshots.where({
    userId,
    playlistId,
  })
    .where((row) => row.instanceId.in(instanceIds))
    .select("instanceId", "releaseData")
    .all();

  for (const row of rows) {
    const snapshot = toValidatedPublicPlaylistRelease(row.releaseData);
    if (!snapshot) {
      continue;
    }

    snapshotsByInstanceId.set(row.instanceId, snapshot);
  }

  return snapshotsByInstanceId;
};

export const persistPlaylistReleaseSnapshots = async ({
  userId,
  playlistId,
  releases,
}: {
  userId: number;
  playlistId: string;
  releases: DiscogsRelease[];
}): Promise<void> => {
  const uniqueByInstance = new Map<string, DiscogsRelease>();

  for (const release of releases) {
    const instanceId = String(release.instance_id);
    if (!uniqueByInstance.has(instanceId)) {
      uniqueByInstance.set(instanceId, release);
    }
  }

  if (uniqueByInstance.size === 0) {
    return;
  }

  const entries = [...uniqueByInstance.entries()].flatMap(
    ([instanceId, release]) => {
      const validated = validateReleaseDataForStorage(release);
      if (!("release" in validated)) {
        return [];
      }

      return [{ instanceId, release: validated.release }];
    },
  );

  if (entries.length === 0) {
    return;
  }

  const now = ormTimestamp(new Date());

  await db.transaction(async (tx) => {
    const txOrm = tx.orm.public;

    await Promise.all(
      entries.map(({ instanceId, release }) =>
        txOrm.PlaylistReleaseSnapshots.upsert({
          create: {
            userId,
            playlistId,
            instanceId,
            releaseData: toOrmJson(release),
            updatedAt: now,
          },
          update: {
            releaseData: toOrmJson(release),
            updatedAt: now,
          },
          conflictOn: ["userId", "playlistId", "instanceId"],
        }),
      ),
    );
  });
};
