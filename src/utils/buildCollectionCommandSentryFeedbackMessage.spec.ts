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

  it("derives set list summary and picks from the output snapshot", () => {
    const setList = collectionCommandSetListRecommendationFactory.build({
      setTitle: "Basement night",
    });
    const firstPick = setList.picks[0];
    if (!firstPick) {
      throw new Error("expected set-list pick");
    }

    const message = buildCollectionCommandSentryFeedbackMessage({
      context: {
        prompt: "90 min DJ set for a basement bar",
        feedbackMode: "setList",
        outputSnapshot: { version: 1, setList },
      },
      categoryLabel: "Wrong set order",
    });

    expect(message).toContain(
      `Set: Basement night (${setList.picks.length} picks)`,
    );
    expect(message).toContain(
      `${firstPick.position}. release ${firstPick.releaseId} · ${firstPick.role} — ${firstPick.rationale}`,
    );
  });
});
