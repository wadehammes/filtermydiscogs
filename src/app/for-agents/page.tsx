import { ForAgentsPageContent } from "src/components/ForAgents/ForAgentsPageContent.server";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { FOR_AGENTS_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { FOR_AGENTS_PAGE_TITLE } from "src/constants/forAgents.constants";
import {
  PAGE_DESCRIPTIONS,
  siteCanonicalUrl,
  sitePageTitle,
} from "src/constants/siteMetadata";
import { buildMarketingPageMetadata } from "src/utils/buildMarketingPageMetadata";
import { buildMarketingWebPageJsonLd } from "src/utils/structuredData/buildMarketingWebPageJsonLd";

export const metadata = buildMarketingPageMetadata({
  path: "/for-agents",
  title: FOR_AGENTS_PAGE_TITLE,
  description: PAGE_DESCRIPTIONS.forAgents,
});

export default function ForAgentsPage() {
  return (
    <>
      <JsonLdScript
        id="for-agents-json-ld"
        data={buildMarketingWebPageJsonLd({
          path: "/for-agents",
          name: sitePageTitle(FOR_AGENTS_PAGE_TITLE),
          description: PAGE_DESCRIPTIONS.forAgents,
        })}
      />
      <PublicAuthLayout
        currentPage="for-agents"
        footer={<PageFooter />}
        mainAriaLabel={FOR_AGENTS_PAGE_MAIN_LABEL}
      >
        <ForAgentsPageContent resolveCanonicalUrl={siteCanonicalUrl} />
      </PublicAuthLayout>
    </>
  );
}
