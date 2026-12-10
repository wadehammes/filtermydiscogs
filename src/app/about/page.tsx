import type { Metadata } from "next";
import { AboutClient } from "src/components/About/AboutClient.component";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { DEFAULT_OPEN_GRAPH_IMAGE, DEFAULT_TWITTER_IMAGE } from "src/constants";
import { ABOUT_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  getMetadataSiteUrl,
  PAGE_DESCRIPTIONS,
  SITE_NAME,
  sitePageTitle,
} from "src/constants/siteMetadata";

const baseUrl = getMetadataSiteUrl();
const title = sitePageTitle("About");
const description = PAGE_DESCRIPTIONS.about;

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${baseUrl}/about`,
    siteName: SITE_NAME,
    type: "website",
    locale: "en-US",
    images: [DEFAULT_OPEN_GRAPH_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [DEFAULT_TWITTER_IMAGE],
  },
};

export default function AboutPage() {
  return (
    <PublicAuthLayout
      authenticatedNavPage="about"
      currentPage="about"
      footer={<PageFooter />}
      mainAriaLabel={ABOUT_PAGE_MAIN_LABEL}
    >
      <AboutClient />
    </PublicAuthLayout>
  );
}
