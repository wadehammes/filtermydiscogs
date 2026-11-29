"use client";

import type { Attachment } from "@sentry/core";
import { submitCollectionCommandFeedback } from "src/api/endpoints/collectionCommandFeedback";
import { SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG } from "src/constants/sentryUserFeedbackForm.constants";
import type { CollectionCommandFeedbackBody } from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandUserReportCategory } from "src/lib/validation/collectionCommandUserReport.schemas";
import { submitSentryUserFeedback } from "src/lib/sentry/submitSentryUserFeedback.client";
import {
  buildCollectionCommandSentryFeedbackMessage,
  type CollectionCommandSentryFeedbackContext,
} from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import { COLLECTION_COMMAND_USER_REPORT_CATEGORY_LABELS } from "src/utils/collectionCommandUserReportLabels";
import { definedProps } from "src/utils/definedProps";

export type SubmitCollectionCommandUserReportInput = {
  category: CollectionCommandUserReportCategory;
  details?: string;
  name: string;
  email: string;
  context: CollectionCommandSentryFeedbackContext;
  feedbackBody: CollectionCommandFeedbackBody;
  screenshot?: Attachment;
};

export const submitCollectionCommandUserReport = async ({
  category,
  details,
  name,
  email,
  context,
  feedbackBody,
  screenshot,
}: SubmitCollectionCommandUserReportInput): Promise<boolean> => {
  const { id } = await submitCollectionCommandFeedback(feedbackBody);

  const message = buildCollectionCommandSentryFeedbackMessage({
    context: {
      ...context,
      feedbackId: id,
    },
    categoryLabel: COLLECTION_COMMAND_USER_REPORT_CATEGORY_LABELS[category],
    ...definedProps({ details }),
  });

  return submitSentryUserFeedback(
    { message, name, email },
    screenshot,
    { feedbackSourceTag: SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG },
  );
};