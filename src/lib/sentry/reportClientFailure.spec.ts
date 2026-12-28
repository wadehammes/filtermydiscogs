import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import type { reportTaggedAppError } from "src/lib/sentry/reportTaggedAppError.client";
import { getMockedExport } from "src/tests/mocks/getMockedExport";

jest.mock("src/lib/sentry/reportTaggedAppError.client", () => ({
  reportTaggedAppError: jest.fn(),
}));

const mockReportTaggedAppError = getMockedExport<typeof reportTaggedAppError>(
  "src/lib/sentry/reportTaggedAppError.client",
  "reportTaggedAppError",
);

describe("reportClientFailure", () => {
  let reportClientFailure: typeof import("src/lib/sentry/reportClientFailure").reportClientFailure;

  beforeAll(async () => {
    ({ reportClientFailure } = await import(
      "src/lib/sentry/reportClientFailure"
    ));
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("tags error_boundary failures as user-visible", () => {
    const error = new Error("render blew up");

    reportClientFailure("error_boundary", error, { logLabel: "page" });

    expect(mockReportTaggedAppError).toHaveBeenCalledWith(
      {
        "client.domain": "error_boundary",
        "user.visible": "true",
      },
      error,
      expect.objectContaining({
        gateHttpStatusFromError: true,
        extra: { logLabel: "page" },
      }),
    );
  });

  it("when ApiFetchError is 5xx, captures crate failures as user-visible", () => {
    const error = new ApiFetchError(503, "Crate layout is unavailable");

    reportClientFailure("crate", error, {
      toastTitle: "Failed to update crate layout",
    });

    expect(mockReportTaggedAppError).toHaveBeenCalledWith(
      {
        "client.domain": "crate",
        "user.visible": "true",
      },
      error,
      expect.objectContaining({
        gateHttpStatusFromError: true,
        extra: { toastTitle: "Failed to update crate layout" },
      }),
    );
  });

  it("when error is not an Error instance, still reports", () => {
    reportClientFailure("error_boundary", "plain failure", {
      logLabel: "page",
    });

    expect(mockReportTaggedAppError).toHaveBeenCalledWith(
      {
        "client.domain": "error_boundary",
        "user.visible": "true",
      },
      "plain failure",
      expect.objectContaining({
        gateHttpStatusFromError: true,
        extra: { logLabel: "page" },
      }),
    );
  });

  it("when React DOM removeChild mismatch has no app frames, does not report", () => {
    const error = new DOMException(
      "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.",
      "NotFoundError",
    );

    reportClientFailure("error_boundary", error, { logLabel: "collection" });

    expect(mockReportTaggedAppError).not.toHaveBeenCalled();
  });

  it("tags dashboard segment failures as not user-visible by default", () => {
    reportClientFailure("dashboard", new Error("value"), {
      segment: "collection_value",
    });

    expect(mockReportTaggedAppError).toHaveBeenCalledWith(
      expect.objectContaining({
        "client.domain": "dashboard",
        "user.visible": "false",
      }),
      expect.any(Error),
      expect.any(Object),
    );
  });
});
