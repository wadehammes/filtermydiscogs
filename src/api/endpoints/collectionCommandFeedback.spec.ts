import { describe, expect, it } from "@jest/globals";
import { collectionCommandFeedbackBodyFactory } from "src/tests/factories/CollectionCommandFeedbackBody.factory";
import { collectionCommandFeedbackResponseFactory } from "src/tests/factories/CollectionCommandFeedbackResponse.factory";
import {
  expectLastFetchCalledWithBody,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { submitCollectionCommandFeedback } from "./collectionCommandFeedback";

describe("submitCollectionCommandFeedback", () => {
  it("posts feedback and returns the created id", async () => {
    const requestBody =
      collectionCommandFeedbackBodyFactory.filterPreviewWrong();
    const response = collectionCommandFeedbackResponseFactory.build({
      id: "feedback-1",
    });
    mockFetchJsonOnce("post", "/api/collection/command-feedback", response);

    await expect(submitCollectionCommandFeedback(requestBody)).resolves.toEqual(
      response,
    );

    await expectLastFetchCalledWithBody("/api/collection/command-feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(requestBody),
    });
  });
});
