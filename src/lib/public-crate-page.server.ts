import "server-only";

import type { Metadata } from "next";
import { cache } from "react";
import {
  getPublicCrateForPage,
  getPublicCrateMetadataForPage,
} from "src/lib/public-crate.server";
import { getE2eDemoPublicShareMetadataResolved } from "src/lib/public-share-e2e.server";
import {
  buildPublicSharePageMetadata,
  type PublicSharePageMetadataResolved,
} from "src/lib/public-share-metadata.server";
import { getPublicShareUnavailableMetadata } from "src/lib/public-share-unavailable-metadata.server";
import type { CrateWithReleasesResponse } from "src/types/crate.types";
import {
  buildPublicCrateSeoSummary,
  discogsReleasesForPublicCrateSeo,
  type PublicCrateSeoSummary,
} from "src/utils/buildPublicCrateFacetSummary";

export type PublicCratePageLoadResult =
  | {
      kind: "e2e";
      e2eResolved: PublicSharePageMetadataResolved;
    }
  | {
      kind: "full";
      payload: CrateWithReleasesResponse;
      seoSummary: PublicCrateSeoSummary;
    }
  | {
      kind: "metadata_only";
      metadata: {
        crate: { name: string; username: string | null };
        pagination: { total: number };
      };
    }
  | { kind: "not_found" };

const loadPublicCratePageDataUncached = async (
  crateId: string,
): Promise<PublicCratePageLoadResult> => {
  const e2eResolved = getE2eDemoPublicShareMetadataResolved("crate", crateId);

  if (e2eResolved !== null) {
    return { kind: "e2e", e2eResolved };
  }

  try {
    const payload = await getPublicCrateForPage(crateId);

    if (payload === null) {
      return { kind: "not_found" };
    }

    const total = payload.pagination?.total ?? payload.releases.length;
    const seoSummary = buildPublicCrateSeoSummary({
      crateName: payload.crate.name,
      username: payload.crate.username ?? null,
      totalReleaseCount: total,
      releases: discogsReleasesForPublicCrateSeo(payload.releases),
    });

    return { kind: "full", payload, seoSummary };
  } catch (error) {
    console.error(
      `Failed to load public crate page data for ${crateId}:`,
      error,
    );
  }

  try {
    const metadata = await getPublicCrateMetadataForPage(crateId);

    if (metadata === null) {
      return { kind: "not_found" };
    }

    return { kind: "metadata_only", metadata };
  } catch (error) {
    console.error(
      `Failed to load public crate metadata fallback for ${crateId}:`,
      error,
    );

    return { kind: "not_found" };
  }
};

export const loadPublicCratePageData = cache(loadPublicCratePageDataUncached);

export const resolvePublicCrateShareMetadataResolved = (
  loaded: PublicCratePageLoadResult,
): PublicSharePageMetadataResolved | null => {
  switch (loaded.kind) {
    case "e2e":
      return loaded.e2eResolved;
    case "full": {
      const total =
        loaded.payload.pagination?.total ?? loaded.payload.releases.length;

      return {
        name: loaded.payload.crate.name,
        username: loaded.payload.crate.username ?? null,
        itemCount: total,
        facetSummaryLine: loaded.seoSummary.facetLine,
        facetKeywords: loaded.seoSummary.facetKeywords,
      };
    }
    case "metadata_only":
      return {
        name: loaded.metadata.crate.name,
        username: loaded.metadata.crate.username,
        itemCount: loaded.metadata.pagination.total,
      };
    case "not_found":
      return null;
    default:
      return null;
  }
};

export const resolvePublicCratePageMetadata = async (
  crateId: string,
): Promise<Metadata> => {
  const loaded = await loadPublicCratePageData(crateId);
  const resolved = resolvePublicCrateShareMetadataResolved(loaded);

  if (resolved === null) {
    return getPublicShareUnavailableMetadata("crate");
  }

  return buildPublicSharePageMetadata({
    kind: "crate",
    id: crateId,
    resolved,
  });
};
