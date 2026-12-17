import "server-only";

import { cache } from "react";
import { isValidDiscogsReleaseIdParam } from "src/lib/fetchDiscogsReleaseRecordsSequential.server";
import { loadPublicReleaseDiscogsDetailForPage } from "src/lib/public-release-discogs-detail.server";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";

export type PublicReleasePageLoadResult =
  | { kind: "invalid_id" }
  | { kind: "not_found" }
  | { kind: "ok"; detail: DiscogsReleaseDetail };

const loadPublicReleasePageDataUncached = async (
  releaseId: string,
): Promise<PublicReleasePageLoadResult> => {
  if (!isValidDiscogsReleaseIdParam(releaseId)) {
    return { kind: "invalid_id" };
  }

  const detail = await loadPublicReleaseDiscogsDetailForPage(releaseId);

  if (detail === null) {
    return { kind: "not_found" };
  }

  return { kind: "ok", detail };
};

export const loadPublicReleasePageData = cache(
  loadPublicReleasePageDataUncached,
);
