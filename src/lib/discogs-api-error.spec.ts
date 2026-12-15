import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { DiscogsThrottleQueueError } from "src/lib/discogsThrottleQueueError";
import type { reportApiRouteFailure } from "src/lib/sentry/reportApiRouteFailure";
import { getMockedExport } from "src/tests/mocks/getMockedExport";

jest.mock("src/lib/sentry/reportApiRouteFailure", () => ({
  reportApiRouteFailure: jest.fn(),
}));

const mockReportApiRouteFailure = getMockedExport<typeof reportApiRouteFailure>(
  "src/lib/sentry/reportApiRouteFailure",
  "reportApiRouteFailure",
);

describe("discogs-api-error", () => {
  let buildDiscogsProxyErrorPayload: typeof import("./discogs-api-error").buildDiscogsProxyErrorPayload;
  let DISCOGS_RATE_LIMIT_RETRY_AFTER_SECONDS: typeof import("./discogs-api-error").DISCOGS_RATE_LIMIT_RETRY_AFTER_SECONDS;
  let DISCOGS_THROTTLE_QUEUE_BUSY_MESSAGE: typeof import("./discogs-api-error").DISCOGS_THROTTLE_QUEUE_BUSY_MESSAGE;
  let DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE: typeof import("./discogs-api-error").DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE;
  let getDiscogsRateLimitRetryAfterSeconds: typeof import("./discogs-api-error").getDiscogsRateLimitRetryAfterSeconds;
  let mapDiscogsUpstreamToProxyStatus: typeof import("./discogs-api-error").mapDiscogsUpstreamToProxyStatus;

  beforeAll(async () => {
    ({
      buildDiscogsProxyErrorPayload,
      DISCOGS_RATE_LIMIT_RETRY_AFTER_SECONDS,
      DISCOGS_THROTTLE_QUEUE_BUSY_MESSAGE,
      DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE,
      getDiscogsRateLimitRetryAfterSeconds,
      mapDiscogsUpstreamToProxyStatus,
    } = await import("./discogs-api-error"));
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("returns upstream retry-after seconds when present on the error", () => {
    const error = Object.assign(new Error("Too many requests"), {
      status: 429,
      retryAfterSeconds: 30,
    });

    expect(getDiscogsRateLimitRetryAfterSeconds(error)).toBe(30);
  });

  it("maps upstream Discogs 5xx to 502 for app proxies", () => {
    expect(mapDiscogsUpstreamToProxyStatus(500, "Internal Server Error")).toBe(
      502,
    );
    expect(mapDiscogsUpstreamToProxyStatus(503, "Service Unavailable")).toBe(
      502,
    );
    expect(mapDiscogsUpstreamToProxyStatus(429, "Too many requests")).toBe(429);
    expect(mapDiscogsUpstreamToProxyStatus(undefined, "network")).toBe(500);
  });

  it("when the Discogs throttle queue times out, returns 503 with Retry-After and no generic 500", () => {
    expect(
      buildDiscogsProxyErrorPayload({
        error: new DiscogsThrottleQueueError(),
        fallbackMessage: "Failed to fetch collection",
      }),
    ).toEqual({
      body: { error: DISCOGS_THROTTLE_QUEUE_BUSY_MESSAGE },
      status: 503,
      rateLimitInit: { headers: { "Retry-After": "5" } },
    });
  });

  it("when reportReleaseProxyAuthFailure is set and publicShare is true, does not report 401 to Sentry", () => {
    const unauthorizedError = Object.assign(
      new Error("You must authenticate to access this resource."),
      { status: 401 },
    );

    buildDiscogsProxyErrorPayload({
      error: unauthorizedError,
      fallbackMessage: "Failed to fetch release",
      reportReleaseProxyAuthFailure: true,
      sentryExtra: { releaseId: "30354314", publicShare: true },
    });

    expect(mockReportApiRouteFailure).toHaveBeenCalledWith(
      "discogs-proxy",
      unauthorizedError,
      expect.objectContaining({
        status: 401,
        extra: expect.objectContaining({
          releaseId: "30354314",
          publicShare: true,
        }),
      }),
    );
    expect(mockReportApiRouteFailure.mock.calls[0]?.[2]).not.toHaveProperty(
      "alsoReportStatuses",
    );
  });

  it("when reportReleaseProxyAuthFailure is set and publicShare is false, reports 401 to Sentry", () => {
    const unauthorizedError = Object.assign(
      new Error("You must authenticate to access this resource."),
      { status: 401 },
    );

    buildDiscogsProxyErrorPayload({
      error: unauthorizedError,
      fallbackMessage: "Failed to fetch release",
      reportReleaseProxyAuthFailure: true,
      sentryExtra: { releaseId: "30354314", publicShare: false },
    });

    expect(mockReportApiRouteFailure).toHaveBeenCalledWith(
      "discogs-proxy",
      unauthorizedError,
      expect.objectContaining({
        status: 401,
        alsoReportStatuses: [401, 403],
        extra: expect.objectContaining({
          releaseId: "30354314",
          publicShare: false,
        }),
      }),
    );
  });

  it("builds proxy error payloads for release-style routes", () => {
    const upstreamError = Object.assign(new Error("Internal Server Error"), {
      status: 500,
    });

    expect(
      buildDiscogsProxyErrorPayload({
        error: upstreamError,
        fallbackMessage: "Failed to fetch release",
      }),
    ).toEqual({
      body: { error: DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE },
      status: 502,
    });
  });

  it("falls back to the default retry-after when upstream value is missing", () => {
    const error = Object.assign(new Error("Too many requests"), {
      status: 429,
    });

    expect(getDiscogsRateLimitRetryAfterSeconds(error)).toBe(
      DISCOGS_RATE_LIMIT_RETRY_AFTER_SECONDS,
    );
  });
});
