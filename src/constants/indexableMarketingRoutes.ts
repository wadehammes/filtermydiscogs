import type { MetadataRoute } from "next";

export type IndexableMarketingRoutePath =
  "/" | "/about" | "/contact" | "/faq" | "/legal";

type SitemapChangeFrequency = NonNullable<
  MetadataRoute.Sitemap[number]["changeFrequency"]
>;

export type IndexableMarketingRoute = {
  path: IndexableMarketingRoutePath;
  changeFrequency: SitemapChangeFrequency;
  priority: number;
};

export const INDEXABLE_MARKETING_ROUTES: readonly IndexableMarketingRoute[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { path: "/legal", changeFrequency: "monthly", priority: 0.7 },
];
