import { formatLargeCollectionLoadingProgress } from "src/components/CollectionLoadingToast/collectionLoadingToast.helpers";

export const CollectionLoadingToastDescription = ({
  loadedCount,
  totalItems,
}: {
  loadedCount: number;
  totalItems: number;
}) => {
  return (
    <span className="fmd-collection-loading-toast-description">
      {loadedCount > 0 ? (
        <span className="fmd-collection-loading-toast-progress">
          {formatLargeCollectionLoadingProgress(loadedCount, totalItems)}
        </span>
      ) : null}
      <span className="fmd-collection-loading-toast-hint">
        May take a minute or two.
      </span>
    </span>
  );
};
