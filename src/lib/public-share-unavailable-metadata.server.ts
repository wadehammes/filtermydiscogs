import type { Metadata } from "next";
import {
  type PublicShareUnavailableKind,
  publicShareUnavailableMetadataDescription,
  publicShareUnavailablePageTitle,
} from "src/constants/publicShareUnavailable.constants";
import {
  PRIVATE_PAGE_ROBOTS,
  SITE_NAME,
  sitePageTitle,
} from "src/constants/siteMetadata";

export const getPublicShareUnavailableMetadata = (
  kind: PublicShareUnavailableKind,
): Metadata => {
  const pageTitle = sitePageTitle(publicShareUnavailablePageTitle(kind));
  const description = publicShareUnavailableMetadataDescription(kind);

  return {
    title: pageTitle,
    description,
    robots: PRIVATE_PAGE_ROBOTS,
    openGraph: {
      title: pageTitle,
      description,
      siteName: SITE_NAME,
      type: "website",
      locale: "en-US",
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
    },
  };
};
