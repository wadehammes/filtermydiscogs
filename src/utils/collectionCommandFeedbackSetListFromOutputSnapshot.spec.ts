import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { collectionCommandFeedbackSetListFromOutputSnapshot } from "src/utils/collectionCommandFeedbackSetListFromOutputSnapshot";

describe("collectionCommandFeedbackSetListFromOutputSnapshot", () => {
  it("returns set-list data when the snapshot is set-list mode", () => {
    const setList = collectionCommandSetListRecommendationFactory.build();

    expect(
      collectionCommandFeedbackSetListFromOutputSnapshot({
        version: 1,
        setList,
      }),
    ).toBe(setList);
  });

  it("returns null for filter snapshots", () => {
    expect(
      collectionCommandFeedbackSetListFromOutputSnapshot({
        version: 1,
        matchCount: 0,
        facts: [],
      }),
    ).toBeNull();
  });
});
