import "server-only";

import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { getReadOnlyVerifiedUserFromRequest } from "src/lib/auth-request";
import { definedProps } from "src/utils/definedProps";

export type DiscogsReleaseProxyAuth = {
  useAuthenticatedSession: boolean;
  accessToken?: string;
  accessTokenSecret?: string;
};

export const isPublicShareDiscogsReleaseProxyRequest = (
  request: NextRequest,
): boolean => request.nextUrl.searchParams.get("publicShare") === "1";

export const resolveDiscogsReleaseProxyAuthFromRequest = async (
  request: NextRequest,
): Promise<DiscogsReleaseProxyAuth> => {
  const accessToken = request.cookies.get("discogs_access_token")?.value;
  const accessTokenSecret = request.cookies.get(
    "discogs_access_token_secret",
  )?.value;

  let useAuthenticatedSession = false;

  if (accessToken && accessTokenSecret) {
    const verified = await getReadOnlyVerifiedUserFromRequest(request);
    useAuthenticatedSession = !("error" in verified);
  }

  return {
    useAuthenticatedSession,
    ...definedProps({ accessToken, accessTokenSecret }),
  };
};

const buildNextRequestFromCookieHeader = (
  cookieHeader: string | undefined,
): NextRequest =>
  new NextRequest("https://ssr.local/discogs-release-proxy", {
    headers: cookieHeader ? { cookie: cookieHeader } : {},
  });

export const resolveDiscogsReleaseProxyAuthFromCookies =
  async (): Promise<DiscogsReleaseProxyAuth> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map(({ name, value }) => `${name}=${value}`)
      .join("; ");

    return resolveDiscogsReleaseProxyAuthFromRequest(
      buildNextRequestFromCookieHeader(
        cookieHeader.length > 0 ? cookieHeader : undefined,
      ),
    );
  };
