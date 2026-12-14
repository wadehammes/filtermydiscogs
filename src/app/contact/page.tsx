import { ContactPageClient } from "src/components/ContactPageClient/ContactPageClient.component";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { CONTACT_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { PAGE_DESCRIPTIONS, sitePageTitle } from "src/constants/siteMetadata";
import { buildMarketingPageMetadata } from "src/utils/buildMarketingPageMetadata";
import { buildMarketingWebPageJsonLd } from "src/utils/structuredData/buildMarketingWebPageJsonLd";

export const metadata = buildMarketingPageMetadata({
  path: "/contact",
  title: "Contact",
  description: PAGE_DESCRIPTIONS.contact,
});

export default function ContactPage() {
  return (
    <>
      <JsonLdScript
        id="contact-json-ld"
        data={buildMarketingWebPageJsonLd({
          path: "/contact",
          name: sitePageTitle("Contact"),
          description: PAGE_DESCRIPTIONS.contact,
        })}
      />
      <PublicAuthLayout
        authenticatedNavPage="contact"
        currentPage="contact"
        footer={<PageFooter />}
        mainAriaLabel={CONTACT_PAGE_MAIN_LABEL}
      >
        <ContactPageClient />
      </PublicAuthLayout>
    </>
  );
}
