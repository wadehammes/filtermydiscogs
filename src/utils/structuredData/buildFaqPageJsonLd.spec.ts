import { describe, expect, it } from "@jest/globals";
import { SITE_FAQ_ENTRIES } from "src/constants/faq.constants";
import { buildFaqPageJsonLd } from "src/utils/structuredData/buildFaqPageJsonLd";

const graphNode = (jsonLd: Record<string, unknown>, index: number) => {
  const graph = jsonLd["@graph"] as Record<string, unknown>[];
  const node = graph[index];
  if (!node) {
    throw new Error(`expected graph node at index ${index}`);
  }
  return node;
};

describe("buildFaqPageJsonLd", () => {
  it("maps every FAQ entry to Question and acceptedAnswer nodes in an @graph", () => {
    const jsonLd = buildFaqPageJsonLd(SITE_FAQ_ENTRIES);
    const faqPage = graphNode(jsonLd, 1);
    const mainEntity = faqPage.mainEntity as Record<string, unknown>[];
    const firstEntry = SITE_FAQ_ENTRIES[0];
    if (!firstEntry) {
      throw new Error("expected at least one FAQ fixture entry");
    }

    const webpage = graphNode(jsonLd, 0);
    expect(webpage["@type"]).toBe("WebPage");
    expect(webpage.mainEntity).toEqual({
      "@id": "https://www.filtermydisco.gs/faq#faqpage",
    });
    expect(faqPage["@type"]).toBe("FAQPage");
    expect(faqPage["@id"]).toBe("https://www.filtermydisco.gs/faq#faqpage");
    expect(mainEntity).toHaveLength(SITE_FAQ_ENTRIES.length);
    expect(mainEntity[0]).toEqual({
      "@type": "Question",
      name: firstEntry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: firstEntry.answer,
      },
    });
  });
});
