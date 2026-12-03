import { describe, expect, it } from "@jest/globals";
import { collectionCommandExamplePromptReleasesFactory } from "src/tests/factories/CollectionCommandExamplePromptReleases.factory";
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
    const facetOptions =
      collectionCommandExamplePromptReleasesFactory.idleFacetOptions([
        "Techno",
        "Disco",
      ]);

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
    expect("collectionFormatTags" in body).toBe(false);
  });

  it("when filter path needs facets only, buildCollectionCommandFilterInterpretRequest omits candidates", () => {
    const facetOptions =
      collectionCommandExamplePromptReleasesFactory.idleFacetOptions([
        "Techno",
      ]);

    const body = buildCollectionCommandFilterInterpretRequest({
      prompt: "techno on vinyl",
      commandPaletteFacetOptions: facetOptions,
      facetOptions,
    });

    expect(body.prompt).toBe("techno on vinyl");
    expect(body.collectionStyleTags).toEqual(["Techno"]);
    expect(body.collectionFormatTags).toEqual(["CD", "Vinyl"]);
    expect("candidates" in body).toBe(false);
  });
});
