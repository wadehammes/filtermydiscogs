import "server-only";

import { orm, ormTimestamp, toOrmJson } from "src/lib/db";
import type { UserContactDbRow } from "src/types/userContact.types";

type UserContactOrmRow = {
  email: string | null;
  emailVerifiedAt: string | null;
  emailPending: string | null;
  marketingEmailsOptIn: boolean;
};

const mapUserContactOrmRow = (row: UserContactOrmRow): UserContactDbRow => ({
  email: row.email,
  email_verified_at: row.emailVerifiedAt ? new Date(row.emailVerifiedAt) : null,
  email_pending: row.emailPending,
  marketing_emails_opt_in: row.marketingEmailsOptIn,
});

export type UserContactRowWrite = {
  email: string | null;
  email_pending: string | null;
  email_verified_at: Date | null;
  email_verification_token_hash: string | null;
  email_verification_expires_at: Date | null;
  marketing_emails_opt_in: boolean;
};

const rowWriteToOrm = (row: UserContactRowWrite) => ({
  email: row.email,
  emailPending: row.email_pending,
  emailVerifiedAt: row.email_verified_at
    ? ormTimestamp(row.email_verified_at)
    : null,
  emailVerificationTokenHash: row.email_verification_token_hash,
  emailVerificationExpiresAt: row.email_verification_expires_at
    ? ormTimestamp(row.email_verification_expires_at)
    : null,
  marketingEmailsOptIn: row.marketing_emails_opt_in,
});

export const upsertUserContactRow = async (
  identity: { discogsUserId: number; username: string },
  row: UserContactRowWrite,
): Promise<UserContactDbRow> => {
  const now = ormTimestamp(new Date());
  const ormRow = rowWriteToOrm(row);

  const updated = await orm.Users.upsert({
    create: {
      discogsUserId: identity.discogsUserId,
      username: identity.username,
      preferences: toOrmJson({}),
      ...ormRow,
      updatedAt: now,
    },
    update: {
      username: identity.username,
      ...ormRow,
      updatedAt: now,
    },
    conflictOn: { discogsUserId: identity.discogsUserId },
  });

  return mapUserContactOrmRow({
    email: updated.email,
    emailVerifiedAt: updated.emailVerifiedAt,
    emailPending: updated.emailPending,
    marketingEmailsOptIn: updated.marketingEmailsOptIn,
  });
};
