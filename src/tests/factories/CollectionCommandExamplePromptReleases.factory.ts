import { formatFactory } from "src/tests/factories/Format.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { DiscogsRelease } from "src/types";
import type { FacetOptions } from "src/types/filters.types";

const DEFAULT_IDLE_STYLES = ["Jazz", "Soul", "House", "Techno"] as const;

const DEFAULT_IDLE_YEARS = [1985, 1987, 1988] as const;

const electronicRelease = (
  style: string,
  attributes?: Parameters<typeof releaseFactory.withStyles>[1],
): DiscogsRelease => {
  const { basic_information: basicInformationOverrides, ...releaseOverrides } =
    attributes ?? {};

  return releaseFactory.withStyles([style], {
    ...releaseOverrides,
    basic_information: {
      genres: ["Electronic"],
      formats: [formatFactory.build({ name: "Vinyl" })],
      ...basicInformationOverrides,
    },
  });
};

export const collectionCommandExamplePromptReleasesFactory = {
  idleCollection(
    styles: readonly string[] = DEFAULT_IDLE_STYLES,
  ): DiscogsRelease[] {
    return styles.map((style, index) => {
      const year =
        DEFAULT_IDLE_YEARS[index % DEFAULT_IDLE_YEARS.length] ??
        DEFAULT_IDLE_YEARS[0];

      return electronicRelease(style, {
        basic_information: { year },
      });
    });
  },

  idleFacetOptions(
    styles: readonly string[] = DEFAULT_IDLE_STYLES,
  ): FacetOptions {
    return {
      availableStyles: [...styles],
      availableYears: [...DEFAULT_IDLE_YEARS],
      availableFormats: ["Vinyl", "CD"],
    };
  },

  multiStyleProbe(): DiscogsRelease[] {
    return [
      electronicRelease("House"),
      electronicRelease("Techno"),
      electronicRelease("Deep House", {
        basic_information: { year: 2019 },
      }),
    ];
  },

  matchingStyle(style: string): DiscogsRelease[] {
    return [electronicRelease(style)];
  },

  forSetListReleaseIds(releaseIds: readonly number[]): DiscogsRelease[] {
    return releaseIds.map((releaseId, index) =>
      electronicRelease(
        DEFAULT_IDLE_STYLES[index % DEFAULT_IDLE_STYLES.length] ?? "Techno",
        {
          id: releaseId,
          basic_information: { id: releaseId },
        },
      ),
    );
  },
};
