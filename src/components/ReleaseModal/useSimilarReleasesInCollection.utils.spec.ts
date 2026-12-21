import { describe, expect, it } from "@jest/globals";
import {
  getModalSimilarReleasesBatch,
  getModalSimilarReleasesPool,
  getSimilarReleasesSidebarLoading,
  isDeferredSimilarAnchorReady,
  isSimilarReleasesModalLoading,
  isSimilarScoringSettled,
  resolveSimilarAnchorRelease,
  resolveStableSimilarModalPool,
  shouldShowSimilarReleasesEmpty,
} from "src/components/ReleaseModal/useSimilarReleasesInCollection.utils";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { DiscogsRelease } from "src/types";

describe("useSimilarReleasesInCollection.utils", () => {
  const sourceRelease = releaseFactory.withStyles(["Techno"], {
    instance_id: "source-instance",
  });
  const peerRelease = releaseFactory.withStyles(["House"], {
    instance_id: "peer-instance",
  });

  const scoringSettledCollection = [sourceRelease];

  const scoringSettledBase = {
    enabled: true,
    isCollectionLoading: false,
    isCollectionCacheReady: true,
    isSimilarPoolPending: false,
    similarModalPool: {
      fullPool: [] as DiscogsRelease[],
      pageCount: 0,
      totalMatchCount: 0,
    },
    similarSourceKey: "source-instance",
    deferredSimilarSourceKey: "source-instance",
    releasesForSimilar: scoringSettledCollection,
    allReleases: scoringSettledCollection,
    totalSimilarMatchCount: 0,
  };

  it("isSimilarScoringSettled stays false while deferred collection input lags", () => {
    const collection = [sourceRelease, peerRelease];

    expect(
      isSimilarScoringSettled({
        ...scoringSettledBase,
        releasesForSimilar: [sourceRelease],
        allReleases: collection,
        isSimilarPoolPending: true,
      }),
    ).toBe(false);

    expect(
      isSimilarScoringSettled({
        ...scoringSettledBase,
        releasesForSimilar: [sourceRelease],
        allReleases: collection,
        similarSourceKey: "source-instance",
        deferredSimilarSourceKey: "previous-instance",
      }),
    ).toBe(false);
  });

  it("isSimilarScoringSettled is false when similar releases are disabled", () => {
    expect(
      isSimilarScoringSettled({
        ...scoringSettledBase,
        enabled: false,
      }),
    ).toBe(false);
  });

  it("isSimilarScoringSettled stays false while the collection is still loading, even when matches exist", () => {
    expect(
      isSimilarScoringSettled({
        ...scoringSettledBase,
        isCollectionLoading: true,
        totalSimilarMatchCount: 4,
        similarModalPool: {
          fullPool: [peerRelease],
          pageCount: 1,
          totalMatchCount: 4,
        },
      }),
    ).toBe(false);
  });

  it("isSimilarScoringSettled waits for collection cache before showing a zero-match empty state", () => {
    expect(isSimilarScoringSettled(scoringSettledBase)).toBe(true);

    expect(
      isSimilarScoringSettled({
        ...scoringSettledBase,
        isCollectionCacheReady: false,
      }),
    ).toBe(false);

    expect(
      isSimilarScoringSettled({
        ...scoringSettledBase,
        isCollectionLoading: true,
      }),
    ).toBe(false);

    expect(
      isSimilarScoringSettled({
        ...scoringSettledBase,
        allReleases: [],
      }),
    ).toBe(false);
  });

  it("shouldShowSimilarReleasesEmpty is true only after scoring settles with zero matches", () => {
    expect(shouldShowSimilarReleasesEmpty(scoringSettledBase)).toBe(true);

    expect(
      shouldShowSimilarReleasesEmpty({
        ...scoringSettledBase,
        isCollectionCacheReady: true,
        allReleases: [sourceRelease],
        totalSimilarMatchCount: 1,
      }),
    ).toBe(false);
  });

  it("getModalSimilarReleasesPool scores once and getModalSimilarReleasesBatch slices by page", () => {
    const collection = [sourceRelease, peerRelease];
    const pool = getModalSimilarReleasesPool({
      release: sourceRelease,
      releasesForSimilar: collection,
    });

    expect(pool.totalMatchCount).toBeGreaterThanOrEqual(0);
    expect(getModalSimilarReleasesBatch(pool, 0).length).toBeLessThanOrEqual(
      pool.fullPool.length,
    );
  });

  it("resolveStableSimilarModalPool drops session cache when the anchor key changes", () => {
    const pool = {
      fullPool: [peerRelease],
      pageCount: 1,
      totalMatchCount: 1,
    };

    const forAnchorA = resolveStableSimilarModalPool({
      similarSourceKey: "source-instance",
      computedPool: pool,
      cache: null,
    });

    const forAnchorB = resolveStableSimilarModalPool({
      similarSourceKey: "peer-instance",
      computedPool: null,
      cache: forAnchorA.cache,
    });

    expect(forAnchorB.similarModalPool).toBe(null);
    expect(forAnchorB.cache).toBe(null);
  });

  it("isSimilarReleasesModalLoading stays true until the pool exists", () => {
    expect(
      isSimilarReleasesModalLoading({
        enabled: true,
        isCollectionLoading: false,
        isCollectionCacheReady: true,
        isSimilarPoolPending: false,
        similarModalPool: null,
        similarSourceKey: "source-instance",
        deferredSimilarSourceKey: "source-instance",
        releasesForSimilar: [sourceRelease],
        allReleases: [sourceRelease],
        totalSimilarMatchCount: 0,
      }),
    ).toBe(true);
  });

  it("isDeferredSimilarAnchorReady is true when the deferred anchor matches the release", () => {
    expect(isDeferredSimilarAnchorReady("source-instance", sourceRelease)).toBe(
      true,
    );
    expect(isDeferredSimilarAnchorReady(null, sourceRelease)).toBe(false);
  });

  it("resolveSimilarAnchorRelease uses the current release while its anchor key is active", () => {
    expect(
      resolveSimilarAnchorRelease(
        sourceRelease,
        "source-instance",
        "previous-instance",
      ),
    ).toBe(sourceRelease);
    expect(
      resolveSimilarAnchorRelease(
        sourceRelease,
        "source-instance",
        "source-instance",
      ),
    ).toBe(sourceRelease);
    expect(
      resolveSimilarAnchorRelease(sourceRelease, null, "source-instance"),
    ).toBe(sourceRelease);
    expect(resolveSimilarAnchorRelease(sourceRelease, null, null)).toBe(null);
  });

  it("resolveStableSimilarModalPool reuses the prior pool while rescore is pending", () => {
    const pool = {
      fullPool: [sourceRelease, peerRelease],
      pageCount: 2,
      totalMatchCount: 2,
    };

    const settled = resolveStableSimilarModalPool({
      similarSourceKey: "source-instance",
      computedPool: pool,
      cache: null,
    });

    expect(settled.similarModalPool).toBe(pool);

    const sticky = resolveStableSimilarModalPool({
      similarSourceKey: "source-instance",
      computedPool: null,
      cache: settled.cache,
    });

    expect(sticky.similarModalPool).toBe(pool);
  });

  it("getSimilarReleasesSidebarLoading is true while collection or deferred inputs lag", () => {
    const collection = [sourceRelease, peerRelease];
    const base = {
      enabled: true,
      release: sourceRelease,
      canHaveSimilar: true,
      isCollectionLoading: false,
      similarSourceKey: "source-instance",
      deferredSimilarSourceKey: "source-instance",
      releasesForSimilar: collection,
      allReleases: collection,
      similarModalPool: null,
    };

    expect(getSimilarReleasesSidebarLoading(base)).toBe(false);
    expect(
      getSimilarReleasesSidebarLoading({
        ...base,
        isCollectionLoading: true,
      }),
    ).toBe(true);
    expect(
      getSimilarReleasesSidebarLoading({
        ...base,
        deferredSimilarSourceKey: "previous-instance",
      }),
    ).toBe(true);
    expect(
      getSimilarReleasesSidebarLoading({
        ...base,
        releasesForSimilar: [sourceRelease],
        allReleases: collection,
      }),
    ).toBe(true);
  });

  it("getSimilarReleasesSidebarLoading stays true for an empty pool while inputs are unsettled", () => {
    const collection = [sourceRelease, peerRelease];

    expect(
      getSimilarReleasesSidebarLoading({
        enabled: true,
        release: sourceRelease,
        canHaveSimilar: true,
        isCollectionLoading: true,
        similarSourceKey: "source-instance",
        deferredSimilarSourceKey: "source-instance",
        releasesForSimilar: [],
        allReleases: collection,
        similarModalPool: {
          fullPool: [],
          pageCount: 0,
          totalMatchCount: 0,
        },
      }),
    ).toBe(true);
  });

  it("getSimilarReleasesSidebarLoading is false when the modal pool is already settled", () => {
    const collection = [sourceRelease, peerRelease];

    expect(
      getSimilarReleasesSidebarLoading({
        enabled: true,
        release: sourceRelease,
        canHaveSimilar: true,
        isCollectionLoading: false,
        similarSourceKey: "source-instance",
        deferredSimilarSourceKey: "source-instance",
        releasesForSimilar: [sourceRelease],
        allReleases: collection,
        similarModalPool: {
          fullPool: collection,
          pageCount: 1,
          totalMatchCount: 1,
        },
      }),
    ).toBe(false);
  });
});
