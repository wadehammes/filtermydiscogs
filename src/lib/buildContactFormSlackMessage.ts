import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";

export const SLACK_SECTION_MRKDWN_TEXT_MAX = 3000;

const MESSAGE_SECTION_PREFIX = "*Message*\n";
const FALLBACK_TEXT_MAX = 3900;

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

export const escapeSlackMrkdwn = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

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

const buildQuotedMessageSectionText = (message: string): string => {
  const escaped = escapeSlackMrkdwn(message.trim());

  const buildSection = (body: string): string =>
    `${MESSAGE_SECTION_PREFIX}${quoteMrkdwn(body)}`;

  if (buildSection(escaped).length <= SLACK_SECTION_MRKDWN_TEXT_MAX) {
    return buildSection(escaped);
  }

  let low = 0;
  let high = escaped.length;

  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate =
      mid >= escaped.length
        ? escaped
        : `${escaped.slice(0, Math.max(mid - 1, 0))}…`;
    if (buildSection(candidate).length <= SLACK_SECTION_MRKDWN_TEXT_MAX) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }

  const fittedBody =
    low >= escaped.length
      ? escaped
      : `${escaped.slice(0, Math.max(low - 1, 0))}…`;

  return buildSection(fittedBody);
};

const readEscapedReporterContextLine = (
  input: BuildContactFormSlackPayloadInput,
): string => {
  const parts = [escapeSlackMrkdwn(input.name.trim())];

  if (input.username?.trim()) {
    parts.push(`@${escapeSlackMrkdwn(input.username.trim())}`);
  }

  if (input.discogsUserId?.trim()) {
    parts.push(`Discogs ID ${escapeSlackMrkdwn(input.discogsUserId.trim())}`);
  }

  return parts.join(" · ");
};

const readMessagePreviewForFallbackText = (
  messageSectionText: string,
): string => {
  const withoutPrefix = messageSectionText.startsWith(MESSAGE_SECTION_PREFIX)
    ? messageSectionText.slice(MESSAGE_SECTION_PREFIX.length)
    : messageSectionText;

  return withoutPrefix
    .split("\n")
    .map((line) => (line.startsWith(">") ? line.slice(1) : line))
    .join("\n");
};

export const buildContactFormSlackPayload = (
  input: BuildContactFormSlackPayloadInput,
): SlackIncomingWebhookPayload => {
  const categoryLabel = contactFormCategoryLabel(input.category);
  const reporterEmail = escapeSlackMrkdwn(input.email.trim());
  const messageSectionText = buildQuotedMessageSectionText(input.message);
  const messagePreview = readMessagePreviewForFallbackText(messageSectionText);
  const contextLine = readEscapedReporterContextLine(input);

  const text = truncateForSlack(
    [
      `Contact form — ${categoryLabel}`,
      contextLine,
      reporterEmail,
      "",
      messagePreview,
      "",
      "fmd:contact_form",
    ].join("\n"),
    FALLBACK_TEXT_MAX,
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

  const detailSectionText = truncateForSlack(
    detailLines.join("\n"),
    SLACK_SECTION_MRKDWN_TEXT_MAX,
  );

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
          text: detailSectionText,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: messageSectionText,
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
