import type { DiscogsRelease } from "src/types";
import type { FacetOptions } from "src/types/filters.types";
import { buildCollectionCommandSetListCandidates } from "src/utils/collectionCommandSetListCandidates";

export const buildCollectionCommandInterpretRequest = ({
  prompt,
  allReleases,
  commandPaletteFacetOptions,
  facetOptions,
}: {
  prompt: string;
  allReleases: readonly DiscogsRelease[];
  commandPaletteFacetOptions: FacetOptions;
  facetOptions: FacetOptions;
}) => {
  const collectionStyleTags = [
    ...new Set([
      ...commandPaletteFacetOptions.availableStyles,
      ...facetOptions.availableStyles,
    ]),
  ];

  return {
    prompt,
    candidates: buildCollectionCommandSetListCandidates(allReleases, {
      prompt,
      collectionStyleTags,
    }),
    collectionStyleTags,
  };
};
