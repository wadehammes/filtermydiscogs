import { AboutClient } from "src/components/About/AboutClient.component";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { ABOUT_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { PAGE_DESCRIPTIONS, sitePageTitle } from "src/constants/siteMetadata";
import { buildMarketingPageMetadata } from "src/utils/buildMarketingPageMetadata";
import { buildMarketingWebPageJsonLd } from "src/utils/structuredData/buildMarketingWebPageJsonLd";

export const metadata = buildMarketingPageMetadata({
  path: "/about",
  title: "About",
  description: PAGE_DESCRIPTIONS.about,
});

export default function AboutPage() {
  return (
    <>
      <JsonLdScript
        id="about-json-ld"
        data={buildMarketingWebPageJsonLd({
          path: "/about",
          name: sitePageTitle("About"),
          description: PAGE_DESCRIPTIONS.about,
        })}
      />
      <PublicAuthLayout
        authenticatedNavPage="about"
        currentPage="about"
        footer={<PageFooter />}
        mainAriaLabel={ABOUT_PAGE_MAIN_LABEL}
      >
        <AboutClient />
      </PublicAuthLayout>
    </>
  );
}
