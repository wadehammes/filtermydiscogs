import { describe, expect, it } from "@jest/globals";
import { collectionCommandExamplePromptReleasesFactory } from "src/tests/factories/CollectionCommandExamplePromptReleases.factory";
import {
  formatCollectionCommandFilterFacetSystemLines,
  mergeCollectionCommandFilterFacetTags,
} from "src/utils/collectionCommandFilterInterpretFacets";

describe("collectionCommandFilterInterpretFacets", () => {
  it("when palette and winnowed facets differ, mergeCollectionCommandFilterFacetTags dedupes style and format tags", () => {
    const paletteFacetOptions =
      collectionCommandExamplePromptReleasesFactory.idleFacetOptions([
        "Techno",
        "House",
      ]);
    const winnowedFacetOptions =
      collectionCommandExamplePromptReleasesFactory.idleFacetOptions([
        "techno",
        "Disco",
      ]);

    const merged = mergeCollectionCommandFilterFacetTags({
      commandPaletteFacetOptions: paletteFacetOptions,
      facetOptions: winnowedFacetOptions,
    });

    expect(merged.collectionStyleTags).toEqual(["Disco", "House", "Techno"]);
    expect(merged.collectionFormatTags).toEqual(["CD", "Vinyl"]);
  });

  it("when tags exist, formatCollectionCommandFilterFacetSystemLines returns style and format lines", () => {
    const lines = formatCollectionCommandFilterFacetSystemLines({
      collectionStyleTags: ["Deep House", "House"],
      collectionFormatTags: ["Vinyl"],
    });

    expect(lines).toEqual([
      "Discogs style tags present in this collection (prefer exact spellings for selectedStyles and excludedStyles): Deep House, House.",
      "Formats in this collection (selectedFormats): Vinyl.",
    ]);
  });
});
