import { describe, expect, it } from "@jest/globals";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

describe("siteGraphIds", () => {
  it("when the metadata site URL has no trailing slash, returns stable organization and website fragment ids", () => {
    const ids = siteGraphIds();

    expect(ids.siteUrl).toBe("https://www.filtermydisco.gs");
    expect(ids.organization).toBe("https://www.filtermydisco.gs#organization");
    expect(ids.website).toBe("https://www.filtermydisco.gs#website");
  });
});
