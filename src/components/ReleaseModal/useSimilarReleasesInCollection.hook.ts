import { useDeferredValue, useMemo } from "react";
import { useAuth } from "src/context/auth.context";
import { useCollectionCacheReady } from "src/hooks/useCollectionCacheReady.hook";
import { useCollectionLoadState } from "src/hooks/useCollectionData.hook";
import { useAllReleases } from "src/hooks/useFilterAtoms.hook";
import { useNeedsCollectionLoad } from "src/hooks/useNeedsCollectionLoad.hook";
import type { DiscogsRelease } from "src/types";
import { releaseHasSimilarMatchTags } from "src/utils/similarReleases";
import {
  getModalSimilarReleasesBatch,
  isSimilarReleasesModalLoading,
  resolveSimilarAnchorRelease,
  shouldShowSimilarReleasesEmpty,
} from "./useSimilarReleasesInCollection.utils";
import { useSimilarReleasesPageState } from "./useSimilarReleasesPageState.hook";
import { useStableSimilarModalPool } from "./useStableSimilarModalPool.hook";

const EMPTY_SIMILAR_BATCH: DiscogsRelease[] = [];

export const useSimilarReleasesInCollection = (
  release: DiscogsRelease | null,
  enabled = true,
) => {
  const { state: authState } = useAuth();
  const allReleases = useAllReleases();
  const releasesForSimilar = useDeferredValue(allReleases);
  const collectionUsername = authState.username ?? "";
  const isCollectionCacheReady = useCollectionCacheReady({
    username: collectionUsername,
    enabled: authState.isAuthenticated && collectionUsername.length > 0,
  }).ready;
  const similarSourceKey =
    enabled && release ? String(release.instance_id) : null;
  const deferredSimilarSourceKey = useDeferredValue(similarSourceKey);
  const { isLoading, hasNextPage, isFetchingNextPage } =
    useCollectionLoadState();
  const isCollectionLoading = useNeedsCollectionLoad({
    isLoading,
    hasNextPage,
    isFetchingNextPage,
  });

  const canHaveSimilar = release ? releaseHasSimilarMatchTags(release) : false;
  const similarAnchorRelease = resolveSimilarAnchorRelease(
    release,
    similarSourceKey,
    deferredSimilarSourceKey,
  );
  const { similarModalPool, isSimilarPoolPending } = useStableSimilarModalPool(
    similarSourceKey,
    similarAnchorRelease,
    releasesForSimilar,
  );

  const similarPageCount = similarModalPool?.pageCount ?? 0;
  const totalSimilarMatchCount = similarModalPool?.totalMatchCount ?? 0;

  const { similarPageIndex, goSimilarPagePrev, goSimilarPageNext } =
    useSimilarReleasesPageState(
      similarSourceKey,
      similarSourceKey,
      similarPageCount,
    );

  const similarReleases = useMemo(() => {
    if (!similarModalPool) {
      return EMPTY_SIMILAR_BATCH;
    }

    return getModalSimilarReleasesBatch(similarModalPool, similarPageIndex);
  }, [similarModalPool, similarPageIndex]);

  const canGoSimilarPagePrev = similarPageIndex > 0;
  const canGoSimilarPageNext = similarPageIndex < similarPageCount - 1;

  const scoringSettledParams = {
    enabled,
    isCollectionLoading,
    isCollectionCacheReady,
    isSimilarPoolPending,
    similarModalPool,
    similarSourceKey,
    deferredSimilarSourceKey,
    releasesForSimilar,
    allReleases,
    totalSimilarMatchCount,
  };

  const isSimilarLoading = isSimilarReleasesModalLoading(scoringSettledParams);
  const showSimilarEmpty = shouldShowSimilarReleasesEmpty(scoringSettledParams);

  return {
    similarReleases,
    totalSimilarMatchCount,
    similarPageCount,
    similarPageIndex,
    isSimilarLoading,
    showSimilarEmpty,
    canHaveSimilar,
    canGoSimilarPagePrev,
    canGoSimilarPageNext,
    goSimilarPagePrev,
    goSimilarPageNext,
  };
};
