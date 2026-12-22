import { and, or } from "@prisma/orm-postgres/orm-client";
import { SUPPORT_PROJECT_TOAST_LOGIN_THRESHOLD } from "src/constants/supportProjectToast.constants";
import { USER_LAST_SEEN_TOUCH_INTERVAL_MS } from "src/constants/userEngagement.constants";
import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import { runContactRouteSideEffect } from "src/lib/contactRouteSideEffects.server";
import { orm, ormTimestamp, toOrmJson } from "src/lib/db";

const AUTH_CHECK_ROUTE = "/api/auth/check";

type RecordDiscogsLoginInput = {
  discogsUserId: number;
  username: string;
};

export type RecordDiscogsLoginResult = {
  discogsUserId: number;
};

export const recordDiscogsLogin = async ({
  discogsUserId,
  username,
}: RecordDiscogsLoginInput): Promise<RecordDiscogsLoginResult> => {
  const now = ormTimestamp(new Date());
  const existingUser = await orm.Users.where({ discogsUserId })
    .select("loginCount", "supportToastDismissed")
    .first();

  if (!existingUser) {
    await orm.Users.create({
      discogsUserId,
      username,
      preferences: toOrmJson({}),
      loginCount: 1,
      supportToastPending: false,
      lastSeenAt: now,
      updatedAt: now,
    });
    return { discogsUserId };
  }

  const nextLoginCount = existingUser.loginCount + 1;
  const shouldPromptForSupport =
    nextLoginCount >= SUPPORT_PROJECT_TOAST_LOGIN_THRESHOLD &&
    !existingUser.supportToastDismissed;

  await orm.Users.where({ discogsUserId }).updateFirst({
    username,
    loginCount: nextLoginCount,
    lastSeenAt: now,
    updatedAt: now,
    ...(shouldPromptForSupport ? { supportToastPending: true } : {}),
  });

  return { discogsUserId };
};

export const touchUserLastSeen = async (
  discogsUserId: number,
): Promise<void> => {
  const touchBefore = ormTimestamp(
    new Date(Date.now() - USER_LAST_SEEN_TOUCH_INTERVAL_MS),
  );

  await orm.Users.where((user) =>
    and(
      user.discogsUserId.eq(discogsUserId),
      or(user.lastSeenAt.isNull(), user.lastSeenAt.lt(touchBefore)),
    ),
  ).updateAndCount({
    lastSeenAt: ormTimestamp(new Date()),
    updatedAt: ormTimestamp(new Date()),
  });
};

export const readSupportProjectToastEligible = async (
  discogsUserId: number,
): Promise<boolean> => {
  const user = await orm.Users.where({ discogsUserId })
    .select("supportToastDismissed", "loginCount", "supportToastPending")
    .first();

  if (user == null) {
    return false;
  }

  if (user.supportToastDismissed) {
    return false;
  }

  return user.supportToastPending || user.loginCount > 1;
};

export const readSupportProjectToastEligibleBestEffort = (
  discogsUserId: number,
): Promise<boolean> =>
  readSupportProjectToastEligible(discogsUserId).catch((error) => {
    logSanitizedApiRouteFailure(
      AUTH_CHECK_ROUTE,
      error,
      "Support toast eligibility read failed:",
    );
    return false;
  });

export const touchUserLastSeenBestEffort = (discogsUserId: number): void => {
  runContactRouteSideEffect(
    touchUserLastSeen(discogsUserId),
    "Auth check last_seen touch failed:",
    AUTH_CHECK_ROUTE,
  );
};

export const dismissSupportProjectToastForUser = async (
  discogsUserId: number,
): Promise<void> => {
  await orm.Users.where({ discogsUserId }).updateFirst({
    supportToastDismissed: true,
    supportToastPending: false,
    updatedAt: ormTimestamp(new Date()),
  });
};
