import { PRIVATE_PAGE_ROBOTS, sitePageTitle } from "src/constants/siteMetadata";
import { getPublicShareUnavailableMetadata } from "src/lib/public-share-unavailable-metadata.server";

describe("getPublicShareUnavailableMetadata", () => {
  it("returns noindex metadata for an unavailable crate share", () => {
    const metadata = getPublicShareUnavailableMetadata("crate");

    expect(metadata.robots).toEqual(PRIVATE_PAGE_ROBOTS);
    expect(metadata.title).toBe(sitePageTitle("Public crate unavailable"));
    expect(metadata.description).toMatch(/isn't available/i);
    expect(metadata.twitter).toEqual({
      card: "summary_large_image",
      title: sitePageTitle("Public crate unavailable"),
      description: metadata.description,
    });
  });

  it("returns noindex metadata for an unavailable playlist share", () => {
    const metadata = getPublicShareUnavailableMetadata("playlist");

    expect(metadata.robots).toEqual(PRIVATE_PAGE_ROBOTS);
    expect(metadata.title).toBe(sitePageTitle("Public playlist unavailable"));
  });
});
