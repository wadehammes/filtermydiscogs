import {
  COLLECTION_LOADING_TOAST_ID,
  formatLargeCollectionLoadingTitle,
  shouldShowCollectionLoadingToast,
} from "src/components/CollectionLoadingToast/collectionLoadingToast.helpers";
import { CollectionLoadingToastDescription } from "src/components/CollectionLoadingToast/collectionLoadingToastDescription";
import { Spinner } from "src/components/Spinner/Spinner.component";
import { toast } from "src/utils/toast";

export interface ShowCollectionLoadingToastParams {
  loadedCount: number;
  totalItems: number;
}

export const showCollectionLoadingToast = ({
  loadedCount,
  totalItems,
}: ShowCollectionLoadingToastParams) => {
  if (!shouldShowCollectionLoadingToast(totalItems)) {
    return;
  }
  const title = formatLargeCollectionLoadingTitle(totalItems);
  toast.loading(title, {
    id: COLLECTION_LOADING_TOAST_ID,
    duration: Number.POSITIVE_INFINITY,
    position: "bottom-center",
    description: (
      <CollectionLoadingToastDescription
        loadedCount={loadedCount}
        totalItems={totalItems}
      />
    ),
    icon: <Spinner size="md" aria-label={title} />,
    classNames: {
      toast: "fmd-toast fmd-collection-loading-toast",
      title: "fmd-toast-title",
      description: "fmd-toast-description",
      icon: "fmd-collection-loading-toast-icon-wrap",
      content: "fmd-collection-loading-toast-content",
    },
  });
};

export const dismissCollectionLoadingToast = () => {
  toast.dismiss(COLLECTION_LOADING_TOAST_ID);
};
