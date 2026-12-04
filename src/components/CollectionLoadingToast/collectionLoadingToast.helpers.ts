import { isLargeCollection } from "src/constants/collection";
import type { DiscogsCollection } from "src/types";
import { readStoredCollectionItemCount } from "src/utils/collectionItemCountStorage";

export const COLLECTION_LOADING_TOAST_ID = "collection-loading";

export const resolveCollectionTotalItems = (
  username: string | null | undefined,
  collection: DiscogsCollection | null,
): number | null => {
  const items = collection?.pagination?.items;
  if (typeof items === "number" && Number.isFinite(items) && items >= 0) {
    return items;
  }
  if (username) {
    return readStoredCollectionItemCount(username);
  }
  return null;
};

export const formatLargeCollectionLoadingTitle = (
  totalItems: number,
): string => {
  return `Loading ${totalItems.toLocaleString()} releases from Discogs…`;
};

export const formatLargeCollectionLoadingProgress = (
  loadedCount: number,
  totalItems: number,
): string => {
  return `${loadedCount.toLocaleString()} of ${totalItems.toLocaleString()} loaded`;
};

export const shouldShowCollectionLoadingToast = (totalItems: number): boolean =>
  isLargeCollection(totalItems);
