import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { GET } from "src/app/api/release/[id]/route";
import { DISCOGS_SESSION_COOKIE } from "src/lib/auth-request";
import { DiscogsThrottleQueueError } from "src/lib/discogsThrottleQueueError";
import {
  clearCachedIdentity,
  getIdentityCacheKey,
} from "src/lib/identity-cache";
import { discogsOAuthService } from "src/services/discogs-oauth.service";
import { discogsIdentityFactory } from "src/tests/factories/DiscogsIdentity.factory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";

const RELEASE_ID = "249504";
const accessToken = "access-token";
const accessTokenSecret = "access-secret";
const cacheKey = getIdentityCacheKey({ accessToken, accessTokenSecret });

const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
  id: Number(RELEASE_ID),
});

const createRequest = (
  releaseId: string,
  cookies: Record<string, string> = {},
) =>
  new NextRequest(`http://localhost/api/release/${releaseId}`, {
    headers: {
      cookie: Object.entries(cookies)
        .map(([key, value]) => `${key}=${value}`)
        .join("; "),
    },
  });

const authenticatedCookies = {
  [DISCOGS_SESSION_COOKIE]: "1",
  discogs_access_token: accessToken,
  discogs_access_token_secret: accessTokenSecret,
};

describe("GET /api/release/[id]", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    clearCachedIdentity(cacheKey);
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      const headers = new Headers(init?.headers);

      return {
        status: init?.status ?? 200,
        headers,
        json: async () => body,
      } as NextResponse;
    });
  });

  it("returns 400 when release ID is missing", async () => {
    const response = await GET(createRequest(""), {
      params: Promise.resolve({ id: "" }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Release ID is required",
    });
  });

  it("returns 400 for invalid release ID format", async () => {
    const response = await GET(createRequest("abc"), {
      params: Promise.resolve({ id: "abc" }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid release ID format",
    });
  });

  it("returns release detail from Discogs for signed-in users", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(
      createRequest(RELEASE_ID, authenticatedCookies),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(releaseDetail);
    expect(discogsOAuthService.makeAuthenticatedRequest).toHaveBeenCalledWith(
      `https://api.discogs.com/releases/${RELEASE_ID}`,
      accessToken,
      accessTokenSecret,
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "private, max-age=3600, stale-while-revalidate=7200",
    );
  });

  it("returns no-store cache headers when fresh=1", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(
      new NextRequest(`http://localhost/api/release/${RELEASE_ID}?fresh=1`, {
        headers: {
          cookie: Object.entries(authenticatedCookies)
            .map(([key, value]) => `${key}=${value}`)
            .join("; "),
        },
      }),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("falls back to consumer credentials when OAuth tokens exist without an active session", async () => {
    const makeAuthenticatedRequest = jest.spyOn(
      discogsOAuthService,
      "makeAuthenticatedRequest",
    );
    const makeConsumerRequest = jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(
      createRequest(RELEASE_ID, {
        discogs_access_token: accessToken,
        discogs_access_token_secret: accessTokenSecret,
      }),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(releaseDetail);
    expect(makeConsumerRequest).toHaveBeenCalledWith(
      `https://api.discogs.com/releases/${RELEASE_ID}`,
      "GET",
    );
    expect(makeAuthenticatedRequest).not.toHaveBeenCalled();
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=3600, stale-while-revalidate=7200",
    );
  });

  it("when publicShare=1 and consumer returns 404, falls back to OAuth for a verified session", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    const notFoundError = new Error(
      "That release does not exist or may have been deleted.",
    ) as Error & { status: number };
    notFoundError.status = 404;
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockRejectedValue(notFoundError);
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(
      new NextRequest(
        `http://localhost/api/release/${RELEASE_ID}?publicShare=1`,
        {
          headers: {
            cookie: Object.entries(authenticatedCookies)
              .map(([key, value]) => `${key}=${value}`)
              .join("; "),
          },
        },
      ),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(200);
    expect(discogsOAuthService.makeAuthenticatedRequest).toHaveBeenCalled();
    expect(response.headers.get("Cache-Control")).toBe(
      "private, max-age=3600, stale-while-revalidate=7200",
    );
  });

  it("when publicShare=1 and consumer returns 401 without a session, returns 401", async () => {
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockRejectedValue(unauthorizedError);
    const makeAuthenticatedRequest = jest.spyOn(
      discogsOAuthService,
      "makeAuthenticatedRequest",
    );

    const response = await GET(
      new NextRequest(
        `http://localhost/api/release/${RELEASE_ID}?publicShare=1`,
      ),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(401);
    expect(makeAuthenticatedRequest).not.toHaveBeenCalled();
  });

  it("when publicShare=1 and fresh=1, omits Vary Cookie on success", async () => {
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(
      new NextRequest(
        `http://localhost/api/release/${RELEASE_ID}?publicShare=1&fresh=1`,
      ),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Vary")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("when publicShare=1 and consumer returns 401, falls back to OAuth for a verified session", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockRejectedValue(unauthorizedError);
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(
      new NextRequest(
        `http://localhost/api/release/${RELEASE_ID}?publicShare=1`,
        {
          headers: {
            cookie: Object.entries(authenticatedCookies)
              .map(([key, value]) => `${key}=${value}`)
              .join("; "),
          },
        },
      ),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(200);
    expect(discogsOAuthService.makeAuthenticatedRequest).toHaveBeenCalled();
    expect(response.headers.get("Cache-Control")).toBe(
      "private, max-age=3600, stale-while-revalidate=7200",
    );
    expect(response.headers.get("Vary")).toBe("Cookie");
  });

  it("uses consumer credentials when publicShare=1 even with a verified session", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    const makeAuthenticatedRequest = jest.spyOn(
      discogsOAuthService,
      "makeAuthenticatedRequest",
    );
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(
      new NextRequest(
        `http://localhost/api/release/${RELEASE_ID}?publicShare=1`,
        {
          headers: {
            cookie: Object.entries(authenticatedCookies)
              .map(([key, value]) => `${key}=${value}`)
              .join("; "),
          },
        },
      ),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(200);
    expect(makeAuthenticatedRequest).not.toHaveBeenCalled();
    expect(discogsOAuthService.makeConsumerRequest).toHaveBeenCalledWith(
      `https://api.discogs.com/releases/${RELEASE_ID}`,
      "GET",
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=3600, stale-while-revalidate=7200",
    );
    expect(response.headers.get("Vary")).toBe("Cookie");
  });

  it("returns release detail from Discogs for visitors without OAuth cookies", async () => {
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(createRequest(RELEASE_ID), {
      params: Promise.resolve({ id: RELEASE_ID }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(releaseDetail);
    expect(discogsOAuthService.makeConsumerRequest).toHaveBeenCalledWith(
      `https://api.discogs.com/releases/${RELEASE_ID}`,
      "GET",
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=3600, stale-while-revalidate=7200",
    );
  });

  it("returns 503 with Retry-After when the Discogs throttle queue times out", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockRejectedValue(new DiscogsThrottleQueueError());

    const response = await GET(
      createRequest(RELEASE_ID, authenticatedCookies),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("Retry-After")).toBe("5");
    await expect(response.json()).resolves.toEqual({
      error: "Discogs request queue is busy; retry shortly",
    });
  });

  it("when OAuth returns 401 but consumer credentials resolve the release, returns 200", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockRejectedValue(unauthorizedError);
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(createRequest("7564990", authenticatedCookies), {
      params: Promise.resolve({ id: "7564990" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(releaseDetail);
    expect(discogsOAuthService.makeConsumerRequest).toHaveBeenCalledWith(
      "https://api.discogs.com/releases/7564990",
      "GET",
    );
  });

  it("when OAuth returns 404 but consumer credentials resolve the release, returns 200", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    const notFoundError = new Error(
      "That release does not exist or may have been deleted.",
    ) as Error & { status: number };
    notFoundError.status = 404;
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockRejectedValue(notFoundError);
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockResolvedValue(releaseDetail);

    const response = await GET(createRequest("7564990", authenticatedCookies), {
      params: Promise.resolve({ id: "7564990" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(releaseDetail);
    expect(discogsOAuthService.makeConsumerRequest).toHaveBeenCalledWith(
      "https://api.discogs.com/releases/7564990",
      "GET",
    );
  });

  it("returns 404 when Discogs reports the release is missing for OAuth and consumer", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    const notFoundError = new Error(
      "That release does not exist or may have been deleted.",
    ) as Error & { status: number };
    notFoundError.status = 404;
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockRejectedValue(notFoundError);
    jest
      .spyOn(discogsOAuthService, "makeConsumerRequest")
      .mockRejectedValue(notFoundError);

    const response = await GET(createRequest("7564990", authenticatedCookies), {
      params: Promise.resolve({ id: "7564990" }),
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Failed to fetch release",
    });
  });

  it("returns 502 when Discogs returns an upstream 5xx", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    const upstreamError = new Error("Internal Server Error") as Error & {
      status: number;
    };
    upstreamError.status = 500;
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockRejectedValue(upstreamError);

    const response = await GET(
      createRequest(RELEASE_ID, authenticatedCookies),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error:
        "Discogs returned an error (their servers may be overloaded or temporarily down). Try again in a few minutes.",
    });
  });

  it("returns 500 when Discogs request fails without an upstream status", async () => {
    jest
      .spyOn(discogsOAuthService, "getIdentity")
      .mockResolvedValue(
        discogsIdentityFactory.forUser({ id: 42, username: "crate-digger" }),
      );
    jest
      .spyOn(discogsOAuthService, "makeAuthenticatedRequest")
      .mockRejectedValue(new Error("Discogs unavailable"));

    const response = await GET(
      createRequest(RELEASE_ID, authenticatedCookies),
      {
        params: Promise.resolve({ id: RELEASE_ID }),
      },
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "Failed to fetch release",
    });
  });
});
