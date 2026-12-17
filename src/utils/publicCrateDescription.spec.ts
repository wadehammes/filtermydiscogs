import { describe, expect, it } from "@jest/globals";
import { resolvePublicCrateShareMetaDescription } from "src/utils/publicCrateDescription";

describe("resolvePublicCrateShareMetaDescription", () => {
  it("when facet phrase is present, appends and truncates to max length", () => {
    const base =
      'Public crate "Weekend" by dj with 12 releases on FilterMyDisco.gs.';
    const facet = "Genres: Jazz, Soul. Styles: Deep House.";

    const description = resolvePublicCrateShareMetaDescription(
      base,
      facet,
      120,
    );

    expect(description.length).toBeLessThanOrEqual(120);
    expect(description.startsWith(base.slice(0, 40))).toBe(true);
  });

  it("when facet phrase is empty, returns truncated base only", () => {
    const base = "Short base.";

    expect(resolvePublicCrateShareMetaDescription(base, null)).toBe(base);
    expect(resolvePublicCrateShareMetaDescription(base, "   ")).toBe(base);
  });

  it("when combined copy exceeds max length, ends with an ellipsis", () => {
    const base = "A".repeat(80);
    const facet = "B".repeat(80);

    const description = resolvePublicCrateShareMetaDescription(
      base,
      facet,
      100,
    );

    expect(description.length).toBe(100);
    expect(description.endsWith("…")).toBe(true);
  });
});
