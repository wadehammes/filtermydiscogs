import "server-only";

import type { DiscogsThrottleCaller } from "src/constants/discogsThrottleCaller.constants";
import {
  getDiscogsApiErrorStatus,
  isDiscogsReleaseProxyCredentialFallbackStatus,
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

export type FetchDiscogsReleaseRecordResult = {
  release: unknown;
  usedAuthenticatedSession: boolean;
};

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
>): Promise<FetchDiscogsReleaseRecordResult> => {
  if (useAuthenticatedSession && accessToken && accessTokenSecret) {
    try {
      const release = skipDiscogsThrottle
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

      return { release, usedAuthenticatedSession: true };
    } catch (error) {
      const status = getDiscogsApiErrorStatus(error);
      if (
        authenticatedRequestOnly ||
        !isDiscogsReleaseProxyCredentialFallbackStatus(status)
      ) {
        throw error;
      }
    }
  }

  const release = skipDiscogsThrottle
    ? await discogsOAuthService.makeConsumerRequest(releaseUrl, "GET", {
        skipThrottle: true,
      })
    : await discogsOAuthService.makeConsumerRequest(releaseUrl, "GET");

  return { release, usedAuthenticatedSession: false };
};

export const fetchDiscogsReleaseRecord = async (
  params: FetchDiscogsReleaseRecordParams,
): Promise<FetchDiscogsReleaseRecordResult> => {
  const { throttleCaller, ...rest } = params;

  if (throttleCaller) {
    return runWithDiscogsThrottleCaller(throttleCaller, () =>
      fetchDiscogsReleaseRecordInner(rest),
    );
  }

  return fetchDiscogsReleaseRecordInner(rest);
};

export type VerifiedDiscogsOAuthCredentials = {
  accessToken: string;
  accessTokenSecret: string;
};

export type FetchDiscogsReleaseRecordForPublicShareParams = {
  releaseUrl: string;
  throttleCaller?: DiscogsThrottleCaller | undefined;
  skipDiscogsThrottle?: boolean | undefined;
  verifiedOAuth?: VerifiedDiscogsOAuthCredentials | undefined;
  resolveVerifiedOAuth?:
    | (() => Promise<VerifiedDiscogsOAuthCredentials | undefined>)
    | undefined;
};

export type FetchDiscogsReleaseRecordForPublicShareResult = {
  release: unknown;
  usedAuthenticatedSession: boolean;
};

export const readPublicShareServerOAuthFromEnv = ():
  | VerifiedDiscogsOAuthCredentials
  | undefined => {
  const accessToken =
    process.env.DISCOGS_PUBLIC_SHARE_ACCESS_TOKEN?.trim() ?? "";
  const accessTokenSecret =
    process.env.DISCOGS_PUBLIC_SHARE_ACCESS_TOKEN_SECRET?.trim() ?? "";

  if (!(accessToken && accessTokenSecret)) {
    return undefined;
  }

  return { accessToken, accessTokenSecret };
};

const resolveVerifiedOAuthForPublicShareFallback = async ({
  verifiedOAuth,
  resolveVerifiedOAuth,
}: Pick<
  FetchDiscogsReleaseRecordForPublicShareParams,
  "verifiedOAuth" | "resolveVerifiedOAuth"
>): Promise<VerifiedDiscogsOAuthCredentials | undefined> => {
  if (verifiedOAuth !== undefined) {
    return verifiedOAuth;
  }

  if (resolveVerifiedOAuth !== undefined) {
    const fromSession = await resolveVerifiedOAuth();
    if (fromSession) {
      return fromSession;
    }
  }

  return readPublicShareServerOAuthFromEnv();
};

export const fetchDiscogsReleaseRecordForPublicShare = async ({
  releaseUrl,
  throttleCaller,
  skipDiscogsThrottle,
  verifiedOAuth,
  resolveVerifiedOAuth,
}: FetchDiscogsReleaseRecordForPublicShareParams): Promise<FetchDiscogsReleaseRecordForPublicShareResult> => {
  try {
    const { release, usedAuthenticatedSession } =
      await fetchDiscogsReleaseRecord({
        releaseUrl,
        useAuthenticatedSession: false,
        throttleCaller,
        skipDiscogsThrottle,
      });

    return { release, usedAuthenticatedSession };
  } catch (consumerError) {
    const status = getDiscogsApiErrorStatus(consumerError);
    if (!isDiscogsReleaseProxyCredentialFallbackStatus(status)) {
      throw consumerError;
    }

    const oauthForFallback = await resolveVerifiedOAuthForPublicShareFallback({
      verifiedOAuth,
      resolveVerifiedOAuth,
    });

    if (!oauthForFallback) {
      throw consumerError;
    }

    return fetchDiscogsReleaseRecord({
      releaseUrl,
      useAuthenticatedSession: true,
      accessToken: oauthForFallback.accessToken,
      accessTokenSecret: oauthForFallback.accessTokenSecret,
      throttleCaller,
      skipDiscogsThrottle,
      authenticatedRequestOnly: true,
    });
  }
};
