import { beforeEach, describe, expect, it } from "@jest/globals";
import { useRouter } from "next/navigation";
import { useCollectionContext } from "src/context/collection.context";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import { createMockAppRouter } from "src/tests/mocks/mockAppRouter.mock";
import { act, renderHook, TestProviders } from "test-utils";

const mockUseRouter = jest.mocked(useRouter);

describe("CollectionContextProvider", () => {
  beforeEach(() => {
    mockUseRouter.mockReturnValue(createMockAppRouter());
    localStorage.clear();
  });

  it("provides initial state", () => {
    const { result } = renderHook(() => useCollectionContext(), {
      wrapper: ({ children }) => (
        <TestProviders includeCollectionSync={false}>{children}</TestProviders>
      ),
    });

    expect(result.current.state.collection).toBeNull();
    expect(result.current.state.fetchingCollection).toBe(true);
    expect(result.current.state.error).toBeNull();
    expect(result.current.state.discogsUpstreamOutage).toBe(false);
  });

  it("dispatches collection", () => {
    const { result } = renderHook(() => useCollectionContext(), {
      wrapper: TestProviders,
    });

    const mockCollection = collectionFactory.build();

    act(() => {
      result.current.dispatchCollection(mockCollection);
    });

    expect(result.current.state.collection).toEqual(mockCollection);
  });

  it("dispatches reset state", () => {
    const mockReplace = jest.fn();
    mockUseRouter.mockReturnValue(
      createMockAppRouter({ replace: mockReplace }),
    );

    const originalHrefDescriptor = Object.getOwnPropertyDescriptor(
      window.location,
      "href",
    );

    try {
      Object.defineProperty(window.location, "href", {
        configurable: true,
        writable: true,
        value: "http://localhost/?username=testuser",
      });
    } catch {
      return;
    }

    const { result } = renderHook(() => useCollectionContext(), {
      wrapper: TestProviders,
    });

    act(() => {
      result.current.dispatchError("Error message");
      result.current.dispatchFetchingCollection(false);
    });

    expect(result.current.state.error).toBe("Error message");
    expect(result.current.state.fetchingCollection).toBe(false);

    act(() => {
      result.current.dispatchResetState();
    });

    expect(result.current.state.error).toBeNull();
    expect(result.current.state.fetchingCollection).toBe(true);
    expect(mockReplace).toHaveBeenCalled();

    if (originalHrefDescriptor) {
      Object.defineProperty(window.location, "href", originalHrefDescriptor);
    }
  });
});
