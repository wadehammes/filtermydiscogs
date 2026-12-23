import { describe, expect, it } from "@jest/globals";
import {
  buildPathWithCollectionGridPage,
  COLLECTION_GRID_PAGE_SEARCH_PARAM,
  parseCollectionGridPageIndexFromSearchParams,
} from "src/utils/collectionGridPageUrl";

describe("collectionGridPageUrl", () => {
  it("parses a 1-based page query param into a zero-based index", () => {
    const searchParams = new URLSearchParams(
      `${COLLECTION_GRID_PAGE_SEARCH_PARAM}=3`,
    );

    expect(parseCollectionGridPageIndexFromSearchParams(searchParams)).toBe(2);
  });

  it("defaults missing or invalid page params to the first page", () => {
    expect(
      parseCollectionGridPageIndexFromSearchParams(new URLSearchParams()),
    ).toBe(0);
    expect(
      parseCollectionGridPageIndexFromSearchParams(
        new URLSearchParams(`${COLLECTION_GRID_PAGE_SEARCH_PARAM}=0`),
      ),
    ).toBe(0);
  });

  it("buildPathWithCollectionGridPage preserves other params and omits page one", () => {
    const searchParams = new URLSearchParams("genre=House&page=4");

    expect(
      buildPathWithCollectionGridPage({
        pathname: "/collection",
        searchParams,
        pageIndex: 1,
      }),
    ).toBe("/collection?genre=House&page=2");

    expect(
      buildPathWithCollectionGridPage({
        pathname: "/collection",
        searchParams,
        pageIndex: 0,
      }),
    ).toBe("/collection?genre=House");
  });
});
