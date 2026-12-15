import "server-only";

import type { DiscogsThrottleCaller } from "src/constants/discogsThrottleCaller.constants";
import {
  getDiscogsApiErrorStatus,
  isDiscogsInvalidTokenStatus,
} from "src/lib/discogs-api-error";
import { runWithDiscogsThrottleCaller } from "src/lib/discogs-throttle-caller";
import { discogsOAuthService } from "src/services/discogs-oauth.service";

export interface FetchDiscogsReleaseRecordParams {
  releaseUrl: string;
  useAuthenticatedSession: boolean;
  accessToken?: string | undefined;
  accessTokenSecret?: string | undefined;
  throttleCaller?: DiscogsThrottleCaller | undefined;
  skipDiscogsThrottle?: boolean | undefined;
  authenticatedRequestOnly?: boolean | undefined;
}

const fetchDiscogsReleaseRecordInner = async ({
  releaseUrl,
  useAuthenticatedSession,
  accessToken,
  accessTokenSecret,
  skipDiscogsThrottle,
  authenticatedRequestOnly,
}: Omit<
  FetchDiscogsReleaseRecordParams,
  "throttleCaller"
>): Promise<unknown> => {
  if (useAuthenticatedSession && accessToken && accessTokenSecret) {
    try {
      return skipDiscogsThrottle
        ? await discogsOAuthService.makeAuthenticatedRequest(
            releaseUrl,
            accessToken,
            accessTokenSecret,
            "GET",
            {},
            { skipThrottle: true },
          )
        : await discogsOAuthService.makeAuthenticatedRequest(
            releaseUrl,
            accessToken,
            accessTokenSecret,
          );
    } catch (error) {
      const status = getDiscogsApiErrorStatus(error);
      const releaseMissingOrRejectedToken =
        status === 404 || isDiscogsInvalidTokenStatus(status);
      if (authenticatedRequestOnly || !releaseMissingOrRejectedToken) {
        throw error;
      }
    }
  }

  return skipDiscogsThrottle
    ? discogsOAuthService.makeConsumerRequest(releaseUrl, "GET", {
        skipThrottle: true,
      })
    : discogsOAuthService.makeConsumerRequest(releaseUrl, "GET");
};

export const fetchDiscogsReleaseRecord = async (
  params: FetchDiscogsReleaseRecordParams,
): Promise<unknown> => {
  const { throttleCaller, ...rest } = params;

  if (throttleCaller) {
    return runWithDiscogsThrottleCaller(throttleCaller, () =>
      fetchDiscogsReleaseRecordInner(rest),
    );
  }

  return fetchDiscogsReleaseRecordInner(rest);
};

export type FetchDiscogsReleaseRecordForPublicShareParams = {
  releaseUrl: string;
  throttleCaller?: DiscogsThrottleCaller | undefined;
  skipDiscogsThrottle?: boolean | undefined;
  verifiedOAuth?: { accessToken: string; accessTokenSecret: string };
};

export type FetchDiscogsReleaseRecordForPublicShareResult = {
  release: unknown;
  usedAuthenticatedSession: boolean;
};

const shouldFallbackToOAuthAfterConsumerFailure = (
  status: number | undefined,
): boolean => status === 404 || isDiscogsInvalidTokenStatus(status);

export const fetchDiscogsReleaseRecordForPublicShare = async ({
  releaseUrl,
  throttleCaller,
  skipDiscogsThrottle,
  verifiedOAuth,
}: FetchDiscogsReleaseRecordForPublicShareParams): Promise<FetchDiscogsReleaseRecordForPublicShareResult> => {
  try {
    const release = await fetchDiscogsReleaseRecord({
      releaseUrl,
      useAuthenticatedSession: false,
      throttleCaller,
      skipDiscogsThrottle,
    });
    return { release, usedAuthenticatedSession: false };
  } catch (consumerError) {
    const status = getDiscogsApiErrorStatus(consumerError);
    if (!(verifiedOAuth && shouldFallbackToOAuthAfterConsumerFailure(status))) {
      throw consumerError;
    }

    const release = await fetchDiscogsReleaseRecord({
      releaseUrl,
      useAuthenticatedSession: true,
      accessToken: verifiedOAuth.accessToken,
      accessTokenSecret: verifiedOAuth.accessTokenSecret,
      throttleCaller,
      skipDiscogsThrottle,
      authenticatedRequestOnly: true,
    });
    return { release, usedAuthenticatedSession: true };
  }
};
