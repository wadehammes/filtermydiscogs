"use client";

import { SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG } from "src/constants/sentryUserFeedbackForm.constants";
import type { CollectionCommandSentryFeedbackContext } from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import { definedProps } from "src/utils/definedProps";
import { openSentryUserFeedbackDialog } from "src/utils/sentryUserFeedbackDialogBridge";

export const openCollectionCommandSentryFeedback = (
  context: CollectionCommandSentryFeedbackContext,
): void => {
  const defaultCategory = context.reportedPick
    ? ("set_list_pick_wrong" as const)
    : undefined;

  openSentryUserFeedbackDialog({
    collectionCommandContext: context,
    feedbackSourceTag: SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG,
    ...definedProps({
      collectionCommandDefaultCategory: defaultCategory,
    }),
  });
};
