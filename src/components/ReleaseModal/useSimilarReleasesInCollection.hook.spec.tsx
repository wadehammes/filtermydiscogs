import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useSetAtom } from "jotai";
import { type ReactNode, useEffect, useState } from "react";
import { allReleasesAtom } from "src/atoms/filters.atoms";
import { clearSimilarModalPoolSessionCache } from "src/components/ReleaseModal/similarModalPoolCache";
import { useSimilarReleasesInCollection } from "src/components/ReleaseModal/useSimilarReleasesInCollection.hook";
import { clearSimilarReleasesPageIndexByAnchor } from "src/components/ReleaseModal/useSimilarReleasesPageState.hook";
import { RELEASE_MODAL_SIMILAR_LIMIT } from "src/constants/collection";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { basicInformationFactory } from "src/tests/factories/BasicInformation.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { DiscogsRelease } from "src/types";
import { act, renderFeatureHook, waitFor } from "test-utils";

const mockCollectionLoadState = {
  isLoading: false,
  hasNextPage: false,
  isFetchingNextPage: false,
};

jest.mock("src/hooks/useCollectionData.hook", () => {
  const actual = jest.requireActual<
    typeof import("src/hooks/useCollectionData.hook")
  >("src/hooks/useCollectionData.hook");

  return {
    ...actual,
    useCollectionLoadState: () => mockCollectionLoadState,
  };
});

jest.mock("src/hooks/useCollectionCacheReady.hook", () => ({
  useCollectionCacheReady: () => ({
    ready: true,
    hydratedFromCache: true,
  }),
}));

const SeedAllReleases = ({
  releases,
  children,
}: {
  releases: DiscogsRelease[];
  children: ReactNode;
}) => {
  const setAllReleases = useSetAtom(allReleasesAtom);

  useEffect(() => {
    setAllReleases(releases);
  }, [releases, setAllReleases]);

  return children;
};

type GrowCollectionRef = {
  current: ((next: DiscogsRelease[]) => void) | null;
};

const GrowableCollectionSeed = ({
  children,
  initialReleases,
  growCollectionRef,
}: {
  children: ReactNode;
  initialReleases: DiscogsRelease[];
  growCollectionRef: GrowCollectionRef;
}) => {
  const [releases, setReleases] = useState(initialReleases);
  growCollectionRef.current = setReleases;

  return <SeedAllReleases releases={releases}>{children}</SeedAllReleases>;
};

const renderSimilarReleasesHookWithCollection = (
  release: DiscogsRelease,
  collection: DiscogsRelease[],
) =>
  renderFeatureHook(() => useSimilarReleasesInCollection(release, true), {
    includeCollectionSync: false,
    wrapper: ({ children }) => (
      <SeedAllReleases releases={collection}>{children}</SeedAllReleases>
    ),
  });

describe("useSimilarReleasesInCollection", () => {
  const otherArtist = artistFactory.build({ id: 42, name: "Peer Artist" });

  const sourceRelease = releaseFactory.build({
    instance_id: "source-instance",
    basic_information: basicInformationFactory.build({
      styles: ["Techno", "Ambient"],
      genres: ["Electronic"],
      master_id: 100,
      title: "Source Album",
      year: 2018,
    }),
  });

  const buildPeer = (instanceId: string, title: string, masterId: number) =>
    releaseFactory.withStyles(["Techno"], {
      instance_id: instanceId,
      basic_information: {
        genres: ["Electronic"],
        master_id: masterId,
        title,
        year: 2018,
        artists: [otherArtist],
      },
    });

  it("when the collection grows after an empty pool, reports similar loading until rescoring finishes", async () => {
    const peers = Array.from({ length: 12 }, (_, index) =>
      buildPeer(`peer-${index}`, `Peer ${index}`, 201 + index),
    );
    const growCollectionRef: GrowCollectionRef = { current: null };

    const { result } = renderFeatureHook(
      () => useSimilarReleasesInCollection(sourceRelease, true),
      {
        includeCollectionSync: false,
        wrapper: ({ children }) => (
          <GrowableCollectionSeed
            growCollectionRef={growCollectionRef}
            initialReleases={[sourceRelease]}
          >
            {children}
          </GrowableCollectionSeed>
        ),
      },
    );

    act(() => {
      growCollectionRef.current?.([sourceRelease, ...peers]);
    });

    await waitFor(() => {
      expect(result.current.showSimilarEmpty).toBe(false);
      expect(result.current.totalSimilarMatchCount).toBeGreaterThan(0);
    });
  });

  it("when the modal opens, reports similar loading before the pool is ready", async () => {
    const peers = Array.from({ length: 12 }, (_, index) =>
      buildPeer(`peer-${index}`, `Peer ${index}`, 201 + index),
    );
    const collection = [sourceRelease, ...peers];

    const { result } = renderSimilarReleasesHookWithCollection(
      sourceRelease,
      collection,
    );

    expect(result.current.isSimilarLoading).toBe(true);
    expect(result.current.similarReleases).toHaveLength(0);

    await waitFor(() => {
      expect(result.current.isSimilarLoading).toBe(false);
      expect(result.current.similarReleases.length).toBeGreaterThan(0);
    });
  });

  it("when the next page is requested, surfaces the following similar batch", async () => {
    const peers = Array.from({ length: 55 }, (_, index) =>
      buildPeer(`peer-${index}`, `Peer ${index}`, 201 + index),
    );
    const collection = [sourceRelease, ...peers];

    const { result } = renderSimilarReleasesHookWithCollection(
      sourceRelease,
      collection,
    );

    await waitFor(() => {
      expect(result.current.similarReleases).toHaveLength(
        RELEASE_MODAL_SIMILAR_LIMIT,
      );
    });

    expect(result.current.similarPageCount).toBe(2);
    expect(result.current.canGoSimilarPageNext).toBe(true);

    const initialInstanceIds = result.current.similarReleases.map(
      (release) => release.instance_id,
    );

    act(() => {
      result.current.goSimilarPageNext();
    });

    await waitFor(() => {
      expect(result.current.similarPageIndex).toBe(1);
      const expectedSecondPageLength = Math.min(
        RELEASE_MODAL_SIMILAR_LIMIT,
        result.current.totalSimilarMatchCount - RELEASE_MODAL_SIMILAR_LIMIT,
      );
      expect(result.current.similarReleases).toHaveLength(
        expectedSecondPageLength,
      );
      expect(
        result.current.similarReleases.map((release) => release.instance_id),
      ).not.toEqual(initialInstanceIds);
    });

    expect(result.current.isSimilarLoading).toBe(false);
  });

  beforeEach(() => {
    clearSimilarModalPoolSessionCache();
    clearSimilarReleasesPageIndexByAnchor();
  });

  it("when the same release reopens, serves the cached similar pool without a pending pass", async () => {
    const peers = Array.from({ length: 12 }, (_, index) =>
      buildPeer(`peer-${index}`, `Peer ${index}`, 201 + index),
    );
    const collection = [sourceRelease, ...peers];

    const { result, rerender } = renderFeatureHook(
      ({ anchor, enabled }: { anchor: DiscogsRelease; enabled: boolean }) =>
        useSimilarReleasesInCollection(anchor, enabled),
      {
        includeCollectionSync: false,
        initialProps: { anchor: sourceRelease, enabled: true },
        wrapper: ({ children }) => (
          <SeedAllReleases releases={collection}>{children}</SeedAllReleases>
        ),
      },
    );

    await waitFor(() => {
      expect(result.current.isSimilarLoading).toBe(false);
      expect(result.current.similarReleases.length).toBeGreaterThan(0);
    });

    const cachedMatchCount = result.current.totalSimilarMatchCount;
    const cachedBatch = result.current.similarReleases.map(
      (release) => release.instance_id,
    );

    rerender({ anchor: sourceRelease, enabled: false });

    rerender({ anchor: sourceRelease, enabled: true });

    expect(result.current.isSimilarLoading).toBe(false);
    expect(result.current.totalSimilarMatchCount).toBe(cachedMatchCount);
    expect(
      result.current.similarReleases.map((release) => release.instance_id),
    ).toEqual(cachedBatch);
  });

  it("when returning to a release, restores the similar page index from memory", async () => {
    const nextSource = releaseFactory.build({
      instance_id: "next-source",
      basic_information: basicInformationFactory.build({
        styles: ["House"],
        genres: ["Electronic"],
        master_id: 400,
        title: "Next Source",
        year: 2019,
      }),
    });
    const technoPeer = buildPeer("techno-peer", "Techno Peer", 150);
    const peers = Array.from({ length: 55 }, (_, index) =>
      buildPeer(`overflow-peer-${index}`, `Overflow ${index}`, 300 + index),
    );
    const collection = [sourceRelease, nextSource, technoPeer, ...peers];

    const { result, rerender } = renderFeatureHook(
      ({ anchor }: { anchor: DiscogsRelease }) =>
        useSimilarReleasesInCollection(anchor, true),
      {
        includeCollectionSync: false,
        initialProps: { anchor: sourceRelease },
        wrapper: ({ children }) => (
          <SeedAllReleases releases={collection}>{children}</SeedAllReleases>
        ),
      },
    );

    await waitFor(() => {
      expect(result.current.similarPageCount).toBeGreaterThan(1);
    });

    act(() => {
      result.current.goSimilarPageNext();
    });

    await waitFor(() => {
      expect(result.current.similarPageIndex).toBe(1);
    });

    rerender({ anchor: nextSource });

    await waitFor(() => {
      expect(result.current.similarPageIndex).toBe(0);
    });

    rerender({ anchor: sourceRelease });

    await waitFor(() => {
      expect(result.current.similarPageIndex).toBe(1);
    });
  });

  it("when the release changes, resets similar page state for the next anchor", async () => {
    const nextSource = releaseFactory.build({
      instance_id: "next-source",
      basic_information: basicInformationFactory.build({
        styles: ["House"],
        genres: ["Electronic"],
        master_id: 400,
        title: "Next Source",
        year: 2019,
      }),
    });
    const technoPeer = buildPeer("techno-peer", "Techno Peer", 150);
    const housePeer = releaseFactory.withStyles(["House"], {
      instance_id: "peer-a",
      basic_information: {
        genres: ["Electronic"],
        master_id: 201,
        title: "Peer A",
        year: 2019,
        artists: [otherArtist],
      },
    });
    const peers = Array.from({ length: 55 }, (_, index) =>
      buildPeer(`overflow-peer-${index}`, `Overflow ${index}`, 300 + index),
    );
    const collection = [
      sourceRelease,
      nextSource,
      housePeer,
      technoPeer,
      ...peers,
    ];

    const { result, rerender } = renderFeatureHook(
      ({ anchor }: { anchor: DiscogsRelease }) =>
        useSimilarReleasesInCollection(anchor, true),
      {
        includeCollectionSync: false,
        initialProps: { anchor: sourceRelease },
        wrapper: ({ children }) => (
          <SeedAllReleases releases={collection}>{children}</SeedAllReleases>
        ),
      },
    );

    await waitFor(() => {
      expect(result.current.similarPageCount).toBeGreaterThan(1);
    });

    act(() => {
      result.current.goSimilarPageNext();
    });

    await waitFor(() => {
      expect(result.current.similarPageIndex).toBe(1);
    });

    rerender({ anchor: nextSource });

    await waitFor(() => {
      expect(result.current.similarPageIndex).toBe(0);
      expect(result.current.similarReleases).toHaveLength(1);
      expect(result.current.similarReleases[0]?.instance_id).toBe("peer-a");
    });
  });
});
