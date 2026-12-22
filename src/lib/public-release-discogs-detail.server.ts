import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { DISCOGS_THROTTLE_CALLERS } from "src/constants/discogsThrottleCaller.constants";
import {
  getDiscogsApiErrorStatus,
  isDiscogsFetchTimeoutError,
  isDiscogsInvalidTokenStatus,
} from "src/lib/discogs-api-error";
import { resolveDiscogsReleaseProxyAuthFromCookies } from "src/lib/discogs-release-proxy-auth.server";
import { fetchDiscogsReleaseRecord } from "src/lib/fetchDiscogsReleaseRecord.server";
import { isValidDiscogsReleaseIdParam } from "src/lib/fetchDiscogsReleaseRecordsSequential.server";
import { getE2eDemoPublicReleaseDetail } from "src/lib/public-share-e2e.server";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import { definedProps } from "src/utils/definedProps";

const loadPublicReleaseDiscogsDetailUncached = async (
  releaseId: string,
): Promise<DiscogsReleaseDetail | null> => {
  if (!isValidDiscogsReleaseIdParam(releaseId)) {
    return null;
  }

  const e2eDetail = getE2eDemoPublicReleaseDetail(releaseId);

  if (e2eDetail !== null) {
    return e2eDetail;
  }

  await connection();

  const releaseUrl = `https://api.discogs.com/releases/${releaseId}`;

  const { useAuthenticatedSession, accessToken, accessTokenSecret } =
    await resolveDiscogsReleaseProxyAuthFromCookies();

  try {
    const { release: payloadUnknown } = await fetchDiscogsReleaseRecord({
      releaseUrl,
      useAuthenticatedSession,
      throttleCaller: DISCOGS_THROTTLE_CALLERS.publicReleasePage,
      ...definedProps({ accessToken, accessTokenSecret }),
    });
    const detail = payloadUnknown as DiscogsReleaseDetail;
    const title = typeof detail.title === "string" ? detail.title.trim() : "";

    if (!title) {
      return null;
    }

    return detail;
  } catch (error) {
    if (getDiscogsApiErrorStatus(error) === 404) {
      return null;
    }

    if (isDiscogsFetchTimeoutError(error)) {
      return null;
    }

    const status = getDiscogsApiErrorStatus(error);
    if (isDiscogsInvalidTokenStatus(status)) {
      return null;
    }

    throw error;
  }
};

export const loadPublicReleaseDiscogsDetailForPage = cache(
  loadPublicReleaseDiscogsDetailUncached,
);
