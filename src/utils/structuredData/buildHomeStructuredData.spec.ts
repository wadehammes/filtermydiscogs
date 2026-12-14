import { describe, expect, it } from "@jest/globals";
import { buildHomeStructuredData } from "src/utils/structuredData/buildHomeStructuredData";

describe("buildHomeStructuredData", () => {
  it("when building home structured data, links Organization WebSite SoftwareApplication and WebPage in a graph", () => {
    const data = buildHomeStructuredData();
    const types = (data["@graph"] as Record<string, unknown>[]).map(
      (node) => node["@type"],
    );

    expect(types).toEqual([
      "Organization",
      "WebSite",
      "SoftwareApplication",
      "WebPage",
    ]);
    expect(data["@context"]).toBe("https://schema.org");
  });
});
