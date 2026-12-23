import { describe, expect, it } from "@jest/globals";
import { INDEXABLE_MARKETING_ROUTES } from "src/constants/indexableMarketingRoutes";

describe("indexableMarketingRoutes", () => {
  it("lists every public marketing page that should appear in sitemap.xml", () => {
    expect(INDEXABLE_MARKETING_ROUTES.map((route) => route.path)).toEqual([
      "/",
      "/about",
      "/contact",
      "/faq",
      "/for-agents",
      "/legal",
    ]);
  });
});
