import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { shouldCaptureTaggedAppError } from "src/lib/sentry/shouldCaptureTaggedAppError";

describe("shouldCaptureTaggedAppError", () => {
  it("when gateHttpStatusFromError is set, skips ApiFetchError 4xx", () => {
    expect(
      shouldCaptureTaggedAppError(new ApiFetchError(400, "Invalid layout"), {
        gateHttpStatusFromError: true,
      }),
    ).toBe(false);
  });

  it("when gateHttpStatusFromError is set, allows ApiFetchError 5xx", () => {
    expect(
      shouldCaptureTaggedAppError(
        new ApiFetchError(503, "Crate layout is unavailable"),
        { gateHttpStatusFromError: true },
      ),
    ).toBe(true);
  });

  it("when gateHttpStatusFromError is set, still captures errors without HTTP status", () => {
    expect(
      shouldCaptureTaggedAppError(new Error("network"), {
        gateHttpStatusFromError: true,
      }),
    ).toBe(true);
  });
});
