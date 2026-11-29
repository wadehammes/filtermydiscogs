"use client";

import { SENTRY_COLLECTION_COMMAND_SET_LIST_PICK_FEEDBACK_SOURCE_TAG } from "src/constants/sentryUserFeedbackForm.constants";
import { persistCollectionCommandFeedbackThenSentry } from "src/lib/sentry/persistCollectionCommandFeedbackThenSentry.client";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackBody,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandSetListPickReportCategory } from "src/lib/validation/collectionCommandSetListPickReport.schemas";
import { buildCollectionCommandPickSentryFeedbackMessage } from "src/utils/buildCollectionCommandPickSentryFeedbackMessage";
import { collectionCommandFeedbackReportedPickFromPreviewRow } from "src/utils/collectionCommandFeedbackReportedPickFromPreviewRow";
import type { CollectionCommandSetListPickReportOpenRequest } from "src/utils/collectionCommandSetListPickReportDialogBridge";
import { COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_LABELS } from "src/utils/collectionCommandSetListPickReportLabels";
import { definedProps } from "src/utils/definedProps";

export type SubmitCollectionCommandSetListPickReportInput = {
  category: CollectionCommandSetListPickReportCategory;
  note?: string;
  name: string;
  email: string;
  request: CollectionCommandSetListPickReportOpenRequest;
};

export const submitCollectionCommandSetListPickReport = async ({
  category,
  note,
  name,
  email,
  request,
}: SubmitCollectionCommandSetListPickReportInput): Promise<boolean> => {
  const { row, previewSetList, prompt } = request;
  const trimmedPrompt = prompt.trim();
  const reportedPick = collectionCommandFeedbackReportedPickFromPreviewRow(row);

  const feedbackBody: CollectionCommandFeedbackBody = {
    category,
    prompt: trimmedPrompt,
    mode: "setList",
    outputSnapshot: {
      version: COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
      setList: previewSetList,
    },
    reportedPick,
    ...definedProps({
      details: note,
    }),
  };

  return persistCollectionCommandFeedbackThenSentry({
    apiErrorMessage: "Could not save your pick feedback",
    feedbackBody,
    name,
    email,
    feedbackSourceTag:
      SENTRY_COLLECTION_COMMAND_SET_LIST_PICK_FEEDBACK_SOURCE_TAG,
    buildMessage: (feedbackId) =>
      buildCollectionCommandPickSentryFeedbackMessage({
        prompt: trimmedPrompt,
        setList: previewSetList,
        pick: reportedPick,
        categoryLabel:
          COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_LABELS[category],
        ...definedProps({
          note,
          feedbackId,
        }),
      }),
  });
};
