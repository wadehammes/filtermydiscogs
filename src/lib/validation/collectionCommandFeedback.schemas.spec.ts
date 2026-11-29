import { describe, expect, it } from "@jest/globals";
import { collectionCommandFeedbackBodySchema } from "src/lib/validation/collectionCommandFeedback.schemas";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";

describe("collectionCommandFeedbackBodySchema", () => {
  it("rejects a pick category without reportedPick", () => {
    const result = collectionCommandFeedbackBodySchema.safeParse({
      category: "pick_wrong_role",
      prompt: "techno set",
      mode: "setList",
      outputSnapshot: {
        version: 1,
        setList: collectionCommandSetListRecommendationFactory.build(),
      },
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(
      result.error.issues.some(
        (issue) => issue.path.join(".") === "reportedPick",
      ),
    ).toBe(true);
  });

  it("rejects command categories that include reportedPick", () => {
    const result = collectionCommandFeedbackBodySchema.safeParse({
      category: "preview_wrong",
      prompt: "house",
      mode: "filter",
      outputSnapshot: { version: 1, matchCount: 0, facts: [] },
      reportedPick: {
        releaseId: 1,
        position: 1,
        role: "open",
        rationale: "Too slow",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects filter mode when output snapshot shape does not match", () => {
    const result = collectionCommandFeedbackBodySchema.safeParse({
      category: "other",
      prompt: "jazz",
      mode: "filter",
      outputSnapshot: {
        version: 1,
        setList: collectionCommandSetListRecommendationFactory.build(),
      },
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(
      result.error.issues.some(
        (issue) => issue.path.join(".") === "outputSnapshot",
      ),
    ).toBe(true);
  });

  it("accepts filter feedback with a valid snapshot", () => {
    const result = collectionCommandFeedbackBodySchema.safeParse({
      category: "other",
      prompt: "techno",
      mode: "filter",
      outputSnapshot: {
        version: 1,
        matchCount: 2,
        facts: [],
        intent: collectionCommandIntentFactory.build(),
      },
    });

    expect(result.success).toBe(true);
  });
});
