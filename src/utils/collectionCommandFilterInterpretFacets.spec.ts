import { describe, expect, it } from "@jest/globals";
import {
  formatCollectionCommandFilterFacetSystemLines,
  mergeCollectionCommandFilterFacetTags,
} from "src/utils/collectionCommandFilterInterpretFacets";

describe("collectionCommandFilterInterpretFacets", () => {
  it("when palette and winnowed facets differ, mergeCollectionCommandFilterFacetTags dedupes style and format tags", () => {
    const merged = mergeCollectionCommandFilterFacetTags({
      commandPaletteFacetOptions: {
        availableStyles: ["Techno", "House"],
        availableYears: [2018],
        availableFormats: ["Vinyl"],
      },
      facetOptions: {
        availableStyles: ["techno", "Disco"],
        availableYears: [2019],
        availableFormats: ["CD", "Vinyl"],
      },
    });

    expect(merged.collectionStyleTags).toEqual(["Disco", "House", "Techno"]);
    expect(merged.collectionFormatTags).toEqual(["CD", "Vinyl"]);
  });

  it("when tags exist, formatCollectionCommandFilterFacetSystemLines names collection styles and formats", () => {
    const lines = formatCollectionCommandFilterFacetSystemLines({
      collectionStyleTags: ["Deep House", "House"],
      collectionFormatTags: ["Vinyl"],
    });

    expect(lines.join(" ")).toContain("Deep House");
    expect(lines.join(" ")).toContain("Vinyl");
  });
});