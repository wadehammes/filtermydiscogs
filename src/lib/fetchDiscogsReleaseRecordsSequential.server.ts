import "server-only";

import { RELEASE_BATCH_MAX_DURATION_MS } from "src/constants/collection";
import type { DiscogsThrottleCaller } from "src/constants/discogsThrottleCaller.constants";
import { getDiscogsApiErrorStatus } from "src/lib/discogs-api-error";
import {
  DISCOGS_THROTTLE_QUEUE_RETRY_AFTER_SECONDS,
  isDiscogsThrottleQueueError,
} from "src/lib/discogsThrottleQueueError";
import { fetchDiscogsReleaseRecord } from "src/lib/fetchDiscogsReleaseRecord.server";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import { definedProps } from "src/utils/definedProps";

export const isValidDiscogsReleaseIdParam = (releaseId: string): boolean =>
  /^\d+$/.test(releaseId) && releaseId.length <= 10;

export interface FetchDiscogsReleaseRecordsSequentialParams {
  releaseIds: readonly string[];
  useAuthenticatedSession: boolean;
  accessToken?: string | undefined;
  accessTokenSecret?: string | undefined;
  throttleCaller?: DiscogsThrottleCaller | undefined;
}

export type DiscogsReleaseBatchFetchResult = {
  releases: Record<string, DiscogsReleaseDetail>;
  incomplete: boolean;
  retryAfterSeconds?: number;
};

export const fetchDiscogsReleaseRecordsSequential = async ({
  releaseIds,
  useAuthenticatedSession,
  accessToken,
  accessTokenSecret,
  throttleCaller,
}: FetchDiscogsReleaseRecordsSequentialParams): Promise<DiscogsReleaseBatchFetchResult> => {
  const uniqueIds = [...new Set(releaseIds)];
  const releases: Record<string, DiscogsReleaseDetail> = {};
  const deadlineAt = Date.now() + RELEASE_BATCH_MAX_DURATION_MS;
  let incomplete = false;
  let retryAfterSeconds: number | undefined;

  const fetchAtIndex = async (index: number): Promise<void> => {
    if (index >= uniqueIds.length) {
      return;
    }

    if (Date.now() >= deadlineAt) {
      incomplete = true;
      return;
    }

    const releaseId = uniqueIds[index];

    if (!(releaseId && isValidDiscogsReleaseIdParam(releaseId))) {
      await fetchAtIndex(index + 1);
      return;
    }

    const releaseUrl = `https://api.discogs.com/releases/${releaseId}`;

    try {
      const { release: detail } = await fetchDiscogsReleaseRecord({
        releaseUrl,
        useAuthenticatedSession,
        ...definedProps({ accessToken, accessTokenSecret, throttleCaller }),
      });

      releases[releaseId] = detail as DiscogsReleaseDetail;
    } catch (error) {
      if (isDiscogsThrottleQueueError(error)) {
        incomplete = true;
        retryAfterSeconds = error.retryAfterSeconds;
        return;
      }

      if (getDiscogsApiErrorStatus(error) === 429) {
        incomplete = true;
        retryAfterSeconds = DISCOGS_THROTTLE_QUEUE_RETRY_AFTER_SECONDS;
      }
    }

    await fetchAtIndex(index + 1);
  };

  await fetchAtIndex(0);

  return definedProps({
    releases,
    incomplete,
    retryAfterSeconds,
  });
};
