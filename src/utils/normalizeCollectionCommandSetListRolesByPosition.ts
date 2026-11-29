import {
  type CollectionCommandSetListRole,
  coerceCollectionCommandSetListRole,
  isCollectionCommandSetListRole,
} from "src/utils/collectionCommandSetListRole";

export type CollectionCommandSetListPickRoleRow = {
  releaseId: number;
  position: number;
  role: string;
  rationale: string;
};

const toCanonicalRole = (role: string): CollectionCommandSetListRole => {
  const coerced = coerceCollectionCommandSetListRole(role);
  if (isCollectionCommandSetListRole(coerced)) {
    return coerced;
  }

  return "ramp";
};

export const normalizeCollectionCommandSetListRolesByPosition = (
  picks: readonly CollectionCommandSetListPickRoleRow[],
): CollectionCommandSetListPickRoleRow[] => {
  if (picks.length === 0) {
    return [];
  }

  const lastIndex = picks.length - 1;
  const canonical = picks.map((pick) => ({
    ...pick,
    role: toCanonicalRole(pick.role),
  }));

  let peakAssigned = false;

  return canonical.map((pick, index) => {
    let role = pick.role;
    const isLast = index === lastIndex;

    if (index === 0) {
      return { ...pick, role: "open" };
    }

    if (!isLast && (role === "open" || role === "close")) {
      role = "ramp";
    }

    if (isLast && (role === "open" || role === "peak")) {
      role = "ramp";
    }

    if (role === "peak") {
      if (peakAssigned) {
        role = "ramp";
      } else {
        peakAssigned = true;
      }
    }

    if (role === pick.role) {
      return pick;
    }

    return { ...pick, role };
  });
};
