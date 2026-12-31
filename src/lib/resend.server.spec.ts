import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { Resend } from "resend";

const mockEmailsSend =
  jest.fn<
    (
      input: Record<string, unknown>,
      requestOptions?: { signal?: AbortSignal },
    ) => Promise<{
      data: { id: string } | null;
      error?: { message: string; name: string };
    }>
  >();

let getResendReplyTo: typeof import("src/lib/resend.server").getResendReplyTo;
let isResendSenderConfigurationError: typeof import("src/lib/resend.server").isResendSenderConfigurationError;
let isTransientResendDeliveryFailure: typeof import("src/lib/resend.server").isTransientResendDeliveryFailure;
let resendReplyToSendFields: typeof import("src/lib/resend.server").resendReplyToSendFields;
let sendResendEmail: typeof import("src/lib/resend.server").sendResendEmail;

const resendEnvKeys = ["RESEND_REPLY_TO"] as const;

const resendStub = {
  emails: { send: mockEmailsSend },
} as unknown as Resend;

beforeEach(async () => {
  jest.resetModules();
  mockEmailsSend.mockReset();
  mockEmailsSend.mockResolvedValue({ data: { id: "msg-1" } });

  const module = await import("src/lib/resend.server");
  getResendReplyTo = module.getResendReplyTo;
  isResendSenderConfigurationError = module.isResendSenderConfigurationError;
  isTransientResendDeliveryFailure = module.isTransientResendDeliveryFailure;
  resendReplyToSendFields = module.resendReplyToSendFields;
  sendResendEmail = module.sendResendEmail;
});

afterEach(() => {
  for (const key of resendEnvKeys) {
    delete process.env[key];
  }
});

describe("resend.server", () => {
  const baseInput = {
    from: "FilterMyDisco.gs <no-reply@updates.filtermydisco.gs>",
    to: "dig@example.com",
    subject: "Welcome",
    text: "plain",
    html: "<p>html</p>",
  };

  it("returns trimmed RESEND_REPLY_TO when set", () => {
    process.env.RESEND_REPLY_TO = "  noise@filtermydisco.gs ";

    expect(getResendReplyTo()).toBe("noise@filtermydisco.gs");
  });

  it("returns null when RESEND_REPLY_TO is empty", () => {
    process.env.RESEND_REPLY_TO = "   ";

    expect(getResendReplyTo()).toBeNull();
  });

  it("returns replyTo send fields when RESEND_REPLY_TO is set", () => {
    process.env.RESEND_REPLY_TO = "noise@filtermydisco.gs";

    expect(resendReplyToSendFields()).toEqual({
      replyTo: "noise@filtermydisco.gs",
    });
  });

  it("returns undefined reply fields when RESEND_REPLY_TO is unset", () => {
    expect(resendReplyToSendFields()).toBeUndefined();
  });

  it("sends with replyTo from input when provided", async () => {
    await sendResendEmail(resendStub, {
      ...baseInput,
      replyTo: "reporter@example.com",
    });

    expect(mockEmailsSend).toHaveBeenCalledWith(
      expect.objectContaining({
        ...baseInput,
        replyTo: "reporter@example.com",
      }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("sends with replyTo when RESEND_REPLY_TO is configured", async () => {
    process.env.RESEND_REPLY_TO = "noise@filtermydisco.gs";

    await sendResendEmail(resendStub, baseInput);

    expect(mockEmailsSend).toHaveBeenCalledWith(
      expect.objectContaining({
        ...baseInput,
        replyTo: "noise@filtermydisco.gs",
      }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("throws when Resend returns an error without throwing", async () => {
    mockEmailsSend.mockResolvedValue({
      data: null,
      error: { message: "Domain not verified", name: "validation_error" },
    });

    await expect(sendResendEmail(resendStub, baseInput)).rejects.toThrow(
      "Domain not verified",
    );
  });

  it("throws when Resend transport fails", async () => {
    mockEmailsSend.mockRejectedValue(new Error("Resend down"));

    await expect(sendResendEmail(resendStub, baseInput)).rejects.toThrow(
      "Resend down",
    );
  });

  it("retries once when Resend returns a transient API resolution error", async () => {
    jest.useFakeTimers();
    mockEmailsSend
      .mockResolvedValueOnce({
        data: null,
        error: {
          message: "Unable to fetch data. The request could not be resolved.",
          name: "application_error",
        },
      })
      .mockResolvedValueOnce({ data: { id: "msg-2" } });

    const pending = sendResendEmail(resendStub, baseInput);

    await jest.advanceTimersByTimeAsync(600);
    await pending;

    expect(mockEmailsSend).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it("does not retry when Resend returns a validation error", async () => {
    mockEmailsSend.mockResolvedValue({
      data: null,
      error: { message: "Domain not verified", name: "validation_error" },
    });

    await expect(sendResendEmail(resendStub, baseInput)).rejects.toThrow(
      "Domain not verified",
    );

    expect(mockEmailsSend).toHaveBeenCalledTimes(1);
  });

  it("retries once when Resend transport rejects with a transient error", async () => {
    jest.useFakeTimers();
    mockEmailsSend
      .mockRejectedValueOnce(new Error("fetch failed"))
      .mockResolvedValueOnce({ data: { id: "msg-3" } });

    const pending = sendResendEmail(resendStub, baseInput);

    await jest.advanceTimersByTimeAsync(600);
    await pending;

    expect(mockEmailsSend).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it("throws when the transient retry still fails", async () => {
    jest.useFakeTimers();
    const transientError = {
      data: null,
      error: {
        message: "Unable to fetch data. The request could not be resolved.",
        name: "application_error",
      },
    };
    mockEmailsSend
      .mockResolvedValueOnce(transientError)
      .mockResolvedValueOnce(transientError);

    const pending = sendResendEmail(resendStub, baseInput);
    const assertion = expect(pending).rejects.toThrow(
      "Unable to fetch data. The request could not be resolved.",
    );

    await jest.advanceTimersByTimeAsync(600);
    await assertion;
    expect(mockEmailsSend).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it("uses the default rejection message when Resend error text is empty", async () => {
    mockEmailsSend.mockResolvedValue({
      data: null,
      error: { message: "   ", name: "application_error" },
    });

    await expect(sendResendEmail(resendStub, baseInput)).rejects.toThrow(
      "Resend rejected the email",
    );
  });

  it("wraps non-Error transport failures", async () => {
    mockEmailsSend.mockRejectedValue("offline");

    await expect(sendResendEmail(resendStub, baseInput)).rejects.toThrow(
      "Resend send failed",
    );
  });

  it("detects Resend sender configuration failures such as unverified domains", () => {
    expect(
      isResendSenderConfigurationError(
        new Error(
          "The associated domain with your API key is not verified. Please, create a new API key with full access or with a verified domain.",
        ),
      ),
    ).toBe(true);
    expect(
      isResendSenderConfigurationError(
        new Error(
          "The filtermydisco.gs domain is not verified. Please, add and verify your domain on https://resend.com/domains",
        ),
      ),
    ).toBe(true);
    expect(
      isResendSenderConfigurationError(new Error("Domain not verified")),
    ).toBe(true);
    expect(isResendSenderConfigurationError(new Error("Resend down"))).toBe(
      false,
    );
    expect(isResendSenderConfigurationError("not an error")).toBe(false);
  });

  it("detects transient Resend delivery failures by message markers", () => {
    expect(
      isTransientResendDeliveryFailure(
        new Error("network error contacting api.resend.com"),
      ),
    ).toBe(true);
    expect(
      isTransientResendDeliveryFailure(new Error("Domain not verified")),
    ).toBe(false);
  });

  it("detects transient failures from chained causes such as HTTP/2 headers timeout", () => {
    const headersTimeout = new Error('HTTP/2: "headers timeout after 300000"');
    const fetchFailed = new Error("fetch failed");
    fetchFailed.cause = headersTimeout;

    expect(isTransientResendDeliveryFailure(fetchFailed)).toBe(true);
  });

  it("matches transient markers on chained messages when the inner error name is blank", () => {
    const inner = new Error('HTTP/2: "headers timeout after 300000"');
    inner.name = "   ";
    const outer = new Error("fetch failed");
    outer.cause = inner;

    expect(isTransientResendDeliveryFailure(outer)).toBe(true);
  });

  it("passes an AbortSignal timeout to Resend so hung HTTP/2 requests fail fast", async () => {
    await sendResendEmail(resendStub, baseInput);

    expect(mockEmailsSend).toHaveBeenCalledWith(
      expect.objectContaining(baseInput),
      expect.objectContaining({
        signal: expect.any(AbortSignal),
      }),
    );
  });
});
