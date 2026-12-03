import type { SimilarReleasesModalPool } from "src/utils/similarReleases";

export type SimilarModalPoolCacheEntry = {
  collectionRevision: number;
  pool: SimilarReleasesModalPool;
};

const similarModalPoolByAnchor = new Map<string, SimilarModalPoolCacheEntry>();

export const readSimilarModalPoolSessionCache = (
  anchorKey: string,
): SimilarModalPoolCacheEntry | undefined =>
  similarModalPoolByAnchor.get(anchorKey);

export const writeSimilarModalPoolSessionCache = (
  anchorKey: string,
  entry: SimilarModalPoolCacheEntry,
): void => {
  similarModalPoolByAnchor.set(anchorKey, entry);
};

export const isSimilarModalPoolSessionCacheFresh = (
  anchorKey: string,
  collectionRevision: number,
): boolean => {
  const entry = similarModalPoolByAnchor.get(anchorKey);
  return entry?.collectionRevision === collectionRevision;
};

export const clearSimilarModalPoolSessionCache = (): void => {
  similarModalPoolByAnchor.clear();
};
