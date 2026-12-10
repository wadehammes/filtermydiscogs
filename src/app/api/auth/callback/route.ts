import type { NextRequest } from "next/server";
import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import {
  primeVerifiedIdentityCache,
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

export async function GET(request: NextRequest) {
  const rateLimitResponse = enforceAuthRouteIpRateLimit(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const searchParams = request.nextUrl.searchParams;
    const oauthToken = searchParams.get("oauth_token");
    const oauthVerifier = searchParams.get("oauth_verifier");

    if (!(oauthToken && oauthVerifier)) {
      return privateRouteRedirect(
        new URL("/?error=oauth_callback_invalid", request.url),
      );
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(oauthToken) || oauthToken.length < 20) {
      return privateRouteRedirect(
        new URL("/?error=oauth_callback_invalid", request.url),
      );
    }

    if (!/^[a-zA-Z0-9]+$/.test(oauthVerifier) || oauthVerifier.length < 10) {
      return privateRouteRedirect(
        new URL("/?error=oauth_callback_invalid", request.url),
      );
    }

    const storedOAuthToken = request.cookies.get("oauth_token")?.value;
    const storedOAuthTokenSecret =
      request.cookies.get("oauth_token_secret")?.value;

    if (!(storedOAuthToken && storedOAuthTokenSecret)) {
      return privateRouteRedirect(
        new URL("/?error=oauth_callback_invalid", request.url),
      );
    }

    if (oauthToken !== storedOAuthToken) {
      return privateRouteRedirect(
        new URL("/?error=oauth_callback_invalid", request.url),
      );
    }

    const accessTokens = await discogsOAuthService.getAccessToken(
      storedOAuthToken,
      storedOAuthTokenSecret,
      oauthVerifier,
    );

    const verifiedIdentity = await discogsOAuthService.getIdentity(
      accessTokens.oauth_token,
      accessTokens.oauth_token_secret,
    );

    primeVerifiedIdentityCache(
      accessTokens.oauth_token,
      accessTokens.oauth_token_secret,
      {
        userId: verifiedIdentity.id,
        username: verifiedIdentity.username,
      },
    );

    const loginResult = await recordDiscogsLogin({
      discogsUserId: verifiedIdentity.id,
      username: verifiedIdentity.username,
    });

    const oauthCredentials = {
      username: verifiedIdentity.username,
      accessToken: accessTokens.oauth_token,
      accessTokenSecret: accessTokens.oauth_token_secret,
    };

    await runLoginSideEffectsAfterLoginWithLoggedFailure(
      loginResult.discogsUserId,
      "/api/auth/callback",
      oauthCredentials,
      "Login side effects failed:",
    );

    const returnTo = parseOAuthReturnTo(
      request.cookies.get(OAUTH_RETURN_TO_COOKIE)?.value,
    );

    const response = privateRouteRedirect(
      new URL(buildOAuthSuccessRedirectPath(returnTo), request.url),
    );

    const secureFlag = process.env.NODE_ENV === "production";
    const cookieMaxAge = 60 * 60 * 24 * 30;

    response.cookies.set("discogs_access_token", accessTokens.oauth_token, {
      httpOnly: true,
      secure: secureFlag,
      sameSite: "lax",
      path: "/",
      maxAge: cookieMaxAge,
    });

    response.cookies.set(
      "discogs_access_token_secret",
      accessTokens.oauth_token_secret,
      {
        httpOnly: true,
        secure: secureFlag,
        sameSite: "lax",
        path: "/",
        maxAge: cookieMaxAge,
      },
    );

    syncIdentityCookies(response, {
      userId: verifiedIdentity.id,
      username: verifiedIdentity.username,
    });

    response.cookies.delete("oauth_token");
    response.cookies.delete("oauth_token_secret");
    response.cookies.delete(OAUTH_RETURN_TO_COOKIE);

    return response;
  } catch (error) {
    logSanitizedApiRouteFailure(
      "/api/auth/callback",
      error,
      "OAuth callback error:",
    );
    return privateRouteRedirect(
      new URL("/?error=oauth_callback_failed", request.url),
    );
  }
}
