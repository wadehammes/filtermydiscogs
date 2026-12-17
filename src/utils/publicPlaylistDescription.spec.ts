import { describe, expect, it } from "@jest/globals";
import {
  normalizePlaylistPublicDescriptionForStorage,
  resolvePlaylistPublicShareMetaDescription,
} from "src/utils/publicPlaylistDescription";

describe("normalizePlaylistPublicDescriptionForStorage", () => {
  it("trims whitespace and returns null for empty strings", () => {
    expect(normalizePlaylistPublicDescriptionForStorage("  hello  ")).toBe(
      "hello",
    );
    expect(normalizePlaylistPublicDescriptionForStorage("   ")).toBeNull();
    expect(normalizePlaylistPublicDescriptionForStorage("")).toBeNull();
  });
});

describe("resolvePlaylistPublicShareMetaDescription", () => {
  it("uses the owner blurb when present", () => {
    expect(
      resolvePlaylistPublicShareMetaDescription(
        "Deep cuts from my 90s crate.",
        () => "fallback",
      ),
    ).toBe("Deep cuts from my 90s crate.");
  });

  it("falls back when the blurb is blank", () => {
    expect(
      resolvePlaylistPublicShareMetaDescription("   ", () => "fallback copy"),
    ).toBe("fallback copy");
  });

  it("when the blurb is blank and facet phrase is present, appends facets to the fallback", () => {
    const description = resolvePlaylistPublicShareMetaDescription(
      null,
      () => 'Public playlist "Mix" by dj with 4 tracks on site.',
      "A playlist rooted in Jazz.",
    );

    expect(description).toContain("Jazz");
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it("truncates long blurbs for meta tags", () => {
    const long = `${"a".repeat(200)} end`;

    expect(
      resolvePlaylistPublicShareMetaDescription(long, () => "fallback"),
    ).toHaveLength(160);
    expect(
      resolvePlaylistPublicShareMetaDescription(long, () => "fallback"),
    ).toMatch(/…$/);
  });
});
