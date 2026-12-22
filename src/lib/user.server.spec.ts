import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/api-helpers", () => ({
  logSanitizedApiRouteFailure: jest.fn(),
}));

type DbModule = typeof import("src/lib/db");

let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockUsersCreate: jest.MockedFunction<DbModule["orm"]["Users"]["create"]>;
let mockUsersUpdate: jest.MockedFunction<
  DbModule["orm"]["Users"]["updateFirst"]
>;

let recordDiscogsLogin: typeof import("src/lib/user.server").recordDiscogsLogin;
let readSupportProjectToastEligible: typeof import("src/lib/user.server").readSupportProjectToastEligible;
let readSupportProjectToastEligibleBestEffort: typeof import("src/lib/user.server")["readSupportProjectToastEligibleBestEffort"];

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  mockUsersCreate = jest.mocked(db.orm.Users.create);
  mockUsersUpdate = jest.mocked(db.orm.Users.updateFirst);
  const userServer = await import("src/lib/user.server");
  recordDiscogsLogin = userServer.recordDiscogsLogin;
  readSupportProjectToastEligible = userServer.readSupportProjectToastEligible;
  readSupportProjectToastEligibleBestEffort =
    userServer.readSupportProjectToastEligibleBestEffort;
});

describe("readSupportProjectToastEligible", () => {
  it("when no user row exists yet, returns false", async () => {
    mockUsersFirst.mockResolvedValue(null);

    await expect(readSupportProjectToastEligible(42)).resolves.toBe(false);
  });

  it("when support toast is pending and the user has not dismissed, returns true", async () => {
    mockUsersFirst.mockResolvedValue({
      loginCount: 1,
      supportToastDismissed: false,
      supportToastPending: true,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(readSupportProjectToastEligible(42)).resolves.toBe(true);
  });

  it("when the user dismissed the toast, returns false", async () => {
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: true,
      loginCount: 2,
      supportToastPending: false,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(readSupportProjectToastEligible(42)).resolves.toBe(false);
  });

  it("when the user has not dismissed the toast and has logged in before, returns true", async () => {
    mockUsersFirst.mockResolvedValue({
      loginCount: 2,
      supportToastDismissed: false,
      supportToastPending: false,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(readSupportProjectToastEligible(42)).resolves.toBe(true);
  });

  it("when the user is on their first login, returns false", async () => {
    mockUsersFirst.mockResolvedValue({
      loginCount: 1,
      supportToastDismissed: false,
      supportToastPending: false,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(readSupportProjectToastEligible(42)).resolves.toBe(false);
  });
});

describe("readSupportProjectToastEligibleBestEffort", () => {
  it("when the eligibility query fails, returns false", async () => {
    const { logSanitizedApiRouteFailure } = await import("src/lib/api-helpers");
    mockUsersFirst.mockRejectedValue(
      new Error("Failed to connect to upstream database"),
    );

    await expect(readSupportProjectToastEligibleBestEffort(42)).resolves.toBe(
      false,
    );
    expect(logSanitizedApiRouteFailure).toHaveBeenCalledWith(
      "/api/auth/check",
      expect.any(Error),
      "Support toast eligibility read failed:",
    );
  });
});

describe("recordDiscogsLogin", () => {
  it("when creating a new user, sets login_count to 1 without support toast pending", async () => {
    mockUsersFirst.mockResolvedValue(null);
    mockUsersCreate.mockResolvedValue(
      {} as Awaited<ReturnType<typeof mockUsersCreate>>,
    );

    await recordDiscogsLogin({
      discogsUserId: 9,
      username: "new-digger",
    });

    expect(mockUsersCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        loginCount: 1,
        supportToastPending: false,
      }),
    );
  });

  it("when an existing user logs in after dismissing the toast, does not set support toast pending", async () => {
    mockUsersFirst.mockResolvedValue({
      loginCount: 2,
      supportToastDismissed: true,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpdate.mockResolvedValue(null);

    await recordDiscogsLogin({ discogsUserId: 9, username: "new-digger" });

    expect(mockUsersUpdate).toHaveBeenCalledWith(
      expect.not.objectContaining({
        supportToastPending: true,
      }),
    );
  });
});
