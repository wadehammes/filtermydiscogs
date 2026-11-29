import type { CollectionCommandFeedbackOutputSnapshot } from "src/lib/validation/collectionCommandFeedback.schemas";
import { collectionCommandFeedbackSetListFromOutputSnapshot } from "src/utils/collectionCommandFeedbackSetListFromOutputSnapshot";
import type { CollectionCommandPreviewFact } from "src/utils/collectionCommandPreview";

export type CollectionCommandSentryFeedbackSetListPick = {
  position: number;
  releaseId: number;
  role: string;
  rationale: string;
};

export type CollectionCommandSentryFeedbackReportedPick =
  CollectionCommandSentryFeedbackSetListPick & {
    artist?: string;
    title?: string;
  };

export type CollectionCommandSentryFeedbackContext = {
  prompt: string;
  feedbackMode: "filter" | "setList";
  outputSnapshot: CollectionCommandFeedbackOutputSnapshot;
  interpretError?: string;
  preview?: {
    matchCount: number;
    facts: CollectionCommandPreviewFact[];
  };
  feedbackId?: string;
};

export type BuildCollectionCommandSentryFeedbackMessageInput = {
  context: CollectionCommandSentryFeedbackContext;
  categoryLabel: string;
  details?: string;
};

export const buildCollectionCommandSentryFeedbackMessage = ({
  context,
  categoryLabel,
  details,
}: BuildCollectionCommandSentryFeedbackMessageInput): string => {
  const lines = ["Collection command issue", ""];

  const prompt = context.prompt.trim();
  if (prompt.length > 0) {
    lines.push(`Prompt: ${prompt}`);
  }

  if (context.feedbackId) {
    lines.push(`Feedback id: ${context.feedbackId}`);
  }

  if (context.interpretError) {
    lines.push("", `Interpret error: ${context.interpretError}`);
  }

  if (context.preview) {
    lines.push("", `Matches: ${context.preview.matchCount}`);
    for (const fact of context.preview.facts) {
      lines.push(`${fact.label}: ${fact.value}`);
    }
  }

  const setList = collectionCommandFeedbackSetListFromOutputSnapshot(
    context.outputSnapshot,
  );
  if (setList) {
    lines.push("", `Set: ${setList.setTitle} (${setList.picks.length} picks)`);
    if (setList.picks.length > 0) {
      lines.push("", "Set picks:");
      for (const pick of setList.picks) {
        lines.push(
          `${pick.position}. release ${pick.releaseId} · ${pick.role} — ${pick.rationale}`,
        );
      }
    }
  }

  lines.push("", `Issue: ${categoryLabel}`);

  const trimmedDetails = details?.trim();
  if (trimmedDetails) {
    lines.push("", "Details:", trimmedDetails);
  }

  return lines.join("\n");
};
