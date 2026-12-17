import { notFound } from "next/navigation";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { PublicCrateClient } from "src/components/PublicCrate/PublicCrateClient.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import {
  getPublicCrateIdsForStaticGeneration,
  PUBLIC_CRATE_BUILD_PRERENDER_LIMIT,
} from "src/lib/public-crate.server";
import {
  loadPublicCratePageData,
  resolvePublicCratePageMetadata,
} from "src/lib/public-crate-page.server";
import { buildPublicShareIdStaticParams } from "src/lib/public-share-static-params.server";
import { definedProps } from "src/utils/definedProps";
import { buildPublicCrateJsonLd } from "src/utils/structuredData/buildPublicCrateJsonLd";

export const generateStaticParams = () =>
  buildPublicShareIdStaticParams(
    getPublicCrateIdsForStaticGeneration,
    PUBLIC_CRATE_BUILD_PRERENDER_LIMIT,
  );

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;

  return resolvePublicCratePageMetadata(id);
};

export default async function PublicCratePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadPublicCratePageData(id);

  if (loaded.kind === "not_found") {
    notFound();
  }

  if (loaded.kind === "e2e") {
    return (
      <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
        <PublicCrateClient crateId={id} />
      </PublicAuthLayout>
    );
  }

  if (loaded.kind === "metadata_only") {
    return (
      <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
        <PublicCrateClient crateId={id} />
      </PublicAuthLayout>
    );
  }

  const { payload, seoSummary } = loaded;

  return (
    <>
      <JsonLdScript
        id={`crate-json-ld-${id}`}
        data={buildPublicCrateJsonLd(id, {
          name: payload.crate.name,
          username: payload.crate.username ?? null,
          releaseCount: payload.pagination?.total ?? payload.releases.length,
          ...definedProps({
            collectionDescription:
              seoSummary.facetLine ?? seoSummary.intro ?? null,
            facetKeywords: seoSummary.facetKeywords,
          }),
        })}
      />
      <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
        <PublicCrateClient
          crateId={id}
          initialPublicCrate={payload}
          seoSummary={seoSummary}
        />
      </PublicAuthLayout>
    </>
  );
}
