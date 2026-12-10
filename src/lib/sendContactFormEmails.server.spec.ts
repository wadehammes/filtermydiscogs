import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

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
        replyTo?: string;
      },
    ) => Promise<void>
  >();

jest.mock("src/lib/resend.server", () => ({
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
      replyTo?: string;
    },
  ) => mockSendResendEmail(resend, input),
}));

const mockRenderContactFormReceivedEmail =
  jest.fn<() => Promise<{ subject: string; html: string; text: string }>>();

const mockRenderContactFormSupportEmail =
  jest.fn<
    (input: unknown) => Promise<{ subject: string; html: string; text: string }>
  >();

jest.mock("src/lib/renderContactFormEmails.server", () => ({
  renderContactFormReceivedEmail: mockRenderContactFormReceivedEmail,
  renderContactFormSupportEmail: mockRenderContactFormSupportEmail,
}));

let sendContactFormEmails: typeof import("src/lib/sendContactFormEmails.server").sendContactFormEmails;

const resendStub = { emails: { send: jest.fn() } };

beforeAll(async () => {
  ({ sendContactFormEmails } = await import(
    "src/lib/sendContactFormEmails.server"
  ));
});

describe("sendContactFormEmails", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetResendClient.mockReturnValue(resendStub as never);
    mockGetResendFromEmail.mockReturnValue(
      "FilterMyDisco.gs <noreply@filtermydisco.gs>",
    );
    mockRenderContactFormSupportEmail.mockResolvedValue({
      subject: "Support copy",
      html: "<p>support</p>",
      text: "support",
    });
    mockRenderContactFormReceivedEmail.mockResolvedValue({
      subject: "Receipt copy",
      html: "<p>thanks</p>",
      text: "thanks",
    });
  });

  it("sends support mail with reply-to and a receipt mail to the reporter", async () => {
    await sendContactFormEmails({
      category: "general",
      email: "reporter@example.com",
      message: "Great app",
      name: "wax-head",
      username: "wax-head",
      discogsUserId: "99",
    });

    expect(mockRenderContactFormSupportEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        reporterEmail: "reporter@example.com",
        username: "wax-head",
        discogsUserId: "99",
      }),
    );
    expect(mockSendResendEmail).toHaveBeenCalledTimes(2);
    expect(mockSendResendEmail).toHaveBeenNthCalledWith(
      1,
      resendStub,
      expect.objectContaining({
        to: "noise@filtermydisco.gs",
        replyTo: "reporter@example.com",
      }),
    );
    expect(mockSendResendEmail).toHaveBeenNthCalledWith(
      2,
      resendStub,
      expect.objectContaining({
        to: "reporter@example.com",
      }),
    );
  });

  it("skips sending when Resend is not configured", async () => {
    mockGetResendClient.mockReturnValue(null as never);

    await sendContactFormEmails({
      category: "question",
      email: "reporter@example.com",
      message: "How do crates work?",
      name: "wax-head",
    });

    expect(mockReportResendNotConfiguredOnce).toHaveBeenCalledTimes(1);
    expect(mockRenderContactFormSupportEmail).not.toHaveBeenCalled();
    expect(mockSendResendEmail).not.toHaveBeenCalled();
  });
});
