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
import { COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE } from "src/constants/collectionCommand.constants";
import type { submitSentryUserFeedback } from "src/lib/sentry/submitSentryUserFeedback.client";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { getMockedExport } from "src/tests/mocks/getMockedExport";
import { waitFor } from "test-utils";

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

describe("persistCollectionCommandFeedbackThenSentry", () => {
  let persistCollectionCommandFeedbackThenSentry: typeof import("src/lib/sentry/persistCollectionCommandFeedbackThenSentry.client").persistCollectionCommandFeedbackThenSentry;

  beforeAll(async () => {
    ({ persistCollectionCommandFeedbackThenSentry } = await import(
      "src/lib/sentry/persistCollectionCommandFeedbackThenSentry.client"
    ));
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockSubmitFeedback.mockResolvedValue({ id: "stored-id" });
    mockSubmitSentry.mockResolvedValue(true);
  });

  it("returns false when Postgres feedback fails", async () => {
    mockSubmitFeedback.mockRejectedValue(new ApiFetchError(500, "Save failed"));

    const delivered = await persistCollectionCommandFeedbackThenSentry({
      apiErrorMessage: "Could not save",
      buildMessage: () => "Sentry body",
      feedbackBody: {
        category: "preview_wrong",
        prompt: "house from 2020",
        mode: "filter",
        outputSnapshot: {
          version: 1,
          matchCount: 0,
          facts: [],
          intent: collectionCommandIntentFactory.build(),
        },
      },
      feedbackSourceTag: "collection_command",
      name: "Ada",
      email: "ada@example.com",
    });

    expect(delivered).toBe(false);
    expect(mockSubmitSentry).not.toHaveBeenCalled();
  });

  it("returns true after Postgres without waiting for Sentry", async () => {
    let resolveSentry: (value: boolean) => void = () => {};
    const sentryPromise = new Promise<boolean>((resolve) => {
      resolveSentry = resolve;
    });
    mockSubmitSentry.mockReturnValue(sentryPromise);

    const delivered = await persistCollectionCommandFeedbackThenSentry({
      apiErrorMessage: "Could not save",
      buildMessage: (feedbackId) => `Feedback id: ${feedbackId}`,
      feedbackBody: {
        category: "preview_wrong",
        prompt: "house from 2020",
        mode: "filter",
        outputSnapshot: {
          version: 1,
          matchCount: 0,
          facts: [],
          intent: collectionCommandIntentFactory.build(),
        },
      },
      feedbackSourceTag: "collection_command",
      name: "Ada",
      email: "ada@example.com",
    });

    expect(delivered).toBe(true);
    expect(mockSubmitSentry).toHaveBeenCalled();
    resolveSentry(true);
    await sentryPromise;
  });

  it("sends Sentry feedback after Postgres succeeds", async () => {
    await persistCollectionCommandFeedbackThenSentry({
      apiErrorMessage: "Could not save",
      buildMessage: (feedbackId) => `Feedback id: ${feedbackId}`,
      feedbackBody: {
        category: "preview_wrong",
        prompt: "house from 2020",
        mode: "filter",
        outputSnapshot: {
          version: 1,
          matchCount: 0,
          facts: [],
          intent: collectionCommandIntentFactory.build(),
        },
      },
      feedbackSourceTag: "collection_command",
      name: "Ada",
      email: "ada@example.com",
    });

    expect(mockSubmitSentry).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Feedback id: stored-id",
        name: "Ada",
        email: "ada@example.com",
      }),
      undefined,
      { feedbackSourceTag: "collection_command" },
    );
  });

  it("shows a delivery-failed toast when Sentry does not accept feedback after Postgres succeeds", async () => {
    const { toast } = await import("src/utils/toast");
    const mockToastError = toast.error as jest.Mock;
    mockSubmitSentry.mockResolvedValue(false);

    await persistCollectionCommandFeedbackThenSentry({
      apiErrorMessage: "Could not save",
      buildMessage: (feedbackId) => `Feedback id: ${feedbackId}`,
      feedbackBody: {
        category: "preview_wrong",
        prompt: "house from 2020",
        mode: "filter",
        outputSnapshot: {
          version: 1,
          matchCount: 0,
          facts: [],
          intent: collectionCommandIntentFactory.build(),
        },
      },
      feedbackSourceTag: "collection_command",
      name: "Ada",
      email: "ada@example.com",
    });

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE("stored-id"),
      );
    });
  });
});
