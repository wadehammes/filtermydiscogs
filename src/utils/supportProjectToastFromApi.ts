import type { QueryClient } from "@tanstack/react-query";
import type { SupportProjectToastContext } from "src/constants/supportProjectToast.constants";
import { SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY } from "src/constants/supportProjectToast.constants";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import type { AuthStatus } from "src/services/auth.service";

const SUPPORT_PROJECT_TOAST_CONTEXTS = [
  "collectionAsk",
  "firstPlaylist",
  "firstSavedView",
  "firstPublicShare",
] as const;

const isSupportProjectToastContext = (
  value: unknown,
): value is Exclude<SupportProjectToastContext, "default"> =>
  SUPPORT_PROJECT_TOAST_CONTEXTS.includes(
    value as (typeof SUPPORT_PROJECT_TOAST_CONTEXTS)[number],
  );

export const storeSupportProjectToastContext = (
  context: SupportProjectToastContext | undefined,
): void => {
  if (typeof sessionStorage === "undefined") {
    return;
  }

  if (context == null || context === "default") {
    sessionStorage.removeItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY);
    return;
  }

  sessionStorage.setItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY, context);
};

export const readSupportProjectToastContext =
  (): SupportProjectToastContext => {
    if (typeof sessionStorage === "undefined") {
      return "default";
    }

    const stored = sessionStorage.getItem(
      SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY,
    );

    return isSupportProjectToastContext(stored) ? stored : "default";
  };

export const clearSupportProjectToastContext = (): void => {
  storeSupportProjectToastContext(undefined);
};

export const applySupportProjectToastFromApi = (
  queryClient: QueryClient,
  {
    showSupportProjectToast,
    supportProjectToastContext,
  }: {
    showSupportProjectToast?: boolean;
    supportProjectToastContext?: SupportProjectToastContext;
  },
): void => {
  if (showSupportProjectToast !== true) {
    return;
  }

  if (supportProjectToastContext != null) {
    storeSupportProjectToastContext(supportProjectToastContext);
  }

  queryClient.setQueryData<AuthStatus | undefined>(
    AuthQueryKeys.all(),
    (current) =>
      current == null ? current : { ...current, showSupportProjectToast: true },
  );
};
