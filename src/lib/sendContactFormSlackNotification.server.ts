import "server-only";

import {
  DEFAULT_SITE_URL,
  getMetadataSiteUrl,
} from "src/constants/siteMetadata";
import { buildContactFormSlackPayload } from "src/lib/buildContactFormSlackMessage";
import {
  getSlackContactFormWebhookUrl,
  postSlackIncomingWebhook,
  reportSlackWebhookNotConfiguredOnce,
} from "src/lib/slackIncomingWebhook.server";
import type { PublicContactFormBody } from "src/lib/validation/contactForm.schemas";
import { definedProps } from "src/utils/definedProps";

export type SendContactFormSlackNotificationInput = PublicContactFormBody & {
  username?: string;
  discogsUserId?: string;
};

const readAdminUserLookupUrl = (): string => {
  const base = getMetadataSiteUrl() || DEFAULT_SITE_URL;
  return `${base.replace(/\/$/, "")}/admin#user-lookup`;
};

export const sendContactFormSlackNotification = async (
  input: SendContactFormSlackNotificationInput,
): Promise<void> => {
  const webhookUrl = getSlackContactFormWebhookUrl();

  if (!webhookUrl) {
    reportSlackWebhookNotConfiguredOnce({
      area: "contact_form_slack",
      kind: "webhook_not_configured",
      message:
        "Contact form Slack notification skipped: SLACK_CONTACT_FORM_WEBHOOK_URL missing",
    });
    return;
  }

  const payload = buildContactFormSlackPayload({
    category: input.category,
    message: input.message,
    name: input.name,
    email: input.email,
    adminUserLookupUrl: readAdminUserLookupUrl(),
    ...definedProps({
      username: input.username,
      discogsUserId: input.discogsUserId,
    }),
  });

  await postSlackIncomingWebhook(webhookUrl, payload);
};
