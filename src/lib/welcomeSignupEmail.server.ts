import "server-only";

import { and } from "@prisma/orm-postgres/orm-client";
import {
  isWelcomeSignupEmailEligibleAccount,
  welcomeSignupEmailMinCreatedAtOrm,
} from "src/constants/welcomeSignupEmail.constants";
import { orm } from "src/lib/db";
import { renderWelcomeSignupEmail } from "src/lib/renderWelcomeSignupEmail.server";
import {
  getResendClient,
  getResendFromEmail,
  isResendSenderConfigurationError,
  reportResendNotConfiguredOnce,
  sendResendEmail,
} from "src/lib/resend.server";

export const sendWelcomeSignupEmailIfEligible = async (
  discogsUserId: number,
): Promise<void> => {
  const user = await orm.Users.where({ discogsUserId })
    .select(
      "email",
      "emailVerifiedAt",
      "username",
      "welcomeEmailSent",
      "createdAt",
    )
    .first();

  if (
    user == null ||
    !isWelcomeSignupEmailEligibleAccount({
      createdAt: user.createdAt,
      welcomeEmailSent: user.welcomeEmailSent,
      email: user.email,
      emailVerifiedAt: user.emailVerifiedAt,
    })
  ) {
    return;
  }

  const resend = getResendClient();
  const from = getResendFromEmail();

  if (!(resend && from)) {
    reportResendNotConfiguredOnce({
      area: "welcome_email",
      kind: "resend_not_configured",
      message:
        "Welcome email skipped: RESEND_API_KEY or RESEND_FROM_EMAIL missing",
    });
    return;
  }

  const trimmedEmail = user.email?.trim() ?? "";

  const claimed = await orm.Users.where((userRow) =>
    and(
      userRow.discogsUserId.eq(discogsUserId),
      userRow.welcomeEmailSent.eq(false),
      userRow.createdAt.gte(welcomeSignupEmailMinCreatedAtOrm),
      userRow.email.isNotNull(),
      userRow.emailVerifiedAt.isNotNull(),
    ),
  ).updateAndCount({
    welcomeEmailSent: true,
  });

  if (claimed === 0) {
    return;
  }

  const { subject, text, html } = await renderWelcomeSignupEmail({
    username: user.username,
  });

  try {
    await sendResendEmail(resend, {
      from,
      to: trimmedEmail,
      subject,
      text,
      html,
    });
  } catch (error) {
    await orm.Users.where({ discogsUserId }).updateFirst({
      welcomeEmailSent: false,
    });

    if (isResendSenderConfigurationError(error)) {
      const message =
        error instanceof Error
          ? error.message.trim()
          : "Resend rejected the welcome email sender configuration";

      console.warn("[Resend] Welcome email skipped:", message);
      reportResendNotConfiguredOnce({
        area: "welcome_email",
        kind: "resend_sender_not_verified",
        message,
      });
      return;
    }

    throw error;
  }
};
