import "server-only";

import type { SlackIncomingWebhookPayload } from "src/lib/buildContactFormSlackMessage";
import { RESEND_SEND_REQUEST_TIMEOUT_MS } from "src/lib/resend.server";
import { reportTaggedAppError } from "src/lib/sentry/reportTaggedAppError.server";

const reportedSlackNotConfigured = new Set<string>();

export const reportSlackWebhookNotConfiguredOnce = (input: {
  area: string;
  kind: string;
  message: string;
}): void => {
  const key = `${input.area}:${input.kind}`;

  if (reportedSlackNotConfigured.has(key)) {
    return;
  }

  reportedSlackNotConfigured.add(key);
  reportTaggedAppError(
    { area: input.area, kind: input.kind },
    new Error(input.message),
  );
};

const readTrimmedEnv = (key: string): string | null => {
  const value = process.env[key]?.trim();

  if (!value) {
    return null;
  }

  return value;
};

export const getSlackContactFormWebhookUrl = (): string | null =>
  readTrimmedEnv("SLACK_CONTACT_FORM_WEBHOOK_URL");

export const postSlackIncomingWebhook = async (
  webhookUrl: string,
  payload: SlackIncomingWebhookPayload,
): Promise<void> => {
  let deliveryError: Error | null = null;

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(RESEND_SEND_REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const bodySnippet = (await response.text()).trim().slice(0, 200);
      deliveryError = new Error(
        bodySnippet
          ? `Slack webhook rejected the payload (${response.status}): ${bodySnippet}`
          : `Slack webhook rejected the payload (${response.status})`,
      );
    }
  } catch (error) {
    deliveryError =
      error instanceof Error ? error : new Error("Slack webhook post failed");
  }

  if (deliveryError != null) {
    throw deliveryError;
  }
};
