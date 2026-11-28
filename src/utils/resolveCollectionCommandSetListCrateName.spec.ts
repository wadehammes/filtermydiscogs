import { describe, expect, it } from "@jest/globals";
import { CRATE_NAME_MAX_LENGTH } from "src/constants/crate";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { resolveCollectionCommandSetListCrateName } from "src/utils/resolveCollectionCommandSetListCrateName";

describe("resolveCollectionCommandSetListCrateName", () => {
  it("when suggestedCrateName is set, prefers it", () => {
    const setList = collectionCommandSetListRecommendationFactory.build({
      suggestedCrateName: "Club minimal",
      setTitle: "Long set title",
    });

    expect(resolveCollectionCommandSetListCrateName(setList)).toBe(
      "Club minimal",
    );
  });

  it("when name exceeds crate max length, truncates", () => {
    const long = "a".repeat(CRATE_NAME_MAX_LENGTH + 20);
    const setList = collectionCommandSetListRecommendationFactory.build({
      suggestedCrateName: long,
      setTitle: "fallback",
    });

    expect(resolveCollectionCommandSetListCrateName(setList)).toHaveLength(
      CRATE_NAME_MAX_LENGTH,
    );
  });
});
