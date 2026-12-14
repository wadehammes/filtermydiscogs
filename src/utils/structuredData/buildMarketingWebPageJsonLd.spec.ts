import { describe, expect, it } from "@jest/globals";
import { buildMarketingWebPageJsonLd } from "src/utils/structuredData/buildMarketingWebPageJsonLd";
import { SCHEMA_ORG_CONTEXT } from "src/utils/structuredData/buildSchemaOrgGraph";

const graphNode = (jsonLd: Record<string, unknown>, index = 0) => {
  const graph = jsonLd["@graph"] as Record<string, unknown>[];
  const node = graph[index];
  if (!node) {
    throw new Error(`expected graph node at index ${index}`);
  }
  return node;
};

describe("buildMarketingWebPageJsonLd", () => {
  it("links About to the site WebSite graph id", () => {
    const jsonLd = buildMarketingWebPageJsonLd({
      path: "/about",
      name: "About FilterMyDisco.gs",
      description: "Story and support links.",
    });
    const webpage = graphNode(jsonLd);

    expect(jsonLd["@context"]).toBe(SCHEMA_ORG_CONTEXT);
    expect(webpage["@type"]).toBe("WebPage");
    expect(webpage.url).toBe("https://www.filtermydisco.gs/about");
    expect(webpage.isPartOf).toEqual({
      "@id": "https://www.filtermydisco.gs#website",
    });
  });
});
