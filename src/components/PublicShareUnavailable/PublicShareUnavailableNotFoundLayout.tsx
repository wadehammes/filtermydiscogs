import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { PublicShareUnavailablePage } from "src/components/PublicShareUnavailable/PublicShareUnavailablePage.component";
import type { PublicShareUnavailableKind } from "src/constants/publicShareUnavailable.constants";

export const PublicShareUnavailableNotFoundLayout = ({
  kind,
}: {
  kind: PublicShareUnavailableKind;
}) => (
  <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
    <PublicShareUnavailablePage kind={kind} />
  </PublicAuthLayout>
);
