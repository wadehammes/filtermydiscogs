export const COLLECTION_GRID_PAGE_SEARCH_PARAM = "page";

const parsePositiveInt = (value: string | null): number | null => {
  if (value === null || value.length === 0) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return null;
  }

  return parsed;
};

export const parseCollectionGridPageIndexFromSearchParams = (
  searchParams: Pick<URLSearchParams, "get">,
): number => {
  const pageNumber = parsePositiveInt(
    searchParams.get(COLLECTION_GRID_PAGE_SEARCH_PARAM),
  );

  if (pageNumber === null) {
    return 0;
  }

  return pageNumber - 1;
};

interface BuildPathWithCollectionGridPageParams {
  pathname: string;
  searchParams: Pick<URLSearchParams, "toString">;
  pageIndex: number;
}

export const buildPathWithCollectionGridPage = ({
  pathname,
  searchParams,
  pageIndex,
}: BuildPathWithCollectionGridPageParams): string => {
  const params = new URLSearchParams(searchParams.toString());
  const pageNumber = pageIndex + 1;

  if (pageNumber <= 1) {
    params.delete(COLLECTION_GRID_PAGE_SEARCH_PARAM);
  } else {
    params.set(COLLECTION_GRID_PAGE_SEARCH_PARAM, String(pageNumber));
  }

  const queryString = params.toString();

  return queryString ? `${pathname}?${queryString}` : pathname;
};
