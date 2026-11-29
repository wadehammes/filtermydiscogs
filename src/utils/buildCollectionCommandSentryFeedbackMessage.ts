import { SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH } from "src/constants/sentryUserFeedbackForm.constants";
import type { CollectionCommandFeedbackOutputSnapshot } from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import { collectionCommandFeedbackSetListFromOutputSnapshot } from "src/utils/collectionCommandFeedbackSetListFromOutputSnapshot";
import type { CollectionCommandPreviewFact } from "src/utils/collectionCommandPreview";

export const SENTRY_USER_FEEDBACK_TRUNCATED_SUFFIX = "\n…[message truncated]";

export const formatCollectionCommandSetListPickSentryLine = (
  pick: CollectionCommandSentryFeedbackSetListPick,
): string =>
  `${pick.position}. release ${pick.releaseId} · ${pick.role} — ${pick.rationale}`;

export const appendCollectionCommandSetListToSentryFeedbackLines = (
  lines: string[],
  setList: Pick<
    CollectionCommandSetListRecommendation,
    "setTitle" | "arcSummary" | "confidenceNotes" | "picks"
  >,
): void => {
  lines.push(
    "",
    `Set: ${setList.setTitle.trim()} (${setList.picks.length} picks)`,
  );

  const arcSummary = setList.arcSummary.trim();
  if (arcSummary.length > 0) {
    lines.push(`Arc: ${arcSummary}`);
  }

  const confidenceNotes = setList.confidenceNotes?.trim() ?? "";
  if (confidenceNotes.length > 0) {
    lines.push(`Confidence: ${confidenceNotes}`);
  }

  if (setList.picks.length > 0) {
    lines.push("", "Set picks:");
    for (const setPick of setList.picks) {
      lines.push(formatCollectionCommandSetListPickSentryLine(setPick));
    }
  }
};

export const truncateSentryUserFeedbackMessage = (message: string): string => {
  if (message.length <= SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH) {
    return message;
  }

  const maxBody =
    SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH -
    SENTRY_USER_FEEDBACK_TRUNCATED_SUFFIX.length;

  return `${message.slice(0, maxBody)}${SENTRY_USER_FEEDBACK_TRUNCATED_SUFFIX}`;
};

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
    appendCollectionCommandSetListToSentryFeedbackLines(lines, setList);
  }

  lines.push("", `Issue: ${categoryLabel}`);

  const trimmedDetails = details?.trim();
  if (trimmedDetails) {
    lines.push("", "Details:", trimmedDetails);
  }

  return truncateSentryUserFeedbackMessage(lines.join("\n"));
};
