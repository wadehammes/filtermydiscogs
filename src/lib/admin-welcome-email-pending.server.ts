import "server-only";

import { and } from "@prisma/orm-postgres/orm-client";
import {
  hasTrimmedUserEmail,
  isWelcomeSignupEmailEligibleAccount,
  welcomeSignupEmailMinCreatedAtOrm,
} from "src/constants/welcomeSignupEmail.constants";
import { orm } from "src/lib/db";
import { sendWelcomeSignupEmailIfEligible } from "src/lib/welcomeSignupEmail.server";
import type { AdminWelcomeEmailPendingUser } from "src/types/adminWelcomeEmail.types";

const mapPendingUser = (user: {
  discogsUserId: number;
  username: string;
  email: string | null;
  createdAt: string;
  loginCount: number;
}): AdminWelcomeEmailPendingUser => ({
  discogsUserId: user.discogsUserId,
  username: user.username,
  email: user.email?.trim() ?? "",
  createdAt: user.createdAt,
  loginCount: user.loginCount,
});

export const listAdminWelcomeEmailPendingUsers = async (): Promise<
  AdminWelcomeEmailPendingUser[]
> => {
  const users = await orm.Users.where((user) =>
    and(
      user.welcomeEmailSent.eq(false),
      user.createdAt.gte(welcomeSignupEmailMinCreatedAtOrm),
      user.email.isNotNull(),
    ),
  )
    .select(
      "discogsUserId",
      "username",
      "email",
      "emailVerifiedAt",
      "welcomeEmailSent",
      "createdAt",
      "loginCount",
    )
    .orderBy((user) => user.createdAt.desc())
    .all();

  return users
    .filter(
      (user) =>
        hasTrimmedUserEmail(user.email) &&
        isWelcomeSignupEmailEligibleAccount({
          createdAt: user.createdAt,
          welcomeEmailSent: user.welcomeEmailSent,
          email: user.email,
          emailVerifiedAt: user.emailVerifiedAt,
        }),
    )
    .map(mapPendingUser);
};

export class AdminWelcomeEmailSendFailedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminWelcomeEmailSendFailedError";
  }
}

export const sendAdminWelcomeEmailForUser = async (
  discogsUserId: number,
): Promise<void> => {
  const before = await orm.Users.where({ discogsUserId })
    .select("email", "emailVerifiedAt", "welcomeEmailSent", "createdAt")
    .first();

  if (
    before == null ||
    !isWelcomeSignupEmailEligibleAccount({
      email: before.email,
      emailVerifiedAt: before.emailVerifiedAt,
      welcomeEmailSent: before.welcomeEmailSent,
      createdAt: before.createdAt,
    })
  ) {
    throw new AdminWelcomeEmailSendFailedError(
      "Account is not eligible for a welcome email",
    );
  }

  try {
    await sendWelcomeSignupEmailIfEligible(discogsUserId);
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim() !== ""
        ? error.message
        : "Welcome email delivery failed";
    throw new AdminWelcomeEmailSendFailedError(message);
  }

  const after = await orm.Users.where({ discogsUserId })
    .select("welcomeEmailSent")
    .first();

  if (!after?.welcomeEmailSent) {
    throw new AdminWelcomeEmailSendFailedError(
      "Welcome email was not sent — check Resend configuration",
    );
  }
};
