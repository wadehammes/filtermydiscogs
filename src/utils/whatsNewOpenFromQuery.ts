import {
  WHATS_NEW_OPEN_QUERY_PARAM,
  WHATS_NEW_OPEN_QUERY_VALUE,
} from "src/constants/whatsNew.constants";
import { navigateForDeploymentUpdate } from "src/utils/deployRefreshRecovery";
import { replacePathHash } from "src/utils/hashNavigation";
import {
  clearWhatsNewOpenAfterReloadIntent,
  hasWhatsNewOpenAfterReloadIntent,
} from "src/utils/whatsNewDeployIntent";

export { markWhatsNewOpenAfterReload } from "src/utils/whatsNewDeployIntent";

export const buildUrlWithWhatsNewOpenQuery = (href: string): string => {
  const url = new URL(href);

  url.searchParams.set(WHATS_NEW_OPEN_QUERY_PARAM, WHATS_NEW_OPEN_QUERY_VALUE);

  return url.toString();
};

export const navigateToSamePageWithWhatsNewQuery = (): void => {
  navigateForDeploymentUpdate();
};

const stripWhatsNewOpenQueryParam = (): void => {
  const params = new URLSearchParams(window.location.search);

  if (params.get(WHATS_NEW_OPEN_QUERY_PARAM) !== WHATS_NEW_OPEN_QUERY_VALUE) {
    return;
  }

  params.delete(WHATS_NEW_OPEN_QUERY_PARAM);
  const query = params.toString();

  replacePathHash({
    pathname: window.location.pathname,
    hash: window.location.hash,
    search: query ? `?${query}` : "",
  });
};

const resolveWhatsNewOpenIntent = (): "query" | "reload" | null => {
  const params = new URLSearchParams(window.location.search);

  if (params.get(WHATS_NEW_OPEN_QUERY_PARAM) === WHATS_NEW_OPEN_QUERY_VALUE) {
    return "query";
  }

  if (hasWhatsNewOpenAfterReloadIntent()) {
    return "reload";
  }

  return null;
};

const clearWhatsNewOpenIntent = (intent: "query" | "reload"): void => {
  if (intent === "query") {
    stripWhatsNewOpenQueryParam();
    return;
  }

  clearWhatsNewOpenAfterReloadIntent();
};

export const handleWhatsNewOpenFromQuery = (
  handledRef: { current: boolean },
  {
    userId,
    authResolved,
    isAuthenticated,
    hasUnseenWhatsNew,
    onOpen,
  }: {
    userId: string | null;
    authResolved: boolean;
    isAuthenticated: boolean;
    hasUnseenWhatsNew: boolean;
    onOpen: () => void;
  },
): void => {
  if (handledRef.current) {
    return;
  }

  const intent = resolveWhatsNewOpenIntent();

  if (intent === null) {
    return;
  }

  if (!authResolved) {
    return;
  }

  if (isAuthenticated && !userId) {
    return;
  }

  handledRef.current = true;
  clearWhatsNewOpenIntent(intent);

  if (!(isAuthenticated && userId && hasUnseenWhatsNew)) {
    return;
  }

  onOpen();
};
