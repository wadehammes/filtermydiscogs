import {
  hasWhatsNewOpenAfterReloadIntent,
  markWhatsNewOpenAfterReload,
} from "src/utils/whatsNewDeployIntent";
import {
  reloadWindowLocation,
  replaceWindowLocation,
} from "src/utils/windowLocationNavigation";

export const DEPLOY_REFRESH_RECOVERY_SESSION_KEY =
  "fmd:deploy-refresh-recovery";

export const DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM = "fmd_dr";

export const CHUNK_LOAD_RELOAD_ONCE_SESSION_KEY = "fmd:chunk-reload-once";

const DEPLOY_REFRESH_VIEW_TRANSITION_GRACE_MS = 300;

type DocumentWithActiveViewTransition = Document & {
  activeViewTransition?: ViewTransition;
};

let skipDomViewTransitionForDeployRecovery = false;

export const skipActiveDocumentViewTransition = (): void => {
  const doc = document as DocumentWithActiveViewTransition;

  doc.activeViewTransition?.skipTransition();
};

export const armDeployRefreshRecoverySession = (): void => {
  try {
    sessionStorage.setItem(DEPLOY_REFRESH_RECOVERY_SESSION_KEY, "1");
  } catch {}
};

const consumeDeployRefreshRecoverySession = (): boolean => {
  try {
    if (sessionStorage.getItem(DEPLOY_REFRESH_RECOVERY_SESSION_KEY) !== "1") {
      return false;
    }

    sessionStorage.removeItem(DEPLOY_REFRESH_RECOVERY_SESSION_KEY);

    return true;
  } catch {
    return false;
  }
};

export const shouldSkipDomViewTransitionForDeployRecovery = (): boolean =>
  skipDomViewTransitionForDeployRecovery;

export const acknowledgeDeployRefreshViewTransitionRecovery = (): void => {
  skipDomViewTransitionForDeployRecovery = false;
};

export const stripDeployRefreshCacheBustQueryParam = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  const params = new URLSearchParams(window.location.search);

  if (!params.has(DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM)) {
    return;
  }

  params.delete(DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM);
  const query = params.toString();

  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
};

export const recoverDocumentPaintAfterDeployRefresh = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  skipActiveDocumentViewTransition();
  document.documentElement.classList.remove("theme-transitioning");
};

const clearChunkLoadReloadOnce = (): void => {
  try {
    sessionStorage.removeItem(CHUNK_LOAD_RELOAD_ONCE_SESSION_KEY);
  } catch {}
};

const shouldRunDeployRefreshRecovery = (): boolean =>
  consumeDeployRefreshRecoverySession() ||
  hasWhatsNewOpenAfterReloadIntent() ||
  new URLSearchParams(window.location.search).has(
    DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM,
  );

export const runClientBootstrapAfterDeployNavigation = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  if (shouldRunDeployRefreshRecovery()) {
    skipDomViewTransitionForDeployRecovery = true;
    recoverDocumentPaintAfterDeployRefresh();
    stripDeployRefreshCacheBustQueryParam();
  }

  clearChunkLoadReloadOnce();
};

const isChunkLoadErrorMessage = (message: string): boolean =>
  /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module/i.test(
    message,
  );

export const installChunkLoadRecoveryReload = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  window.addEventListener("error", (event) => {
    const message = event.message ?? "";

    if (!isChunkLoadErrorMessage(message)) {
      return;
    }

    try {
      if (sessionStorage.getItem(CHUNK_LOAD_RELOAD_ONCE_SESSION_KEY) === "1") {
        return;
      }

      sessionStorage.setItem(CHUNK_LOAD_RELOAD_ONCE_SESSION_KEY, "1");
      reloadWindowLocation();
    } catch {}
  });
};

export const navigateForDeploymentUpdate = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  skipActiveDocumentViewTransition();
  markWhatsNewOpenAfterReload();
  armDeployRefreshRecoverySession();

  const url = new URL(window.location.href);
  url.searchParams.delete(DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM);
  url.searchParams.set(
    DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM,
    String(Date.now()),
  );

  const go = () => {
    replaceWindowLocation(url.toString());
  };

  const doc = document as DocumentWithActiveViewTransition;
  const active = doc.activeViewTransition;

  if (!active) {
    go();
    return;
  }

  active.skipTransition();
  void Promise.race([
    active.finished,
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, DEPLOY_REFRESH_VIEW_TRANSITION_GRACE_MS);
    }),
  ]).then(go);
};
