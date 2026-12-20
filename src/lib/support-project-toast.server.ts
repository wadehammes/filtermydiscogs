import { and } from "@prisma/orm-postgres/orm-client";
import type { SupportProjectToastContext } from "src/constants/supportProjectToast.constants";
import type { JsonValue } from "src/lib/db";
import { countRows, orm, ormTimestamp, toOrmJson } from "src/lib/db";
import type { UserPreferences } from "src/types/userPreferences.types";

export const USER_PREFERENCES_ENGAGEMENT_KEY = "_engagement";

type EngagementPrefs = {
  collectionAskUsed?: boolean;
  firstSavedViewDone?: boolean;
  firstPublicShareDone?: boolean;
};

type JsonObject = { [key: string]: JsonValue };

const isJsonObject = (value: JsonValue): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readEngagementPrefs = (storedPreferences: JsonValue): EngagementPrefs => {
  if (!isJsonObject(storedPreferences)) {
    return {};
  }

  const engagement = storedPreferences[USER_PREFERENCES_ENGAGEMENT_KEY];
  if (engagement === undefined || !isJsonObject(engagement)) {
    return {};
  }

  return {
    ...(engagement.collectionAskUsed === true
      ? { collectionAskUsed: true }
      : {}),
    ...(engagement.firstSavedViewDone === true
      ? { firstSavedViewDone: true }
      : {}),
    ...(engagement.firstPublicShareDone === true
      ? { firstPublicShareDone: true }
      : {}),
  };
};

const queueEngagementSupportToast = async (
  discogsUserId: number,
  {
    basePreferences,
    engagement,
    nextEngagement,
    context,
  }: {
    basePreferences: JsonObject;
    engagement: EngagementPrefs;
    nextEngagement: EngagementPrefs;
    context: SupportProjectToastContext;
  },
): Promise<QueueSupportProjectToastResult> => {
  const nextPreferences = toOrmJson({
    ...basePreferences,
    [USER_PREFERENCES_ENGAGEMENT_KEY]: {
      ...engagement,
      ...nextEngagement,
    },
  });

  const updatedCount = await orm.Users.where((user) =>
    and(
      user.discogsUserId.eq(discogsUserId),
      user.supportToastDismissed.eq(false),
    ),
  ).updateAndCount({
    preferences: nextPreferences,
    supportToastPending: true,
    updatedAt: ormTimestamp(new Date()),
  });

  return updatedCount > 0
    ? { showSupportProjectToast: true, supportProjectToastContext: context }
    : { showSupportProjectToast: false };
};

const readUserEngagementState = async (
  discogsUserId: number,
): Promise<{
  engagement: EngagementPrefs;
  basePreferences: JsonObject;
  supportToastDismissed: boolean;
} | null> => {
  const user = await orm.Users.where({ discogsUserId })
    .select("preferences", "supportToastDismissed")
    .first();

  if (user == null) {
    return null;
  }

  return {
    engagement: readEngagementPrefs(user.preferences),
    basePreferences: isJsonObject(user.preferences) ? user.preferences : {},
    supportToastDismissed: user.supportToastDismissed,
  };
};

export const mergePreservedUserPreferenceMetadata = (
  existingPreferences: JsonValue | undefined,
  preferences: UserPreferences,
): JsonValue => {
  if (existingPreferences === undefined || !isJsonObject(existingPreferences)) {
    return toOrmJson(preferences);
  }

  const engagement = existingPreferences[USER_PREFERENCES_ENGAGEMENT_KEY];
  if (engagement === undefined || !isJsonObject(engagement)) {
    return toOrmJson(preferences);
  }

  return toOrmJson({
    ...preferences,
    [USER_PREFERENCES_ENGAGEMENT_KEY]: engagement,
  });
};

const markSupportToastPending = async (
  discogsUserId: number,
): Promise<boolean> => {
  const updatedCount = await orm.Users.where((user) =>
    and(
      user.discogsUserId.eq(discogsUserId),
      user.supportToastDismissed.eq(false),
    ),
  ).updateAndCount({
    supportToastPending: true,
    updatedAt: ormTimestamp(new Date()),
  });

  return updatedCount > 0;
};

export type QueueSupportProjectToastResult = {
  showSupportProjectToast: boolean;
  supportProjectToastContext?: SupportProjectToastContext;
};

export const maybeQueueSupportToastAfterFirstPlaylist = async (
  discogsUserId: number,
): Promise<QueueSupportProjectToastResult> => {
  const playlistCount = await countRows(
    orm.Playlists.where({ userId: discogsUserId }),
  );

  if (playlistCount !== 1) {
    return { showSupportProjectToast: false };
  }

  const queued = await markSupportToastPending(discogsUserId);

  return queued
    ? {
        showSupportProjectToast: true,
        supportProjectToastContext: "firstPlaylist",
      }
    : { showSupportProjectToast: false };
};

export const maybeQueueSupportToastAfterFirstCollectionAsk = async (
  discogsUserId: number,
): Promise<QueueSupportProjectToastResult> => {
  const state = await readUserEngagementState(discogsUserId);
  if (state == null || state.supportToastDismissed) {
    return { showSupportProjectToast: false };
  }

  if (state.engagement.collectionAskUsed) {
    return { showSupportProjectToast: false };
  }

  return queueEngagementSupportToast(discogsUserId, {
    basePreferences: state.basePreferences,
    engagement: state.engagement,
    nextEngagement: { collectionAskUsed: true },
    context: "collectionAsk",
  });
};

export const maybeQueueSupportToastAfterFirstSavedView = async (
  discogsUserId: number,
  previousSavedViewCount: number,
  nextSavedViewCount: number,
): Promise<QueueSupportProjectToastResult> => {
  if (previousSavedViewCount > 0 || nextSavedViewCount < 1) {
    return { showSupportProjectToast: false };
  }

  const state = await readUserEngagementState(discogsUserId);
  if (state == null || state.supportToastDismissed) {
    return { showSupportProjectToast: false };
  }

  if (state.engagement.firstSavedViewDone) {
    return { showSupportProjectToast: false };
  }

  return queueEngagementSupportToast(discogsUserId, {
    basePreferences: state.basePreferences,
    engagement: state.engagement,
    nextEngagement: { firstSavedViewDone: true },
    context: "firstSavedView",
  });
};

export const maybeQueueSupportToastAfterFirstPublicShare = async (
  discogsUserId: number,
  becamePublic: boolean,
): Promise<QueueSupportProjectToastResult> => {
  if (!becamePublic) {
    return { showSupportProjectToast: false };
  }

  const state = await readUserEngagementState(discogsUserId);
  if (state == null || state.supportToastDismissed) {
    return { showSupportProjectToast: false };
  }

  if (state.engagement.firstPublicShareDone) {
    return { showSupportProjectToast: false };
  }

  return queueEngagementSupportToast(discogsUserId, {
    basePreferences: state.basePreferences,
    engagement: state.engagement,
    nextEngagement: { firstPublicShareDone: true },
    context: "firstPublicShare",
  });
};
