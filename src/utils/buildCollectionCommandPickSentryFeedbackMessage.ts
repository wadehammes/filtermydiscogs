import type { CollectionCommandSentryFeedbackReportedPick } from "src/utils/buildCollectionCommandSentryFeedbackMessage";

export const buildCollectionCommandPickSentryFeedbackMessage = ({
  pick,
  categoryLabel,
  note,
  feedbackId,
}: {
  pick: CollectionCommandSentryFeedbackReportedPick;
  categoryLabel: string;
  note?: string;
  feedbackId?: string;
}): string => {
  const lines = ["Collection Ask — set-list pick", ""];

  if (feedbackId) {
    lines.push(`Feedback id: ${feedbackId}`);
  }

  lines.push(`#${pick.position} · release ${pick.releaseId}`);

  const artist = pick.artist?.trim();
  const title = pick.title?.trim();
  if (artist) {
    lines.push(artist);
  }
  if (title) {
    lines.push(title);
  }

  lines.push(`Role: ${pick.role}`, "", `Issue: ${categoryLabel}`);

  const trimmedNote = note?.trim();
  if (trimmedNote) {
    lines.push("", "Note:", trimmedNote);
  }

  return lines.filter((line) => line.length > 0).join("\n");
};
