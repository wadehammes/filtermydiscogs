import { startTransition, useEffect, useRef, useState } from "react";
import type { DiscogsRelease } from "src/types";
import { scheduleAfterNextPaint } from "src/utils/scheduleIdleWork";
import type { SimilarReleasesModalPool } from "src/utils/similarReleases";
import {
  isSimilarModalPoolSessionCacheFresh,
  readSimilarModalPoolSessionCache,
  writeSimilarModalPoolSessionCache,
} from "./similarModalPoolCache";
import { getModalSimilarReleasesPool } from "./useSimilarReleasesInCollection.utils";

const readPoolForAnchor = (
  similarSourceKey: string | null,
): SimilarReleasesModalPool | null => {
  if (!similarSourceKey) {
    return null;
  }

  return readSimilarModalPoolSessionCache(similarSourceKey)?.pool ?? null;
};

export const useStableSimilarModalPool = (
  similarSourceKey: string | null,
  similarAnchorRelease: DiscogsRelease | null,
  releasesForSimilar: DiscogsRelease[],
): {
  similarModalPool: SimilarReleasesModalPool | null;
  isSimilarPoolPending: boolean;
} => {
  const [poolState, setPoolState] = useState<{
    anchorKey: string;
    pool: SimilarReleasesModalPool;
  } | null>(() => {
    const cachedPool = readPoolForAnchor(similarSourceKey);

    return cachedPool && similarSourceKey
      ? { anchorKey: similarSourceKey, pool: cachedPool }
      : null;
  });

  const shouldBuildPool = Boolean(similarSourceKey && similarAnchorRelease);
  const sessionCachedPool = readPoolForAnchor(similarSourceKey);

  const similarModalPool =
    similarSourceKey && poolState?.anchorKey === similarSourceKey
      ? poolState.pool
      : sessionCachedPool;

  const [isSimilarPoolPending, setIsSimilarPoolPending] = useState(
    () => shouldBuildPool && similarModalPool === null,
  );

  const releasesForSimilarRef = useRef(releasesForSimilar);
  releasesForSimilarRef.current = releasesForSimilar;

  const similarAnchorReleaseRef = useRef(similarAnchorRelease);
  similarAnchorReleaseRef.current = similarAnchorRelease;

  const collectionRevision = releasesForSimilar.length;

  useEffect(() => {
    if (!(shouldBuildPool && similarSourceKey)) {
      setIsSimilarPoolPending(false);
      return undefined;
    }

    const sessionEntry = readSimilarModalPoolSessionCache(similarSourceKey);
    const cacheIsFresh = isSimilarModalPoolSessionCacheFresh(
      similarSourceKey,
      collectionRevision,
    );

    if (sessionEntry) {
      setPoolState({ anchorKey: similarSourceKey, pool: sessionEntry.pool });
      setIsSimilarPoolPending(false);
    }

    if (cacheIsFresh) {
      return undefined;
    }

    if (!sessionEntry) {
      setPoolState(null);
      setIsSimilarPoolPending(true);
    }

    let cancelled = false;
    const cancelSchedule = scheduleAfterNextPaint(() => {
      const anchorRelease = similarAnchorReleaseRef.current;

      if (cancelled || !anchorRelease || !similarSourceKey) {
        return;
      }

      const builtPool = getModalSimilarReleasesPool({
        release: anchorRelease,
        releasesForSimilar: releasesForSimilarRef.current,
      });

      if (cancelled) {
        return;
      }

      writeSimilarModalPoolSessionCache(similarSourceKey, {
        collectionRevision,
        pool: builtPool,
      });

      startTransition(() => {
        if (cancelled) {
          return;
        }

        setPoolState({ anchorKey: similarSourceKey, pool: builtPool });
        setIsSimilarPoolPending(false);
      });
    });

    return () => {
      cancelled = true;
      cancelSchedule();
    };
  }, [collectionRevision, shouldBuildPool, similarSourceKey]);

  return { similarModalPool, isSimilarPoolPending };
};
