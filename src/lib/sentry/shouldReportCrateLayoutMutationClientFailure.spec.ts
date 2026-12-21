import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { CRATE_LAYOUT_UNAVAILABLE_ERROR } from "src/constants/crate";
import { shouldReportCrateLayoutMutationClientFailure } from "src/lib/sentry/shouldReportCrateLayoutMutationClientFailure";

describe("shouldReportCrateLayoutMutationClientFailure", () => {
  it("when the layout migration 503 message matches, skips client Sentry", () => {
    expect(
      shouldReportCrateLayoutMutationClientFailure(
        new ApiFetchError(503, CRATE_LAYOUT_UNAVAILABLE_ERROR),
      ),
    ).toBe(false);
  });

  it("when another crate 5xx fails, still reports client Sentry", () => {
    expect(
      shouldReportCrateLayoutMutationClientFailure(
        new ApiFetchError(503, "Database temporarily unavailable"),
      ),
    ).toBe(true);
  });
});
