import { notFound } from "next/navigation";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { PublicReleasePage } from "src/components/PublicReleasePage/PublicReleasePage.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { loadPublicReleasePageData } from "src/lib/public-release-page.server";
import { resolvePublicReleasePageMetadata } from "src/lib/public-release-page-metadata.server";
import { buildPublicReleaseJsonLd } from "src/utils/structuredData/buildPublicReleaseJsonLd";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;

  return resolvePublicReleasePageMetadata(id);
};

export default async function PublicReleaseRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadPublicReleasePageData(id);

  if (loaded.kind === "invalid_id" || loaded.kind === "not_found") {
    notFound();
  }

  const initialDiscogsReleaseDetail = loaded.detail;

  return (
    <>
      <JsonLdScript
        id={`release-json-ld-${id}`}
        data={buildPublicReleaseJsonLd(id, initialDiscogsReleaseDetail)}
      />
      <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
        <PublicReleasePage
          releaseId={id}
          initialDiscogsReleaseDetail={initialDiscogsReleaseDetail}
        />
      </PublicAuthLayout>
    </>
  );
}
