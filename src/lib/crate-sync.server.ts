import "server-only";

import { countRows, orm } from "src/lib/db";

export const resolveOrphanedInstanceIds = (
  instanceGroups: Array<{ instanceId: string }>,
  collectionInstanceIdSet: Set<string>,
): string[] =>
  instanceGroups
    .map((group) => String(group.instanceId))
    .filter((instanceId) => !collectionInstanceIdSet.has(instanceId));

export const computeCrateSyncDeletionPercentage = ({
  totalRowCount,
  orphanedRowCount,
}: {
  totalRowCount: number;
  orphanedRowCount: number;
}): number =>
  totalRowCount === 0 ? 0 : (orphanedRowCount / totalRowCount) * 100;

export const fetchCrateSyncOrphanState = async (
  userId: number,
  collectionInstanceIdSet: Set<string>,
) => {
  const totalRowCount = await countRows(orm.CrateReleases.where({ userId }));

  if (totalRowCount === 0) {
    return {
      totalRowCount: 0,
      orphanedRowCount: 0,
      orphanedInstanceIds: [],
    };
  }

  const instanceRows = await orm.CrateReleases.where({ userId })
    .select("instanceId")
    .all();
  const instanceGroups = [
    ...new Map(
      instanceRows.map((row) => [row.instanceId, row] as const),
    ).values(),
  ];

  const orphanedInstanceIds = resolveOrphanedInstanceIds(
    instanceGroups,
    collectionInstanceIdSet,
  );

  if (orphanedInstanceIds.length === 0) {
    return {
      totalRowCount,
      orphanedRowCount: 0,
      orphanedInstanceIds,
    };
  }

  const orphanedRowCount = await countRows(
    orm.CrateReleases.where({ userId }).where((release) =>
      release.instanceId.in(orphanedInstanceIds),
    ),
  );

  return {
    totalRowCount,
    orphanedRowCount,
    orphanedInstanceIds,
  };
};

export const deleteCrateReleasesByInstanceIds = async (
  userId: number,
  instanceIds: string[],
  batchSize = 1000,
): Promise<number> => {
  let totalDeleted = 0;

  const batchCount = Math.ceil(instanceIds.length / batchSize);

  await Array.from(
    { length: batchCount },
    (_, batchIndex) => batchIndex,
  ).reduce(async (previous, batchIndex) => {
    await previous;
    const batch = instanceIds.slice(
      batchIndex * batchSize,
      (batchIndex + 1) * batchSize,
    );
    const deleted = await orm.CrateReleases.where({ userId })
      .where((release) => release.instanceId.in(batch))
      .deleteAndCount();
    totalDeleted += deleted;
  }, Promise.resolve());

  return totalDeleted;
};
