import type { DiscogsRelease } from "src/types";
import type { FacetOptions } from "src/types/filters.types";
import { mergeCollectionCommandFilterFacetTags } from "src/utils/collectionCommandFilterInterpretFacets";
import { buildCollectionCommandSetListCandidates } from "src/utils/collectionCommandSetListCandidates";
import { definedProps } from "src/utils/definedProps";

export const buildCollectionCommandFilterInterpretRequest = ({
  prompt,
  commandPaletteFacetOptions,
  facetOptions,
}: {
  prompt: string;
  commandPaletteFacetOptions: FacetOptions;
  facetOptions: FacetOptions;
}) => {
  const { collectionStyleTags, collectionFormatTags } =
    mergeCollectionCommandFilterFacetTags({
      commandPaletteFacetOptions,
      facetOptions,
    });

  return definedProps({
    prompt,
    collectionStyleTags:
      collectionStyleTags.length > 0 ? collectionStyleTags : undefined,
    collectionFormatTags:
      collectionFormatTags.length > 0 ? collectionFormatTags : undefined,
  });
};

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
  const { collectionStyleTags } = mergeCollectionCommandFilterFacetTags({
    commandPaletteFacetOptions,
    facetOptions,
  });

  return {
    prompt,
    candidates: buildCollectionCommandSetListCandidates(allReleases, {
      prompt,
    }),
    collectionStyleTags,
  };
};
