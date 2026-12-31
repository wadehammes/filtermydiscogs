import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { reportTaggedAppError } from "src/lib/sentry/reportTaggedAppError.server";
import { getMockedExport } from "src/tests/mocks/getMockedExport";

jest.mock("src/lib/sentry/reportTaggedAppError.server", () => ({
  reportTaggedAppError: jest.fn(),
}));

const mockReportTaggedAppError = getMockedExport<typeof reportTaggedAppError>(
  "src/lib/sentry/reportTaggedAppError.server",
  "reportTaggedAppError",
);

describe("reportApiRouteFailure", () => {
  let reportApiRouteFailure: typeof import("src/lib/sentry/reportApiRouteFailure").reportApiRouteFailure;

  beforeAll(async () => {
    ({ reportApiRouteFailure } = await import(
      "src/lib/sentry/reportApiRouteFailure"
    ));
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("when status is 4xx, does not report", () => {
    reportApiRouteFailure("/api/crates", new Error("nope"), { status: 404 });

    expect(mockReportTaggedAppError).not.toHaveBeenCalled();
  });

  it("when alsoReportStatuses includes 401, reports discogs-proxy consumer auth failures", () => {
    const error = new Error("Discogs consumer rejected");

    reportApiRouteFailure("discogs-proxy", error, {
      status: 401,
      alsoReportStatuses: [401, 403],
      extra: { releaseId: "30354314", publicShare: true },
    });

    expect(mockReportTaggedAppError).toHaveBeenCalledWith(
      {
        "api.route": "discogs-proxy",
        httpStatus: "401",
        "user.visible": "false",
      },
      error,
      {
        extra: {
          releaseId: "30354314",
          publicShare: true,
          httpStatus: 401,
        },
      },
    );
  });

  it("when status is 5xx and Resend reports an unverified sender policy error, does not report", () => {
    reportApiRouteFailure(
      "/api/auth/callback",
      new Error(
        "The associated domain with your API key is not verified. Please, create a new API key with full access or with a verified domain.",
      ),
      { status: 500 },
    );

    expect(mockReportTaggedAppError).not.toHaveBeenCalled();
  });

  it("when status is 5xx and the error is a transient outbound delivery failure, does not report", () => {
    const headersTimeout = new Error('HTTP/2: "headers timeout after 300000"');
    const fetchFailed = new Error("fetch failed", { cause: headersTimeout });

    reportApiRouteFailure("/api/public/contact", fetchFailed, { status: 500 });

    expect(mockReportTaggedAppError).not.toHaveBeenCalled();
  });

  it("when status is 503 and the error is a transient database connection failure, does not report", () => {
    reportApiRouteFailure(
      "/api/tracks/stats",
      new Error("Connection terminated due to connection timeout"),
      {
        status: 503,
        extra: { code: "DB_CONNECTION_ERROR" },
      },
    );

    expect(mockReportTaggedAppError).not.toHaveBeenCalled();
  });

  it("when status is 5xx, tags api route, httpStatus, and user.visible false", () => {
    const error = new Error("db down");

    reportApiRouteFailure("/api/crates/[id]", error, {
      status: 503,
      extra: { code: "DB_CONNECTION_ERROR" },
    });

    expect(mockReportTaggedAppError).toHaveBeenCalledWith(
      {
        "api.route": "/api/crates/[id]",
        httpStatus: "503",
        "user.visible": "false",
      },
      error,
      {
        extra: {
          code: "DB_CONNECTION_ERROR",
          httpStatus: 503,
        },
      },
    );
  });
});
