import { notFound } from "next/navigation";
import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { PublicPlaylistPage } from "src/components/PublicPlaylist/PublicPlaylist.component";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import {
  getPublicPlaylistIdsForStaticGeneration,
  PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT,
} from "src/lib/public-playlist.server";
import {
  loadPublicPlaylistPageData,
  resolvePublicPlaylistPageMetadata,
} from "src/lib/public-playlist-page.server";
import { shouldNotFoundPublicSharePage } from "src/lib/public-share-e2e.server";
import { buildPublicShareIdStaticParams } from "src/lib/public-share-static-params.server";
import { buildPublicPlaylistJsonLd } from "src/utils/structuredData/buildPublicPlaylistJsonLd";

export const generateStaticParams = () =>
  buildPublicShareIdStaticParams(
    getPublicPlaylistIdsForStaticGeneration,
    PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT,
  );

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;

  return resolvePublicPlaylistPageMetadata(id);
};

export default async function PublicPlaylistRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadPublicPlaylistPageData(id);

  if (loaded.kind === "not_found") {
    notFound();
  }

  const initialPublicPlaylist = loaded.kind === "full" ? loaded.payload : null;

  if (
    shouldNotFoundPublicSharePage({
      kind: "playlist",
      id,
      hasServerPayload: initialPublicPlaylist !== null,
    })
  ) {
    notFound();
  }

  return (
    <>
      {initialPublicPlaylist !== null ? (
        <JsonLdScript
          id={`playlist-json-ld-${id}`}
          data={buildPublicPlaylistJsonLd(id, initialPublicPlaylist)}
        />
      ) : null}
      <PublicAuthLayout footer={<PageFooter />} omitMainLandmark>
        <PublicPlaylistPage
          playlistId={id}
          {...(initialPublicPlaylist ? { initialPublicPlaylist } : {})}
        />
      </PublicAuthLayout>
    </>
  );
}
