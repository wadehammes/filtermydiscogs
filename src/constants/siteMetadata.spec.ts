import { afterEach, describe, expect, it } from "@jest/globals";
import {
  COLLECTION_FORMATS_PHRASE,
  DEFAULT_SITE_URL,
  PAGE_DESCRIPTIONS,
  SITE_DESCRIPTION,
  siteCanonicalUrl,
} from "src/constants/siteMetadata";

const META_DESCRIPTION_MAX_LENGTH = 160;

describe("siteMetadata", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
  });

  it("when NEXT_PUBLIC_SITE_URL is set, siteCanonicalUrl uses it for marketing paths", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://preview.example";

    expect(siteCanonicalUrl("/contact")).toBe(
      "https://preview.example/contact",
    );
    expect(siteCanonicalUrl("/")).toBe("https://preview.example");
  });

  it("when NEXT_PUBLIC_SITE_URL is unset, siteCanonicalUrl falls back to the default domain", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;

    expect(siteCanonicalUrl("/legal")).toBe(`${DEFAULT_SITE_URL}/legal`);
    expect(siteCanonicalUrl("contact")).toBe(`${DEFAULT_SITE_URL}/contact`);
  });

  it("when about copy references supported formats, uses the shared collection formats phrase", () => {
    expect(PAGE_DESCRIPTIONS.about).toContain(COLLECTION_FORMATS_PHRASE);
  });

  it("when marketing meta descriptions are set, they stay within search snippet limits", () => {
    expect(SITE_DESCRIPTION.length).toBeLessThanOrEqual(
      META_DESCRIPTION_MAX_LENGTH,
    );
    expect(PAGE_DESCRIPTIONS.about.length).toBeLessThanOrEqual(
      META_DESCRIPTION_MAX_LENGTH,
    );
  });
});
