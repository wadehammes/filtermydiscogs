import { describe, expect, it } from "@jest/globals";
import { shouldIncludeSetListCatalogInInterpretRequest } from "src/utils/shouldIncludeSetListCatalogInInterpretRequest";

describe("shouldIncludeSetListCatalogInInterpretRequest", () => {
  it("when prompt is a filter browse brief, returns false", () => {
    expect(
      shouldIncludeSetListCatalogInInterpretRequest("Show me techno from 2018"),
    ).toBe(false);
  });

  it("when prompt is a set-list brief, returns true", () => {
    expect(
      shouldIncludeSetListCatalogInInterpretRequest(
        "90 min DJ set for a basement bar",
      ),
    ).toBe(true);
  });

  it("when mode is ambiguous, returns true so catalog is available if server chooses setList", () => {
    expect(
      shouldIncludeSetListCatalogInInterpretRequest(
        "Soul and disco records that feel like summer",
      ),
    ).toBe(true);
  });
});
