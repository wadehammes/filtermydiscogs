import { ormTimestamp } from "src/lib/db";

export const WELCOME_EMAIL_NEW_ACCOUNT_MIN_CREATED_AT = new Date(
  "2026-11-22T17:00:00.000Z",
);

export const welcomeSignupEmailMinCreatedAtOrm = ormTimestamp(
  WELCOME_EMAIL_NEW_ACCOUNT_MIN_CREATED_AT,
);

export const hasTrimmedUserEmail = (
  email: string | null | undefined,
): boolean => (email?.trim() ?? "") !== "";

export type WelcomeSignupEmailEligibilityAccount = {
  createdAt: Date | string;
  welcomeEmailSent: boolean;
  email: string | null;
  emailVerifiedAt: Date | string | null;
};

const toCreatedAtDate = (value: Date | string): Date =>
  typeof value === "string" ? new Date(value) : value;

export const isWelcomeSignupEmailEligibleAccount = (
  user: WelcomeSignupEmailEligibilityAccount,
): boolean => {
  if (user.welcomeEmailSent) {
    return false;
  }

  if (!hasTrimmedUserEmail(user.email)) {
    return false;
  }

  if (user.emailVerifiedAt == null) {
    return false;
  }

  return (
    toCreatedAtDate(user.createdAt) >= WELCOME_EMAIL_NEW_ACCOUNT_MIN_CREATED_AT
  );
};
