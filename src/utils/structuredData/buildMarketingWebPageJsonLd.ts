import type { IndexableMarketingRoutePath } from "src/constants/indexableMarketingRoutes";
import { siteCanonicalUrl } from "src/constants/siteMetadata";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

export type BuildMarketingWebPageJsonLdInput = {
  path: IndexableMarketingRoutePath;
  name: string;
  description: string;
};

export const buildMarketingWebPageNode = ({
  path,
  name,
  description,
}: BuildMarketingWebPageJsonLdInput): Record<string, unknown> => {
  const canonical = siteCanonicalUrl(path);
  const { website } = siteGraphIds();

  return {
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name,
    description,
    isPartOf: { "@id": website },
  };
};

export const buildMarketingWebPageJsonLd = (
  input: BuildMarketingWebPageJsonLdInput,
): Record<string, unknown> =>
  buildSchemaOrgGraph([buildMarketingWebPageNode(input)]);
