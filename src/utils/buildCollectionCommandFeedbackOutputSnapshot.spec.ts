import { describe, expect, it } from "@jest/globals";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { buildCollectionCommandFeedbackOutputSnapshot } from "src/utils/buildCollectionCommandFeedbackOutputSnapshot";

describe("buildCollectionCommandFeedbackOutputSnapshot", () => {
  it("when preview is set list, returns set list snapshot", () => {
    const setList = collectionCommandSetListRecommendationFactory.build();

    expect(
      buildCollectionCommandFeedbackOutputSnapshot({
        previewSetList: setList,
        preview: null,
        previewIntent: null,
      }),
    ).toEqual({
      version: 1,
      setList,
    });
  });

  it("when preview is filter matches, returns filter snapshot with intent", () => {
    const intent = collectionCommandIntentFactory.withStyles(["Techno"]);

    expect(
      buildCollectionCommandFeedbackOutputSnapshot({
        previewSetList: null,
        preview: {
          matchCount: 4,
          facts: [{ label: "Style", value: "Techno" }],
        },
        previewIntent: intent,
      }),
    ).toEqual({
      version: 1,
      matchCount: 4,
      facts: [{ label: "Style", value: "Techno" }],
      intent,
    });
  });
});
