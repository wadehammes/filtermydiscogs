import { COLLECTION_COMMAND_SET_LIST_CATALOG_TAG_MAX_CHARS } from "src/constants/collectionCommandSetList.constants";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";

const joinTagsForModel = (
  tags: readonly string[],
  maxChars = COLLECTION_COMMAND_SET_LIST_CATALOG_TAG_MAX_CHARS,
): string => {
  if (tags.length === 0) {
    return "—";
  }

  const joined = tags.join(", ");
  if (joined.length <= maxChars) {
    return joined;
  }

  return `${joined.slice(0, maxChars - 1)}…`;
};

const simplifyFormatForModel = (format: string): string => {
  const bracketIndex = format.indexOf(" [");
  return bracketIndex > 0 ? format.slice(0, bracketIndex) : format;
};

const joinFormatsForModel = (tags: readonly string[]): string => {
  if (tags.length === 0) {
    return "—";
  }

  const simplified = tags.slice(0, 2).map(simplifyFormatForModel);
  return simplified.join(", ");
};

const primaryLabelForModel = (tags: readonly string[]): string => {
  if (tags.length === 0) {
    return "—";
  }

  const first = tags[0] ?? "";
  const parenIndex = first.indexOf(" (");
  return parenIndex > 0 ? first.slice(0, parenIndex) : first;
};

export const formatSetListCatalogForModel = (
  candidates: readonly CollectionCommandSetListCandidate[],
): string => {
  const header =
    "releaseId | artist - title | year | genres | styles | format | label | collection rating";

  const lines = candidates.map((row) => {
    const year = row.year > 0 ? String(row.year) : "—";
    const credit = `${row.artist} - ${row.title}`;
    const rating = row.rating > 0 ? String(row.rating) : "—";

    return [
      row.releaseId,
      credit,
      year,
      joinTagsForModel(row.genres),
      joinTagsForModel(row.styles),
      joinFormatsForModel(row.formats),
      primaryLabelForModel(row.labels),
      rating,
    ].join(" | ");
  });

  return [header, ...lines].join("\n");
};
