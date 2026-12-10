import type { NextRequest, NextResponse } from "next/server";
import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import {
  clearDiscogsSessionCookie,
  clearReconnectUsernameCookie,
  getVerifiedUserFromStoredTokens,
  isDiscogsVerificationUnavailable,
  syncIdentityCookies,
} from "src/lib/auth-request";
import { enforceAuthRouteIpRateLimit } from "src/lib/auth-route-guards";
import {
  buildOAuthSuccessRedirectPath,
  OAUTH_RETURN_TO_COOKIE,
  parseOAuthReturnTo,
} from "src/lib/oauthReturnTo.server";
import { privateRouteRedirect } from "src/lib/private-route-response";
import { runLoginSideEffectsAfterLoginWithLoggedFailure } from "src/lib/runLoginSideEffectsAfterLogin.server";
import { recordDiscogsLogin } from "src/lib/user.server";
import { discogsOAuthService } from "src/services/discogs-oauth.service";

function clearSessionCookies(response: NextResponse): void {
  const secureFlag = process.env.NODE_ENV === "production";

  const clearCookieOptions = {
    httpOnly: true,
    secure: secureFlag,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };

  const clearDisplayCookieOptions = {
    httpOnly: false,
    secure: secureFlag,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };

  response.cookies.set("discogs_username", "", clearDisplayCookieOptions);
  response.cookies.set("discogs_user_id", "", clearCookieOptions);
  response.cookies.set("discogs_access_token", "", clearCookieOptions);
  response.cookies.set("discogs_access_token_secret", "", clearCookieOptions);
  response.cookies.set("oauth_token", "", clearCookieOptions);
  response.cookies.set("oauth_token_secret", "", clearCookieOptions);

  clearDiscogsSessionCookie(response);
  clearReconnectUsernameCookie(response);
}

export async function GET(request: NextRequest) {
  const rateLimitResponse = enforceAuthRouteIpRateLimit(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const forceReauth = request.nextUrl.searchParams.get("force") === "1";
    const returnTo = parseOAuthReturnTo(
      request.nextUrl.searchParams.get("returnTo"),
    );

    const accessToken = request.cookies.get("discogs_access_token")?.value;
    const accessTokenSecret = request.cookies.get(
      "discogs_access_token_secret",
    )?.value;

    if (!forceReauth && accessToken && accessTokenSecret) {
      const verified = await getVerifiedUserFromStoredTokens(request);

      if (!("error" in verified)) {
        const identity = verified.user;

        try {
          const loginResult = await recordDiscogsLogin({
            discogsUserId: identity.userId,
            username: identity.username,
          });

          await runLoginSideEffectsAfterLoginWithLoggedFailure(
            loginResult.discogsUserId,
            "/api/auth/discogs",
            {
              username: identity.username,
              accessToken,
              accessTokenSecret,
            },
            "Login side effects failed:",
          );
        } catch (error) {
          logSanitizedApiRouteFailure(
            "/api/auth/discogs",
            error,
            "Failed to upsert user on token reuse:",
          );
        }

        const response = privateRouteRedirect(
          new URL(buildOAuthSuccessRedirectPath(returnTo), request.url),
        );

        syncIdentityCookies(response, identity);

        return response;
      }

      if (isDiscogsVerificationUnavailable(verified.error)) {
        return privateRouteRedirect(new URL("/collection", request.url));
      }
    }

    const callbackUrl = new URL("/api/auth/callback", request.url).toString();

    const requestTokens =
      await discogsOAuthService.getRequestToken(callbackUrl);

    const response = privateRouteRedirect(
      discogsOAuthService.getAuthorizationUrl(requestTokens.oauth_token),
    );

    clearSessionCookies(response);

    const secureFlag = process.env.NODE_ENV === "production";

    response.cookies.set("oauth_token", requestTokens.oauth_token, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 10,
    });

    response.cookies.set(
      "oauth_token_secret",
      requestTokens.oauth_token_secret,
      {
        httpOnly: true,
        secure: secureFlag,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 10,
      },
    );

    response.cookies.set(OAUTH_RETURN_TO_COOKIE, returnTo, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 10,
    });

    return response;
  } catch (error) {
    logSanitizedApiRouteFailure(
      "/api/auth/discogs",
      error,
      "OAuth initiation error:",
    );
    return privateRouteRedirect(
      new URL("/?error=oauth_init_failed", request.url),
    );
  }
}
