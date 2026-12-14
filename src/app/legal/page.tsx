import { LegalPageContent } from "src/components/Legal/LegalPageContent.server";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { PAGE_DESCRIPTIONS, sitePageTitle } from "src/constants/siteMetadata";
import { buildMarketingPageMetadata } from "src/utils/buildMarketingPageMetadata";
import { buildMarketingWebPageJsonLd } from "src/utils/structuredData/buildMarketingWebPageJsonLd";

export const metadata = buildMarketingPageMetadata({
  path: "/legal",
  title: "Terms & Privacy",
  description: PAGE_DESCRIPTIONS.legal,
});

export default function LegalPage() {
  return (
    <>
      <JsonLdScript
        id="legal-json-ld"
        data={buildMarketingWebPageJsonLd({
          path: "/legal",
          name: sitePageTitle("Terms & Privacy"),
          description: PAGE_DESCRIPTIONS.legal,
        })}
      />
      <PublicAuthLayout
        authenticatedNavPage="legal"
        currentPage="legal"
        footer={<PageFooter />}
        omitMainLandmark
      >
        <LegalPageContent />
      </PublicAuthLayout>
    </>
  );
}
