import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import type {
  DiscogsArtist,
  DiscogsFormat,
  DiscogsLabel,
  DiscogsRelease,
} from "src/types";
import { resolveDiscogsReleaseCatalogId } from "src/utils/collectionCommandSetListReleaseId";

const normalizeTagList = (tags: readonly string[], max: number): string[] =>
  tags
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
    .slice(0, max);

export const formatDiscogsArtistsForSetListCatalog = (
  artists: readonly DiscogsArtist[],
): string => {
  const names = artists
    .map((artist) => artist.name.trim())
    .filter((name) => name.length > 0);

  if (names.length === 0) {
    return "Unknown artist";
  }

  return names.join(" / ");
};

const formatDiscogsFormatForCatalog = (format: DiscogsFormat): string => {
  const name = format.name.trim();
  const descriptions = (format.descriptions ?? [])
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  if (descriptions.length === 0) {
    return name;
  }

  return `${name} [${descriptions.join(", ")}]`;
};

export const formatDiscogsFormatsForSetListCatalog = (
  formats: readonly DiscogsFormat[],
): string[] =>
  normalizeTagList(
    formats.map((format) => formatDiscogsFormatForCatalog(format)),
    6,
  );

const formatDiscogsLabelForCatalog = (label: DiscogsLabel): string => {
  const name = label.name.trim();
  const catno = label.catno?.trim();

  if (catno && catno.length > 0) {
    return `${name} (${catno})`;
  }

  return name;
};

export const formatDiscogsLabelsForSetListCatalog = (
  labels: readonly DiscogsLabel[],
): string[] =>
  normalizeTagList(
    labels.map((label) => formatDiscogsLabelForCatalog(label)),
    4,
  );

export const mapDiscogsReleaseToSetListCatalogRow = (
  release: DiscogsRelease,
): CollectionCommandSetListCandidate | null => {
  const releaseId = resolveDiscogsReleaseCatalogId(release);
  if (!releaseId) {
    return null;
  }

  const info = release.basic_information;
  const dateAdded = release.date_added.trim().slice(0, 10);

  return {
    releaseId,
    artist: formatDiscogsArtistsForSetListCatalog(info.artists ?? []),
    title: info.title.trim() || "Untitled",
    year: info.year ?? 0,
    styles: normalizeTagList(info.styles ?? [], 12),
    genres: normalizeTagList(info.genres ?? [], 8),
    formats: formatDiscogsFormatsForSetListCatalog(info.formats ?? []),
    labels: formatDiscogsLabelsForSetListCatalog(info.labels ?? []),
    rating: release.rating ?? 0,
    dateAdded: dateAdded.length > 0 ? dateAdded : "—",
  };
};
