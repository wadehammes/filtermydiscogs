"use client";

import type { Attachment } from "@sentry/core";
import { SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG } from "src/constants/sentryUserFeedbackForm.constants";
import { persistCollectionCommandFeedbackThenSentry } from "src/lib/sentry/persistCollectionCommandFeedbackThenSentry.client";
import type { CollectionCommandFeedbackBody } from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandUserReportCategory } from "src/lib/validation/collectionCommandUserReport.schemas";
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
}: SubmitCollectionCommandUserReportInput): Promise<boolean> =>
  persistCollectionCommandFeedbackThenSentry({
    apiErrorMessage: "Could not save your Collection Ask feedback",
    feedbackBody,
    name,
    email,
    feedbackSourceTag: SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG,
    ...definedProps({ screenshot }),
    buildMessage: (feedbackId) =>
      buildCollectionCommandSentryFeedbackMessage({
        context: {
          ...context,
          feedbackId,
        },
        categoryLabel: COLLECTION_COMMAND_USER_REPORT_CATEGORY_LABELS[category],
        ...definedProps({ details }),
      }),
  });
