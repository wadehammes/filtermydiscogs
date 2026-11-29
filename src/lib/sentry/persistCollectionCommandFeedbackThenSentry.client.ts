"use client";

import type { Attachment } from "@sentry/core";
import { ApiFetchError } from "src/api/apiFetchError";
import { submitCollectionCommandFeedback } from "src/api/endpoints/collectionCommandFeedback";
import { COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE } from "src/constants/collectionCommand.constants";
import { submitSentryUserFeedback } from "src/lib/sentry/submitSentryUserFeedback.client";
import type { CollectionCommandFeedbackBody } from "src/lib/validation/collectionCommandFeedback.schemas";
import { toast } from "src/utils/toast";

export const persistCollectionCommandFeedbackThenSentry = async ({
  apiErrorMessage,
  buildMessage,
  feedbackBody,
  feedbackSourceTag,
  name,
  email,
  screenshot,
}: {
  apiErrorMessage: string;
  buildMessage: (feedbackId: string) => string;
  feedbackBody: CollectionCommandFeedbackBody;
  feedbackSourceTag: string;
  name: string;
  email: string;
  screenshot?: Attachment;
}): Promise<boolean> => {
  let feedbackId: string;

  try {
    ({ id: feedbackId } = await submitCollectionCommandFeedback(feedbackBody));
  } catch (error) {
    const message =
      error instanceof ApiFetchError ? error.message : apiErrorMessage;
    toast.error(message);
    return false;
  }

  void submitSentryUserFeedback(
    { message: buildMessage(feedbackId), name, email },
    screenshot,
    { feedbackSourceTag },
  ).then((delivered) => {
    if (delivered) {
      return;
    }

    toast.error(
      COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE(feedbackId),
    );
  });

  return true;
};
