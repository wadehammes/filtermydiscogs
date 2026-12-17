import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { LOGIN_DEMO_PUBLIC_CRATE_ID } from "src/constants/publicCrate.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_ID } from "src/constants/publicPlaylist.constants";
import {
  buildMarketingSitemapEntries,
  buildPublicCrateSitemapEntries,
  buildPublicPlaylistSitemapEntries,
} from "src/lib/buildSitemapEntries.server";
import { getPublicCrateIdsForStaticGeneration } from "src/lib/public-crate.server";
import { getPublicPlaylistIdsForStaticGeneration } from "src/lib/public-playlist.server";
import { PUBLIC_SITEMAP_CACHE_TAG } from "src/lib/public-share-cache.server";

async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("days");
  cacheTag(PUBLIC_SITEMAP_CACHE_TAG);

  const lastModified = new Date();
  const marketingEntries = buildMarketingSitemapEntries(lastModified);

  const publicCrateIds = (await getPublicCrateIdsForStaticGeneration()).filter(
    (id) => id !== LOGIN_DEMO_PUBLIC_CRATE_ID,
  );
  const publicCrateEntries = buildPublicCrateSitemapEntries(
    publicCrateIds,
    lastModified,
  );

  const publicPlaylistIds = (
    await getPublicPlaylistIdsForStaticGeneration()
  ).filter((id) => id !== LOGIN_DEMO_PUBLIC_PLAYLIST_ID);
  const publicPlaylistEntries = buildPublicPlaylistSitemapEntries(
    publicPlaylistIds,
    lastModified,
  );

  return [...marketingEntries, ...publicCrateEntries, ...publicPlaylistEntries];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return await buildSitemap();
}
