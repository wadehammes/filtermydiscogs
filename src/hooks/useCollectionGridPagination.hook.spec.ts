import { describe, expect, it, jest } from "@jest/globals";
import { useCollectionGridPagination } from "src/hooks/useCollectionGridPagination.hook";
import { act, renderFeatureHook } from "test-utils";

describe("useCollectionGridPagination", () => {
  it("resets to the first page when the reset key changes", () => {
    const scrollElement = document.createElement("div");
    const scrollTo = jest.fn();
    scrollElement.scrollTo = scrollTo;

    const { result, rerender } = renderFeatureHook(
      ({ resetKey }: { resetKey: string }) =>
        useCollectionGridPagination({
          scrollElement,
          gridSourceLength: 120,
          isRandomMode: false,
          pageResetKey: resetKey,
          hasNextPage: false,
          isFetchingNextPage: false,
          hasReleases: true,
        }),
      { initialProps: { resetKey: "a" } },
    );

    act(() => {
      result.current.goToPageIndex(2);
    });

    rerender({ resetKey: "b" });

    expect(result.current.pageIndex).toBe(0);
    expect(scrollTo).toHaveBeenCalled();
  });

  it("clamps the page index when the source shrinks", () => {
    const { result, rerender } = renderFeatureHook(
      ({ length }: { length: number }) =>
        useCollectionGridPagination({
          scrollElement: null,
          gridSourceLength: length,
          isRandomMode: false,
          pageResetKey: "stable",
          hasNextPage: false,
          isFetchingNextPage: false,
          hasReleases: true,
        }),
      { initialProps: { length: 200 } },
    );

    act(() => {
      result.current.goToPageIndex(3);
    });

    expect(result.current.pageIndex).toBe(3);

    rerender({ length: 60 });

    expect(result.current.pageIndex).toBe(1);
  });
});
