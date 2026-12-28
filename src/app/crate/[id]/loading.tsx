import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { PageLoader } from "src/ui/PageLoader/PageLoader.component";
export default function PublicCrateLoadingPage() {
  return (
    <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
      <div aria-busy="true" aria-live="polite">
        <PageLoader message="Loading crate..." />
      </div>
    </PublicAuthLayout>
  );
}
