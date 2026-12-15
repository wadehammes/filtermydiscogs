import {
  type BuildDiscogsProxyErrorPayloadParams,
  DISCOGS_PROXY_RELEASE_AUTH_FAILURE_STATUSES,
  DISCOGS_THROTTLE_QUEUE_BUSY_MESSAGE,
  discogsRateLimitResponseInit,
  discogsThrottleQueueResponseInit,
  getDiscogsApiErrorStatus,
  getDiscogsProxyErrorMessage,
  isDiscogsThrottleQueueError,
  mapDiscogsUpstreamToProxyStatus,
} from "src/lib/discogsApiError";
import { reportApiRouteFailure } from "src/lib/sentry/reportApiRouteFailure";

export type { DiscogsApiError } from "src/lib/discogsApiError";
export {
  DISCOGS_RATE_LIMIT_RETRY_AFTER_SECONDS,
  DISCOGS_THROTTLE_QUEUE_BUSY_MESSAGE,
  DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE,
  discogsRateLimitResponseInit,
  getDiscogsApiErrorStatus,
  getDiscogsRateLimitRetryAfterSeconds,
  isDiscogsFetchTimeoutError,
  isDiscogsInvalidTokenStatus,
  isDiscogsReleaseProxyCredentialFallbackStatus,
  mapDiscogsUpstreamToProxyStatus,
  resolveDiscogsVerificationFailureStatus,
} from "src/lib/discogsApiError";

export const buildDiscogsProxyErrorPayload = ({
  error,
  fallbackMessage,
  reportReleaseProxyAuthFailure = false,
  sentryExtra,
}: BuildDiscogsProxyErrorPayloadParams): {
  body: { details?: string; error: string };
  status: number;
  rateLimitInit?: ReturnType<typeof discogsRateLimitResponseInit>;
} => {
  if (isDiscogsThrottleQueueError(error)) {
    const throttleInit = discogsThrottleQueueResponseInit(error);

    return {
      body: { error: DISCOGS_THROTTLE_QUEUE_BUSY_MESSAGE },
      status: throttleInit.status,
      rateLimitInit: { headers: throttleInit.headers },
    };
  }

  const errorMessage = error instanceof Error ? error.message : fallbackMessage;
  const upstreamStatus = getDiscogsApiErrorStatus(error);
  const status = mapDiscogsUpstreamToProxyStatus(upstreamStatus, errorMessage);
  const message = getDiscogsProxyErrorMessage(status, fallbackMessage);

  const body: { details?: string; error: string } = { error: message };
  if (process.env.NODE_ENV === "development") {
    body.details = errorMessage;
  }

  const publicShareRequest = sentryExtra?.publicShare === true;
  const alsoReportStatuses =
    reportReleaseProxyAuthFailure &&
    !publicShareRequest &&
    (status === 401 || status === 403)
      ? DISCOGS_PROXY_RELEASE_AUTH_FAILURE_STATUSES
      : undefined;

  reportApiRouteFailure("discogs-proxy", error, {
    status,
    extra: { fallbackMessage, ...sentryExtra },
    ...(alsoReportStatuses !== undefined ? { alsoReportStatuses } : {}),
  });

  return {
    body,
    status,
    ...(status === 429
      ? { rateLimitInit: discogsRateLimitResponseInit(error) }
      : {}),
  };
};
