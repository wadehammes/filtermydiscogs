import { useDiscogsReleaseQuery } from "src/hooks/queries/useDiscogsReleaseQuery";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";

export type ReleaseModalReleaseDetailQueryState = {
  releaseDetail: DiscogsReleaseDetail | undefined;
  isLoading: boolean;
  isError: boolean;
  releaseDetailError: unknown;
  refetch: () => void;
};

interface UsePublicReleaseModalReleaseDetailQueryParams {
  releaseIdString: string;
  enabled: boolean;
}

export const usePublicReleaseModalReleaseDetailQuery = ({
  releaseIdString,
  enabled,
}: UsePublicReleaseModalReleaseDetailQueryParams): ReleaseModalReleaseDetailQueryState => {
  const {
    data: releaseDetail,
    isPending: isReleaseDetailPending,
    isError,
    error: releaseDetailError,
    refetch,
  } = useDiscogsReleaseQuery({
    releaseId: releaseIdString,
    enabled: enabled && !!releaseIdString,
    publicShare: true,
  });

  const isLoading =
    enabled &&
    !!releaseIdString &&
    !isError &&
    releaseDetail === undefined &&
    isReleaseDetailPending;

  return {
    releaseDetail,
    isLoading,
    isError,
    releaseDetailError,
    refetch,
  };
};
