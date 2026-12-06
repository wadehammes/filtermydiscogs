import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { NextRequest } from "next/server";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/user-profile-cache", () => ({
  getCachedUserAvatarUrl: jest.fn(() => undefined),
  getInFlightAvatarRequest: jest.fn(() => undefined),
  setCachedUserAvatarUrl: jest.fn(),
  setInFlightAvatarRequest: jest.fn(),
}));

jest.mock("src/services/discogs-oauth.service", () => ({
  discogsOAuthService: {
    getUserProfile: jest.fn(),
  },
}));

describe("resolveDiscogsAvatarUrlBestEffort", () => {
  let resolveDiscogsAvatarUrlBestEffort: typeof import("src/lib/user-profile.server")["resolveDiscogsAvatarUrlBestEffort"];
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.resetModules();
    const profileModule = await import("src/lib/user-profile.server");
    resolveDiscogsAvatarUrlBestEffort =
      profileModule.resolveDiscogsAvatarUrlBestEffort;
  });

  it("when the avatar resolver throws, returns null", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const oauth = await import("src/services/discogs-oauth.service");
    jest
      .mocked(oauth.discogsOAuthService.getUserProfile)
      .mockRejectedValue(new Error("Discogs unavailable"));
    const request = {
      cookies: {
        get: (name: string) =>
          name === "discogs_access_token" ||
          name === "discogs_access_token_secret"
            ? { value: "token" }
            : undefined,
      },
    } as unknown as NextRequest;
    const user = verifiedDiscogsUserFactory.build();

    try {
      await expect(
        resolveDiscogsAvatarUrlBestEffort(request, user),
      ).resolves.toBeNull();
      expect(consoleError).toHaveBeenCalledWith(
        "Discogs user profile fetch failed:",
        expect.any(Error),
      );
    } finally {
      consoleError.mockRestore();
    }
  });
});
