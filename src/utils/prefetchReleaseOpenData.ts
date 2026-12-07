import type { QueryClient } from "@tanstack/react-query";
import type { DiscogsReleaseQueryOptionsParams } from "src/hooks/queries/useDiscogsReleaseQuery";
import type { DiscogsRelease } from "src/types";
import { prefetchDiscogsReleaseQuery } from "src/utils/prefetchDiscogsReleaseQuery";

export const prefetchReleaseOpenData = (
  queryClient: QueryClient,
  release: DiscogsRelease,
  { publicShare = false }: DiscogsReleaseQueryOptionsParams = {},
): void => {
  prefetchDiscogsReleaseQuery(queryClient, release, { publicShare });
};
