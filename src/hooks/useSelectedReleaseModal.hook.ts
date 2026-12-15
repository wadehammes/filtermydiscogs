"use client";

import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  startTransition,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { clearSimilarReleasesPageIndexByAnchor } from "src/components/ReleaseModal/useSimilarReleasesPageState.hook";
import { useCollectionReleaseByInstanceId } from "src/hooks/queries/useCollectionReleaseByInstanceId.hook";
import type { DiscogsRelease } from "src/types";
import { buildReleaseIndexFromList } from "src/utils/collectionReleaseLookup";
import { prefetchDiscogsReleaseQuery } from "src/utils/prefetchDiscogsReleaseQuery";
import {
  buildPathWithReleaseInstance,
  parseReleaseInstanceFromSearchParams,
} from "src/utils/releaseModalUrl";
import { scheduleAfterNextPaint } from "src/utils/scheduleIdleWork";

export interface UseSelectedReleaseModalParams {
  collectionUsername?: string | null;
  fallbackReleases?: DiscogsRelease[];
}

const prefetchReleaseForOpen = (
  queryClient: QueryClient,
  fallbackReleaseIndex: Map<string, DiscogsRelease>,
  instanceId: string,
  { publicShare = false }: { publicShare?: boolean } = {},
): void => {
  const clickedRelease = fallbackReleaseIndex.get(instanceId);

  if (clickedRelease) {
    prefetchDiscogsReleaseQuery(queryClient, clickedRelease, { publicShare });
  }
};

const useFallbackReleaseIndex = (fallbackReleases: DiscogsRelease[]) =>
  useMemo(
    () => buildReleaseIndexFromList(fallbackReleases ?? []),
    [fallbackReleases],
  );

const useFallbackOnlySelectedRelease = (
  fallbackReleases: DiscogsRelease[],
  selectedReleaseId: string | null,
) => {
  const fallbackReleaseIndex = useFallbackReleaseIndex(fallbackReleases);

  const selectedRelease = useMemo(() => {
    if (!selectedReleaseId) {
      return null;
    }

    return fallbackReleaseIndex.get(selectedReleaseId) ?? null;
  }, [fallbackReleaseIndex, selectedReleaseId]);

  return { fallbackReleaseIndex, selectedRelease };
};

const useCollectionBackedSelectedRelease = ({
  collectionUsername,
  fallbackReleases,
  selectedReleaseId,
}: UseSelectedReleaseModalParams & {
  selectedReleaseId: string | null;
}) => {
  const collectionRelease = useCollectionReleaseByInstanceId({
    username: collectionUsername,
    instanceId: selectedReleaseId,
    enabled: !!collectionUsername,
  });

  const fallbackReleaseIndex = useFallbackReleaseIndex(fallbackReleases ?? []);

  const selectedRelease = useMemo(() => {
    if (!selectedReleaseId) {
      return null;
    }

    return (
      fallbackReleaseIndex.get(selectedReleaseId) ?? collectionRelease ?? null
    );
  }, [collectionRelease, fallbackReleaseIndex, selectedReleaseId]);

  return {
    fallbackReleaseIndex,
    selectedRelease,
  };
};

interface ModalSyncState {
  optimisticId: string | null;
  dismissed: boolean;
}

type ModalSyncAction =
  | { type: "open"; instanceId: string }
  | { type: "close" }
  | { type: "syncUrl"; urlInstanceId: string | null };

const initialModalSyncState: ModalSyncState = {
  optimisticId: null,
  dismissed: false,
};

const modalSyncReducer = (
  state: ModalSyncState,
  action: ModalSyncAction,
): ModalSyncState => {
  switch (action.type) {
    case "open":
      return { optimisticId: action.instanceId, dismissed: false };
    case "close":
      return { optimisticId: null, dismissed: true };
    case "syncUrl":
      if (!action.urlInstanceId) {
        if (state.optimisticId) {
          return state;
        }

        return { optimisticId: null, dismissed: false };
      }
      if (state.optimisticId === action.urlInstanceId) {
        return { optimisticId: null, dismissed: false };
      }
      return { optimisticId: null, dismissed: false };
    default:
      return state;
  }
};

const useUrlSyncedReleaseModal = ({
  fallbackReleaseIndex,
  prefetchPublicShare = false,
}: {
  fallbackReleaseIndex: Map<string, DiscogsRelease>;
  prefetchPublicShare?: boolean;
}) => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;
  const preModalUrlRef = useRef<string | null>(null);
  const urlInstanceId = parseReleaseInstanceFromSearchParams(searchParams);
  const [modalSync, dispatchModalSync] = useReducer(
    modalSyncReducer,
    initialModalSyncState,
  );

  const syncModalFromUrl = useEffectEvent(
    (nextUrlInstanceId: string | null) => {
      dispatchModalSync({ type: "syncUrl", urlInstanceId: nextUrlInstanceId });
    },
  );

  useEffect(() => {
    syncModalFromUrl(urlInstanceId);
  }, [urlInstanceId]);

  const selectedReleaseId = modalSync.dismissed
    ? null
    : (modalSync.optimisticId ?? urlInstanceId);
  const selectedReleaseIdRef = useRef(selectedReleaseId);
  selectedReleaseIdRef.current = selectedReleaseId;

  useEffect(() => {
    if (!selectedReleaseId) {
      preModalUrlRef.current = null;
    }
  }, [selectedReleaseId]);

  const buildUrl = useCallback(
    (instanceId: string | null) =>
      buildPathWithReleaseInstance({
        pathname,
        searchParams: searchParamsRef.current,
        instanceId,
      }),
    [pathname],
  );

  const handleReleaseClick = useCallback(
    (instanceId: string) => {
      prefetchReleaseForOpen(queryClient, fallbackReleaseIndex, instanceId, {
        publicShare: prefetchPublicShare,
      });

      flushSync(() => {
        dispatchModalSync({ type: "open", instanceId });
      });

      const url = buildUrl(instanceId);

      if (!selectedReleaseIdRef.current) {
        preModalUrlRef.current = buildUrl(null);
      }

      scheduleAfterNextPaint(() => {
        startTransition(() => {
          router.push(url, { scroll: false });
        });
      });
    },
    [buildUrl, fallbackReleaseIndex, prefetchPublicShare, queryClient, router],
  );

  const handleCloseModal = useCallback(() => {
    const hadOpenRelease = urlInstanceId ?? modalSync.optimisticId;

    clearSimilarReleasesPageIndexByAnchor();

    flushSync(() => {
      dispatchModalSync({ type: "close" });
    });

    const returnUrl = preModalUrlRef.current;

    if (returnUrl !== null) {
      startTransition(() => {
        router.replace(returnUrl, { scroll: false });
      });
      return;
    }

    if (hadOpenRelease) {
      startTransition(() => {
        router.replace(buildUrl(null), { scroll: false });
      });
    }
  }, [buildUrl, modalSync.optimisticId, router, urlInstanceId]);

  return {
    selectedReleaseId,
    handleReleaseClick,
    handleCloseModal,
  };
};

export const useSelectedReleaseModal = ({
  collectionUsername = null,
  fallbackReleases = [],
}: UseSelectedReleaseModalParams = {}) => {
  const fallbackReleaseIndex = useFallbackReleaseIndex(fallbackReleases);

  const urlModal = useUrlSyncedReleaseModal({
    fallbackReleaseIndex,
  });

  const { selectedRelease } = useCollectionBackedSelectedRelease({
    collectionUsername,
    fallbackReleases,
    selectedReleaseId: urlModal.selectedReleaseId,
  });

  return {
    selectedRelease,
    selectedReleaseId: urlModal.selectedReleaseId,
    handleReleaseClick: urlModal.handleReleaseClick,
    handleCloseModal: urlModal.handleCloseModal,
  };
};

export const usePublicSelectedReleaseModal = ({
  fallbackReleases = [],
}: Pick<UseSelectedReleaseModalParams, "fallbackReleases"> = {}) => {
  const fallbackReleaseIndex = useFallbackReleaseIndex(fallbackReleases);

  const urlModal = useUrlSyncedReleaseModal({
    fallbackReleaseIndex,
    prefetchPublicShare: true,
  });

  const { selectedRelease } = useFallbackOnlySelectedRelease(
    fallbackReleases,
    urlModal.selectedReleaseId,
  );

  return {
    selectedRelease,
    selectedReleaseId: urlModal.selectedReleaseId,
    handleReleaseClick: urlModal.handleReleaseClick,
    handleCloseModal: urlModal.handleCloseModal,
  };
};

export const useLocalSelectedReleaseModal = ({
  collectionUsername = null,
  fallbackReleases = [],
}: UseSelectedReleaseModalParams = {}) => {
  const queryClient = useQueryClient();
  const [selectedReleaseId, setSelectedReleaseId] = useState<string | null>(
    null,
  );

  const { fallbackReleaseIndex, selectedRelease } =
    useCollectionBackedSelectedRelease({
      collectionUsername,
      fallbackReleases,
      selectedReleaseId,
    });

  const handleReleaseClick = useCallback(
    (instanceId: string) => {
      prefetchReleaseForOpen(queryClient, fallbackReleaseIndex, instanceId);
      setSelectedReleaseId(instanceId);
    },
    [fallbackReleaseIndex, queryClient],
  );

  const handleCloseModal = useCallback(() => {
    setSelectedReleaseId(null);
  }, []);

  return {
    selectedRelease,
    selectedReleaseId,
    handleReleaseClick,
    handleCloseModal,
  };
};
