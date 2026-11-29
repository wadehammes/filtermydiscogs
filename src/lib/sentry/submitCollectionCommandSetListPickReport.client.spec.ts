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
import { collectionCommandSetListPreviewDisplayFactory } from "src/tests/factories/CollectionCommandSetListPreviewDisplay.factory";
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

describe("submitCollectionCommandSetListPickReport", () => {
  let submitCollectionCommandSetListPickReport: typeof import("src/lib/sentry/submitCollectionCommandSetListPickReport.client").submitCollectionCommandSetListPickReport;

  beforeAll(async () => {
    ({ submitCollectionCommandSetListPickReport } = await import(
      "src/lib/sentry/submitCollectionCommandSetListPickReport.client"
    ));
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockSubmitFeedback.mockResolvedValue({ id: "pick-stored-id" });
    mockSubmitSentry.mockResolvedValue(true);
  });

  it("persists pick feedback before sending Sentry user feedback", async () => {
    const previewSetList =
      collectionCommandSetListRecommendationFactory.build();
    const display = collectionCommandSetListPreviewDisplayFactory.build();
    const row = display.rows[0];
    if (!row) {
      throw new Error("expected preview row");
    }

    await submitCollectionCommandSetListPickReport({
      category: "pick_wrong_role",
      name: "Ada",
      email: "ada@example.com",
      request: {
        prompt: "90 min house set",
        previewSetList,
        row,
      },
    });

    expect(mockSubmitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "pick_wrong_role",
        mode: "setList",
        reportedPick: expect.objectContaining({
          releaseId: row.releaseId,
          position: row.position,
        }),
      }),
    );
    expect(mockSubmitSentry).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringMatching(
          /Feedback id: pick-stored-id[\s\S]*Prompt: 90 min house set[\s\S]*Set picks:/,
        ),
      }),
      undefined,
      expect.objectContaining({
        feedbackSourceTag: "collection_command_set_list_pick",
      }),
    );
  });

  it("when feedback API fails, shows a toast and does not send Sentry feedback", async () => {
    mockSubmitFeedback.mockRejectedValue(
      new ApiFetchError(429, "Too many requests"),
    );

    const previewSetList =
      collectionCommandSetListRecommendationFactory.build();
    const display = collectionCommandSetListPreviewDisplayFactory.build();
    const row = display.rows[0];
    if (!row) {
      throw new Error("expected preview row");
    }

    const delivered = await submitCollectionCommandSetListPickReport({
      category: "pick_other",
      name: "Ada",
      email: "ada@example.com",
      request: {
        prompt: "set",
        previewSetList,
        row,
      },
    });

    expect(delivered).toBe(false);
    expect(mockSubmitSentry).not.toHaveBeenCalled();
  });
});
