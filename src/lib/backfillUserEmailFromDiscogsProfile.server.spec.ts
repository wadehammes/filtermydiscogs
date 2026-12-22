import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { DiscogsProfileEmailCredentials } from "src/lib/discogs-profile-email.server";
import { prismaUserFactory } from "src/tests/factories/User.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

const mockFetchDiscogsProfileEmailForLogin =
  jest.fn<
    (
      credentials: DiscogsProfileEmailCredentials,
      routeLabel: string,
    ) => Promise<string | null>
  >();

jest.mock("src/lib/discogs-profile-email.server", () => ({
  fetchDiscogsProfileEmailForLogin: mockFetchDiscogsProfileEmailForLogin,
}));

type DbModule = typeof import("src/lib/db");

let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockUsersUpdate: jest.MockedFunction<
  DbModule["orm"]["Users"]["updateFirst"]
>;

let backfillUserEmailFromDiscogsProfileIfEmpty: typeof import("src/lib/backfillUserEmailFromDiscogsProfile.server").backfillUserEmailFromDiscogsProfileIfEmpty;

const credentials = {
  username: "crate-digger",
  accessToken: "token",
  accessTokenSecret: "secret",
};

beforeEach(async () => {
  jest.resetModules();
  mockFetchDiscogsProfileEmailForLogin.mockReset();
  const db = await import("src/lib/db");
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  mockUsersUpdate = jest.mocked(db.orm.Users.updateFirst);
  const module = await import(
    "src/lib/backfillUserEmailFromDiscogsProfile.server"
  );
  backfillUserEmailFromDiscogsProfileIfEmpty =
    module.backfillUserEmailFromDiscogsProfileIfEmpty;
});

describe("backfillUserEmailFromDiscogsProfileIfEmpty", () => {
  it("when the user already has an email, does not call Discogs", async () => {
    mockUsersFirst.mockResolvedValue(
      prismaUserFactory.build({ email: "mine@example.com" }),
    );

    await backfillUserEmailFromDiscogsProfileIfEmpty(
      9,
      credentials,
      "/api/auth/callback",
    );

    expect(mockFetchDiscogsProfileEmailForLogin).not.toHaveBeenCalled();
    expect(mockUsersUpdate).not.toHaveBeenCalled();
  });

  it("when the user has no email, stores the Discogs profile address", async () => {
    mockUsersFirst.mockResolvedValue(prismaUserFactory.build({ email: null }));
    mockFetchDiscogsProfileEmailForLogin.mockResolvedValue(
      "discogs@example.com",
    );
    mockUsersUpdate.mockResolvedValue(
      null as Awaited<ReturnType<typeof mockUsersUpdate>>,
    );

    await backfillUserEmailFromDiscogsProfileIfEmpty(
      9,
      credentials,
      "/api/auth/callback",
    );

    expect(mockFetchDiscogsProfileEmailForLogin).toHaveBeenCalledWith(
      credentials,
      "/api/auth/callback",
    );
    expect(mockUsersUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "discogs@example.com",
        emailVerifiedAt: expect.any(String),
        emailPending: null,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      }),
    );
  });
});
