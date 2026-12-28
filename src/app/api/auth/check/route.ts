import type { NextRequest } from "next/server";
import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import {
  applyInvalidDiscogsSessionCookies,
  getDisplayIdentityFromCookies,
  getStoredReconnectUsername,
  getVerifiedUserFromRequest,
  getVerifiedUserFromStoredTokens,
  hasActiveDiscogsSession,
  isDiscogsOutageAuthCheckStatus,
  isDiscogsVerificationUnavailable,
} from "src/lib/auth-request";
import { enforceAuthRouteIpRateLimit } from "src/lib/auth-route-guards";
import { privateRouteJson } from "src/lib/private-route-response";
import {
  readSupportProjectToastEligibleBestEffort,
  touchUserLastSeenBestEffort,
} from "src/lib/user.server";
import { resolveDiscogsAvatarUrlBestEffort } from "src/lib/user-profile.server";

type AuthCheckPayload = {
  isAuthenticated: boolean;
  username: string | null;
  userId: string | null;
  avatarUrl: string | null;
  rateLimited: boolean;
  discogsUnavailable: boolean;
  reconnectUsername: string | null;
  showSupportProjectToast: boolean;
};

const AUTH_CHECK_DEFAULTS = {
  username: null,
  userId: null,
  avatarUrl: null,
  rateLimited: false,
  discogsUnavailable: false,
  reconnectUsername: null,
  showSupportProjectToast: false,
} satisfies Omit<AuthCheckPayload, "isAuthenticated">;

function authCheckResponse(
  payload: Partial<AuthCheckPayload> &
    Pick<AuthCheckPayload, "isAuthenticated">,
  init?: ResponseInit,
) {
  return privateRouteJson({ ...AUTH_CHECK_DEFAULTS, ...payload }, init);
}

async function resolveReconnectUsername(
  request: NextRequest,
): Promise<string | null> {
  const reconnectUsername = getStoredReconnectUsername(request);
  if (reconnectUsername) {
    return reconnectUsername;
  }

  const stored = await getVerifiedUserFromStoredTokens(request);
  if ("error" in stored) {
    return null;
  }

  return stored.user.username;
}

export async function GET(request: NextRequest) {
  const rateLimitResponse = enforceAuthRouteIpRateLimit(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const verified = await getVerifiedUserFromRequest(request);

    if ("error" in verified) {
      if (isDiscogsVerificationUnavailable(verified.error)) {
        const displayIdentity = getDisplayIdentityFromCookies(request);
        const showSupportProjectToast = displayIdentity
          ? await readSupportProjectToastEligibleBestEffort(
              displayIdentity.userId,
            )
          : false;

        return authCheckResponse(
          {
            isAuthenticated: Boolean(displayIdentity),
            username: displayIdentity?.username ?? null,
            userId: displayIdentity ? String(displayIdentity.userId) : null,
            rateLimited: true,
            discogsUnavailable: isDiscogsOutageAuthCheckStatus(
              verified.error.status,
            ),
            showSupportProjectToast,
          },
          {
            headers: { "Retry-After": "60" },
          },
        );
      }

      const reconnectUsername = await resolveReconnectUsername(request);

      const response = authCheckResponse({
        isAuthenticated: false,
        reconnectUsername,
      });

      if (verified.error.status === 401 && hasActiveDiscogsSession(request)) {
        applyInvalidDiscogsSessionCookies(response, request);
      }

      return response;
    }

    const [showSupportProjectToast, avatarUrl] = await Promise.all([
      readSupportProjectToastEligibleBestEffort(verified.user.userId),
      resolveDiscogsAvatarUrlBestEffort(request, verified.user),
    ]);
    touchUserLastSeenBestEffort(verified.user.userId);

    return authCheckResponse({
      isAuthenticated: true,
      username: verified.user.username,
      userId: String(verified.user.userId),
      avatarUrl,
      showSupportProjectToast,
    });
  } catch (error) {
    logSanitizedApiRouteFailure("/api/auth/check", error, "Auth check error:");
    const displayIdentity = getDisplayIdentityFromCookies(request);
    if (displayIdentity) {
      return authCheckResponse({
        isAuthenticated: true,
        username: displayIdentity.username,
        userId: String(displayIdentity.userId),
      });
    }

    return authCheckResponse({ isAuthenticated: false });
  }
}
