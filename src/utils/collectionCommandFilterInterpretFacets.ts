import {
  COLLECTION_COMMAND_FILTER_INTERPRET_FORMAT_TAG_MAX,
  COLLECTION_COMMAND_FILTER_INTERPRET_STYLE_TAG_MAX,
} from "src/constants/collectionCommandFilterInterpret.constants";
import type { FacetOptions } from "src/types/filters.types";
import { formatCollectionCommandTagList } from "src/utils/formatCollectionCommandTagList";

const uniqueSortedFacetValues = (values: Iterable<string>): string[] => {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) {
      continue;
    }

    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    unique.push(trimmed);
  }

  return unique.sort((left, right) => left.localeCompare(right));
};

export const mergeCollectionCommandFilterFacetTags = ({
  commandPaletteFacetOptions,
  facetOptions,
}: {
  commandPaletteFacetOptions: FacetOptions;
  facetOptions: FacetOptions;
}): { collectionStyleTags: string[]; collectionFormatTags: string[] } => ({
  collectionStyleTags: uniqueSortedFacetValues([
    ...commandPaletteFacetOptions.availableStyles,
    ...facetOptions.availableStyles,
  ]),
  collectionFormatTags: uniqueSortedFacetValues([
    ...commandPaletteFacetOptions.availableFormats,
    ...facetOptions.availableFormats,
  ]),
});

export const formatCollectionCommandFilterFacetSystemLines = ({
  collectionStyleTags,
  collectionFormatTags,
}: {
  collectionStyleTags: readonly string[];
  collectionFormatTags: readonly string[];
}): string[] => {
  const lines: string[] = [];

  if (collectionStyleTags.length > 0) {
    lines.push(
      `Discogs style tags present in this collection (prefer exact spellings for selectedStyles and excludedStyles): ${formatCollectionCommandTagList(
        collectionStyleTags,
        COLLECTION_COMMAND_FILTER_INTERPRET_STYLE_TAG_MAX,
      )}.`,
    );
  }

  if (collectionFormatTags.length > 0) {
    lines.push(
      `Formats in this collection (selectedFormats): ${formatCollectionCommandTagList(
        collectionFormatTags,
        COLLECTION_COMMAND_FILTER_INTERPRET_FORMAT_TAG_MAX,
      )}.`,
    );
  }

  return lines;
};
