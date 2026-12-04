import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  clearSimilarModalPoolSessionCache,
  isSimilarModalPoolSessionCacheFresh,
  readSimilarModalPoolSessionCache,
  writeSimilarModalPoolSessionCache,
} from "src/components/ReleaseModal/similarModalPoolCache";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { SimilarReleasesModalPool } from "src/utils/similarReleases";

const buildCachedPool = (instanceId: string): SimilarReleasesModalPool => ({
  totalMatchCount: 1,
  pageCount: 1,
  fullPool: [releaseFactory.build({ instance_id: instanceId })],
});

describe("similarModalPoolCache", () => {
  beforeEach(() => {
    clearSimilarModalPoolSessionCache();
  });

  it("when a pool is stored for an anchor, reads that pool and revision back", () => {
    const pool = buildCachedPool("peer-a");

    writeSimilarModalPoolSessionCache("anchor-a", {
      collectionRevision: 4,
      pool,
    });

    expect(readSimilarModalPoolSessionCache("anchor-a")).toEqual({
      collectionRevision: 4,
      pool,
    });
    expect(isSimilarModalPoolSessionCacheFresh("anchor-a", 4)).toBe(true);
  });

  it("when the collection length changes, marks the cached pool stale", () => {
    writeSimilarModalPoolSessionCache("anchor-a", {
      collectionRevision: 4,
      pool: buildCachedPool("peer-a"),
    });

    expect(isSimilarModalPoolSessionCacheFresh("anchor-a", 5)).toBe(false);
    expect(
      readSimilarModalPoolSessionCache("anchor-a")?.pool.fullPool[0]
        ?.instance_id,
    ).toBe("peer-a");
  });

  it("when two anchors are cached, keeps each pool on its own key", () => {
    const poolA = buildCachedPool("peer-a");
    const poolB = buildCachedPool("peer-b");

    writeSimilarModalPoolSessionCache("anchor-a", {
      collectionRevision: 2,
      pool: poolA,
    });
    writeSimilarModalPoolSessionCache("anchor-b", {
      collectionRevision: 8,
      pool: poolB,
    });

    expect(readSimilarModalPoolSessionCache("anchor-a")?.pool).toBe(poolA);
    expect(readSimilarModalPoolSessionCache("anchor-b")?.pool).toBe(poolB);
    expect(isSimilarModalPoolSessionCacheFresh("anchor-a", 8)).toBe(false);
    expect(isSimilarModalPoolSessionCacheFresh("anchor-b", 8)).toBe(true);
  });

  it("when the anchor was never written, reports no entry and a stale cache", () => {
    expect(readSimilarModalPoolSessionCache("missing")).toBeUndefined();
    expect(isSimilarModalPoolSessionCacheFresh("missing", 1)).toBe(false);
  });

  it("when the session cache is cleared, drops every anchor", () => {
    writeSimilarModalPoolSessionCache("anchor-a", {
      collectionRevision: 1,
      pool: buildCachedPool("peer-a"),
    });
    writeSimilarModalPoolSessionCache("anchor-b", {
      collectionRevision: 3,
      pool: buildCachedPool("peer-b"),
    });

    clearSimilarModalPoolSessionCache();

    expect(readSimilarModalPoolSessionCache("anchor-a")).toBeUndefined();
    expect(readSimilarModalPoolSessionCache("anchor-b")).toBeUndefined();
    expect(isSimilarModalPoolSessionCacheFresh("anchor-a", 1)).toBe(false);
  });
});
