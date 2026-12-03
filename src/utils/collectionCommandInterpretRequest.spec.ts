import { describe, expect, it } from "@jest/globals";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  buildCollectionCommandFilterInterpretRequest,
  buildCollectionCommandInterpretRequest,
} from "src/utils/collectionCommandInterpretRequest";
import { computeFacetOptions } from "src/utils/computeFacetOptions";
import { inactiveFilterSelectionDefaults } from "src/utils/filtersStorage";

describe("buildCollectionCommandInterpretRequest", () => {
  it("when collection and facet options differ, merges style tags and includes candidates", () => {
    const collectionReleases = [
      releaseFactory.withStyles(["Techno"], {
        id: 101,
        basic_information: { id: 101 },
      }),
    ];
    const commandPaletteFacetOptions = computeFacetOptions({
      releases: collectionReleases,
      ...inactiveFilterSelectionDefaults,
    });
    const facetOptions = {
      availableStyles: ["Techno", "Disco"],
      availableYears: [2018],
      availableFormats: ["Vinyl"],
    };

    const body = buildCollectionCommandInterpretRequest({
      prompt: "techno",
      allReleases: collectionReleases,
      commandPaletteFacetOptions,
      facetOptions,
    });

    expect(body.prompt).toBe("techno");
    expect(body.collectionStyleTags).toEqual(["Disco", "Techno"]);
    expect(body.candidates).toHaveLength(1);
    expect(body.candidates[0]?.releaseId).toBe(101);
    expect(body.collectionFormatTags).toContain("Vinyl");
  });

  it("when filter path needs facets only, buildCollectionCommandFilterInterpretRequest omits candidates", () => {
    const body = buildCollectionCommandFilterInterpretRequest({
      prompt: "techno on vinyl",
      commandPaletteFacetOptions: {
        availableStyles: ["Techno"],
        availableYears: [2018],
        availableFormats: ["Vinyl"],
      },
      facetOptions: {
        availableStyles: ["Techno"],
        availableYears: [2018],
        availableFormats: ["Vinyl", "CD"],
      },
    });

    expect(body).toEqual({
      prompt: "techno on vinyl",
      collectionStyleTags: ["Techno"],
      collectionFormatTags: ["CD", "Vinyl"],
    });
    expect("candidates" in body).toBe(false);
  });
});
