import {
  PUBLIC_CRATE_FACET_KEYWORD_MAX,
  PUBLIC_CRATE_FACET_NARRATIVE_TOP,
  PUBLIC_CRATE_FACET_TOP_N,
  PUBLIC_CRATE_SEO_RELEASE_LIST_MAX,
} from "src/constants/publicCrate.constants";
import type { DiscogsRelease } from "src/types";
import type { CrateReleaseItem } from "src/types/crate.types";
import { getReleaseFormatTags } from "src/utils/formatFilterTags";
import { formatArtistNames } from "src/utils/releaseDisplay";

export const discogsReleasesForPublicCrateSeo = (
  items: readonly CrateReleaseItem[],
): readonly DiscogsRelease[] => items.map((item) => item.release);

export type PublicCrateFacetHighlights = {
  genres: readonly string[];
  styles: readonly string[];
  artists: readonly string[];
  labels: readonly string[];
  formats: readonly string[];
};

export type PublicCrateSeoReleaseLine = {
  text: string;
};

export type PublicCrateSeoSummary = {
  intro: string;
  facetLine: string | null;
  facetTagsLine: string | null;
  facetKeywords: readonly string[];
  facetHighlights: PublicCrateFacetHighlights;
  releaseLines: readonly PublicCrateSeoReleaseLine[];
};

const incrementCount = (
  counts: Map<string, number>,
  facetLabel: string,
): void => {
  const trimmed = facetLabel.trim();

  if (!trimmed) {
    return;
  }

  counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
};

const incrementUniquePerRelease = (
  counts: Map<string, number>,
  values: Iterable<string>,
): void => {
  const seen = new Set<string>();

  for (const value of values) {
    const trimmed = value.trim();

    if (!trimmed || seen.has(trimmed)) {
      continue;
    }

    seen.add(trimmed);
    incrementCount(counts, trimmed);
  }
};

const topFacetLabels = (
  counts: Map<string, number>,
  limit: number,
): string[] => {
  return Array.from(counts.entries())
    .sort((left, right) => {
      const countDelta = right[1] - left[1];

      if (countDelta !== 0) {
        return countDelta;
      }

      return left[0].localeCompare(right[0], undefined, {
        sensitivity: "base",
      });
    })
    .slice(0, limit)
    .map(([label]) => label);
};

export const collectPublicCrateFacetHighlights = (
  releases: readonly DiscogsRelease[],
  topN: number = PUBLIC_CRATE_FACET_TOP_N,
): PublicCrateFacetHighlights => {
  const genreCounts = new Map<string, number>();
  const styleCounts = new Map<string, number>();
  const artistCounts = new Map<string, number>();
  const labelCounts = new Map<string, number>();
  const formatCounts = new Map<string, number>();

  for (const release of releases) {
    const info = release.basic_information;

    if (!info) {
      continue;
    }

    incrementUniquePerRelease(genreCounts, info.genres ?? []);

    incrementUniquePerRelease(styleCounts, info.styles ?? []);

    incrementUniquePerRelease(
      artistCounts,
      info.artists.map((artist) => artist.anv?.trim() || artist.name),
    );

    const primaryLabel = info.labels[0]?.name;
    if (primaryLabel) {
      incrementCount(labelCounts, primaryLabel);
    }

    incrementUniquePerRelease(formatCounts, getReleaseFormatTags(info.formats));
  }

  return {
    genres: topFacetLabels(genreCounts, topN),
    styles: topFacetLabels(styleCounts, topN),
    artists: topFacetLabels(artistCounts, topN),
    labels: topFacetLabels(labelCounts, topN),
    formats: topFacetLabels(formatCounts, topN),
  };
};

const oxfordJoin = (values: readonly string[]): string => {
  if (values.length === 1) {
    return values[0] ?? "";
  }

  if (values.length === 2) {
    return `${values[0]} and ${values[1]}`;
  }

  const head = values.slice(0, -1).join(", ");

  return `${head}, and ${values[values.length - 1]}`;
};

const collectPositiveReleaseYears = (
  releases: readonly DiscogsRelease[],
): number[] => {
  return releases
    .map((release) => release.basic_information?.year ?? 0)
    .filter((year) => year > 0)
    .sort((left, right) => left - right);
};

const formatDecadeLabel = (year: number): string =>
  `${Math.floor(year / 10) * 10}s`;

const takeNarrativeFacetLabels = (values: readonly string[]): string[] =>
  values.slice(0, PUBLIC_CRATE_FACET_NARRATIVE_TOP);

const formatReleaseYearNarrativePhrase = (years: number[]): string | null => {
  if (years.length === 0) {
    return null;
  }

  const minYear = years[0];
  const maxYear = years[years.length - 1];

  if (minYear === undefined || maxYear === undefined) {
    return null;
  }

  if (years.length === 1 || minYear === maxYear) {
    return `with releases from ${minYear}`;
  }

  const uniqueDecades = new Set(years.map((year) => Math.floor(year / 10)));

  if (uniqueDecades.size >= 2) {
    return `spanning the ${formatDecadeLabel(minYear)} through the ${formatDecadeLabel(maxYear)}`;
  }

  return `spanning ${minYear} to ${maxYear}`;
};

export const listPublicCrateFacetPillLabels = (
  highlights: PublicCrateFacetHighlights,
  maxLabels: number = PUBLIC_CRATE_FACET_KEYWORD_MAX,
): string[] => {
  const tags = [
    ...highlights.genres,
    ...highlights.styles,
    ...highlights.formats,
    ...highlights.artists,
    ...highlights.labels,
  ].filter((tag, index, list) => list.indexOf(tag) === index);

  return tags.slice(0, maxLabels);
};

export const formatPublicCrateFacetLine = (
  highlights: PublicCrateFacetHighlights,
  releases: readonly DiscogsRelease[] = [],
): string | null => {
  const genres = takeNarrativeFacetLabels(highlights.genres);
  const styles = takeNarrativeFacetLabels(highlights.styles);
  const formats = takeNarrativeFacetLabels(highlights.formats);
  const artists = takeNarrativeFacetLabels(highlights.artists);
  const labels = takeNarrativeFacetLabels(highlights.labels);
  const segments: string[] = [];

  if (genres.length > 0 && styles.length > 0) {
    segments.push(
      `rooted in ${oxfordJoin(genres)} with ${oxfordJoin(styles)} styles`,
    );
  } else if (genres.length > 0) {
    segments.push(`rooted in ${oxfordJoin(genres)}`);
  } else if (styles.length > 0) {
    segments.push(`centered on ${oxfordJoin(styles)}`);
  }

  if (formats.length > 0) {
    segments.push(`on ${oxfordJoin(formats)}`);
  }

  if (artists.length > 0) {
    segments.push(`featuring ${oxfordJoin(artists)}`);
  }

  if (labels.length > 0) {
    segments.push(`from ${oxfordJoin(labels)}`);
  }

  const yearPhrase = formatReleaseYearNarrativePhrase(
    collectPositiveReleaseYears(releases),
  );

  if (yearPhrase) {
    segments.push(yearPhrase);
  }

  if (segments.length === 0) {
    return null;
  }

  return `A collection ${segments.join(", ")}.`;
};

export const formatPublicCrateFacetTagsLine = (
  highlights: PublicCrateFacetHighlights,
): string | null => {
  const tags = listPublicCrateFacetPillLabels(highlights);

  if (tags.length === 0) {
    return null;
  }

  return tags.join(" · ");
};

const formatReleaseSeoLine = (release: DiscogsRelease): string | null => {
  const { title, year } = release.basic_information;
  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    return null;
  }

  const artist = formatArtistNames(release);
  const yearSuffix = year > 0 ? ` (${year})` : "";

  if (artist) {
    return `${artist} — ${trimmedTitle}${yearSuffix}`;
  }

  return `${trimmedTitle}${yearSuffix}`;
};

export const buildPublicCrateSeoSummary = ({
  crateName,
  username,
  totalReleaseCount,
  releases,
  releaseListMax = PUBLIC_CRATE_SEO_RELEASE_LIST_MAX,
}: {
  crateName: string;
  username: string | null;
  totalReleaseCount: number;
  releases: readonly DiscogsRelease[];
  releaseListMax?: number;
}): PublicCrateSeoSummary => {
  const highlights = collectPublicCrateFacetHighlights(releases);
  const facetKeywords = listPublicCrateFacetPillLabels(highlights);
  const facetLine = formatPublicCrateFacetLine(highlights, releases);
  const facetTagsLine = formatPublicCrateFacetTagsLine(highlights);

  const countLabel = `${totalReleaseCount} release${totalReleaseCount !== 1 ? "s" : ""}`;
  const browseIntro =
    totalReleaseCount > 0
      ? `Browse and play ${countLabel} from this shared Discogs crate on FilterMyDisco.gs.`
      : "Shared Discogs crate on FilterMyDisco.gs.";
  const intro = facetLine ?? browseIntro;

  void crateName;
  void username;

  const releaseLines = releases
    .slice(0, releaseListMax)
    .map((release) => {
      const text = formatReleaseSeoLine(release);

      return text ? { text } : null;
    })
    .filter((line): line is PublicCrateSeoReleaseLine => line !== null);

  return {
    intro,
    facetLine,
    facetTagsLine,
    facetKeywords,
    facetHighlights: highlights,
    releaseLines,
  };
};
