export const showCollectionSideColumn = ({
  isDrawerOpen,
  isClient,
}: {
  isDrawerOpen: boolean;
  isClient: boolean;
}) => isDrawerOpen && isClient;
