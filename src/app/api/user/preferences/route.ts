import type { NextRequest } from "next/server";
import { getVerifiedUserFromRequestWithRateLimit } from "src/lib/api-helpers";
import { orm, ormTimestamp } from "src/lib/db";
import { privateRouteJson } from "src/lib/private-route-response";
import {
  maybeQueueSupportToastAfterFirstSavedView,
  mergePreservedUserPreferenceMetadata,
} from "src/lib/support-project-toast.server";
import {
  defaultUserPreferences,
  mergeUserPreferences,
  parseUserPreferences,
} from "src/lib/user-preferences.server";
import { parseRequestBody } from "src/lib/validation/parseRequestBody";
import { userPreferencesPatchSchema } from "src/lib/validation/userPreferences.schemas";
import { toSupportProjectToastApiFields } from "src/types/supportProjectToastApi.types";
import type { UserPreferencesPatch } from "src/types/userPreferences.types";

export async function GET(request: NextRequest) {
  const verified = await getVerifiedUserFromRequestWithRateLimit(request);
  if ("error" in verified) {
    return verified.error;
  }

  const user = await orm.Users.where({
    discogsUserId: verified.user.userId,
  })
    .select("preferences")
    .first();

  const preferences = user
    ? parseUserPreferences(user.preferences)
    : defaultUserPreferences();

  return privateRouteJson({ preferences });
}

export async function PATCH(request: NextRequest) {
  const verified = await getVerifiedUserFromRequestWithRateLimit(request, true);
  if ("error" in verified) {
    return verified.error;
  }

  const parsedBody = await parseRequestBody(
    request,
    userPreferencesPatchSchema,
    { invalidJsonMessage: "Invalid JSON body" },
  );
  if ("error" in parsedBody) {
    return privateRouteJson({ error: parsedBody.error }, { status: 400 });
  }

  const existing = await orm.Users.where({
    discogsUserId: verified.user.userId,
  })
    .select("preferences")
    .first();

  const current = existing
    ? parseUserPreferences(existing.preferences)
    : defaultUserPreferences();
  const previousSavedViewCount = current.filterViews.length;
  const preferences = mergeUserPreferences(
    current,
    parsedBody.data as UserPreferencesPatch,
  );

  const supportToast = await maybeQueueSupportToastAfterFirstSavedView(
    verified.user.userId,
    previousSavedViewCount,
    preferences.filterViews.length,
  );

  let preservedPreferencesSource = existing?.preferences;
  if (supportToast.showSupportProjectToast) {
    const refreshed = await orm.Users.where({
      discogsUserId: verified.user.userId,
    })
      .select("preferences")
      .first();
    preservedPreferencesSource =
      refreshed?.preferences ?? preservedPreferencesSource;
  }

  const now = ormTimestamp(new Date());

  const storedPreferences = mergePreservedUserPreferenceMetadata(
    preservedPreferencesSource,
    preferences,
  );

  const updated = await orm.Users.upsert({
    create: {
      discogsUserId: verified.user.userId,
      username: verified.user.username,
      preferences: storedPreferences,
      updatedAt: now,
    },
    update: {
      username: verified.user.username,
      preferences: storedPreferences,
      updatedAt: now,
    },
    conflictOn: { discogsUserId: verified.user.userId },
  });

  return privateRouteJson({
    preferences: parseUserPreferences(updated.preferences),
    ...toSupportProjectToastApiFields(supportToast),
  });
}
