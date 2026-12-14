import type { SiteFaqEntry } from "src/constants/faq.constants";
import {
  PAGE_DESCRIPTIONS,
  siteCanonicalUrl,
  sitePageTitle,
} from "src/constants/siteMetadata";
import { buildMarketingWebPageNode } from "src/utils/structuredData/buildMarketingWebPageJsonLd";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";

export const buildFaqPageNode = (
  entries: readonly SiteFaqEntry[],
): Record<string, unknown> => ({
  "@type": "FAQPage",
  "@id": `${siteCanonicalUrl("/faq")}#faqpage`,
  mainEntity: entries.map((entry) => ({
    "@type": "Question",
    name: entry.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: entry.answer,
    },
  })),
});

export const buildFaqPageJsonLd = (
  entries: readonly SiteFaqEntry[],
): Record<string, unknown> => {
  const faqPageId = `${siteCanonicalUrl("/faq")}#faqpage`;

  return buildSchemaOrgGraph([
    {
      ...buildMarketingWebPageNode({
        path: "/faq",
        name: sitePageTitle("FAQ"),
        description: PAGE_DESCRIPTIONS.faq,
      }),
      mainEntity: { "@id": faqPageId },
    },
    { ...buildFaqPageNode(entries), "@id": faqPageId },
  ]);
};
