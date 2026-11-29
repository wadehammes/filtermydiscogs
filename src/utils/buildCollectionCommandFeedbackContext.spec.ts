import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { buildCollectionCommandFeedbackContext } from "src/utils/buildCollectionCommandFeedbackContext";

describe("buildCollectionCommandFeedbackContext", () => {
  it("when set-list preview is open, stores the set-list output snapshot", () => {
    const setList = collectionCommandSetListRecommendationFactory.build();

    const context = buildCollectionCommandFeedbackContext({
      prompt: "club set",
      preview: null,
      previewSetList: setList,
      previewIntent: null,
    });

    expect(context.feedbackMode).toBe("setList");
    expect(context.outputSnapshot).toEqual({ version: 1, setList });
  });
});
