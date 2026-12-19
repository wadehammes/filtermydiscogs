import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

const mockReportTaggedAppError = jest.fn();

jest.mock("src/lib/sentry/reportTaggedAppError.server", () => ({
  reportTaggedAppError: mockReportTaggedAppError,
}));

let getSlackContactFormWebhookUrl: typeof import("src/lib/slackIncomingWebhook.server").getSlackContactFormWebhookUrl;
let postSlackIncomingWebhook: typeof import("src/lib/slackIncomingWebhook.server").postSlackIncomingWebhook;
let reportSlackWebhookNotConfiguredOnce: typeof import("src/lib/slackIncomingWebhook.server").reportSlackWebhookNotConfiguredOnce;

const webhookEnvKey = "SLACK_CONTACT_FORM_WEBHOOK_URL";
const originalFetch = globalThis.fetch;

beforeAll(async () => {
  const module = await import("src/lib/slackIncomingWebhook.server");
  getSlackContactFormWebhookUrl = module.getSlackContactFormWebhookUrl;
  postSlackIncomingWebhook = module.postSlackIncomingWebhook;
  reportSlackWebhookNotConfiguredOnce =
    module.reportSlackWebhookNotConfiguredOnce;
});

describe("slackIncomingWebhook.server", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env[webhookEnvKey];
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns trimmed SLACK_CONTACT_FORM_WEBHOOK_URL when set", () => {
    process.env[webhookEnvKey] = "  https://hooks.slack.com/services/x ";

    expect(getSlackContactFormWebhookUrl()).toBe(
      "https://hooks.slack.com/services/x",
    );
  });

  it("reports misconfiguration only once per area/kind", () => {
    reportSlackWebhookNotConfiguredOnce({
      area: "contact_form_slack",
      kind: "webhook_not_configured",
      message: "skipped",
    });
    reportSlackWebhookNotConfiguredOnce({
      area: "contact_form_slack",
      kind: "webhook_not_configured",
      message: "skipped",
    });

    expect(mockReportTaggedAppError).toHaveBeenCalledTimes(1);
  });

  it("throws when Slack responds with a non-OK status", async () => {
    globalThis.fetch = jest.fn(
      async () => new Response("invalid", { status: 400 }),
    ) as typeof fetch;

    await expect(
      postSlackIncomingWebhook("https://hooks.slack.com/services/x", {
        text: "hello",
      }),
    ).rejects.toThrow(/Slack webhook rejected/);
  });

  it("resolves when Slack accepts the payload", async () => {
    globalThis.fetch = jest.fn(
      async () => new Response("ok", { status: 200 }),
    ) as typeof fetch;

    await expect(
      postSlackIncomingWebhook("https://hooks.slack.com/services/x", {
        text: "hello",
      }),
    ).resolves.toBeUndefined();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://hooks.slack.com/services/x",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
