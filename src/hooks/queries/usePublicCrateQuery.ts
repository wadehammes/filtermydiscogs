import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "src/api/urls";
import type { CrateWithReleasesResponse } from "src/types/crate.types";
import { PublicCrateQueryKeys } from "./querykeys.constants";

export interface UsePublicCrateQueryParams {
  crateId: string | null;
  initialPublicCrate?: CrateWithReleasesResponse;
}

export const usePublicCrateQuery = ({
  crateId,
  initialPublicCrate,
}: UsePublicCrateQueryParams) => {
  const queryClient = useQueryClient();
  const isEnabled = Boolean(crateId);
  const hasInitialPayload =
    initialPublicCrate !== undefined &&
    crateId !== null &&
    initialPublicCrate.crate.id === crateId;

  const query = useQuery<CrateWithReleasesResponse>({
    queryKey: PublicCrateQueryKeys.byId(crateId),
    queryFn: async () => {
      if (!crateId) {
        throw new Error("Crate ID missing");
      }

      return api.publicCrate(crateId);
    },
    enabled: isEnabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: !hasInitialPayload,
    refetchOnReconnect: false,
    ...(hasInitialPayload
      ? {
          initialData: initialPublicCrate,
          initialDataUpdatedAt: Date.now(),
        }
      : {}),
  });

  useEffect(() => {
    if (!(hasInitialPayload && crateId)) {
      return;
    }

    const queryKey = PublicCrateQueryKeys.byId(crateId);
    let cancelled = false;

    const enrichFromApi = () => {
      void (async () => {
        try {
          const serverData = await api.publicCrate(crateId);

          if (cancelled) {
            return;
          }

          queryClient.setQueryData<CrateWithReleasesResponse>(
            queryKey,
            (current) => {
              if (!current) {
                return serverData;
              }

              if (
                current.crate.username === serverData.crate.username &&
                current.crate.name === serverData.crate.name &&
                current.pagination?.total === serverData.pagination?.total &&
                current.releases.length === serverData.releases.length
              ) {
                return current;
              }

              return serverData;
            },
          );
        } catch {}
      })();
    };

    const frame = requestAnimationFrame(() => {
      if (!cancelled) {
        enrichFromApi();
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [crateId, hasInitialPayload, queryClient]);

  return query;
};
