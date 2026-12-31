import "server-only";

import type { Resend } from "resend";
import { Resend as ResendClient } from "resend";
import { reportTaggedAppError } from "src/lib/sentry/reportTaggedAppError.server";

const reportedResendNotConfigured = new Set<string>();

export const reportResendNotConfiguredOnce = (input: {
  area: string;
  kind: string;
  message: string;
}): void => {
  const key = `${input.area}:${input.kind}`;

  if (reportedResendNotConfigured.has(key)) {
    return;
  }

  reportedResendNotConfigured.add(key);
  reportTaggedAppError(
    { area: input.area, kind: input.kind },
    new Error(input.message),
  );
};

let resendClient: Resend | null = null;

const readTrimmedEnv = (key: string): string | null => {
  const value = process.env[key]?.trim();

  if (!value) {
    return null;
  }

  return value;
};

export const getResendClient = (): Resend | null => {
  const apiKey = readTrimmedEnv("RESEND_API_KEY");

  if (!apiKey) {
    return null;
  }

  resendClient ??= new ResendClient(apiKey);

  return resendClient;
};

export const getResendFromEmail = (): string | null =>
  readTrimmedEnv("RESEND_FROM_EMAIL");

export const getResendReplyTo = (): string | null =>
  readTrimmedEnv("RESEND_REPLY_TO");

export const resendReplyToSendFields = (): { replyTo: string } | undefined => {
  const replyTo = getResendReplyTo();

  if (!replyTo) {
    return undefined;
  }

  return { replyTo };
};

export type ResendSendEmailInput = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
};

const RESEND_SEND_RETRY_DELAY_MS = 500;

export const RESEND_SEND_REQUEST_TIMEOUT_MS = 25_000;

const TRANSIENT_RESEND_DELIVERY_MARKERS = [
  "unable to fetch data",
  "could not be resolved",
  "fetch failed",
  "headers timeout",
  "econnreset",
  "etimedout",
  "enotfound",
  "socket hang up",
  "network error",
  "the operation was aborted",
] as const;

const collectDeliveryFailureText = (error: Error): string => {
  const parts: string[] = [];
  let current: unknown = error;

  while (current instanceof Error) {
    parts.push(current.message.trim().toLowerCase());
    if (current.name.trim()) {
      parts.push(current.name.trim().toLowerCase());
    }
    current = current.cause;
  }

  return parts.join(" ");
};

export const isTransientResendDeliveryFailure = (error: Error): boolean => {
  const normalized = collectDeliveryFailureText(error);

  return TRANSIENT_RESEND_DELIVERY_MARKERS.some((marker) =>
    normalized.includes(marker),
  );
};

const RESEND_SENDER_CONFIGURATION_MARKERS = [
  "domain is not verified",
  "domain not verified",
  "associated domain with your api key is not verified",
] as const;

export const isResendSenderConfigurationError = (
  error: unknown,
): error is Error => {
  if (!(error instanceof Error)) {
    return false;
  }

  const normalized = collectDeliveryFailureText(error);

  return RESEND_SENDER_CONFIGURATION_MARKERS.some((marker) =>
    normalized.includes(marker),
  );
};

const resendSendAttempt = async (
  resend: Resend,
  input: ResendSendEmailInput,
): Promise<Error | null> => {
  try {
    const replyFields = input.replyTo
      ? { replyTo: input.replyTo }
      : resendReplyToSendFields();

    const result = await resend.emails.send(
      {
        from: input.from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
        ...replyFields,
      },
      {
        signal: AbortSignal.timeout(RESEND_SEND_REQUEST_TIMEOUT_MS),
      },
    );

    if (result.error) {
      return new Error(
        result.error.message?.trim() || "Resend rejected the email",
      );
    }

    return null;
  } catch (error) {
    return error instanceof Error ? error : new Error("Resend send failed");
  }
};

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export const sendResendEmail = async (
  resend: Resend,
  input: ResendSendEmailInput,
): Promise<void> => {
  let deliveryError = await resendSendAttempt(resend, input);

  if (
    deliveryError != null &&
    isTransientResendDeliveryFailure(deliveryError)
  ) {
    console.warn(
      "[Resend] Retrying send after transient failure:",
      deliveryError.message,
    );
    await sleep(RESEND_SEND_RETRY_DELAY_MS);
    deliveryError = await resendSendAttempt(resend, input);
  }

  if (deliveryError != null) {
    throw deliveryError;
  }
};
