import { describe, expect, it } from "@jest/globals";
import { buildPublicCrateJsonLd } from "src/utils/structuredData/buildPublicCrateJsonLd";

describe("buildPublicCrateJsonLd", () => {
  it("emits CollectionPage with release count", () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const jsonLd = buildPublicCrateJsonLd(crateId, {
      name: "Jazz picks",
      username: "crate-digger",
      releaseCount: 42,
    });

    const page = (jsonLd["@graph"] as Record<string, unknown>[])[0];
    expect(page?.["@type"]).toBe("CollectionPage");
    expect(page?.numberOfItems).toBe(42);
    expect(page?.url).toBe(`https://www.filtermydisco.gs/crate/${crateId}`);
    expect(page?.description).toBe(
      "Public crate by crate-digger on FilterMyDisco.gs",
    );
  });

  it("when username is missing, uses generic crate description copy", () => {
    const jsonLd = buildPublicCrateJsonLd(
      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      {
        name: "Anonymous crate",
        username: null,
        releaseCount: 3,
      },
    );

    const page = (jsonLd["@graph"] as Record<string, unknown>[])[0];
    expect(page?.description).toBe("Public crate on FilterMyDisco.gs");
  });

  it("when facet SEO is present, uses collection copy and keywords on CollectionPage", () => {
    const jsonLd = buildPublicCrateJsonLd(
      "bbbbbbbb-cccc-dddd-eeee-ffffffffffff",
      {
        name: "Night drives",
        username: "collector",
        releaseCount: 8,
        collectionDescription:
          "A collection rooted in Electronic with Ambient styles, on Vinyl, featuring Aphex Twin, with releases from 1992.",
        facetKeywords: ["Electronic", "Ambient", "Aphex Twin", '12"'],
      },
    );

    const page = (jsonLd["@graph"] as Record<string, unknown>[])[0];
    expect(page?.description).toContain("rooted in Electronic");
    expect(page?.keywords).toBe('Electronic, Ambient, Aphex Twin, 12"');
  });
});
