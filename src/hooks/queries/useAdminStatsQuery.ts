import { useQuery } from "@tanstack/react-query";
import { api } from "src/api/urls";
import type { AdminStats } from "src/types/dashboard.types";
import { adminStatsRefetchIntervalMs } from "src/utils/adminPulsePolling";
import { AdminStatsQueryKeys } from "./querykeys.constants";

export type { AdminStats } from "src/types/dashboard.types";

export const useAdminStatsQuery = ({
  liveRefresh = false,
}: {
  liveRefresh?: boolean;
} = {}) => {
  return useQuery<AdminStats>({
    queryKey: AdminStatsQueryKeys.all(),
    queryFn: api.adminStats,
    staleTime: liveRefresh ? 60 * 1000 : 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: liveRefresh,
    refetchOnMount: true,
    refetchOnReconnect: liveRefresh,
    refetchInterval: () => adminStatsRefetchIntervalMs(liveRefresh),
    refetchIntervalInBackground: false,
    retry: 1,
  });
};
