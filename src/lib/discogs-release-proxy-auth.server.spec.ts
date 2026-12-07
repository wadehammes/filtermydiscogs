import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";

const mockGetReadOnlyVerifiedUserFromRequest =
  jest.fn<
    typeof import("src/lib/auth-request").getReadOnlyVerifiedUserFromRequest
  >();

const mockCookiesGetAll = jest.fn<() => { name: string; value: string }[]>();

jest.mock("next/headers", () => ({
  cookies: jest.fn(async () => ({
    getAll: () => mockCookiesGetAll(),
  })),
}));

jest.mock("src/lib/auth-request", () => ({
  getReadOnlyVerifiedUserFromRequest: (
    ...args: Parameters<typeof mockGetReadOnlyVerifiedUserFromRequest>
  ) => mockGetReadOnlyVerifiedUserFromRequest(...args),
}));

describe("resolveDiscogsReleaseProxyAuthFromRequest", () => {
  let resolveDiscogsReleaseProxyAuthFromRequest: typeof import("src/lib/discogs-release-proxy-auth.server").resolveDiscogsReleaseProxyAuthFromRequest;

  beforeEach(async () => {
    jest.resetModules();
    mockGetReadOnlyVerifiedUserFromRequest.mockReset();
    mockCookiesGetAll.mockReset();
    ({ resolveDiscogsReleaseProxyAuthFromRequest } = await import(
      "src/lib/discogs-release-proxy-auth.server"
    ));
  });

  it("uses consumer credentials when OAuth cookies are absent", async () => {
    const request = new NextRequest("http://localhost/api/release/1");

    const resolved = await resolveDiscogsReleaseProxyAuthFromRequest(request);

    expect(resolved).toEqual({
      useAuthenticatedSession: false,
    });
    expect(mockGetReadOnlyVerifiedUserFromRequest).not.toHaveBeenCalled();
  });

  it("uses consumer credentials when tokens exist without a verified session", async () => {
    mockGetReadOnlyVerifiedUserFromRequest.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const request = new NextRequest("http://localhost/api/release/1", {
      headers: {
        cookie:
          "discogs_access_token=token; discogs_access_token_secret=secret",
      },
    });

    const resolved = await resolveDiscogsReleaseProxyAuthFromRequest(request);

    expect(resolved).toEqual({
      useAuthenticatedSession: false,
      accessToken: "token",
      accessTokenSecret: "secret",
    });
  });

  it("uses OAuth credentials when the session is verified", async () => {
    mockGetReadOnlyVerifiedUserFromRequest.mockResolvedValue({
      user: { userId: 42, username: "crate-digger" },
    });

    const request = new NextRequest("http://localhost/api/release/1", {
      headers: {
        cookie:
          "discogs_access_token=token; discogs_access_token_secret=secret",
      },
    });

    const resolved = await resolveDiscogsReleaseProxyAuthFromRequest(request);

    expect(resolved).toEqual({
      useAuthenticatedSession: true,
      accessToken: "token",
      accessTokenSecret: "secret",
    });
  });
});

describe("resolveDiscogsReleaseProxyAuthFromCookies", () => {
  let resolveDiscogsReleaseProxyAuthFromCookies: typeof import("src/lib/discogs-release-proxy-auth.server").resolveDiscogsReleaseProxyAuthFromCookies;

  beforeEach(async () => {
    jest.resetModules();
    mockGetReadOnlyVerifiedUserFromRequest.mockReset();
    mockCookiesGetAll.mockReset();
    ({ resolveDiscogsReleaseProxyAuthFromCookies } = await import(
      "src/lib/discogs-release-proxy-auth.server"
    ));
  });

  it("uses consumer credentials when the cookie store is empty", async () => {
    mockCookiesGetAll.mockReturnValue([]);

    const resolved = await resolveDiscogsReleaseProxyAuthFromCookies();

    expect(resolved).toEqual({ useAuthenticatedSession: false });
    expect(mockGetReadOnlyVerifiedUserFromRequest).not.toHaveBeenCalled();
  });

  it("maps stored OAuth cookies through the request resolver", async () => {
    mockCookiesGetAll.mockReturnValue([
      { name: "discogs_access_token", value: "token" },
      { name: "discogs_access_token_secret", value: "secret" },
    ]);
    mockGetReadOnlyVerifiedUserFromRequest.mockResolvedValue({
      user: { userId: 7, username: "dj" },
    });

    const resolved = await resolveDiscogsReleaseProxyAuthFromCookies();

    expect(resolved).toEqual({
      useAuthenticatedSession: true,
      accessToken: "token",
      accessTokenSecret: "secret",
    });
    expect(mockGetReadOnlyVerifiedUserFromRequest).toHaveBeenCalledTimes(1);
    const requestArg =
      mockGetReadOnlyVerifiedUserFromRequest.mock.calls[0]?.[0];
    expect(requestArg?.url).toBe("https://ssr.local/discogs-release-proxy");
  });
});
