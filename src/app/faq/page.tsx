import { FaqPageContent } from "src/components/Faq/FaqPageContent.server";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { FAQ_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { SITE_FAQ_ENTRIES } from "src/constants/faq.constants";
import { PAGE_DESCRIPTIONS } from "src/constants/siteMetadata";
import { buildMarketingPageMetadata } from "src/utils/buildMarketingPageMetadata";
import { buildFaqPageJsonLd } from "src/utils/structuredData/buildFaqPageJsonLd";

export const metadata = buildMarketingPageMetadata({
  path: "/faq",
  title: "FAQ",
  description: PAGE_DESCRIPTIONS.faq,
});

export default function FaqPage() {
  return (
    <>
      <JsonLdScript
        id="faq-json-ld"
        data={buildFaqPageJsonLd(SITE_FAQ_ENTRIES)}
      />
      <PublicAuthLayout
        authenticatedNavPage="faq"
        currentPage="faq"
        footer={<PageFooter />}
        mainAriaLabel={FAQ_PAGE_MAIN_LABEL}
      >
        <FaqPageContent />
      </PublicAuthLayout>
    </>
  );
}
