import { describe, expect, it } from "@jest/globals";
import { SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH } from "src/constants/sentryUserFeedbackForm.constants";
import { collectionCommandSetListPickFactory } from "src/tests/factories/CollectionCommandSetListPick.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import {
  buildCollectionCommandSentryFeedbackMessage,
  SENTRY_USER_FEEDBACK_TRUNCATED_SUFFIX,
} from "src/utils/buildCollectionCommandSentryFeedbackMessage";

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

  it("includes arc summary and confidence notes when set-list metadata is present", () => {
    const setList = collectionCommandSetListRecommendationFactory.build({
      setTitle: "Basement night",
      arcSummary: "Slow open into peak hour",
      confidenceNotes: "Short on true ambient tags",
      picks: collectionCommandSetListPickFactory.orderedForReleaseIds([42]),
    });

    const message = buildCollectionCommandSentryFeedbackMessage({
      context: {
        prompt: "ambient bar set",
        feedbackMode: "setList",
        outputSnapshot: { version: 1, setList },
      },
      categoryLabel: "Preview count or facts look wrong",
    });

    expect(message).toContain("Arc: Slow open into peak hour");
    expect(message).toContain("Confidence: Short on true ambient tags");
  });

  it("truncates when the set-list body exceeds the Sentry feedback limit", () => {
    const setList = collectionCommandSetListRecommendationFactory.build({
      picks: [
        collectionCommandSetListPickFactory.build({
          releaseId: 1,
          position: 1,
          role: "open",
          rationale: "x".repeat(6_000),
        }),
      ],
    });

    const message = buildCollectionCommandSentryFeedbackMessage({
      context: {
        prompt: "long set",
        feedbackMode: "setList",
        outputSnapshot: { version: 1, setList },
      },
      categoryLabel: "Something else",
    });

    expect(message.length).toBeLessThanOrEqual(
      SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH,
    );
    expect(message.endsWith(SENTRY_USER_FEEDBACK_TRUNCATED_SUFFIX)).toBe(true);
  });
});
