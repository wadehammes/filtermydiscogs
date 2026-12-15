import { useReleaseOpenHandler } from "src/hooks/useReleaseOpenHandler.hook";
import type { DiscogsRelease } from "src/types";

interface UseReleaseCardOpenHandlerParams {
  release: DiscogsRelease | null | undefined;
  onReleaseClick?: ((instanceId: string) => void) | undefined;
  prefetchPublicShare?: boolean;
}

export const useReleaseCardOpenHandler = (
  params: UseReleaseCardOpenHandlerParams,
) => useReleaseOpenHandler(params);
