import { describe, expect, it, jest } from "@jest/globals";
import { useCollectionGridPagination } from "src/hooks/useCollectionGridPagination.hook";
import { applyUrl } from "src/hooks/useReleasesClient.hook.spec.helpers";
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
          pageResetKey: resetKey,
          hasNextPage: false,
          isFetchingNextPage: false,
          hasReleases: true,
          urlSync: false,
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
          pageResetKey: "stable",
          hasNextPage: false,
          isFetchingNextPage: false,
          hasReleases: true,
          urlSync: false,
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

  it("keeps page zero while the URL still reflects an older page after a reset", () => {
    applyUrl("/collection?page=4");

    const { result, rerender } = renderFeatureHook(
      ({ resetKey }: { resetKey: string }) =>
        useCollectionGridPagination({
          scrollElement: null,
          gridSourceLength: 200,
          pageResetKey: resetKey,
          hasNextPage: false,
          isFetchingNextPage: false,
          hasReleases: true,
          urlSync: true,
        }),
      { initialProps: { resetKey: "a" } },
    );

    expect(result.current.pageIndex).toBe(3);

    rerender({ resetKey: "b" });

    expect(result.current.pageIndex).toBe(0);
  });

  it("when the URL page is ahead of loaded releases and more pages remain, keeps that page", () => {
    applyUrl("/collection?page=3");

    const { result, rerender } = renderFeatureHook(
      ({ length, hasNextPage }: { length: number; hasNextPage: boolean }) =>
        useCollectionGridPagination({
          scrollElement: null,
          gridSourceLength: length,
          pageResetKey: "stable",
          hasNextPage,
          isFetchingNextPage: false,
          hasReleases: true,
          urlSync: true,
        }),
      { initialProps: { length: 50, hasNextPage: true } },
    );

    expect(result.current.pageIndex).toBe(2);

    rerender({ length: 150, hasNextPage: false });

    expect(result.current.pageIndex).toBe(2);
  });

  it("when collection loading finishes and the URL page is still out of range, clamps to the last page", () => {
    applyUrl("/collection?page=9");

    const { result } = renderFeatureHook(() =>
      useCollectionGridPagination({
        scrollElement: null,
        gridSourceLength: 80,
        pageResetKey: "stable",
        hasNextPage: false,
        isFetchingNextPage: false,
        hasReleases: true,
        urlSync: true,
      }),
    );

    expect(result.current.pageIndex).toBe(1);
  });
});
