import { describe, expect, it } from "@jest/globals";
import {
  getReleaseSimilarSidebarChrome,
  shouldMountReleaseSimilarSidebar,
} from "src/components/ReleaseSimilarSidebar/releaseSimilarSidebarChrome.utils";

describe("releaseSimilarSidebarChrome.utils", () => {
  it("runs similar sidebar scroll helpers while loading, visible rows, or a known pool count", () => {
    expect(shouldMountReleaseSimilarSidebar(false, 0)).toBe(false);
    expect(shouldMountReleaseSimilarSidebar(false, 0, 12)).toBe(true);
    expect(shouldMountReleaseSimilarSidebar(true, 0)).toBe(true);
    expect(shouldMountReleaseSimilarSidebar(false, 2)).toBe(true);
  });

  it("shows pagination chrome when there is more than one page", () => {
    expect(
      getReleaseSimilarSidebarChrome({
        isLoading: false,
        visibleReleaseCount: 12,
        totalSimilarMatchCount: 12,
        similarPageCount: 3,
        hasPaginationHandlers: true,
      }),
    ).toEqual({
      showSimilarPagination: true,
    });
  });
});
