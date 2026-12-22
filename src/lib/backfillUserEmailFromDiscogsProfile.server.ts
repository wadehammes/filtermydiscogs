import "server-only";

import { orm, ormTimestamp } from "src/lib/db";
import type { DiscogsProfileEmailCredentials } from "src/lib/discogs-profile-email.server";
import { fetchDiscogsProfileEmailForLogin } from "src/lib/discogs-profile-email.server";

export const backfillUserEmailFromDiscogsProfileIfEmpty = async (
  discogsUserId: number,
  credentials: DiscogsProfileEmailCredentials,
  routeLabel: string,
): Promise<void> => {
  const user = await orm.Users.where({ discogsUserId }).select("email").first();

  if ((user?.email?.trim() ?? "") !== "") {
    return;
  }

  const email = await fetchDiscogsProfileEmailForLogin(credentials, routeLabel);

  if (!email) {
    return;
  }

  const now = ormTimestamp(new Date());

  await orm.Users.where({ discogsUserId }).updateFirst({
    email,
    emailVerifiedAt: now,
    emailPending: null,
    emailVerificationTokenHash: null,
    emailVerificationExpiresAt: null,
    updatedAt: now,
  });
};
