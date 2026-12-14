import {
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_GITHUB_URL,
  SITE_INSTAGRAM_URL,
  SITE_NAME,
} from "src/constants/siteMetadata";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";
import { buildSiteOrganizationNode } from "src/utils/structuredData/buildSiteOrganizationNode";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

export const buildHomeStructuredData = () => {
  const { siteUrl, website, organization } = siteGraphIds();
  const organizationNode = buildSiteOrganizationNode();

  return buildSchemaOrgGraph([
    organizationNode,
    {
      "@type": "WebSite",
      "@id": website,
      name: SITE_NAME,
      url: siteUrl,
      description: SITE_DESCRIPTION,
      publisher: { "@id": organization },
    },
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: siteUrl,
      description: SITE_DESCRIPTION,
      applicationCategory: "MusicApplication",
      operatingSystem: "Web",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      author: { "@id": organization },
      sameAs: [SITE_GITHUB_URL, SITE_INSTAGRAM_URL],
    },
    {
      "@type": "WebPage",
      "@id": `${siteUrl}#webpage`,
      url: siteUrl,
      name: SITE_DEFAULT_TITLE,
      description: SITE_DESCRIPTION,
      isPartOf: { "@id": website },
    },
  ]);
};
