import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { WELCOME_EMAIL_NEW_ACCOUNT_MIN_CREATED_AT } from "src/constants/welcomeSignupEmail.constants";
import { ormTimestamp } from "src/lib/db";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/welcomeSignupEmail.server", () => ({
  sendWelcomeSignupEmailIfEligible: jest.fn(),
}));

type DbModule = typeof import("src/lib/db");

let mockUsersAll: jest.MockedFunction<DbModule["orm"]["Users"]["all"]>;
let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockSendWelcome: jest.MockedFunction<
  typeof import("src/lib/welcomeSignupEmail.server")["sendWelcomeSignupEmailIfEligible"]
>;

let listAdminWelcomeEmailPendingUsers: typeof import("src/lib/admin-welcome-email-pending.server").listAdminWelcomeEmailPendingUsers;
let sendAdminWelcomeEmailForUser: typeof import("src/lib/admin-welcome-email-pending.server").sendAdminWelcomeEmailForUser;
let AdminWelcomeEmailSendFailedError: typeof import("src/lib/admin-welcome-email-pending.server").AdminWelcomeEmailSendFailedError;

const eligibleUser = {
  discogsUserId: 42,
  username: "crate-digger",
  email: "dig@example.com",
  emailVerifiedAt: ormTimestamp(new Date("2026-11-23T12:00:00.000Z")),
  welcomeEmailSent: false,
  createdAt: ormTimestamp(new Date("2026-11-23T12:00:00.000Z")),
  loginCount: 1,
};

beforeEach(async () => {
  jest.resetModules();
  const db = await import("src/lib/db");
  mockUsersAll = jest.mocked(db.orm.Users.all);
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  const welcome = await import("src/lib/welcomeSignupEmail.server");
  mockSendWelcome = jest.mocked(welcome.sendWelcomeSignupEmailIfEligible);
  mockUsersAll.mockReset();
  mockUsersFirst.mockReset();
  mockSendWelcome.mockReset();
  mockSendWelcome.mockResolvedValue(undefined);

  const module = await import("src/lib/admin-welcome-email-pending.server");
  listAdminWelcomeEmailPendingUsers = module.listAdminWelcomeEmailPendingUsers;
  sendAdminWelcomeEmailForUser = module.sendAdminWelcomeEmailForUser;
  AdminWelcomeEmailSendFailedError = module.AdminWelcomeEmailSendFailedError;
});

describe("listAdminWelcomeEmailPendingUsers", () => {
  it("returns eligible users with trimmed email and ISO createdAt", async () => {
    mockUsersAll.mockResolvedValue([
      eligibleUser,
      {
        ...eligibleUser,
        discogsUserId: 9,
        email: "  ",
        username: "no-mail",
      },
      {
        ...eligibleUser,
        discogsUserId: 8,
        welcomeEmailSent: true,
      },
      {
        ...eligibleUser,
        discogsUserId: 7,
        createdAt: ormTimestamp(
          new Date(WELCOME_EMAIL_NEW_ACCOUNT_MIN_CREATED_AT.getTime() - 1),
        ),
      },
    ] as Awaited<ReturnType<typeof mockUsersAll>>);

    const users = await listAdminWelcomeEmailPendingUsers();

    expect(users).toEqual([
      {
        discogsUserId: 42,
        username: "crate-digger",
        email: "dig@example.com",
        createdAt: "2026-11-23T12:00:00.000Z",
        loginCount: 1,
      },
    ]);
  });
});

describe("sendAdminWelcomeEmailForUser", () => {
  it("sends when the account becomes marked welcome_email_sent", async () => {
    mockUsersFirst
      .mockResolvedValueOnce({
        email: eligibleUser.email,
        emailVerifiedAt: eligibleUser.emailVerifiedAt,
        welcomeEmailSent: false,
        createdAt: eligibleUser.createdAt,
      } as Awaited<ReturnType<typeof mockUsersFirst>>)
      .mockResolvedValueOnce({
        welcomeEmailSent: true,
      } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await sendAdminWelcomeEmailForUser(42);

    expect(mockSendWelcome).toHaveBeenCalledWith(42);
  });

  it("rejects ineligible accounts before calling Resend", async () => {
    mockUsersFirst.mockResolvedValue({
      email: eligibleUser.email,
      emailVerifiedAt: eligibleUser.emailVerifiedAt,
      welcomeEmailSent: true,
      createdAt: eligibleUser.createdAt,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(sendAdminWelcomeEmailForUser(42)).rejects.toBeInstanceOf(
      AdminWelcomeEmailSendFailedError,
    );
    expect(mockSendWelcome).not.toHaveBeenCalled();
  });

  it("maps Resend delivery errors to AdminWelcomeEmailSendFailedError", async () => {
    mockUsersFirst.mockResolvedValueOnce({
      email: eligibleUser.email,
      emailVerifiedAt: eligibleUser.emailVerifiedAt,
      welcomeEmailSent: false,
      createdAt: eligibleUser.createdAt,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockSendWelcome.mockRejectedValue(
      new Error(
        "The filtermydisco.gs domain is not verified. Please, add and verify your domain on https://resend.com/domains",
      ),
    );

    await expect(sendAdminWelcomeEmailForUser(42)).rejects.toMatchObject({
      name: "AdminWelcomeEmailSendFailedError",
      message: expect.stringContaining("domain is not verified"),
    });
  });

  it("rejects when welcome_email_sent stays false after send", async () => {
    mockUsersFirst
      .mockResolvedValueOnce({
        email: eligibleUser.email,
        emailVerifiedAt: eligibleUser.emailVerifiedAt,
        welcomeEmailSent: false,
        createdAt: eligibleUser.createdAt,
      } as Awaited<ReturnType<typeof mockUsersFirst>>)
      .mockResolvedValueOnce({
        welcomeEmailSent: false,
      } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(sendAdminWelcomeEmailForUser(42)).rejects.toBeInstanceOf(
      AdminWelcomeEmailSendFailedError,
    );
  });
});
