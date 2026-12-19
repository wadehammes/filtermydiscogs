import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";

export const CONTACT_FORM_SLACK_MESSAGE_MAX_LENGTH = 2800;

export type BuildContactFormSlackPayloadInput = {
  category: ContactFormCategory;
  message: string;
  name: string;
  email: string;
  username?: string;
  discogsUserId?: string;
  adminUserLookupUrl?: string;
};

export type SlackIncomingWebhookPayload = {
  text: string;
  blocks?: Record<string, unknown>[];
};

const truncateForSlack = (value: string, maxLength: number): string => {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1)}…`;
};

const quoteMrkdwn = (message: string): string =>
  message
    .split("\n")
    .map((line) => `>${line || " "}`)
    .join("\n");

const readReporterContextLine = (
  input: BuildContactFormSlackPayloadInput,
): string => {
  const parts = [input.name.trim()];

  if (input.username?.trim()) {
    parts.push(`@${input.username.trim()}`);
  }

  if (input.discogsUserId?.trim()) {
    parts.push(`Discogs ID ${input.discogsUserId.trim()}`);
  }

  return parts.join(" · ");
};

export const buildContactFormSlackPayload = (
  input: BuildContactFormSlackPayloadInput,
): SlackIncomingWebhookPayload => {
  const categoryLabel = contactFormCategoryLabel(input.category);
  const reporterEmail = input.email.trim();
  const messageBody = truncateForSlack(
    input.message.trim(),
    CONTACT_FORM_SLACK_MESSAGE_MAX_LENGTH,
  );
  const contextLine = readReporterContextLine(input);

  const text = truncateForSlack(
    [
      `Contact form — ${categoryLabel}`,
      contextLine,
      reporterEmail,
      "",
      messageBody,
    ].join("\n"),
    3900,
  );

  const detailLines = [
    `*From:* ${contextLine}`,
    `*Email:* <mailto:${reporterEmail}|${reporterEmail}>`,
  ];

  if (input.adminUserLookupUrl?.trim()) {
    detailLines.push(
      `*Admin:* <${input.adminUserLookupUrl.trim()}|User lookup>`,
    );
  }

  return {
    text,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `Contact — ${categoryLabel}`,
          emoji: true,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: detailLines.join("\n"),
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Message*\n${quoteMrkdwn(messageBody)}`,
        },
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: "fmd:contact_form",
          },
        ],
      },
    ],
  };
};
