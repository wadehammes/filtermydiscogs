import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest } from "next/server";
import { discogsIdentityFactory } from "src/tests/factories/DiscogsIdentity.factory";

jest.mock("src/services/discogs-oauth.service", () => ({
  discogsOAuthService: {
    getIdentity: jest.fn(),
  },
}));

type AdminHelpersModule = typeof import("src/lib/admin-helpers");
type DiscogsOAuthModule = typeof import("src/services/discogs-oauth.service");

let verifyAdminUser: AdminHelpersModule["verifyAdminUser"];
let verifyAdminFromRequest: AdminHelpersModule["verifyAdminFromRequest"];
let verifyAdminFromCookies: AdminHelpersModule["verifyAdminFromCookies"];
let mockGetIdentity: jest.MockedFunction<
  DiscogsOAuthModule["discogsOAuthService"]["getIdentity"]
>;

const originalAdminUserId = process.env.ADMIN_USER_ID;

beforeEach(async () => {
  jest.clearAllMocks();
  process.env.ADMIN_USER_ID = "4242";
  ({ verifyAdminUser, verifyAdminFromRequest, verifyAdminFromCookies } =
    await import("src/lib/admin-helpers"));
  const discogsOAuth = await import("src/services/discogs-oauth.service");
  mockGetIdentity = jest.mocked(discogsOAuth.discogsOAuthService.getIdentity);
});

afterEach(() => {
  process.env.ADMIN_USER_ID = originalAdminUserId;
});

describe("admin-helpers", () => {
  it("when OAuth tokens are missing, verifyAdminUser returns false without calling Discogs", async () => {
    await expect(verifyAdminUser(undefined, "secret")).resolves.toBe(false);
    await expect(verifyAdminUser("token", undefined)).resolves.toBe(false);
    expect(mockGetIdentity).not.toHaveBeenCalled();
  });

  it("when Discogs identity matches ADMIN_USER_ID, verifyAdminUser returns true", async () => {
    mockGetIdentity.mockResolvedValueOnce(
      discogsIdentityFactory.forUser({ id: 4242, username: "admin-user" }),
    );

    await expect(
      verifyAdminUser("access-token", "access-secret"),
    ).resolves.toBe(true);
    expect(mockGetIdentity).toHaveBeenCalledWith(
      "access-token",
      "access-secret",
    );
  });

  it("when Discogs identity does not match ADMIN_USER_ID, verifyAdminUser returns false", async () => {
    mockGetIdentity.mockResolvedValueOnce(
      discogsIdentityFactory.forUser({ id: 99, username: "other-user" }),
    );

    await expect(
      verifyAdminUser("access-token", "access-secret"),
    ).resolves.toBe(false);
  });

  it("when getIdentity rejects, verifyAdminUser returns false", async () => {
    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockGetIdentity.mockRejectedValueOnce(new Error("discogs down"));

    await expect(
      verifyAdminUser("access-token", "access-secret"),
    ).resolves.toBe(false);
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("when ADMIN_USER_ID is unset or not numeric, verifyAdminUser never treats the user as admin", async () => {
    process.env.ADMIN_USER_ID = "";
    mockGetIdentity.mockResolvedValue(
      discogsIdentityFactory.forUser({ id: 4242, username: "admin-user" }),
    );

    await expect(
      verifyAdminUser("access-token", "access-secret"),
    ).resolves.toBe(false);

    process.env.ADMIN_USER_ID = "not-a-number";
    await expect(
      verifyAdminUser("access-token", "access-secret"),
    ).resolves.toBe(false);
  });

  it("when request cookies carry OAuth tokens, verifyAdminFromRequest delegates to verifyAdminUser", async () => {
    mockGetIdentity.mockResolvedValueOnce(
      discogsIdentityFactory.forUser({ id: 4242, username: "admin-user" }),
    );

    const request = new NextRequest("http://localhost/api/admin/stats", {
      headers: {
        cookie:
          "discogs_access_token=token-from-request; discogs_access_token_secret=secret-from-request",
      },
    });

    await expect(verifyAdminFromRequest(request)).resolves.toBe(true);
    expect(mockGetIdentity).toHaveBeenCalledWith(
      "token-from-request",
      "secret-from-request",
    );
  });

  it("when cookie store carries OAuth tokens, verifyAdminFromCookies delegates to verifyAdminUser", async () => {
    mockGetIdentity.mockResolvedValueOnce(
      discogsIdentityFactory.forUser({ id: 4242, username: "admin-user" }),
    );

    const cookies = {
      get: (name: string) => {
        if (name === "discogs_access_token") {
          return { value: "cookie-token" };
        }
        if (name === "discogs_access_token_secret") {
          return { value: "cookie-secret" };
        }
        return undefined;
      },
    };

    await expect(verifyAdminFromCookies(cookies)).resolves.toBe(true);
    expect(mockGetIdentity).toHaveBeenCalledWith(
      "cookie-token",
      "cookie-secret",
    );
  });
});
