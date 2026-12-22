import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/welcomeSignupEmail.server", () => ({
  sendWelcomeSignupEmailIfEligible: jest.fn(async () => undefined),
}));

jest.mock("src/lib/api-helpers", () => ({
  logSanitizedApiRouteFailure: jest.fn(),
}));

type DbModule = typeof import("src/lib/db");

let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockUsersUpdate: jest.MockedFunction<
  DbModule["orm"]["Users"]["updateFirst"]
>;
let mockSendWelcomeSignupEmailIfEligible: jest.MockedFunction<
  typeof import("src/lib/welcomeSignupEmail.server")["sendWelcomeSignupEmailIfEligible"]
>;
let applyUserEmailVerificationToken: typeof import("src/lib/applyUserEmailVerification.server")["applyUserEmailVerificationToken"];

beforeAll(async () => {
  const db = await import("src/lib/db");
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  mockUsersUpdate = jest.mocked(db.orm.Users.updateFirst);
  const welcomeEmail = await import("src/lib/welcomeSignupEmail.server");
  mockSendWelcomeSignupEmailIfEligible = jest.mocked(
    welcomeEmail.sendWelcomeSignupEmailIfEligible,
  );
  const module = await import("src/lib/applyUserEmailVerification.server");
  applyUserEmailVerificationToken = module.applyUserEmailVerificationToken;
});

describe("applyUserEmailVerificationToken", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUsersUpdate.mockResolvedValue(
      null as Awaited<ReturnType<typeof mockUsersUpdate>>,
    );
    mockSendWelcomeSignupEmailIfEligible.mockResolvedValue(undefined);
  });

  it("promotes the pending address and clears the challenge", async () => {
    mockUsersFirst.mockResolvedValue({
      discogsUserId: 42,
      emailPending: "new@example.com",
      emailVerificationExpiresAt: "2099-01-01T00:00:00.000Z",
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    const result = await applyUserEmailVerificationToken("hash");

    expect(result).toEqual({ ok: true });
    expect(mockUsersUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "new@example.com",
        emailPending: null,
        emailVerifiedAt: expect.any(String),
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      }),
    );
  });

  it("returns expired when the challenge is past its window", async () => {
    mockUsersFirst.mockResolvedValue({
      discogsUserId: 42,
      emailPending: "new@example.com",
      emailVerificationExpiresAt: "2000-01-01T00:00:00.000Z",
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    const result = await applyUserEmailVerificationToken("hash");

    expect(result).toEqual({ ok: false, reason: "expired" });
    expect(mockUsersUpdate).not.toHaveBeenCalled();
  });
});
