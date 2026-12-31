import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ormTimestamp } from "src/lib/db";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

const mockGetResendClient = jest.fn();
const mockGetResendFromEmail = jest.fn<() => string | null>();
const mockReportResendNotConfiguredOnce = jest.fn();

const mockSendResendEmail =
  jest.fn<
    (
      resend: unknown,
      input: {
        from: string;
        to: string;
        subject: string;
        text: string;
        html: string;
      },
    ) => Promise<void>
  >();

jest.mock("src/lib/resend.server", () => {
  const actual = jest.requireActual<typeof import("src/lib/resend.server")>(
    "src/lib/resend.server",
  );

  return {
    ...actual,
    getResendClient: () => mockGetResendClient(),
    getResendFromEmail: () => mockGetResendFromEmail(),
    reportResendNotConfiguredOnce: mockReportResendNotConfiguredOnce,
    sendResendEmail: (
      resend: unknown,
      input: {
        from: string;
        to: string;
        subject: string;
        text: string;
        html: string;
      },
    ) => mockSendResendEmail(resend, input),
  };
});

const mockRenderWelcomeSignupEmail =
  jest.fn<
    (input: { username: string }) => Promise<{
      subject: string;
      html: string;
      text: string;
    }>
  >();

jest.mock("src/lib/renderWelcomeSignupEmail.server", () => ({
  renderWelcomeSignupEmail: mockRenderWelcomeSignupEmail,
}));

const mockReportTaggedAppError = jest.fn();

jest.mock("src/lib/sentry/reportTaggedAppError.server", () => ({
  reportTaggedAppError: mockReportTaggedAppError,
}));

type DbModule = typeof import("src/lib/db");

let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockUsersUpdateAndCount: jest.MockedFunction<
  DbModule["orm"]["Users"]["updateAndCount"]
>;
let mockUsersUpdate: jest.MockedFunction<
  DbModule["orm"]["Users"]["updateFirst"]
>;

let sendWelcomeSignupEmailIfEligible: typeof import("src/lib/welcomeSignupEmail.server").sendWelcomeSignupEmailIfEligible;

const discogsUserId = 42;
const resendClientStub = { emails: { send: jest.fn() } };

const eligibleFirstRow = () =>
  ({
    email: "dig@example.com",
    emailVerifiedAt: ormTimestamp(new Date("2026-11-22T18:00:00.000Z")),
    username: "crate-digger",
    welcomeEmailSent: false,
    createdAt: ormTimestamp(new Date("2026-11-22T18:00:00.000Z")),
  }) as Awaited<ReturnType<typeof mockUsersFirst>>;

beforeEach(async () => {
  jest.resetModules();
  mockGetResendClient.mockReset();
  mockGetResendFromEmail.mockReset();
  mockSendResendEmail.mockReset();

  const db = await import("src/lib/db");
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  mockUsersUpdateAndCount = jest.mocked(db.orm.Users.updateAndCount);
  mockUsersUpdate = jest.mocked(db.orm.Users.updateFirst);
  mockUsersFirst.mockReset();
  mockUsersUpdateAndCount.mockReset();
  mockUsersUpdate.mockReset();

  mockGetResendClient.mockReturnValue(resendClientStub);
  mockGetResendFromEmail.mockReturnValue(
    "FilterMyDisco.gs <no-reply@updates.filtermydisco.gs>",
  );
  mockSendResendEmail.mockResolvedValue(undefined);
  mockReportTaggedAppError.mockReset();
  mockRenderWelcomeSignupEmail.mockReset();
  mockRenderWelcomeSignupEmail.mockImplementation(async () => ({
    subject: "Welcome to FilterMyDisco.gs",
    html: "<p>welcome</p>",
    text: "welcome",
  }));
  mockUsersFirst.mockResolvedValue(eligibleFirstRow());
  mockUsersUpdateAndCount.mockResolvedValue(1);
  mockUsersUpdate.mockResolvedValue(
    null as Awaited<ReturnType<typeof mockUsersUpdate>>,
  );

  const module = await import("src/lib/welcomeSignupEmail.server");
  sendWelcomeSignupEmailIfEligible = module.sendWelcomeSignupEmailIfEligible;
});

describe("sendWelcomeSignupEmailIfEligible", () => {
  it("claims the send slot, delivers mail, and leaves welcome_email_sent set", async () => {
    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdateAndCount).toHaveBeenCalledWith({
      welcomeEmailSent: true,
    });
    expect(mockSendResendEmail).toHaveBeenCalledWith(
      resendClientStub,
      expect.objectContaining({
        to: "dig@example.com",
        from: "FilterMyDisco.gs <no-reply@updates.filtermydisco.gs>",
        subject: expect.stringContaining("Welcome"),
      }),
    );
    expect(mockUsersUpdate).not.toHaveBeenCalled();
  });

  it("does not send when welcome_email_sent is already true", async () => {
    mockUsersFirst.mockResolvedValue({
      ...eligibleFirstRow(),
      welcomeEmailSent: true,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
    expect(mockSendResendEmail).not.toHaveBeenCalled();
  });

  it("does not send when there is no email address", async () => {
    mockUsersFirst.mockResolvedValue({
      ...eligibleFirstRow(),
      email: null,
      emailVerifiedAt: null,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
    expect(mockSendResendEmail).not.toHaveBeenCalled();
  });

  it("does not send when the email address is not verified", async () => {
    mockUsersFirst.mockResolvedValue({
      ...eligibleFirstRow(),
      emailVerifiedAt: null,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
    expect(mockSendResendEmail).not.toHaveBeenCalled();
  });

  it("does not send when Resend is not configured", async () => {
    mockGetResendClient.mockReturnValue(null);

    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
    expect(mockSendResendEmail).not.toHaveBeenCalled();
    expect(mockReportResendNotConfiguredOnce).toHaveBeenCalled();
  });

  it("sends for a returning account when welcome was never sent", async () => {
    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdateAndCount).toHaveBeenCalled();
    expect(mockSendResendEmail).toHaveBeenCalled();
  });

  it("does not send for accounts created before the rollout cutoff", async () => {
    mockUsersFirst.mockResolvedValue({
      ...eligibleFirstRow(),
      createdAt: ormTimestamp(new Date("2020-01-01T00:00:00.000Z")),
      emailVerifiedAt: ormTimestamp(new Date("2020-01-01T00:00:00.000Z")),
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
    expect(mockSendResendEmail).not.toHaveBeenCalled();
  });

  it("does not send when another login already claimed the slot", async () => {
    mockUsersUpdateAndCount.mockResolvedValue(0);

    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockSendResendEmail).not.toHaveBeenCalled();
  });

  it("clears welcome_email_sent when delivery fails", async () => {
    mockSendResendEmail.mockRejectedValue(new Error("Resend down"));

    await expect(
      sendWelcomeSignupEmailIfEligible(discogsUserId),
    ).rejects.toThrow("Resend down");

    expect(mockUsersUpdate).toHaveBeenCalledWith({ welcomeEmailSent: false });
  });

  it("when Resend rejects an unverified sender policy, rolls back the claim and reports once without throwing", async () => {
    mockSendResendEmail.mockRejectedValue(
      new Error(
        "The associated domain with your API key is not verified. Please, create a new API key with full access or with a verified domain.",
      ),
    );

    await sendWelcomeSignupEmailIfEligible(discogsUserId);

    expect(mockUsersUpdate).toHaveBeenCalledWith({ welcomeEmailSent: false });
    expect(mockReportResendNotConfiguredOnce).toHaveBeenCalledWith({
      area: "welcome_email",
      kind: "resend_sender_not_verified",
      message: expect.stringContaining("domain"),
    });
  });
});
