import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";

const mockGetReadOnlyVerifiedUserFromRequest =
  jest.fn<
    typeof import("src/lib/auth-request").getReadOnlyVerifiedUserFromRequest
  >();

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
