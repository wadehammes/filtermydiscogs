import type { Metadata } from "next";
import { DEFAULT_OPEN_GRAPH_IMAGE, DEFAULT_TWITTER_IMAGE } from "src/constants";
import type { IndexableMarketingRoutePath } from "src/constants/indexableMarketingRoutes";
import {
  INDEXABLE_MARKETING_PAGE_ROBOTS,
  SITE_NAME,
  siteCanonicalUrl,
  sitePageTitle,
} from "src/constants/siteMetadata";

export type BuildMarketingPageMetadataInput = {
  path: IndexableMarketingRoutePath;
  title: string;
  description: string;
};

export const buildMarketingPageMetadata = ({
  path,
  title,
  description,
}: BuildMarketingPageMetadataInput): Metadata => {
  const pageTitle = sitePageTitle(title);
  const canonical = siteCanonicalUrl(path);

  return {
    title: pageTitle,
    description,
    robots: INDEXABLE_MARKETING_PAGE_ROBOTS,
    alternates: { canonical },
    openGraph: {
      title: pageTitle,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "website",
      locale: "en-US",
      images: [DEFAULT_OPEN_GRAPH_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
      images: [DEFAULT_TWITTER_IMAGE],
    },
  };
};
