import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import type { submitCollectionCommandFeedback } from "src/api/endpoints/collectionCommandFeedback";
import type { submitSentryUserFeedback } from "src/lib/sentry/submitSentryUserFeedback.client";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { getMockedExport } from "src/tests/mocks/getMockedExport";

jest.mock("src/api/endpoints/collectionCommandFeedback", () => ({
  submitCollectionCommandFeedback: jest.fn(),
}));

jest.mock("src/lib/sentry/submitSentryUserFeedback.client", () => ({
  submitSentryUserFeedback: jest.fn(),
}));

jest.mock("src/utils/toast", () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

const mockSubmitFeedback = getMockedExport<
  typeof submitCollectionCommandFeedback
>(
  "src/api/endpoints/collectionCommandFeedback",
  "submitCollectionCommandFeedback",
);

const mockSubmitSentry = getMockedExport<typeof submitSentryUserFeedback>(
  "src/lib/sentry/submitSentryUserFeedback.client",
  "submitSentryUserFeedback",
);

describe("submitCollectionCommandUserReport", () => {
  let submitCollectionCommandUserReport: typeof import("src/lib/sentry/submitCollectionCommandUserReport.client").submitCollectionCommandUserReport;

  beforeAll(async () => {
    ({ submitCollectionCommandUserReport } = await import(
      "src/lib/sentry/submitCollectionCommandUserReport.client"
    ));
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockSubmitFeedback.mockResolvedValue({ id: "stored-id" });
    mockSubmitSentry.mockResolvedValue(true);
  });

  it("persists feedback before sending Sentry user feedback", async () => {
    const setList = collectionCommandSetListRecommendationFactory.build();

    const context = {
      prompt: "house set",
      feedbackMode: "setList" as const,
      outputSnapshot: { version: 1 as const, setList },
      setListPreview: {
        pickCount: setList.picks.length,
        setTitle: setList.setTitle,
      },
    };

    const feedbackBody = {
      category: "set_list_pick_wrong" as const,
      prompt: "house set",
      mode: "setList" as const,
      outputSnapshot: { version: 1 as const, setList },
    };

    await submitCollectionCommandUserReport({
      category: "set_list_pick_wrong",
      name: "Ada",
      email: "ada@example.com",
      context,
      feedbackBody,
    });

    expect(mockSubmitFeedback).toHaveBeenCalledWith(feedbackBody);
    expect(mockSubmitSentry).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining("Feedback id: stored-id"),
      }),
      undefined,
      expect.objectContaining({ feedbackSourceTag: "collection_command" }),
    );
  });

  it("when feedback API fails, shows a toast and does not send Sentry feedback", async () => {
    mockSubmitFeedback.mockRejectedValue(
      new ApiFetchError(429, "Too many requests"),
    );

    const setList = collectionCommandSetListRecommendationFactory.build();
    const context = {
      prompt: "house set",
      feedbackMode: "setList" as const,
      outputSnapshot: { version: 1 as const, setList },
    };

    await expect(
      submitCollectionCommandUserReport({
        category: "other",
        name: "Ada",
        email: "ada@example.com",
        context,
        feedbackBody: {
          category: "other",
          prompt: "house set",
          mode: "setList",
          outputSnapshot: { version: 1, setList },
        },
      }),
    ).resolves.toBe(false);

    expect(mockSubmitSentry).not.toHaveBeenCalled();
  });
});
