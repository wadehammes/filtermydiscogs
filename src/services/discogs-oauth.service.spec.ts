import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "@jest/globals";

jest.mock("src/lib/discogs-fetch", () => ({
  discogsFetch: jest.fn(),
}));

jest.mock("src/lib/discogs-request-throttle", () => ({
  runThrottledDiscogsRequest: <T>(work: () => Promise<T>) => work(),
}));

import { discogsFetch } from "src/lib/discogs-fetch";
import { discogsOAuthService } from "src/services/discogs-oauth.service";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import { discogsCollectionFieldsResponseFactory } from "src/tests/factories/DiscogsCollectionFieldsResponse.factory";
import { discogsIdentityFactory } from "src/tests/factories/DiscogsIdentity.factory";
import { discogsSearchResponseFactory } from "src/tests/factories/DiscogsSearchResponse.factory";

const mockDiscogsFetch = jest.mocked(discogsFetch);

const oauthTokenResponse = (
  oauthToken: string,
  oauthTokenSecret: string,
): Response =>
  new Response(
    new URLSearchParams({
      oauth_token: oauthToken,
      oauth_token_secret: oauthTokenSecret,
    }).toString(),
    {
      status: 200,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    },
  );

const jsonOk = (body: unknown, status = 200): Response =>
  new Response(body === null ? "" : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const DISCOGS_OUTAGE_HTML =
  '<!DOCTYPE html>\n<html lang="en-US"><head><title>This Page is Unavailable Right Now | Discogs</title></head><body></body></html>';

describe("discogsOAuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  it("does not use an HTML error page as the error message when Discogs is down", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response(DISCOGS_OUTAGE_HTML, {
        status: 502,
        headers: { "Content-Type": "text/html" },
      }),
    );

    await expect(
      discogsOAuthService.getIdentity("token", "secret"),
    ).rejects.toMatchObject({
      message: "Discogs API error: 502",
      status: 502,
    });
    expect(console.error).toHaveBeenCalledWith(
      "Discogs API non-OK response:",
      expect.objectContaining({
        status: 502,
        url: "https://api.discogs.com/oauth/identity",
      }),
    );
  });

  it("uses crypto.randomInt for OAuth nonces instead of Math.random", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response("{}", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const mathRandom = jest.spyOn(Math, "random");
    const randomInt = jest.spyOn(crypto, "randomInt");

    await discogsOAuthService.makeConsumerRequest(
      "https://api.discogs.com/releases/1",
      "GET",
    );

    expect(randomInt).toHaveBeenCalled();
    expect(mathRandom).not.toHaveBeenCalled();
    randomInt.mockRestore();
    mathRandom.mockRestore();
  });

  it("consumer GET signs without an access token in the Authorization header", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response("{}", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await discogsOAuthService.makeConsumerRequest(
      "https://api.discogs.com/releases/1",
      "GET",
    );

    const [, init] = mockDiscogsFetch.mock.calls[0] ?? [];
    const authorization = (init?.headers as Record<string, string>)
      ?.Authorization;

    expect(authorization).toContain("oauth_consumer_key=");
    expect(authorization).not.toMatch(/oauth_token="/);
  });

  it("authenticated GET includes oauth_token in the Authorization header", async () => {
    mockDiscogsFetch.mockResolvedValue(
      jsonOk(discogsIdentityFactory.forUser({ id: 1, username: "dj" })),
    );

    await discogsOAuthService.getIdentity("user-token", "user-secret");

    const [, init] = mockDiscogsFetch.mock.calls[0] ?? [];
    const authorization = (init?.headers as Record<string, string>)
      ?.Authorization;

    expect(authorization).toMatch(/oauth_token="user-token"/);
  });

  it("uses the Discogs JSON message when the error body is JSON", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response(JSON.stringify({ message: "You must authenticate." }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(
      discogsOAuthService.getIdentity("token", "secret"),
    ).rejects.toMatchObject({
      message: "You must authenticate.",
      status: 401,
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("does not log a Discogs 403 invalid-token response", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response(JSON.stringify({ message: "You are not allowed." }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(
      discogsOAuthService.getIdentity("token", "secret"),
    ).rejects.toMatchObject({
      message: "You are not allowed.",
      status: 403,
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("uses a short plain-text error body as the message", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response("Service Unavailable", {
        status: 503,
        headers: { "Content-Type": "text/plain" },
      }),
    );

    await expect(
      discogsOAuthService.getIdentity("token", "secret"),
    ).rejects.toMatchObject({
      message: "Service Unavailable",
      status: 503,
    });
  });

  it("returns the parsed identity on success", async () => {
    const identity = discogsIdentityFactory.forUser({
      id: 42,
      username: "crate-digger",
    });
    mockDiscogsFetch.mockResolvedValue(
      new Response(JSON.stringify(identity), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(
      discogsOAuthService.getIdentity("token", "secret"),
    ).resolves.toEqual(identity);
  });

  it("when a deduped GET fails, does not emit an unhandled rejection from in-flight cleanup", async () => {
    const releaseMessage =
      "That release does not exist or may have been deleted.";
    mockDiscogsFetch.mockResolvedValue(
      new Response(JSON.stringify({ message: releaseMessage }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const unhandledRejections: unknown[] = [];
    const onUnhandledRejection = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on("unhandledRejection", onUnhandledRejection);

    try {
      const releaseUrl = "https://api.discogs.com/releases/7564990";
      const [first, second] = await Promise.allSettled([
        discogsOAuthService.makeAuthenticatedRequest(
          releaseUrl,
          "token",
          "secret",
        ),
        discogsOAuthService.makeAuthenticatedRequest(
          releaseUrl,
          "token",
          "secret",
        ),
      ]);

      expect(first.status).toBe("rejected");
      expect(second.status).toBe("rejected");
      if (first.status === "rejected") {
        expect(first.reason).toMatchObject({
          message: releaseMessage,
          status: 404,
        });
      }

      await new Promise<void>((resolve) => {
        setImmediate(resolve);
      });

      expect(unhandledRejections).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandledRejection);
    }
  });

  it("builds the Discogs authorize URL from the request token", () => {
    expect(discogsOAuthService.getAuthorizationUrl("request-token-abc")).toBe(
      "https://www.discogs.com/oauth/authorize?oauth_token=request-token-abc",
    );
  });

  it("when getUserProfile succeeds, returns the user profile JSON", async () => {
    const profile = {
      id: 42,
      username: "crate-digger",
      avatar_url: "https://i.discogs.com/avatar.png",
    };
    mockDiscogsFetch.mockResolvedValue(
      new Response(JSON.stringify(profile), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(
      discogsOAuthService.getUserProfile(
        "crate-digger",
        "access-token",
        "access-secret",
      ),
    ).resolves.toEqual(profile);
  });

  it("when getRequestToken succeeds, parses oauth_token and oauth_token_secret", async () => {
    mockDiscogsFetch.mockResolvedValue(
      oauthTokenResponse("req-token", "req-secret"),
    );

    await expect(discogsOAuthService.getRequestToken()).resolves.toEqual({
      oauth_token: "req-token",
      oauth_token_secret: "req-secret",
    });
    expect(mockDiscogsFetch.mock.calls[0]?.[0]).toBe(
      "https://api.discogs.com/oauth/request_token",
    );
  });

  it("when getRequestToken fails, throws with the HTTP status", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response("denied", { status: 401, statusText: "Unauthorized" }),
    );

    await expect(discogsOAuthService.getRequestToken()).rejects.toThrow(
      "Failed to get request token: 401",
    );
  });

  it("when getAccessToken succeeds, parses access tokens from the form body", async () => {
    mockDiscogsFetch.mockResolvedValue(
      oauthTokenResponse("access-token", "access-secret"),
    );

    await expect(
      discogsOAuthService.getAccessToken(
        "req-token",
        "req-secret",
        "verifier-1",
      ),
    ).resolves.toEqual({
      oauth_token: "access-token",
      oauth_token_secret: "access-secret",
    });
  });

  it("when getAccessToken fails, throws with the HTTP status", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response("denied", { status: 403, statusText: "Forbidden" }),
    );

    await expect(
      discogsOAuthService.getAccessToken("req", "secret", "bad"),
    ).rejects.toThrow("Failed to get access token: 403");
  });

  it("when parallel GETs share the same URL, coalesces to one Discogs fetch", async () => {
    const body = { id: 1, title: "Test Release" };
    mockDiscogsFetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve(jsonOk(body)), 10);
        }),
    );

    const url = "https://api.discogs.com/releases/1";
    const [first, second] = await Promise.all([
      discogsOAuthService.makeAuthenticatedRequest(url, "token", "secret"),
      discogsOAuthService.makeAuthenticatedRequest(url, "token", "secret"),
    ]);

    expect(first).toEqual(body);
    expect(second).toEqual(body);
    expect(mockDiscogsFetch).toHaveBeenCalledTimes(1);
  });

  it("returns null for empty success bodies and 204 responses", async () => {
    mockDiscogsFetch.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      discogsOAuthService.makeAuthenticatedRequest(
        "https://api.discogs.com/releases/1/rating/crate-digger",
        "token",
        "secret",
        "DELETE",
        {},
        { skipThrottle: true },
      ),
    ).resolves.toBeNull();
  });

  it("returns plain-text success bodies when the response is not JSON", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response("ok", {
        status: 200,
        headers: { "Content-Type": "text/plain" },
      }),
    );

    await expect(
      discogsOAuthService.makeConsumerRequest(
        "https://api.discogs.com/releases/1",
        "GET",
      ),
    ).resolves.toBe("ok");
  });

  it("when skipThrottle is set on consumer GET, does not dedupe parallel requests", async () => {
    mockDiscogsFetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve(jsonOk({ id: 1 })), 10);
        }),
    );

    const url = "https://api.discogs.com/releases/99";
    await Promise.all([
      discogsOAuthService.makeConsumerRequest(url, "GET", {
        skipThrottle: true,
      }),
      discogsOAuthService.makeConsumerRequest(url, "GET", {
        skipThrottle: true,
      }),
    ]);

    expect(mockDiscogsFetch).toHaveBeenCalledTimes(2);
  });

  it("uses the JSON error field when message is absent", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response(JSON.stringify({ error: "Invalid consumer." }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(
      discogsOAuthService.getIdentity("token", "secret"),
    ).rejects.toMatchObject({
      message: "Invalid consumer.",
      status: 401,
    });
  });

  it("maps Retry-After to retryAfterSeconds on Discogs errors", async () => {
    mockDiscogsFetch.mockResolvedValue(
      new Response(JSON.stringify({ message: "Rate limited" }), {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": "30",
        },
      }),
    );

    await expect(
      discogsOAuthService.getIdentity("token", "secret"),
    ).rejects.toMatchObject({
      message: "Rate limited",
      status: 429,
      retryAfterSeconds: 30,
    });
  });

  it("when getCollection succeeds, returns the collection JSON", async () => {
    const collection = collectionFactory.empty({ releases: [] });
    mockDiscogsFetch.mockResolvedValue(jsonOk(collection));

    await expect(
      discogsOAuthService.getCollection(
        "crate-digger",
        "token",
        "secret",
        2,
        50,
      ),
    ).resolves.toEqual(collection);
    const requestUrl = String(mockDiscogsFetch.mock.calls[0]?.[0]);
    expect(requestUrl).toContain("page=2");
    expect(requestUrl).toContain("per_page=50");
  });

  it("when searchReleases succeeds, returns search results", async () => {
    const search = discogsSearchResponseFactory.empty();
    mockDiscogsFetch.mockResolvedValue(jsonOk(search));

    await expect(
      discogsOAuthService.searchReleases(
        "token",
        "secret",
        "motor city",
        1,
        25,
        "release",
        "Vinyl",
        "1988",
        "Electronic",
        "Detroit Techno",
      ),
    ).resolves.toEqual(search);
    const requestUrl = String(mockDiscogsFetch.mock.calls[0]?.[0]);
    expect(requestUrl).toContain("q=motor+city");
    expect(requestUrl).toContain("format=Vinyl");
    expect(requestUrl).toContain("style=Detroit+Techno");
  });

  it("when getCollectionFields succeeds, returns field metadata", async () => {
    const fields = discogsCollectionFieldsResponseFactory.forReleaseNotes();
    mockDiscogsFetch.mockResolvedValue(jsonOk(fields));

    await expect(
      discogsOAuthService.getCollectionFields(
        "crate-digger",
        "token",
        "secret",
      ),
    ).resolves.toEqual(fields);
  });

  it("when updateReleaseRating succeeds, returns the rating payload", async () => {
    const rating = { username: "crate-digger", release_id: 42, rating: 5 };
    mockDiscogsFetch.mockResolvedValue(jsonOk(rating));

    await expect(
      discogsOAuthService.updateReleaseRating({
        releaseId: 42,
        username: "crate-digger",
        rating: 5,
        oauthToken: "token",
        oauthTokenSecret: "secret",
      }),
    ).resolves.toEqual(rating);
  });

  it("when deleteReleaseRating succeeds, completes without a JSON body", async () => {
    mockDiscogsFetch.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      discogsOAuthService.deleteReleaseRating({
        releaseId: 42,
        username: "crate-digger",
        oauthToken: "token",
        oauthTokenSecret: "secret",
      }),
    ).resolves.toBeUndefined();
  });

  it("when updateCollectionInstanceField succeeds, posts the field value", async () => {
    mockDiscogsFetch.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      discogsOAuthService.updateCollectionInstanceField({
        username: "crate-digger",
        folderId: 0,
        releaseId: 100,
        instanceId: 200,
        fieldId: 1,
        value: "NM",
        oauthToken: "token",
        oauthTokenSecret: "secret",
      }),
    ).resolves.toBeUndefined();

    const init = mockDiscogsFetch.mock.calls[0]?.[1];
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ value: "NM" }));
  });

  it("when getCollectionValue succeeds, parses currency strings to numbers", async () => {
    mockDiscogsFetch.mockResolvedValue(
      jsonOk({
        minimum: "$ 10.00",
        median: "1,234.56",
        maximum: 9999,
      }),
    );

    await expect(
      discogsOAuthService.getCollectionValue("crate-digger", "token", "secret"),
    ).resolves.toEqual({
      minimum: 10,
      median: 1234.56,
      maximum: 9999,
    });
  });

  it("when getCollectionValue returns a non-object body, throws", async () => {
    mockDiscogsFetch.mockResolvedValue(jsonOk(null));

    await expect(
      discogsOAuthService.getCollectionValue("crate-digger", "token", "secret"),
    ).rejects.toThrow("Invalid response format from Discogs API");
  });
});
