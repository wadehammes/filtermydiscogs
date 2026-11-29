import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { buildCollectionCommandSentryFeedbackMessage } from "src/utils/buildCollectionCommandSentryFeedbackMessage";

describe("buildCollectionCommandSentryFeedbackMessage", () => {
  it("includes the trimmed prompt and selected issue when no details are provided", () => {
    expect(
      buildCollectionCommandSentryFeedbackMessage({
        context: {
          prompt: "  jazz on vinyl  ",
          feedbackMode: "filter",
          outputSnapshot: { version: 1, matchCount: 0, facts: [] },
        },
        categoryLabel: "Something else",
      }),
    ).toBe(
      [
        "Collection command issue",
        "",
        "Prompt: jazz on vinyl",
        "",
        "Issue: Something else",
      ].join("\n"),
    );
  });

  it("adds interpret errors, preview facts, and optional details when present", () => {
    expect(
      buildCollectionCommandSentryFeedbackMessage({
        context: {
          prompt: "deep house",
          feedbackMode: "filter",
          outputSnapshot: { version: 1, matchCount: 3, facts: [] },
          interpretError: "Gateway timeout",
          preview: {
            matchCount: 3,
            facts: [
              { label: "Style", value: "Deep House" },
              { label: "Sort", value: "Artist A–Z" },
            ],
          },
        },
        categoryLabel: "Preview count or facts look wrong",
        details: "Expected zero matches",
      }),
    ).toBe(
      [
        "Collection command issue",
        "",
        "Prompt: deep house",
        "",
        "Interpret error: Gateway timeout",
        "",
        "Matches: 3",
        "Style: Deep House",
        "Sort: Artist A–Z",
        "",
        "Issue: Preview count or facts look wrong",
        "",
        "Details:",
        "Expected zero matches",
      ].join("\n"),
    );
  });

  it("includes set list preview summary when setListPreview is present", () => {
    const setList = collectionCommandSetListRecommendationFactory.build({
      setTitle: "Basement night",
    });

    expect(
      buildCollectionCommandSentryFeedbackMessage({
        context: {
          prompt: "90 min DJ set for a basement bar",
          feedbackMode: "setList",
          outputSnapshot: { version: 1, setList },
          setListPreview: {
            pickCount: setList.picks.length,
            setTitle: setList.setTitle,
          },
        },
        categoryLabel: "Wrong set order",
      }),
    ).toBe(
      [
        "Collection command issue",
        "",
        "Prompt: 90 min DJ set for a basement bar",
        "",
        "Set: Basement night (8 picks)",
        "",
        "Issue: Wrong set order",
      ].join("\n"),
    );
  });
});
