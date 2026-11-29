import type { CollectionCommandFeedbackOutputSnapshot } from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandUserReportCategory } from "src/lib/validation/collectionCommandUserReport.schemas";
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
  setListPreview?: {
    pickCount: number;
    setTitle: string;
  };
  setListPicks?: readonly CollectionCommandSentryFeedbackSetListPick[];
  reportedPick?: CollectionCommandSentryFeedbackReportedPick;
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

  if (context.setListPreview) {
    lines.push(
      "",
      `Set: ${context.setListPreview.setTitle} (${context.setListPreview.pickCount} picks)`,
    );
  }

  if (context.setListPicks && context.setListPicks.length > 0) {
    lines.push("", "Set picks:");
    for (const pick of context.setListPicks) {
      lines.push(
        `${pick.position}. release ${pick.releaseId} · ${pick.role} — ${pick.rationale}`,
      );
    }
  }

  if (context.reportedPick) {
    const titlePart = context.reportedPick.title
      ? ` (${context.reportedPick.title})`
      : "";
    lines.push(
      "",
      `Reported pick: #${context.reportedPick.position} release ${context.reportedPick.releaseId}${titlePart}`,
      `Role: ${context.reportedPick.role}`,
      `Rationale: ${context.reportedPick.rationale}`,
    );
  }

  lines.push("", `Issue: ${categoryLabel}`);

  const trimmedDetails = details?.trim();
  if (trimmedDetails) {
    lines.push("", "Details:", trimmedDetails);
  }

  return lines.join("\n");
};

export const collectionCommandSentryDefaultCategory = (
  reportedPick: CollectionCommandSentryFeedbackReportedPick | undefined,
): CollectionCommandUserReportCategory | undefined =>
  reportedPick ? "set_list_pick_wrong" : undefined;