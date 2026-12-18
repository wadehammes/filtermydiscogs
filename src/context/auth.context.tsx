"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  trackLoginCompleted,
  trackLoginStarted,
} from "src/analytics/productAnalyticsEvents";
import { useLogoutMutation } from "src/hooks/mutations/useAuthMutations";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import { useAuthQuery } from "src/hooks/queries/useAuthQuery";
import { clearUserScopedQueries } from "src/lib/user-scoped-queries";
import {
  type AuthStatus,
  clearSessionAuthCookies,
  clearUrlParams,
  getAuthUrlErrorMessage,
  getUsernameFromCookies,
  hasAuthSuccessUrlParam,
  parseAuthUrlParams,
} from "src/services/auth.service";
import { buildDiscogsOAuthStartUrl } from "src/utils/buildDiscogsOAuthStartUrl";
import { clearPersistedReleasePlayback } from "src/utils/releasePlaybackStorage";
import { clearThemePreferenceCookie } from "src/utils/themePreferenceCookie";
import { toast } from "src/utils/toast";

export type LoginOptions = {
  force?: boolean;
  returnTo?: string;
};

export type LogoutOptions = {
  preserveTokens?: boolean;
};

export interface AuthState {
  isAuthenticated: boolean;
  username: string | null;
  userId: string | null;
  avatarUrl: string | null;
  reconnectUsername: string | null;
  isCheckingAuth: boolean;
  isLoading: boolean;
  isLoggingOut: boolean;
  rateLimited: boolean;
  discogsUnavailable: boolean;
  error: string | null;
}

interface AuthUiState {
  isLoading: boolean;
  isLoggingOut: boolean;
  error: string | null;
}

export enum AuthActionTypes {
  SetLoading = "SetLoading",
  SetLoggingOut = "SetLoggingOut",
  SetError = "SetError",
  Logout = "Logout",
}

export type AuthActions =
  | { type: AuthActionTypes.SetLoading; payload: boolean }
  | { type: AuthActionTypes.SetLoggingOut; payload: boolean }
  | { type: AuthActionTypes.SetError; payload: string | null }
  | { type: AuthActionTypes.Logout; payload: undefined };

const authUiReducer = (
  state: AuthUiState,
  action: AuthActions,
): AuthUiState => {
  switch (action.type) {
    case AuthActionTypes.SetLoading:
      return {
        ...state,
        isLoading: action.payload,
      };
    case AuthActionTypes.SetLoggingOut:
      return {
        ...state,
        isLoggingOut: action.payload,
      };
    case AuthActionTypes.SetError:
      return {
        ...state,
        error: action.payload,
      };
    case AuthActionTypes.Logout:
      return {
        isLoading: false,
        isLoggingOut: false,
        error: null,
      };
    default:
      return state;
  }
};

const initialUiState: AuthUiState = {
  isLoading: false,
  isLoggingOut: false,
  error: null,
};

const unauthenticatedSession: Pick<
  AuthState,
  | "isAuthenticated"
  | "username"
  | "userId"
  | "avatarUrl"
  | "reconnectUsername"
  | "rateLimited"
  | "discogsUnavailable"
  | "isCheckingAuth"
> = {
  isAuthenticated: false,
  username: null,
  userId: null,
  avatarUrl: null,
  reconnectUsername: null,
  rateLimited: false,
  discogsUnavailable: false,
  isCheckingAuth: false,
};

const AuthContext = createContext<{
  state: AuthState;
  dispatch: React.Dispatch<AuthActions>;
  login: (options?: LoginOptions) => void;
  logout: (options?: LogoutOptions) => Promise<void>;
} | null>(null);

interface AuthProviderProps extends PropsWithChildren {
  initialState?: AuthState;
  skipInitialAuthCheck?: boolean;
}

export const AuthProvider = ({
  children,
  initialState: initialStateOverride,
  skipInitialAuthCheck = false,
}: AuthProviderProps) => {
  const [uiState, dispatch] = useReducer(
    authUiReducer,
    initialStateOverride,
    (override) => ({
      ...initialUiState,
      ...(override?.error != null ? { error: override.error } : {}),
      ...(override?.isLoading ? { isLoading: override.isLoading } : {}),
    }),
  );
  const queryClient = useQueryClient();
  const router = useRouter();
  const prevRateLimitedRef = useRef(false);
  const hasHandledAuthUrlRef = useRef(false);
  const [isCompletingOAuth, setIsCompletingOAuth] = useState(
    hasAuthSuccessUrlParam,
  );
  const [hasCompletedAuthCheck, setHasCompletedAuthCheck] =
    useState(skipInitialAuthCheck);
  const [hasUsernameDisplayCookie, setHasUsernameDisplayCookie] =
    useState(false);

  const {
    data: authData,
    isPending,
    isFetching,
    refetch,
  } = useAuthQuery({
    enabled: !skipInitialAuthCheck,
  });

  useEffect(() => {
    if (skipInitialAuthCheck || !isFetching) {
      return;
    }

    setHasUsernameDisplayCookie(Boolean(getUsernameFromCookies()));
  }, [isFetching, skipInitialAuthCheck]);
  const logoutMutation = useLogoutMutation();

  useEffect(() => {
    if (skipInitialAuthCheck || isPending) {
      return;
    }

    setHasCompletedAuthCheck(true);
  }, [isPending, skipInitialAuthCheck]);

  const sessionState = useMemo(() => {
    if (skipInitialAuthCheck && initialStateOverride) {
      return {
        isAuthenticated: initialStateOverride.isAuthenticated,
        username: initialStateOverride.username,
        userId: initialStateOverride.userId,
        avatarUrl: initialStateOverride.avatarUrl,
        reconnectUsername: initialStateOverride.reconnectUsername,
        rateLimited: initialStateOverride.rateLimited,
        discogsUnavailable: initialStateOverride.discogsUnavailable,
        isCheckingAuth: initialStateOverride.isCheckingAuth,
      };
    }

    if (skipInitialAuthCheck) {
      return unauthenticatedSession;
    }

    return {
      isAuthenticated: Boolean(authData?.isAuthenticated && authData.username),
      username: authData?.username ?? null,
      userId: authData?.userId ?? null,
      avatarUrl: authData?.avatarUrl ?? null,
      reconnectUsername: authData?.isAuthenticated
        ? null
        : (authData?.reconnectUsername ?? null),
      rateLimited: authData?.rateLimited ?? false,
      discogsUnavailable: authData?.discogsUnavailable ?? false,
      isCheckingAuth:
        isCompletingOAuth ||
        !hasCompletedAuthCheck ||
        (isPending && !authData) ||
        (isFetching && hasUsernameDisplayCookie && !authData?.isAuthenticated),
    };
  }, [
    authData,
    hasCompletedAuthCheck,
    hasUsernameDisplayCookie,
    initialStateOverride,
    isCompletingOAuth,
    isFetching,
    isPending,
    skipInitialAuthCheck,
  ]);

  const state: AuthState = useMemo(
    () => ({
      ...sessionState,
      isLoading: uiState.isLoading,
      isLoggingOut: uiState.isLoggingOut,
      error: uiState.error,
    }),
    [sessionState, uiState],
  );

  useEffect(() => {
    if (skipInitialAuthCheck || isPending) {
      return;
    }

    if (!sessionState.isAuthenticated) {
      clearUserScopedQueries(queryClient);
    }
  }, [
    isPending,
    queryClient,
    sessionState.isAuthenticated,
    skipInitialAuthCheck,
  ]);

  useEffect(() => {
    if (skipInitialAuthCheck || hasHandledAuthUrlRef.current) {
      return;
    }

    const { authStatus, errorStatus } = parseAuthUrlParams();
    hasHandledAuthUrlRef.current = true;

    if (authStatus === "success") {
      setIsCompletingOAuth(true);
      const previousAuth = queryClient.getQueryData<AuthStatus>(
        AuthQueryKeys.all(),
      );
      void refetch()
        .then((result) => {
          const data = result.data;
          if (data?.isAuthenticated && data.username) {
            if (data.userId) {
              trackLoginCompleted(data.userId);
            }
            const previousUserId = previousAuth?.isAuthenticated
              ? (previousAuth.userId ?? null)
              : null;
            const nextUserId = data.userId ?? null;
            if (
              previousUserId != null &&
              nextUserId != null &&
              previousUserId !== nextUserId
            ) {
              clearUserScopedQueries(queryClient);
            }
          }
          clearUrlParams();
        })
        .finally(() => {
          setIsCompletingOAuth(false);
        });
      return;
    }

    if (errorStatus) {
      dispatch({
        type: AuthActionTypes.SetError,
        payload: getAuthUrlErrorMessage(errorStatus),
      });
      clearUrlParams();
    }
  }, [queryClient, refetch, skipInitialAuthCheck]);

  useEffect(() => {
    if (skipInitialAuthCheck) {
      return;
    }

    const wasRateLimited = prevRateLimitedRef.current;
    const isRateLimited = sessionState.rateLimited;

    if (wasRateLimited && !isRateLimited && sessionState.isAuthenticated) {
      clearUserScopedQueries(queryClient);
    }

    prevRateLimitedRef.current = isRateLimited;
  }, [
    queryClient,
    sessionState.isAuthenticated,
    sessionState.rateLimited,
    skipInitialAuthCheck,
  ]);

  const login = (options?: LoginOptions) => {
    dispatch({ type: AuthActionTypes.SetLoading, payload: true });
    dispatch({ type: AuthActionTypes.SetError, payload: null });
    trackLoginStarted();
    window.location.href = buildDiscogsOAuthStartUrl(options);
  };

  const logout = async (options?: LogoutOptions) => {
    const preserveTokens = options?.preserveTokens ?? true;
    const reconnectUsername = preserveTokens ? sessionState.username : null;

    try {
      dispatch({ type: AuthActionTypes.SetLoggingOut, payload: true });
      toast.dismiss();

      await logoutMutation.mutateAsync({
        preserveTokens,
      });
      clearSessionAuthCookies();
      clearThemePreferenceCookie();
      clearPersistedReleasePlayback();
      dispatch({ type: AuthActionTypes.Logout, payload: undefined });
      queryClient.setQueryData(AuthQueryKeys.all(), {
        isAuthenticated: false,
        username: null,
        userId: null,
        avatarUrl: null,
        rateLimited: false,
        discogsUnavailable: false,
        reconnectUsername,
        showSupportProjectToast: false,
      });
      void refetch();
      router.replace("/");
      clearUserScopedQueries(queryClient);
    } catch (_error) {
      dispatch({ type: AuthActionTypes.SetError, payload: "Logout failed" });
      dispatch({ type: AuthActionTypes.SetLoggingOut, payload: false });
    }
  };

  return (
    <AuthContext.Provider value={{ state, dispatch, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
