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

const readTrustedSessionPool = (
  similarSourceKey: string | null,
  collectionRevision: number,
): SimilarReleasesModalPool | null => {
  if (!similarSourceKey) {
    return null;
  }

  const sessionEntry = readSimilarModalPoolSessionCache(similarSourceKey);

  if (
    !sessionEntry ||
    sessionEntry.collectionRevision !== collectionRevision ||
    sessionEntry.pool.totalMatchCount === 0
  ) {
    return null;
  }

  return sessionEntry.pool;
};

const hasPositiveSessionPoolForRevision = (
  similarSourceKey: string | null,
  collectionRevision: number,
): boolean =>
  readTrustedSessionPool(similarSourceKey, collectionRevision) !== null;

export const useStableSimilarModalPool = (
  similarSourceKey: string | null,
  similarAnchorRelease: DiscogsRelease | null,
  releasesForSimilar: DiscogsRelease[],
): {
  similarModalPool: SimilarReleasesModalPool | null;
  isSimilarPoolPending: boolean;
} => {
  const collectionRevision = releasesForSimilar.length;

  const [poolState, setPoolState] = useState<{
    anchorKey: string;
    pool: SimilarReleasesModalPool;
  } | null>(() => {
    const trustedPool = readTrustedSessionPool(
      similarSourceKey,
      releasesForSimilar.length,
    );

    return trustedPool && similarSourceKey
      ? { anchorKey: similarSourceKey, pool: trustedPool }
      : null;
  });

  const shouldBuildPool = Boolean(similarSourceKey && similarAnchorRelease);
  const scoredRevisionRef = useRef<number | null>(
    hasPositiveSessionPoolForRevision(similarSourceKey, collectionRevision)
      ? collectionRevision
      : null,
  );

  const similarModalPool =
    similarSourceKey && poolState?.anchorKey === similarSourceKey
      ? poolState.pool
      : readTrustedSessionPool(similarSourceKey, collectionRevision);

  const releasesForSimilarRef = useRef(releasesForSimilar);
  releasesForSimilarRef.current = releasesForSimilar;

  const similarAnchorReleaseRef = useRef(similarAnchorRelease);
  similarAnchorReleaseRef.current = similarAnchorRelease;

  const isSimilarPoolPending = Boolean(
    shouldBuildPool &&
      similarSourceKey &&
      scoredRevisionRef.current !== collectionRevision,
  );

  const similarSourceKeyRef = useRef(similarSourceKey);

  useEffect(() => {
    const sourceKeyChanged = similarSourceKeyRef.current !== similarSourceKey;
    similarSourceKeyRef.current = similarSourceKey;

    if (!(shouldBuildPool && similarSourceKey)) {
      scoredRevisionRef.current = null;
      return undefined;
    }

    if (sourceKeyChanged) {
      scoredRevisionRef.current = null;
      setPoolState(null);
    }

    const sessionEntry = readSimilarModalPoolSessionCache(similarSourceKey);
    const cacheIsFresh = isSimilarModalPoolSessionCacheFresh(
      similarSourceKey,
      collectionRevision,
    );
    const canReusePositiveCache =
      cacheIsFresh && (sessionEntry?.pool.totalMatchCount ?? 0) > 0;

    if (canReusePositiveCache && sessionEntry) {
      scoredRevisionRef.current = collectionRevision;
      setPoolState({ anchorKey: similarSourceKey, pool: sessionEntry.pool });
      return undefined;
    }

    setPoolState(null);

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

      scoredRevisionRef.current = collectionRevision;

      startTransition(() => {
        if (cancelled) {
          return;
        }

        setPoolState({ anchorKey: similarSourceKey, pool: builtPool });
      });
    });

    return () => {
      cancelled = true;
      cancelSchedule();
    };
  }, [collectionRevision, shouldBuildPool, similarSourceKey]);

  return { similarModalPool, isSimilarPoolPending };
};
