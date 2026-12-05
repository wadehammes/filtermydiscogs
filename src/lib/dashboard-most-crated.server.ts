import "server-only";

import { orm } from "src/lib/db";
import { validateReleaseDataForStorage } from "src/lib/release-data-validation";
import type { MostCratedRelease } from "src/types/dashboard.types";

type CrateMembershipPair = { instanceId: string; crateId: string };

export const rankMostCratedInstances = (
  crateMembershipPairs: Array<{ instance_id: string; crate_id: string }>,
  limit: number,
): Array<{ instance_id: string; crate_count: number }> => {
  const cratesByInstance = new Map<string, Set<string>>();

  for (const pair of crateMembershipPairs) {
    const instanceId = String(pair.instance_id);
    const crateId = String(pair.crate_id);
    const crateIds = cratesByInstance.get(instanceId) ?? new Set<string>();
    crateIds.add(crateId);
    cratesByInstance.set(instanceId, crateIds);
  }

  return [...cratesByInstance.entries()]
    .map(([instanceId, crateIds]) => ({
      instance_id: instanceId,
      crate_count: crateIds.size,
    }))
    .filter((row) => row.crate_count > 1)
    .sort((left, right) => right.crate_count - left.crate_count)
    .slice(0, limit);
};

export const fetchMostCratedReleasesForUser = async (
  userId: number,
  limit: number,
): Promise<MostCratedRelease[]> => {
  const crateMembershipPairs = await orm.CrateReleases.where({ userId })
    .select("instanceId", "crateId")
    .all();

  const ranked = rankMostCratedInstances(
    crateMembershipPairs.map((pair: CrateMembershipPair) => ({
      instance_id: pair.instanceId,
      crate_id: pair.crateId,
    })),
    limit,
  );
  if (ranked.length === 0) {
    return [];
  }

  const instanceIds = ranked.map((row) => row.instance_id);
  const releaseRows = await orm.CrateReleases.where({ userId })
    .where((release) => release.instanceId.in(instanceIds))
    .select("instanceId", "releaseData", "addedAt")
    .orderBy((release) => release.addedAt.desc())
    .all();

  const releaseByInstanceId = new Map<string, MostCratedRelease["release"]>();
  for (const row of releaseRows) {
    if (releaseByInstanceId.has(row.instanceId)) {
      continue;
    }
    const validation = validateReleaseDataForStorage(row.releaseData);
    if (validation.release) {
      releaseByInstanceId.set(String(row.instanceId), validation.release);
    }
  }

  const releases: MostCratedRelease[] = [];
  for (const row of ranked) {
    const release = releaseByInstanceId.get(row.instance_id);
    if (release) {
      releases.push({
        instance_id: row.instance_id,
        crate_count: row.crate_count,
        release,
      });
    }
  }

  return releases;
};
