import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  CollectionLoadingToastHarness,
  CollectionLoadingToastPageObject,
  collectionLoadingToastMockToastDismiss,
  collectionLoadingToastMockToastLoading,
  collectionLoadingToastMockUseCollectionLoadState,
} from "src/components/CollectionLoadingToast/CollectionLoadingToast.po";
import { COLLECTION_LOADING_TOAST_ID } from "src/components/CollectionLoadingToast/collectionLoadingToast.helpers";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { waitFor } from "test-utils";

let po: CollectionLoadingToastPageObject;

describe("CollectionLoadingToast", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    po = new CollectionLoadingToastPageObject();
    collectionLoadingToastMockUseCollectionLoadState.mockReturnValue({
      isLoading: true,
      isError: false,
      queryError: null,
      hasNextPage: true,
      isFetchingNextPage: false,
    });
  });

  it("shows a bottom-center loading toast while a large collection is fetching", async () => {
    const collection = collectionFactory.build(
      {},
      {
        totalItems: 1500,
      },
    );
    collection.releases = releaseFactory.buildList(400);
    po.renderCollectionLoadingToastHarness(
      {
        collection,
        fetchingCollection: true,
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );
    await waitFor(() => {
      expect(collectionLoadingToastMockToastLoading).toHaveBeenCalledWith(
        "Loading 1,500 releases from Discogs…",
        expect.objectContaining({
          id: COLLECTION_LOADING_TOAST_ID,
        }),
      );
    });
  });

  it("dismisses the toast when collection loading finishes", async () => {
    const collection = collectionFactory.build(
      {},
      {
        totalItems: 1500,
      },
    );
    const { rerender } = po.renderCollectionLoadingToastHarness(
      {
        collection,
        fetchingCollection: true,
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );
    await waitFor(() => {
      expect(collectionLoadingToastMockToastLoading).toHaveBeenCalled();
    });
    collectionLoadingToastMockUseCollectionLoadState.mockReturnValue({
      isLoading: false,
      isError: false,
      queryError: null,
      hasNextPage: false,
      isFetchingNextPage: false,
    });
    rerender(
      <CollectionLoadingToastHarness
        collection={collection}
        fetchingCollection={false}
      />,
    );
    await waitFor(() => {
      expect(collectionLoadingToastMockToastDismiss).toHaveBeenCalledWith(
        COLLECTION_LOADING_TOAST_ID,
      );
    });
  });

  it("does not show a toast for small collections", async () => {
    const collection = collectionFactory.build(
      {},
      {
        totalItems: 900,
      },
    );
    po.renderCollectionLoadingToastHarness(
      {
        collection,
        fetchingCollection: true,
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );
    await waitFor(() => {
      expect(collectionLoadingToastMockToastDismiss).toHaveBeenCalledWith(
        COLLECTION_LOADING_TOAST_ID,
      );
    });
    expect(collectionLoadingToastMockToastLoading).not.toHaveBeenCalled();
  });
});
