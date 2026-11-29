import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { getMockedExport } from "src/tests/mocks/getMockedExport";
import type { submitCollectionCommandFeedback } from "src/api/endpoints/collectionCommandFeedback";
import type { submitSentryUserFeedback } from "src/lib/sentry/submitSentryUserFeedback.client";

jest.mock("src/api/endpoints/collectionCommandFeedback", () => ({
  submitCollectionCommandFeedback: jest.fn(),
}));

jest.mock("src/lib/sentry/submitSentryUserFeedback.client", () => ({
  submitSentryUserFeedback: jest.fn(),
}));

const mockSubmitFeedback = getMockedExport<typeof submitCollectionCommandFeedback>(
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
});