import Cookies from "js-cookie";
import { api } from "src/api/urls";

export interface AuthStatus {
  isAuthenticated: boolean;
  username: string | null;
  userId: string | null;
  avatarUrl: string | null;
  reconnectUsername: string | null;
  rateLimited: boolean;
  discogsUnavailable: boolean;
  showSupportProjectToast: boolean;
}

export const normalizeAuthStatus = (data: {
  isAuthenticated: boolean;
  username: string | null;
  userId: string | null;
  avatarUrl?: string | null;
  reconnectUsername?: string | null;
  rateLimited?: boolean;
  discogsUnavailable?: boolean;
  showSupportProjectToast?: boolean;
}): AuthStatus => ({
  isAuthenticated: data.isAuthenticated,
  username: data.username || null,
  userId: data.userId || null,
  avatarUrl: data.avatarUrl || null,
  reconnectUsername: data.reconnectUsername || null,
  rateLimited: data.rateLimited === true,
  discogsUnavailable: data.discogsUnavailable === true,
  showSupportProjectToast: data.showSupportProjectToast === true,
});

export const getUsernameFromCookies = (): string | null => {
  if (typeof document === "undefined") {
    return null;
  }
  return Cookies.get("discogs_username") || null;
};

export const clearSessionAuthCookies = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  Cookies.remove("discogs_username");
  Cookies.remove("oauth_token");
  Cookies.remove("oauth_token_secret");
};

export const clearAuthCookies = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  clearSessionAuthCookies();
  Cookies.remove("discogs_reconnect_username");
};

export const clearUrlParams = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  window.history.replaceState({}, document.title, window.location.pathname);
};

export const parseAuthUrlParams = (): {
  authStatus: string | null;
  errorStatus: string | null;
} => {
  if (typeof window === "undefined") {
    return { authStatus: null, errorStatus: null };
  }

  const urlParams = new URLSearchParams(window.location.search);
  return {
    authStatus: urlParams.get("auth"),
    errorStatus: urlParams.get("error"),
  };
};

const AUTH_URL_ERROR_MESSAGES: Record<string, string> = {
  oauth_callback_failed:
    "Discogs sign-in did not complete. Try connecting again.",
  oauth_callback_invalid:
    "Discogs sign-in was interrupted or invalid. Try connecting again.",
  oauth_init_failed: "Discogs sign-in could not start. Try again in a moment.",
};

export const getAuthUrlErrorMessage = (errorStatus: string): string =>
  AUTH_URL_ERROR_MESSAGES[errorStatus] ??
  "Authentication failed. Try connecting again.";

export const hasAuthSuccessUrlParam = (): boolean =>
  parseAuthUrlParams().authStatus === "success";

const unauthenticatedAuthStatus = (): AuthStatus => ({
  isAuthenticated: false,
  username: null,
  userId: null,
  avatarUrl: null,
  reconnectUsername: null,
  rateLimited: false,
  discogsUnavailable: false,
  showSupportProjectToast: false,
});

const readAuthStatus = async (): Promise<AuthStatus> =>
  normalizeAuthStatus(await api.checkAuth());

export const checkAuthStatus = async (): Promise<AuthStatus> => {
  try {
    const status = await readAuthStatus();
    if (!status.isAuthenticated && getUsernameFromCookies()) {
      try {
        return await readAuthStatus();
      } catch (_retryError) {
        return status;
      }
    }

    return status;
  } catch (_firstError) {
    if (getUsernameFromCookies()) {
      try {
        return await readAuthStatus();
      } catch (_retryError) {
        return unauthenticatedAuthStatus();
      }
    }

    return unauthenticatedAuthStatus();
  }
};
