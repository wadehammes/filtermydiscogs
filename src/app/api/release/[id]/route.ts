import { type NextRequest, NextResponse } from "next/server";
import { DISCOGS_THROTTLE_CALLERS } from "src/constants/discogsThrottleCaller.constants";
import { buildDiscogsProxyErrorPayload } from "src/lib/discogs-api-error";
import {
  isPublicShareDiscogsReleaseProxyRequest,
  resolveDiscogsReleaseProxyAuthFromRequest,
} from "src/lib/discogs-release-proxy-auth.server";
import {
  fetchDiscogsReleaseRecord,
  fetchDiscogsReleaseRecordForPublicShare,
} from "src/lib/fetchDiscogsReleaseRecord.server";
import {
  DISCOGS_RELEASE_PROXY_RATE_LIMIT_CONFIG,
  getIpRateLimitResponse,
} from "src/lib/ip-rate-limit";
import { rethrowNextInternalError } from "src/lib/rethrowNextInternalError";
import { definedProps } from "src/utils/definedProps";

const AUTHENTICATED_RELEASE_CACHE =
  "private, max-age=3600, stale-while-revalidate=7200";
const PUBLIC_RELEASE_CACHE =
  "public, max-age=3600, stale-while-revalidate=7200";
const FRESH_RELEASE_CACHE = "private, no-store";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const rateLimitResponse = getIpRateLimitResponse(
    request,
    DISCOGS_RELEASE_PROXY_RATE_LIMIT_CONFIG,
  );

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  let releaseId: string | undefined;
  let forcePublicShareConsumer = false;

  try {
    const { id } = await params;
    releaseId = id;

    if (!releaseId) {
      return NextResponse.json(
        { error: "Release ID is required" },
        { status: 400 },
      );
    }

    if (!/^\d+$/.test(releaseId) || releaseId.length > 10) {
      return NextResponse.json(
        { error: "Invalid release ID format" },
        { status: 400 },
      );
    }

    const fresh = request.nextUrl.searchParams.get("fresh") === "1";
    const releaseUrl = `https://api.discogs.com/releases/${releaseId}`;

    forcePublicShareConsumer = isPublicShareDiscogsReleaseProxyRequest(request);

    let usedAuthenticatedSession = false;
    let release: unknown;

    if (forcePublicShareConsumer) {
      const publicShareResult = await fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl,
        throttleCaller: DISCOGS_THROTTLE_CALLERS.apiRelease,
        resolveVerifiedOAuth: async () => {
          const resolved =
            await resolveDiscogsReleaseProxyAuthFromRequest(request);
          if (
            resolved.useAuthenticatedSession &&
            resolved.accessToken &&
            resolved.accessTokenSecret
          ) {
            return {
              accessToken: resolved.accessToken,
              accessTokenSecret: resolved.accessTokenSecret,
            };
          }

          return undefined;
        },
      });
      release = publicShareResult.release;
      usedAuthenticatedSession = publicShareResult.usedAuthenticatedSession;
    } else {
      const { useAuthenticatedSession, accessToken, accessTokenSecret } =
        await resolveDiscogsReleaseProxyAuthFromRequest(request);
      const fetchResult = await fetchDiscogsReleaseRecord({
        releaseUrl,
        useAuthenticatedSession,
        throttleCaller: DISCOGS_THROTTLE_CALLERS.apiRelease,
        ...definedProps({ accessToken, accessTokenSecret }),
      });
      release = fetchResult.release;
      usedAuthenticatedSession = fetchResult.usedAuthenticatedSession;
    }

    const hasAuthenticatedReleaseSession = usedAuthenticatedSession;
    let cacheControl = PUBLIC_RELEASE_CACHE;

    if (fresh) {
      cacheControl = FRESH_RELEASE_CACHE;
    } else if (hasAuthenticatedReleaseSession) {
      cacheControl = AUTHENTICATED_RELEASE_CACHE;
    }

    const responseHeaders: Record<string, string> = {
      "Cache-Control": cacheControl,
    };
    if (forcePublicShareConsumer && !fresh) {
      responseHeaders.Vary = "Cookie";
    }

    return NextResponse.json(release, {
      headers: responseHeaders,
    });
  } catch (error) {
    rethrowNextInternalError(error);
    const { body, status, rateLimitInit } = buildDiscogsProxyErrorPayload({
      error,
      fallbackMessage: "Failed to fetch release",
      reportReleaseProxyAuthFailure: true,
      sentryExtra: {
        releaseId,
        publicShare: forcePublicShareConsumer,
        route: "GET /api/release/[id]",
      },
    });

    return NextResponse.json(body, {
      status,
      ...(rateLimitInit ?? {}),
    });
  }
}
