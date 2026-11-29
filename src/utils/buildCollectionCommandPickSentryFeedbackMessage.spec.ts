import { describe, expect, it } from "@jest/globals";
import { SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH } from "src/constants/sentryUserFeedbackForm.constants";
import { collectionCommandSetListPickFactory } from "src/tests/factories/CollectionCommandSetListPick.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { buildCollectionCommandPickSentryFeedbackMessage } from "src/utils/buildCollectionCommandPickSentryFeedbackMessage";
import { SENTRY_USER_FEEDBACK_TRUNCATED_SUFFIX } from "src/utils/buildCollectionCommandSentryFeedbackMessage";

describe("buildCollectionCommandPickSentryFeedbackMessage", () => {
  it("includes prompt, set context, all picks, reported pick rationale, issue, and note", () => {
    const picks = [
      collectionCommandSetListPickFactory.build({
        releaseId: 100,
        position: 1,
        role: "open",
        rationale: "Gentle opener",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 991,
        position: 2,
        role: "peak",
        rationale: "Main-room lift",
      }),
    ];

    const setList = collectionCommandSetListRecommendationFactory.build({
      setTitle: "Slow burn ambient",
      arcSummary: "Opens soft, peaks late",
      picks,
    });

    const reportedPick = {
      ...collectionCommandSetListPickFactory.build({
        releaseId: 991,
        position: 2,
        role: "peak",
        rationale: "Main-room lift",
      }),
      artist: "Ada",
      title: "Peak Hour",
    };

    expect(
      buildCollectionCommandPickSentryFeedbackMessage({
        prompt: "  ninety minute ambient set  ",
        setList,
        pick: reportedPick,
        categoryLabel: "Wrong role for this slot",
        note: "  Should be ramp here  ",
        feedbackId: "fb-12",
      }),
    ).toBe(
      [
        "Collection Ask — set-list pick",
        "Feedback id: fb-12",
        "Prompt: ninety minute ambient set",
        "",
        "Set: Slow burn ambient (2 picks)",
        "Arc: Opens soft, peaks late",
        "",
        "Set picks:",
        "1. release 100 · open — Gentle opener",
        "2. release 991 · peak — Main-room lift",
        "",
        "Reported pick:",
        "#2 · release 991",
        "Ada",
        "Peak Hour",
        "Role: peak",
        "Model rationale: Main-room lift",
        "",
        "Issue: Wrong role for this slot",
        "",
        "Note:",
        "Should be ramp here",
      ].join("\n"),
    );
  });

  it("truncates when the message exceeds the Sentry feedback limit", () => {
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

    const pick = collectionCommandSetListPickFactory.build({
      releaseId: 1,
      position: 1,
      role: "open",
      rationale: "Warm up",
    });

    const message = buildCollectionCommandPickSentryFeedbackMessage({
      prompt: "ambient",
      setList,
      pick,
      categoryLabel: "Something else about this pick",
    });

    expect(message.length).toBeLessThanOrEqual(
      SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH,
    );
    expect(message.endsWith(SENTRY_USER_FEEDBACK_TRUNCATED_SUFFIX)).toBe(true);
  });

  it("omits artist and title lines when those strings are empty", () => {
    const pick = collectionCommandSetListPickFactory.build({
      releaseId: 1,
      position: 1,
      role: "open",
      rationale: "Warm up",
    });

    const setList = collectionCommandSetListRecommendationFactory.build({
      picks: [pick],
    });

    expect(
      buildCollectionCommandPickSentryFeedbackMessage({
        prompt: "ambient",
        setList,
        pick,
        categoryLabel: "Something else about this pick",
      }),
    ).toContain("Reported pick:\n#1 · release 1\nRole: open");
  });
});
