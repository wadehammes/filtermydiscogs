"use client";

import { SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG } from "src/constants/sentryUserFeedbackForm.constants";
import type { CollectionCommandSentryFeedbackContext } from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import { collectionCommandSentryDefaultCategory } from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import { openSentryUserFeedbackDialog } from "src/utils/sentryUserFeedbackDialogBridge";
import { definedProps } from "src/utils/definedProps";

export const openCollectionCommandSentryFeedback = (
  context: CollectionCommandSentryFeedbackContext,
): void => {
  const defaultCategory =
    collectionCommandSentryDefaultCategory(context.reportedPick);

  openSentryUserFeedbackDialog({
    collectionCommandContext: context,
    feedbackSourceTag: SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG,
    ...definedProps({
      collectionCommandDefaultCategory: defaultCategory,
    }),
  });
};
