import type { DiscogsRelease } from "src/types";
import type { FacetOptions } from "src/types/filters.types";
import { buildCollectionCommandSetListCandidates } from "src/utils/collectionCommandSetListCandidates";
import { mergeCollectionCommandFilterFacetTags } from "src/utils/collectionCommandFilterInterpretFacets";

export const buildCollectionCommandFilterInterpretRequest = ({
  prompt,
  commandPaletteFacetOptions,
  facetOptions,
}: {
  prompt: string;
  commandPaletteFacetOptions: FacetOptions;
  facetOptions: FacetOptions;
}) => ({
  prompt,
  ...mergeCollectionCommandFilterFacetTags({
    commandPaletteFacetOptions,
    facetOptions,
  }),
});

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
  const facetTags = mergeCollectionCommandFilterFacetTags({
    commandPaletteFacetOptions,
    facetOptions,
  });

  return {
    prompt,
    candidates: buildCollectionCommandSetListCandidates(allReleases, {
      prompt,
    }),
    ...facetTags,
  };
};
