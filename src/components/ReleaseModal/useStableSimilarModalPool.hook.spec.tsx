import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  clearSimilarModalPoolSessionCache,
  writeSimilarModalPoolSessionCache,
} from "src/components/ReleaseModal/similarModalPoolCache";
import { getModalSimilarReleasesPool } from "src/components/ReleaseModal/useSimilarReleasesInCollection.utils";
import { useStableSimilarModalPool } from "src/components/ReleaseModal/useStableSimilarModalPool.hook";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { DiscogsRelease } from "src/types";
import { renderHook, waitFor } from "test-utils";

const otherArtist = artistFactory.build({ id: 42, name: "Peer Artist" });

const buildTaggedRelease = (
  instanceId: string,
  styles: string[],
  title: string,
  masterId: number,
) =>
  releaseFactory.withStyles(styles, {
    instance_id: instanceId,
    basic_information: {
      genres: ["Electronic"],
      master_id: masterId,
      title,
      year: 2018,
      artists: [otherArtist],
    },
  });

const poolInstanceIds = (
  pool: { fullPool: DiscogsRelease[] } | null,
): string[] => pool?.fullPool.map((release) => release.instance_id) ?? [];

describe("useStableSimilarModalPool", () => {
  const technoSource = buildTaggedRelease(
    "techno-source",
    ["Techno"],
    "Techno Source",
    100,
  );
  const houseSource = buildTaggedRelease(
    "house-source",
    ["House"],
    "House Source",
    400,
  );
  const technoPeer = buildTaggedRelease(
    "techno-peer",
    ["Techno"],
    "Techno Peer",
    201,
  );
  const addedTechnoPeer = buildTaggedRelease(
    "added-techno-peer",
    ["Techno"],
    "Added Techno Peer",
    202,
  );
  const housePeer = buildTaggedRelease(
    "house-peer",
    ["House"],
    "House Peer",
    501,
  );

  beforeEach(() => {
    clearSimilarModalPoolSessionCache();
  });

  it("reports pool pending on the same render a build becomes required", () => {
    const collection = [technoSource, technoPeer];

    const { result, rerender } = renderHook(
      ({
        sourceKey,
        anchor,
        releases,
      }: {
        sourceKey: string | null;
        anchor: DiscogsRelease | null;
        releases: DiscogsRelease[];
      }) => useStableSimilarModalPool(sourceKey, anchor, releases),
      {
        initialProps: {
          sourceKey: null as string | null,
          anchor: null as DiscogsRelease | null,
          releases: collection,
        },
      },
    );

    expect(result.current.isSimilarPoolPending).toBe(false);

    rerender({
      sourceKey: String(technoSource.instance_id),
      anchor: technoSource,
      releases: collection,
    });

    expect(result.current.isSimilarPoolPending).toBe(true);
  });

  it("when the collection grows, rebuilds the pool so the new match is included", async () => {
    const initialCollection = [technoSource, technoPeer];
    const grownCollection = [technoSource, technoPeer, addedTechnoPeer];

    const { result, rerender } = renderHook(
      ({ releases }: { releases: DiscogsRelease[] }) =>
        useStableSimilarModalPool(
          String(technoSource.instance_id),
          technoSource,
          releases,
        ),
      { initialProps: { releases: initialCollection } },
    );

    await waitFor(() => {
      expect(result.current.isSimilarPoolPending).toBe(false);
      expect(poolInstanceIds(result.current.similarModalPool).sort()).toEqual([
        "techno-peer",
      ]);
    });

    rerender({ releases: grownCollection });

    expect(result.current.isSimilarPoolPending).toBe(true);

    await waitFor(() => {
      expect(result.current.isSimilarPoolPending).toBe(false);
      expect(poolInstanceIds(result.current.similarModalPool).sort()).toEqual([
        "added-techno-peer",
        "techno-peer",
      ]);
    });
  });

  it("when a stale zero-match session cache exists, rescored before the pool is ready", async () => {
    const collection = [technoSource, technoPeer];
    const staleEmptyPool = getModalSimilarReleasesPool({
      release: technoSource,
      releasesForSimilar: [technoSource],
    });

    writeSimilarModalPoolSessionCache(String(technoSource.instance_id), {
      collectionRevision: collection.length,
      pool: staleEmptyPool,
    });

    const { result } = renderHook(() =>
      useStableSimilarModalPool(
        String(technoSource.instance_id),
        technoSource,
        collection,
      ),
    );

    expect(result.current.isSimilarPoolPending).toBe(true);
    expect(result.current.similarModalPool?.totalMatchCount ?? 0).toBe(0);

    await waitFor(() => {
      expect(result.current.isSimilarPoolPending).toBe(false);
      expect(poolInstanceIds(result.current.similarModalPool).sort()).toEqual([
        "techno-peer",
      ]);
    });
  });

  it("when the open release changes, serves that anchor's matches instead of the previous pool", async () => {
    const collection = [technoSource, houseSource, technoPeer, housePeer];

    const { result, rerender } = renderHook(
      ({ anchor }: { anchor: DiscogsRelease }) =>
        useStableSimilarModalPool(
          String(anchor.instance_id),
          anchor,
          collection,
        ),
      { initialProps: { anchor: technoSource } },
    );

    await waitFor(() => {
      expect(poolInstanceIds(result.current.similarModalPool).sort()).toEqual([
        "techno-peer",
      ]);
    });

    rerender({ anchor: houseSource });

    await waitFor(() => {
      expect(poolInstanceIds(result.current.similarModalPool).sort()).toEqual([
        "house-peer",
      ]);
    });
    expect(result.current.isSimilarPoolPending).toBe(false);
  });
});
