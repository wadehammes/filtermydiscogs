import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { PublicCrateClient } from "src/components/PublicCrate/PublicCrateClient.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import {
  getPublicCrateForPage,
  getPublicCrateIdsForStaticGeneration,
  getPublicCrateMetadataForPage,
  PUBLIC_CRATE_BUILD_PRERENDER_LIMIT,
} from "src/lib/public-crate.server";
import { getE2eDemoPublicShareMetadataResolved } from "src/lib/public-share-e2e.server";
import { buildPublicSharePageMetadata } from "src/lib/public-share-metadata.server";
import { buildPublicShareIdStaticParams } from "src/lib/public-share-static-params.server";
import type { CrateWithReleasesResponse } from "src/types/crate.types";
import { buildPublicCrateJsonLd } from "src/utils/structuredData/buildPublicCrateJsonLd";

export const generateStaticParams = () =>
  buildPublicShareIdStaticParams(
    getPublicCrateIdsForStaticGeneration,
    PUBLIC_CRATE_BUILD_PRERENDER_LIMIT,
  );

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  let data: Awaited<ReturnType<typeof getPublicCrateMetadataForPage>> = null;

  try {
    data = await getPublicCrateMetadataForPage(id);
  } catch (error) {
    console.error(`Failed to load public crate metadata for ${id}:`, error);
  }

  const resolved =
    data !== null
      ? {
          name: data.crate.name,
          username: data.crate.username,
          itemCount: data.pagination.total,
        }
      : getE2eDemoPublicShareMetadataResolved("crate", id);

  if (resolved === null) {
    notFound();
  }

  return buildPublicSharePageMetadata({
    kind: "crate",
    id,
    resolved,
  });
}

export default async function PublicCratePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const isE2eDemoCrate =
    getE2eDemoPublicShareMetadataResolved("crate", id) !== null;

  let initialPublicCrate: CrateWithReleasesResponse | undefined;

  if (!isE2eDemoCrate) {
    try {
      const loaded = await getPublicCrateForPage(id);
      if (loaded === null) {
        notFound();
      }
      initialPublicCrate = loaded;
    } catch (error) {
      console.error(
        `Failed to load public crate page payload for ${id}:`,
        error,
      );
      const metadata = await getPublicCrateMetadataForPage(id);
      if (metadata === null) {
        notFound();
      }
    }
  }

  return (
    <>
      {initialPublicCrate !== undefined ? (
        <JsonLdScript
          id={`crate-json-ld-${id}`}
          data={buildPublicCrateJsonLd(id, {
            name: initialPublicCrate.crate.name,
            username: initialPublicCrate.crate.username,
            releaseCount:
              initialPublicCrate.pagination?.total ??
              initialPublicCrate.releases.length,
          })}
        />
      ) : null}
      <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
        <PublicCrateClient
          crateId={id}
          {...(initialPublicCrate ? { initialPublicCrate } : {})}
        />
      </PublicAuthLayout>
    </>
  );
}
