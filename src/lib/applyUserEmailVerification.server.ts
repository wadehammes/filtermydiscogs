import "server-only";

import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import { orm, ormTimestamp } from "src/lib/db";
import { isEmailVerificationExpired } from "src/lib/user-email-verification.server";
import { sendWelcomeSignupEmailIfEligible } from "src/lib/welcomeSignupEmail.server";

export type ApplyEmailVerificationResult =
  { ok: true } | { ok: false; reason: "invalid" | "expired" };

export const applyUserEmailVerificationToken = async (
  tokenHash: string,
): Promise<ApplyEmailVerificationResult> => {
  const user = await orm.Users.where({
    emailVerificationTokenHash: tokenHash,
  })
    .select("discogsUserId", "emailPending", "emailVerificationExpiresAt")
    .first();

  if (user == null) {
    return { ok: false, reason: "invalid" };
  }

  const pendingEmail = user.emailPending?.trim() ?? "";

  if (pendingEmail === "") {
    return { ok: false, reason: "invalid" };
  }

  if (
    isEmailVerificationExpired(
      user.emailVerificationExpiresAt
        ? new Date(user.emailVerificationExpiresAt)
        : null,
    )
  ) {
    return { ok: false, reason: "expired" };
  }

  const now = ormTimestamp(new Date());

  await orm.Users.where({ discogsUserId: user.discogsUserId }).updateFirst({
    email: pendingEmail,
    emailPending: null,
    emailVerifiedAt: now,
    emailVerificationTokenHash: null,
    emailVerificationExpiresAt: null,
    updatedAt: now,
  });

  const discogsUserId = user.discogsUserId;
  void sendWelcomeSignupEmailIfEligible(discogsUserId).catch((error) =>
    logSanitizedApiRouteFailure(
      "/api/user/email-verification/confirm",
      error,
      "Welcome email after verification confirm failed:",
    ),
  );

  return { ok: true };
};
