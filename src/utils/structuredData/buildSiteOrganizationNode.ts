import { ABOUT_SUPPORT_EMAIL } from "src/constants/about.constants";
import {
  SITE_GITHUB_URL,
  SITE_INSTAGRAM_URL,
  SITE_NAME,
  siteCanonicalUrl,
  siteLogoUrl,
} from "src/constants/siteMetadata";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

export const buildSiteOrganizationNode = () => {
  const { siteUrl, organization } = siteGraphIds();

  return {
    "@type": "Organization",
    "@id": organization,
    name: SITE_NAME,
    url: siteUrl,
    logo: siteLogoUrl(),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: ABOUT_SUPPORT_EMAIL,
      url: siteCanonicalUrl("/contact"),
    },
    sameAs: [SITE_GITHUB_URL, SITE_INSTAGRAM_URL],
  };
};
