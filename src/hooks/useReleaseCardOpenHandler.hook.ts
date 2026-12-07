import type { DiscogsReleaseQueryOptionsParams } from "src/hooks/queries/useDiscogsReleaseQuery";
import { useReleaseOpenHandler } from "src/hooks/useReleaseOpenHandler.hook";
import type { DiscogsRelease } from "src/types";

interface UseReleaseCardOpenHandlerParams
  extends DiscogsReleaseQueryOptionsParams {
  release: DiscogsRelease | null | undefined;
  onReleaseClick?: ((instanceId: string) => void) | undefined;
}

export const useReleaseCardOpenHandler = (
  params: UseReleaseCardOpenHandlerParams,
) => useReleaseOpenHandler(params);
