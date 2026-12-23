import { describe, expect, it } from "@jest/globals";
import {
  buildCollectionGridPageItems,
  clampCollectionGridPageIndex,
  getCollectionGridPageCount,
  sliceCollectionGridPageReleases,
} from "src/utils/collectionGridPagination";

describe("collectionGridPagination utils", () => {
  it("computes page count with a minimum of one page", () => {
    expect(getCollectionGridPageCount(0)).toBe(1);
    expect(getCollectionGridPageCount(1)).toBe(1);
    expect(getCollectionGridPageCount(50)).toBe(1);
    expect(getCollectionGridPageCount(51)).toBe(2);
    expect(getCollectionGridPageCount(120)).toBe(3);
  });

  it("clamps page index inside the page range", () => {
    expect(clampCollectionGridPageIndex(3, 5)).toBe(3);
    expect(clampCollectionGridPageIndex(9, 5)).toBe(4);
    expect(clampCollectionGridPageIndex(-1, 5)).toBe(0);
  });

  it("returns no page items when there is only one page", () => {
    expect(buildCollectionGridPageItems(1, 0)).toEqual([]);
  });

  it("lists every page when page count is small", () => {
    expect(buildCollectionGridPageItems(5, 2)).toEqual([
      { type: "page", page: 1 },
      { type: "page", page: 2 },
      { type: "page", page: 3 },
      { type: "page", page: 4 },
      { type: "page", page: 5 },
    ]);
  });

  it("inserts ellipses for large page counts near the start", () => {
    expect(buildCollectionGridPageItems(20, 0)).toEqual([
      { type: "page", page: 1 },
      { type: "page", page: 2 },
      { type: "ellipsis" },
      { type: "page", page: 20 },
    ]);
  });

  it("inserts ellipses for large page counts near the end", () => {
    expect(buildCollectionGridPageItems(20, 19)).toEqual([
      { type: "page", page: 1 },
      { type: "ellipsis" },
      { type: "page", page: 19 },
      { type: "page", page: 20 },
    ]);
  });

  it("clamps out-of-range page indexes before slicing", () => {
    const releases = Array.from({ length: 60 }, (_, index) => ({ id: index }));

    expect(
      sliceCollectionGridPageReleases(releases, 9, false, false, [], 50),
    ).toHaveLength(10);
    expect(
      sliceCollectionGridPageReleases(releases, 9, false, false, [], 50)[0],
    ).toEqual({ id: 50 });
  });

  it("slices grid releases by page index", () => {
    const releases = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];

    expect(
      sliceCollectionGridPageReleases(
        releases,
        1,
        false,
        false,
        [{ id: 99 }],
        2,
      ),
    ).toEqual([{ id: 3 }, { id: 4 }]);
  });

  it("uses deferred releases while search is in flight", () => {
    const deferred = [{ id: 10 }, { id: 11 }];

    expect(
      sliceCollectionGridPageReleases(
        [{ id: 1 }, { id: 2 }],
        0,
        false,
        true,
        deferred,
        2,
      ),
    ).toEqual(deferred);
  });

  it("returns the full random-mode list without slicing", () => {
    const releases = [{ id: 1 }, { id: 2 }, { id: 3 }];

    expect(
      sliceCollectionGridPageReleases(releases, 0, true, false, [{ id: 99 }]),
    ).toEqual(releases);
  });
});
