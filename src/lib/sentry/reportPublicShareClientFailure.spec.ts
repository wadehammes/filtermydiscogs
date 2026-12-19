import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { getMockedExport } from "src/tests/mocks/getMockedExport";

jest.mock("src/lib/sentry/reportTaggedAppError.client", () => ({
  reportTaggedAppError: jest.fn(),
}));

const mockReportTaggedAppError = getMockedExport<
  typeof import("src/lib/sentry/reportTaggedAppError.client").reportTaggedAppError
>("src/lib/sentry/reportTaggedAppError.client", "reportTaggedAppError");

describe("reportPublicShareClientFailure", () => {
  beforeEach(() => {
    mockReportTaggedAppError.mockClear();
  });

  it("tags public playlist background enrich failures for Sentry", async () => {
    const { reportPublicShareClientFailure } = await import(
      "src/lib/sentry/reportPublicShareClientFailure"
    );
    const error = new Error("network");

    reportPublicShareClientFailure(
      "public_playlist",
      "background_enrich",
      error,
      { playlistId: "pl-1" },
    );

    expect(mockReportTaggedAppError).toHaveBeenCalledWith(
      expect.objectContaining({
        "public_share.surface": "public_playlist",
        "public_share.operation": "background_enrich",
      }),
      error,
      expect.objectContaining({
        gateHttpStatusFromError: true,
        extra: { playlistId: "pl-1" },
      }),
    );
  });
});
