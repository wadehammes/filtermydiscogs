import { useQueryClient } from "@tanstack/react-query";
import { useSetAtom } from "jotai";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { trackDiscogsUpstreamRateLimited } from "src/analytics/productAnalyticsEvents";
import {
  ApiFetchError,
  isDiscogsUpstreamOutageApiError,
} from "src/api/apiFetchError";
import {
  collectionFiltersActiveAtom,
  filtersDispatchAtom,
} from "src/atoms/filters.atoms";
import { ERROR_FETCHING } from "src/constants";
import { useAuth } from "src/context/auth.context";
import { useCollectionContext } from "src/context/collection.context";
import { FiltersActionTypes } from "src/context/filters.context";
import { useSyncCratesMutation } from "src/hooks/mutations/useCrateMutations";
import { DiscogsCollectionQueryKeys } from "src/hooks/queries/querykeys.constants";
import { useDiscogsCollectionQuery } from "src/hooks/queries/useDiscogsCollectionQuery";
import {
  resetCollectionCacheReady,
  useCollectionCacheReady,
} from "src/hooks/useCollectionCacheReady.hook";
import type { DiscogsCollection } from "src/types";
import { persistCollectionQueryToCache } from "src/utils/collectionCacheSync";
import {
  type CollectionPageParam,
  getEffectiveCollectionPages,
} from "src/utils/collectionPagination";
import { prepareCollectionForSync } from "src/utils/syncCollection.helper";
import { toast } from "src/utils/toast";

export interface UseCollectionDataParams {
  username: string | null;
  isAuthenticated: boolean;
  rateLimited?: boolean;
}

const collectionInfiniteQueryHasPages = (
  pageCount: number | undefined,
): boolean => (pageCount ?? 0) > 0;

const isFatalCollectionFetchError = ({
  isError,
  fetchInFlight,
  hasLoadedPages,
}: {
  isError: boolean;
  fetchInFlight: boolean;
  hasLoadedPages: boolean;
}): boolean => isError && !fetchInFlight && !hasLoadedPages;

export const useCollectionData = ({
  username,
  isAuthenticated,
  rateLimited = false,
}: UseCollectionDataParams) => {
  const queryClient = useQueryClient();
  const { state: authState } = useAuth();
  const {
    dispatchFetchingCollection,
    dispatchCollection,
    dispatchError,
    dispatchDiscogsUpstreamOutage,
  } = useCollectionContext();
  const syncMutation = useSyncCratesMutation(authState.userId);
  const { mutate: syncCrates, isPending: isSyncPending } = syncMutation;
  const autoSyncRef = useRef(false);
  const collectionRateLimitTrackedRef = useRef(false);
  const filtersDispatch = useSetAtom(filtersDispatchAtom);
  const setCollectionFiltersActive = useSetAtom(collectionFiltersActiveAtom);
  const lastCollectionRef = useRef<DiscogsCollection | null>(null);

  const normalizedUsername = username ?? "";
  const queryEnabled =
    isAuthenticated && normalizedUsername.length > 0 && !rateLimited;

  const cacheReady = useCollectionCacheReady({
    username: normalizedUsername,
    enabled: queryEnabled,
  });

  const queryFetchEnabled = queryEnabled && cacheReady.ready;

  const {
    data: collectionData,
    isLoading,
    isFetching,
    isError,
    error: queryError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDiscogsCollectionQuery({
    username: normalizedUsername,
    enabled: queryFetchEnabled,
  });

  const prevUsernameRef = useRef<string | null>(null);
  useEffect(() => {
    if (!(isAuthenticated && username)) {
      return;
    }

    const previousUsername = prevUsernameRef.current;
    prevUsernameRef.current = username;

    if (previousUsername === username) {
      return;
    }

    lastCollectionRef.current = null;
    autoSyncRef.current = false;
    collectionRateLimitTrackedRef.current = false;
    setCollectionFiltersActive(false);

    if (previousUsername) {
      resetCollectionCacheReady(previousUsername);
      void queryClient.invalidateQueries({
        queryKey: DiscogsCollectionQueryKeys.byUsername(username),
      });
    }
  }, [isAuthenticated, username, queryClient, setCollectionFiltersActive]);

  useEffect(() => {
    if (queryFetchEnabled && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [queryFetchEnabled, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const processedData = useMemo(() => {
    if (!collectionData?.pages) {
      return null;
    }

    const pages = getEffectiveCollectionPages({ pages: collectionData.pages });
    const allReleases = pages.flatMap((page) =>
      page.releases.map((release) => ({
        ...release,
        notes: release.notes ?? [],
      })),
    );
    const collection = pages[pages.length - 1];

    return {
      allReleases,
      collection,
    };
  }, [collectionData?.pages]);

  const isCollectionFullyLoaded =
    queryFetchEnabled &&
    !isLoading &&
    !(hasNextPage || isFetchingNextPage) &&
    !!processedData;

  const runAutoCrateSync = useEffectEvent(() => {
    if (
      !(
        cacheReady.hydratedFromCache &&
        isCollectionFullyLoaded &&
        username &&
        !rateLimited
      ) ||
      autoSyncRef.current ||
      isSyncPending
    ) {
      return;
    }

    const syncResult = prepareCollectionForSync(
      collectionData,
      hasNextPage,
      isFetchingNextPage,
    );

    if (!(syncResult.isValid && syncResult.instanceIds)) {
      return;
    }

    autoSyncRef.current = true;

    syncCrates(
      { collectionInstanceIds: syncResult.instanceIds },
      {
        onSuccess: (data) => {
          if (data.removedCount > 0) {
            toast.success(
              `Sync complete: Removed ${data.removedCount} release${data.removedCount !== 1 ? "s" : ""} from your crates.`,
            );
          }
        },
      },
    );
  });

  useEffect(() => {
    if (
      isCollectionFullyLoaded &&
      username &&
      collectionData?.pages?.length &&
      collectionData.pageParams?.length
    ) {
      void persistCollectionQueryToCache(
        username,
        collectionData.pages,
        collectionData.pageParams as CollectionPageParam[],
      );
    }

    runAutoCrateSync();
  }, [
    collectionData?.pageParams,
    collectionData?.pages,
    isCollectionFullyLoaded,
    username,
  ]);

  useEffect(() => {
    if (
      !isError ||
      collectionRateLimitTrackedRef.current ||
      !(queryError instanceof ApiFetchError) ||
      queryError.status !== 429
    ) {
      return;
    }

    collectionRateLimitTrackedRef.current = true;
    trackDiscogsUpstreamRateLimited("collection");
  }, [isError, queryError]);

  useLayoutEffect(() => {
    if (!queryEnabled) {
      dispatchFetchingCollection(false);
      dispatchDiscogsUpstreamOutage(false);
      setCollectionFiltersActive(false);
      lastCollectionRef.current = null;
      filtersDispatch({
        type: FiltersActionTypes.SetAllReleases,
        payload: [],
      });
      return;
    }

    const collectionFetchInFlight = isFetching || isFetchingNextPage;

    if (
      isFatalCollectionFetchError({
        isError,
        fetchInFlight: collectionFetchInFlight,
        hasLoadedPages: processedData !== null,
      })
    ) {
      dispatchFetchingCollection(false);
      dispatchDiscogsUpstreamOutage(
        isDiscogsUpstreamOutageApiError(queryError),
      );
      dispatchError(queryError?.message || ERROR_FETCHING);
      return;
    }

    if (processedData) {
      const { allReleases, collection } = processedData;

      if (collection && collection !== lastCollectionRef.current) {
        dispatchCollection(collection);
        lastCollectionRef.current = collection;
      }

      filtersDispatch({
        type: FiltersActionTypes.SetAllReleases,
        payload: allReleases,
      });

      dispatchError(null);

      if (isCollectionFullyLoaded) {
        dispatchFetchingCollection(false);
        dispatchDiscogsUpstreamOutage(false);
        setCollectionFiltersActive(true);
      } else if (allReleases.length > 0) {
        dispatchFetchingCollection(false);
        dispatchDiscogsUpstreamOutage(false);
        setCollectionFiltersActive(true);
      } else {
        dispatchFetchingCollection(true);
        setCollectionFiltersActive(false);
      }
      return;
    }

    if (isLoading || !cacheReady.ready || collectionFetchInFlight) {
      dispatchFetchingCollection(true);
      dispatchError(null);
      setCollectionFiltersActive(false);
    }
  }, [
    cacheReady.ready,
    isCollectionFullyLoaded,
    processedData,
    queryEnabled,
    isError,
    isFetching,
    isFetchingNextPage,
    isLoading,
    queryError,
    dispatchCollection,
    dispatchFetchingCollection,
    dispatchDiscogsUpstreamOutage,
    dispatchError,
    filtersDispatch,
    setCollectionFiltersActive,
  ]);

  return {
    isLoading,
    isError,
    queryError,
    hasNextPage,
    isFetchingNextPage,
  };
};

export const useCollectionLoadState = () => {
  const { state: authState } = useAuth();
  const { username, isAuthenticated, rateLimited } = authState;

  const normalizedUsername = username ?? "";
  const queryEnabled =
    isAuthenticated && normalizedUsername.length > 0 && !rateLimited;

  const cacheReady = useCollectionCacheReady({
    username: normalizedUsername,
    enabled: queryEnabled,
  });

  const query = useDiscogsCollectionQuery({
    username: normalizedUsername,
    enabled: false,
  });

  const hasLoadedPages = collectionInfiniteQueryHasPages(
    query.data?.pages.length,
  );
  const awaitingPrep = !(hasLoadedPages || cacheReady.ready);
  const releasesFetchInFlight = query.isFetching || query.isFetchingNextPage;
  const collectionFetchFailed = isFatalCollectionFetchError({
    isError: query.isError,
    fetchInFlight: releasesFetchInFlight,
    hasLoadedPages,
  });

  return {
    isLoading:
      queryEnabled &&
      !collectionFetchFailed &&
      (awaitingPrep ||
        releasesFetchInFlight ||
        query.hasNextPage ||
        (!hasLoadedPages && query.isPending)),
    isError: query.isError,
    queryError: query.error,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
  };
};
