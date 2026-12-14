import { beforeEach, describe, expect, it } from "@jest/globals";

import { type ReactNode, useLayoutEffect } from "react";
import { StickyHeaderBarPageObject } from "src/components/StickyHeaderBar/StickyHeaderBar.po";
import { useCollectionContext } from "src/context/collection.context";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { persistedFiltersFactory } from "src/tests/factories/UserPreferences.factory";
import {
  expectFilterPopupAbovePlaybackDock,
  openFilterCombobox,
  openFilterSelect,
  openFilterViewsMenu,
} from "src/tests/filterControlTestHelpers";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { render, screen, waitFor } from "test-utils";
import { StickyHeaderBar } from "./StickyHeaderBar.component";

let po: StickyHeaderBarPageObject;

const collectionSearchPlaceholder = "Search your collection...";

const filterBarReleases = [
  releaseFactory.withStyles(["Rock"], {
    basic_information: {
      year: 1999,
      formats: [{ name: "Vinyl", descriptions: ["LP"] }],
    },
  }),
];

const FetchingCollectionHarness = ({ children }: { children: ReactNode }) => {
  const { dispatchFetchingCollection } = useCollectionContext();

  useLayoutEffect(() => {
    dispatchFetchingCollection(true);
  }, [dispatchFetchingCollection]);

  return children;
};

describe("StickyHeaderBar", () => {
  beforeEach(() => {
    po = new StickyHeaderBarPageObject();
  });

  it("renders the desktop filters bar when the collection is ready", () => {
    po.renderStickyHeaderBar();

    expect(
      screen.getByPlaceholderText(collectionSearchPlaceholder),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(po.filtersSkeletonTestId),
    ).not.toBeInTheDocument();
  });

  it("renders the filters skeleton while releases are still loading", () => {
    render(
      <FetchingCollectionHarness>
        <StickyHeaderBar
          allReleasesLoaded={false}
          part="filters"
          currentPage="releases"
        />
      </FetchingCollectionHarness>,
      { authInitialState: testAuthenticatedAuthState },
    );

    expect(screen.getByTestId(po.filtersSkeletonTestId)).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText(collectionSearchPlaceholder),
    ).not.toBeInTheDocument();
  });

  it("renders the filters bar while pagination continues when collection metadata exists", () => {
    po.renderStickyHeaderBar({ allReleasesLoaded: false, part: "filters" });

    expect(
      screen.getByPlaceholderText(collectionSearchPlaceholder),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(po.filtersSkeletonTestId),
    ).not.toBeInTheDocument();
  });

  it("renders the filters skeleton when pages are loaded but collection metadata is still fetching", () => {
    render(
      <FetchingCollectionHarness>
        <StickyHeaderBar
          allReleasesLoaded
          part="filters"
          currentPage="releases"
        />
      </FetchingCollectionHarness>,
      { authInitialState: testAuthenticatedAuthState },
    );

    expect(screen.getByTestId(po.filtersSkeletonTestId)).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText(collectionSearchPlaceholder),
    ).not.toBeInTheDocument();
  });

  it("hides filters when hideFilters is true", () => {
    po.renderStickyHeaderBar({ hideFilters: true });

    expect(
      screen.queryByPlaceholderText(collectionSearchPlaceholder),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(po.filtersSkeletonTestId),
    ).not.toBeInTheDocument();
  });

  it("renders nav only when part is nav", () => {
    po.renderStickyHeaderBar({ part: "nav" });

    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText(collectionSearchPlaceholder),
    ).not.toBeInTheDocument();
  });

  it("renders filters only when part is filters", () => {
    po.renderStickyHeaderBar({ part: "filters" });

    expect(
      screen.getByPlaceholderText(collectionSearchPlaceholder),
    ).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("portals desktop filter combobox popups above the playback dock", async () => {
    po.renderStickyHeaderBar({ part: "filters", releases: filterBarReleases });

    await waitFor(() => {
      expect(
        screen.getByRole("combobox", { name: "Genre & Style" }),
      ).toBeEnabled();
    });

    await (["Genre & Style", "Format Type", "Release Year"] as const).reduce(
      (chain, name) =>
        chain.then(async () => {
          await openFilterCombobox(name);

          expectFilterPopupAbovePlaybackDock(
            screen.getByRole("dialog", { name }),
          );
        }),
      Promise.resolve(),
    );
  });

  it("portals desktop filter select popups above the playback dock", async () => {
    po.renderStickyHeaderBar({
      part: "filters",
      releases: filterBarReleases,
      sessionFilters: persistedFiltersFactory.withDefaults({
        selectedStyles: ["Rock", "Jazz"],
      }),
    });

    await (["Sort by", "Match"] as const).reduce(
      (chain, name) =>
        chain.then(async () => {
          await openFilterSelect(name);

          expectFilterPopupAbovePlaybackDock(
            screen.getByRole("listbox", { name }),
          );
        }),
      Promise.resolve(),
    );
  });

  it("portals the Views menu above the playback dock", async () => {
    po.renderStickyHeaderBar({ part: "filters", releases: filterBarReleases });

    await openFilterViewsMenu();

    expectFilterPopupAbovePlaybackDock(
      screen.getByRole("menuitem", {
        hidden: true,
        name: "Save current view…",
      }),
    );
  });
});
