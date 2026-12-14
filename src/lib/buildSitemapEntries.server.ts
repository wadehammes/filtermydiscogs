import "server-only";

import type { MetadataRoute } from "next";
import { INDEXABLE_MARKETING_ROUTES } from "src/constants/indexableMarketingRoutes";
import { siteCanonicalUrl } from "src/constants/siteMetadata";

export const buildMarketingSitemapEntries = (
  lastModified: Date = new Date(),
): MetadataRoute.Sitemap =>
  INDEXABLE_MARKETING_ROUTES.map((route) => ({
    url: siteCanonicalUrl(route.path),
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

export const buildPublicCrateSitemapEntries = (
  crateIds: string[],
  lastModified: Date = new Date(),
): MetadataRoute.Sitemap =>
  crateIds.map((id) => ({
    url: siteCanonicalUrl(`/crate/${id}`),
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

export const buildPublicPlaylistSitemapEntries = (
  playlistIds: string[],
  lastModified: Date = new Date(),
): MetadataRoute.Sitemap =>
  playlistIds.map((id) => ({
    url: siteCanonicalUrl(`/playlist/${id}`),
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
