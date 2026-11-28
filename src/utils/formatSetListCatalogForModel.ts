import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";

const joinTags = (tags: readonly string[]): string =>
  tags.length > 0 ? tags.join(", ") : "—";

export const formatSetListCatalogForModel = (
  candidates: readonly CollectionCommandSetListCandidate[],
): string => {
  const header =
    "releaseId | artist - title | year | genres | styles | formats | labels | collection rating | date added";

  const lines = candidates.map((row) => {
    const year = row.year > 0 ? String(row.year) : "—";
    const credit = `${row.artist} - ${row.title}`;
    const rating = row.rating > 0 ? String(row.rating) : "—";

    return [
      row.releaseId,
      credit,
      year,
      joinTags(row.genres),
      joinTags(row.styles),
      joinTags(row.formats),
      joinTags(row.labels),
      rating,
      row.dateAdded,
    ].join(" | ");
  });

  return [header, ...lines].join("\n");
};
