import { ApiFetchError, parseRetryAfterMs } from "src/api/apiFetchError";
import {
  messageFromFailedApiResponse,
  parseSuccessResponse,
} from "src/api/endpoints/http";
import type { PublicContactFormBody } from "src/lib/validation/contactForm.schemas";

export type PublicContactFormResponse = {
  success: true;
};

export const submitPublicContactForm = async (
  body: PublicContactFormBody,
): Promise<PublicContactFormResponse> => {
  const response = await fetch("/api/public/contact", {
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

  return parseSuccessResponse<PublicContactFormResponse>(response);
};
