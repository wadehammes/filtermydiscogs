import { describe, expect, it } from "@jest/globals";
import { useSetAtom } from "jotai";
import { type ReactNode, useEffect } from "react";
import { allReleasesAtom } from "src/atoms/filters.atoms";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { basicInformationFactory } from "src/tests/factories/BasicInformation.factory";
import { formatFactory } from "src/tests/factories/Format.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { DiscogsRelease } from "src/types";
import { act, renderFeatureHook } from "test-utils";
import { useComparativeGrowthChartsState } from "./useComparativeGrowthChartsState.hook";

const buildFixtureReleases = (): DiscogsRelease[] => [
  releaseFactory.build({
    date_added: "2024-01-15T12:00:00",
    basic_information: basicInformationFactory.build({
      styles: ["Techno", "House"],
      genres: ["Electronic"],
      artists: [artistFactory.build({ name: "Artist A" })],
      formats: [formatFactory.build({ name: "Vinyl", descriptions: ["LP"] })],
    }),
  }),
  releaseFactory.build({
    date_added: "2024-02-10T12:00:00",
    basic_information: basicInformationFactory.build({
      styles: ["Techno"],
      genres: ["Electronic", "Rock"],
      artists: [artistFactory.build({ name: "Artist B" })],
      formats: [formatFactory.build({ name: "CD", descriptions: ["Album"] })],
    }),
  }),
  releaseFactory.build({
    date_added: "2024-03-10T12:00:00",
    basic_information: basicInformationFactory.build({
      styles: ["House"],
      genres: ["Rock"],
      artists: [artistFactory.build({ name: "Artist A" })],
      formats: [formatFactory.build({ name: "Vinyl", descriptions: ["LP"] })],
    }),
  }),
];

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

const renderComparativeGrowthHook = (releases: DiscogsRelease[]) =>
  renderFeatureHook(() => useComparativeGrowthChartsState(), {
    includeCollectionSync: false,
    wrapper: ({ children }) => (
      <SeedAllReleases releases={releases}>{children}</SeedAllReleases>
    ),
  });

describe("useComparativeGrowthChartsState", () => {
  it("resolves default genre, style, format, and artist selections from releases", async () => {
    const { result } = renderComparativeGrowthHook(buildFixtureReleases());

    await act(async () => {});

    expect(result.current.showStyleGenre).toBe(true);
    expect(result.current.showFormat).toBe(true);
    expect(result.current.showArtist).toBe(true);
    expect(result.current.resolvedGenre).toBeTruthy();
    expect(result.current.styleGenreData.length).toBeGreaterThan(0);
    expect(result.current.formatData.length).toBeGreaterThan(0);
    expect(result.current.artistData.length).toBeGreaterThan(0);
    expect(result.current.styleInGenreLegendLabel).toContain("in");
  });

  it("switches style vs genre view mode to share series", async () => {
    const { result } = renderComparativeGrowthHook(buildFixtureReleases());

    await act(async () => {});

    act(() => {
      result.current.setStyleGenreViewMode("share");
    });

    expect(result.current.styleGenreViewMode).toBe("share");
    expect(result.current.styleGenreData.length).toBeGreaterThan(0);
  });

  it("returns empty chart data when there are no releases", async () => {
    const { result } = renderComparativeGrowthHook([]);

    await act(async () => {});

    expect(result.current.showStyleGenre).toBe(false);
    expect(result.current.showFormat).toBe(false);
    expect(result.current.showArtist).toBe(false);
    expect(result.current.styleGenreData).toEqual([]);
    expect(result.current.formatData).toEqual([]);
    expect(result.current.artistData).toEqual([]);
  });
});
