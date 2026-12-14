import { useSetAtom } from "jotai";
import { useEffect } from "react";
import { filtersDispatchAtom } from "src/atoms/filters.atoms";
import { CollectionLoadingToast } from "src/components/CollectionLoadingToast/CollectionLoadingToast.component";
import { useCollectionContext } from "src/context/collection.context";
import { FiltersActionTypes } from "src/context/filters.context";
import { BasePageObject } from "src/tests/BasePageObject.po";
import type { DiscogsCollection } from "src/types";
import { toast } from "src/utils/toast";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

jest.mock("src/hooks/useCollectionData.hook", () => ({
  useCollectionLoadState: jest.fn(() => ({
    isLoading: false,
    isError: false,
    queryError: null,
    hasNextPage: false,
    isFetchingNextPage: false,
  })),
  useCollectionData: jest.fn(),
}));

jest.mock("src/utils/toast", () => ({
  toast: {
    loading: jest.fn(),
    dismiss: jest.fn(),
  },
}));

const { useCollectionLoadState } = jest.requireMock<
  typeof import("src/hooks/useCollectionData.hook")
>("src/hooks/useCollectionData.hook");

export const collectionLoadingToastMockUseCollectionLoadState = jest.mocked(
  useCollectionLoadState,
);

export const collectionLoadingToastMockToastLoading = jest.mocked(
  toast.loading,
);
export const collectionLoadingToastMockToastDismiss = jest.mocked(
  toast.dismiss,
);

export const CollectionLoadingToastHarness = ({
  collection,
  fetchingCollection,
}: {
  collection: DiscogsCollection | null;
  fetchingCollection: boolean;
}) => {
  const { dispatchCollection, dispatchFetchingCollection } =
    useCollectionContext();
  const filtersDispatch = useSetAtom(filtersDispatchAtom);
  useEffect(() => {
    if (collection) {
      dispatchCollection(collection);
      filtersDispatch({
        type: FiltersActionTypes.SetAllReleases,
        payload: collection.releases,
      });
    }
    dispatchFetchingCollection(fetchingCollection);
  }, [
    collection,
    dispatchCollection,
    dispatchFetchingCollection,
    fetchingCollection,
    filtersDispatch,
  ]);
  return <CollectionLoadingToast />;
};

export class CollectionLoadingToastPageObject extends BasePageObject {
  readonly testId = "fmdCollectionLoadingToast";

  renderCollectionLoadingToastHarness(
    params: {
      collection: DiscogsCollection | null;
      fetchingCollection: boolean;
    },
    renderOptions?: Parameters<typeof render>[1],
  ): RenderResult {
    return render(
      <CollectionLoadingToastHarness
        collection={params.collection}
        fetchingCollection={params.fetchingCollection}
      />,
      renderOptions,
    );
  }
}
