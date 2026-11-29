import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import type { CollectionCommandSentryFeedbackReportedPick } from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import {
  appendCollectionCommandSetListToSentryFeedbackLines,
  truncateSentryUserFeedbackMessage,
} from "src/utils/buildCollectionCommandSentryFeedbackMessage";

export const buildCollectionCommandPickSentryFeedbackMessage = ({
  prompt,
  setList,
  pick,
  categoryLabel,
  note,
  feedbackId,
}: {
  prompt: string;
  setList: CollectionCommandSetListRecommendation;
  pick: CollectionCommandSentryFeedbackReportedPick;
  categoryLabel: string;
  note?: string;
  feedbackId?: string;
}): string => {
  const lines = ["Collection Ask — set-list pick"];

  if (feedbackId) {
    lines.push(`Feedback id: ${feedbackId}`);
  }

  const trimmedPrompt = prompt.trim();
  if (trimmedPrompt.length > 0) {
    lines.push(`Prompt: ${trimmedPrompt}`);
  }

  appendCollectionCommandSetListToSentryFeedbackLines(lines, setList);

  lines.push(
    "",
    "Reported pick:",
    `#${pick.position} · release ${pick.releaseId}`,
  );

  const artist = pick.artist?.trim();
  const title = pick.title?.trim();
  if (artist) {
    lines.push(artist);
  }
  if (title) {
    lines.push(title);
  }

  lines.push(`Role: ${pick.role}`);

  const pickRationale = pick.rationale.trim();
  if (pickRationale.length > 0) {
    lines.push(`Model rationale: ${pickRationale}`);
  }

  lines.push("", `Issue: ${categoryLabel}`);

  const trimmedNote = note?.trim();
  if (trimmedNote) {
    lines.push("", "Note:", trimmedNote);
  }

  return truncateSentryUserFeedbackMessage(lines.join("\n"));
};
