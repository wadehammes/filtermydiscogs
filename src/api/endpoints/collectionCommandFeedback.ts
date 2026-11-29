import { ApiFetchError, parseRetryAfterMs } from "src/api/apiFetchError";
import {
  messageFromFailedApiResponse,
  parseSuccessResponse,
} from "src/api/endpoints/http";
import type { CollectionCommandFeedbackBody } from "src/lib/validation/collectionCommandFeedback.schemas";

export type CollectionCommandFeedbackResponse = {
  id: string;
};

export const submitCollectionCommandFeedback = async (
  body: CollectionCommandFeedbackBody,
): Promise<CollectionCommandFeedbackResponse> => {
  const response = await fetch("/api/collection/command-feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new ApiFetchError(
      response.status,
      await messageFromFailedApiResponse(response),
      parseRetryAfterMs(response),
    );
  }

  return parseSuccessResponse<CollectionCommandFeedbackResponse>(response);
};
