import type { DiscogsRelease } from "src/types";

export const RELEASE_MODAL_SIMILAR_SHELL_IDLE = {
  similarReleases: [] as DiscogsRelease[],
  totalSimilarMatchCount: 0,
  similarPageCount: 0,
  similarPageIndex: 0,
  canGoSimilarPagePrev: false,
  canGoSimilarPageNext: false,
  showSimilarEmpty: false,
} as const;
