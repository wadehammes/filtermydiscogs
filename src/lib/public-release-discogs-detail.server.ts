import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { DISCOGS_THROTTLE_CALLERS } from "src/constants/discogsThrottleCaller.constants";
import {
  getDiscogsApiErrorStatus,
  isDiscogsFetchTimeoutError,
  isDiscogsInvalidTokenStatus,
} from "src/lib/discogs-api-error";
import { fetchDiscogsReleaseRecord } from "src/lib/fetchDiscogsReleaseRecord.server";
import { isValidDiscogsReleaseIdParam } from "src/lib/fetchDiscogsReleaseRecordsSequential.server";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";

const loadPublicReleaseDiscogsDetailUncached = async (
  releaseId: string,
): Promise<DiscogsReleaseDetail | null> => {
  if (!isValidDiscogsReleaseIdParam(releaseId)) {
    return null;
  }

  await connection();

  const releaseUrl = `https://api.discogs.com/releases/${releaseId}`;

  try {
    const payloadUnknown = await fetchDiscogsReleaseRecord({
      releaseUrl,
      useAuthenticatedSession: false,
      throttleCaller: DISCOGS_THROTTLE_CALLERS.publicReleasePage,
    });
    const detail = payloadUnknown as DiscogsReleaseDetail;
    const title = typeof detail.title === "string" ? detail.title.trim() : "";

    if (!title) {
      return null;
    }

    return detail;
  } catch (error) {
    const status = getDiscogsApiErrorStatus(error);

    if (status === 404 || isDiscogsInvalidTokenStatus(status)) {
      return null;
    }

    if (isDiscogsFetchTimeoutError(error)) {
      return null;
    }

    throw error;
  }
};

export const loadPublicReleaseDiscogsDetailForPage = cache(
  loadPublicReleaseDiscogsDetailUncached,
);
