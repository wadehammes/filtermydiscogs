import { useQuery } from "@tanstack/react-query";
import { api } from "src/api/urls";
import type { AdminPulse } from "src/types/dashboard.types";
import { adminPulseRefetchIntervalMs } from "src/utils/adminPulsePolling";
import { AdminPulseQueryKeys } from "./querykeys.constants";

export const useAdminPulseQuery = ({
  enabled = true,
}: {
  enabled?: boolean;
} = {}) =>
  useQuery<AdminPulse>({
    queryKey: AdminPulseQueryKeys.all(),
    queryFn: api.adminPulse,
    enabled,
    staleTime: 0,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
    refetchInterval: () => adminPulseRefetchIntervalMs(enabled),
    refetchIntervalInBackground: false,
    retry: 1,
  });
