import { describe, expect, it } from "@jest/globals";
import { INDEXABLE_MARKETING_PAGE_ROBOTS } from "src/constants/siteMetadata";
import { buildMarketingPageMetadata } from "src/utils/buildMarketingPageMetadata";

describe("buildMarketingPageMetadata", () => {
  it("when building contact metadata, sets canonical and Open Graph URL to /contact", () => {
    const metadata = buildMarketingPageMetadata({
      path: "/contact",
      title: "Contact",
      description: "Reach the team.",
    });

    expect(metadata.alternates?.canonical).toBe(
      "https://www.filtermydisco.gs/contact",
    );
    expect(metadata.openGraph?.url).toBe(
      "https://www.filtermydisco.gs/contact",
    );
    expect(metadata.title).toBe("Contact | FilterMyDisco.gs");
    expect(metadata.robots).toEqual(INDEXABLE_MARKETING_PAGE_ROBOTS);
  });
});
