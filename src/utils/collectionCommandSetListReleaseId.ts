import type { DiscogsRelease } from "src/types";

export const resolveDiscogsReleaseCatalogId = (
  release: DiscogsRelease,
): number | null => {
  const fromRoot = release.id;
  if (typeof fromRoot === "number" && fromRoot > 0) {
    return fromRoot;
  }

  const fromBasic = release.basic_information.id;
  if (typeof fromBasic === "number" && fromBasic > 0) {
    return fromBasic;
  }

  return null;
};
