import {
  WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY,
  WHATS_NEW_OPEN_QUERY_PARAM,
  WHATS_NEW_OPEN_QUERY_VALUE,
} from "src/constants/whatsNew.constants";
import { replacePathHash } from "src/utils/hashNavigation";

export const buildUrlWithWhatsNewOpenQuery = (href: string): string => {
  const url = new URL(href);

  url.searchParams.set(WHATS_NEW_OPEN_QUERY_PARAM, WHATS_NEW_OPEN_QUERY_VALUE);

  return url.toString();
};

type DocumentWithActiveViewTransition = Document & {
  activeViewTransition?: Pick<ViewTransition, "skipTransition">;
};

export const skipActiveDocumentViewTransition = (): void => {
  const doc = document as DocumentWithActiveViewTransition;

  doc.activeViewTransition?.skipTransition();
};

export const markWhatsNewOpenAfterReload = (): void => {
  try {
    sessionStorage.setItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY, "1");
  } catch {}
};

export const hasWhatsNewOpenAfterReloadIntent = (): boolean => {
  try {
    return (
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY) === "1"
    );
  } catch {
    return false;
  }
};

export const clearWhatsNewOpenAfterReloadIntent = (): void => {
  try {
    sessionStorage.removeItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY);
  } catch {}
};

export const reloadPageForDeploymentUpdate = (): void => {
  skipActiveDocumentViewTransition();
  markWhatsNewOpenAfterReload();
  window.location.reload();
};

export const navigateToSamePageWithWhatsNewQuery = (): void => {
  reloadPageForDeploymentUpdate();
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
