import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

const mockGetSlackContactFormWebhookUrl = jest.fn<() => string | null>();
const mockReportSlackWebhookNotConfiguredOnce = jest.fn();
const mockPostSlackIncomingWebhook =
  jest.fn<(url: string, payload: unknown) => Promise<void>>();

jest.mock("src/lib/slackIncomingWebhook.server", () => ({
  getSlackContactFormWebhookUrl: () => mockGetSlackContactFormWebhookUrl(),
  reportSlackWebhookNotConfiguredOnce: mockReportSlackWebhookNotConfiguredOnce,
  postSlackIncomingWebhook: (url: string, payload: unknown) =>
    mockPostSlackIncomingWebhook(url, payload),
}));

let sendContactFormSlackNotification: typeof import("src/lib/sendContactFormSlackNotification.server").sendContactFormSlackNotification;

beforeAll(async () => {
  ({ sendContactFormSlackNotification } = await import(
    "src/lib/sendContactFormSlackNotification.server"
  ));
});

describe("sendContactFormSlackNotification", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSlackContactFormWebhookUrl.mockReturnValue(
      "https://hooks.slack.com/services/T00/B00/xx",
    );
    mockPostSlackIncomingWebhook.mockResolvedValue(undefined);
  });

  it("posts a Slack payload when the webhook URL is configured", async () => {
    await sendContactFormSlackNotification({
      category: "question",
      email: "reporter@example.com",
      message: "How do crates work?",
      name: "wax-head",
      username: "waxdj",
      discogsUserId: "99",
    });

    expect(mockPostSlackIncomingWebhook).toHaveBeenCalledTimes(1);
    expect(mockPostSlackIncomingWebhook).toHaveBeenCalledWith(
      "https://hooks.slack.com/services/T00/B00/xx",
      expect.objectContaining({
        text: expect.stringContaining("Question"),
      }),
    );
  });

  it("skips posting when the webhook URL is not configured", async () => {
    mockGetSlackContactFormWebhookUrl.mockReturnValue(null);

    await sendContactFormSlackNotification({
      category: "general",
      email: "reporter@example.com",
      message: "Hello",
      name: "wax-head",
    });

    expect(mockReportSlackWebhookNotConfiguredOnce).toHaveBeenCalledTimes(1);
    expect(mockPostSlackIncomingWebhook).not.toHaveBeenCalled();
  });
});
