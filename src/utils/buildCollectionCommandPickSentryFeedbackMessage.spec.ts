import { describe, expect, it } from "@jest/globals";
import { buildCollectionCommandPickSentryFeedbackMessage } from "src/utils/buildCollectionCommandPickSentryFeedbackMessage";

describe("buildCollectionCommandPickSentryFeedbackMessage", () => {
  it("includes pick identity, role, issue label, and optional feedback id and note", () => {
    expect(
      buildCollectionCommandPickSentryFeedbackMessage({
        pick: {
          releaseId: 991,
          position: 3,
          role: "peak",
          rationale: "Main-room lift",
          artist: "Ada",
          title: "Peak Hour",
        },
        categoryLabel: "Wrong role for this slot",
        note: "  Should be ramp here  ",
        feedbackId: "fb-12",
      }),
    ).toBe(
      [
        "Collection Ask — set-list pick",
        "Feedback id: fb-12",
        "#3 · release 991",
        "Ada",
        "Peak Hour",
        "Role: peak",
        "Issue: Wrong role for this slot",
        "Note:",
        "Should be ramp here",
      ].join("\n"),
    );
  });

  it("omits artist and title lines when those strings are empty", () => {
    expect(
      buildCollectionCommandPickSentryFeedbackMessage({
        pick: {
          releaseId: 1,
          position: 1,
          role: "open",
          rationale: "Warm up",
        },
        categoryLabel: "Something else about this pick",
      }),
    ).toBe(
      [
        "Collection Ask — set-list pick",
        "#1 · release 1",
        "Role: open",
        "Issue: Something else about this pick",
      ].join("\n"),
    );
  });
});
