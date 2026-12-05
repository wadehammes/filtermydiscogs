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
import { discogsIdentityFactory } from "src/tests/factories/DiscogsIdentity.factory";

const mockDiscogsFetch = jest.mocked(discogsFetch);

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
});
