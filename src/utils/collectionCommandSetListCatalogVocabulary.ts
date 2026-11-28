import {
  COLLECTION_COMMAND_SET_LIST_ELECTRONIC_STYLE_HINTS,
  COLLECTION_COMMAND_SET_LIST_NON_ELECTRONIC_STYLE_HINTS,
} from "src/constants/collectionCommandSetListStyle.constants";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";

export type CollectionCommandSetListCatalogVocabulary = {
  collectionStyleTags: string[];
  collectionGenreTags: string[];
  electronicTagsInCollection: string[];
  nonElectronicTagsInCollection: string[];
};

const normalizeTag = (tag: string): string => tag.trim().toLowerCase();

const catalogTagMatchesHint = (
  tag: string,
  hints: readonly string[],
): boolean => {
  const normalized = normalizeTag(tag);
  return hints.some(
    (hint) =>
      normalized === hint ||
      normalized.includes(hint) ||
      hint.includes(normalized),
  );
};

const uniqueSortedTags = (tags: Iterable<string>): string[] => {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const tag of tags) {
    const trimmed = tag.trim();
    if (!trimmed) {
      continue;
    }
    const key = normalizeTag(trimmed);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(trimmed);
  }

  return unique.sort((left, right) => right.length - left.length);
};

export const filterElectronicCollectionTags = (
  tags: readonly string[],
): string[] =>
  uniqueSortedTags(tags).filter((tag) =>
    catalogTagMatchesHint(
      tag,
      COLLECTION_COMMAND_SET_LIST_ELECTRONIC_STYLE_HINTS,
    ),
  );

const collectTagsFromCandidates = (
  candidates: readonly CollectionCommandSetListCandidate[],
): { styleTags: string[]; genreTags: string[] } => {
  const styles: string[] = [];
  const genres: string[] = [];

  for (const candidate of candidates) {
    styles.push(...candidate.styles);
    genres.push(...candidate.genres);
  }

  return {
    styleTags: uniqueSortedTags(styles),
    genreTags: uniqueSortedTags(genres),
  };
};

export const buildCollectionCommandSetListCatalogVocabulary = ({
  candidates,
  facetStyleTags,
}: {
  candidates: readonly CollectionCommandSetListCandidate[];
  facetStyleTags?: readonly string[];
}): CollectionCommandSetListCatalogVocabulary => {
  const fromCandidates = collectTagsFromCandidates(candidates);
  const collectionStyleTags = uniqueSortedTags([
    ...(facetStyleTags ?? []),
    ...fromCandidates.styleTags,
  ]);
  const collectionGenreTags = fromCandidates.genreTags;
  const allCollectionTags = uniqueSortedTags([
    ...collectionStyleTags,
    ...collectionGenreTags,
  ]);

  const electronicTagsInCollection =
    filterElectronicCollectionTags(allCollectionTags);
  const nonElectronicTagsInCollection = allCollectionTags.filter((tag) =>
    catalogTagMatchesHint(
      tag,
      COLLECTION_COMMAND_SET_LIST_NON_ELECTRONIC_STYLE_HINTS,
    ),
  );

  return {
    collectionStyleTags,
    collectionGenreTags,
    electronicTagsInCollection,
    nonElectronicTagsInCollection,
  };
};

export const candidateStyleAndGenreTags = (
  candidate: CollectionCommandSetListCandidate,
): string[] => [...candidate.styles, ...candidate.genres];
