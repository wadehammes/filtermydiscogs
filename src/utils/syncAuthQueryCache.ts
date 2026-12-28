import type { QueryClient } from "@tanstack/react-query";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import { type AuthStatus, checkAuthStatus } from "src/services/auth.service";

export const syncAuthQueryCache = async (
  queryClient: QueryClient,
): Promise<AuthStatus> => {
  const authStatus = await checkAuthStatus();
  queryClient.setQueryData(AuthQueryKeys.all(), authStatus);
  return authStatus;
};

export const isUnauthorizedClientError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message === "unauthorized" ||
    message.startsWith("unauthorized:") ||
    message === "not authenticated"
  );
};

export const syncAuthQueryCacheOnUnauthorized = async (
  queryClient: QueryClient,
  error: unknown,
): Promise<void> => {
  if (!isUnauthorizedClientError(error)) {
    return;
  }

  await syncAuthQueryCache(queryClient);
};
