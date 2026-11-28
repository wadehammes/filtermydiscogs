import { describe, expect, it } from "@jest/globals";
import { COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX_PER_ARTIST } from "src/constants/collectionCommandSetList.constants";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { buildCollectionCommandSetListCandidates } from "src/utils/collectionCommandSetListCandidates";
import { normalizeSetListArtistKey } from "src/utils/diversifyCollectionCommandSetListCandidates";

describe("buildCollectionCommandSetListCandidates", () => {
  it("when releases have ids, maps compact catalog rows", () => {
    const release = releaseFactory.build({
      id: 4242,
      basic_information: {
        ...releaseFactory.build().basic_information,
        title: "Midnight groove",
        year: 2017,
        styles: ["House", "Disco"],
      },
    });

    const candidates = buildCollectionCommandSetListCandidates([release]);

    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      releaseId: 4242,
      artist: expect.any(String),
      title: "Midnight groove",
      year: 2017,
      styles: ["House", "Disco"],
      genres: expect.any(Array),
      formats: expect.any(Array),
      labels: expect.any(Array),
      dateAdded: expect.any(String),
    });
  });

  it("when one artist appears early in collection order, scans full list and caps per artist", () => {
    const flamingoPier = "Flamingo Pier";
    const flamingoReleases = Array.from({ length: 40 }, (_, index) =>
      releaseFactory.withStyles(["Disco"], {
        id: index + 1,
        basic_information: {
          artists: [artistFactory.build({ name: flamingoPier })],
        },
      }),
    );
    const otherReleases = Array.from({ length: 40 }, (_, index) =>
      releaseFactory.withStyles(["Disco"], {
        id: 100 + index,
        basic_information: {
          artists: [artistFactory.build({ name: `Disco artist ${index}` })],
        },
      }),
    );

    const candidates = buildCollectionCommandSetListCandidates(
      [...flamingoReleases, ...otherReleases],
      {
        prompt: "disco set for the club",
        collectionStyleTags: ["Disco", "House"],
      },
    );

    const flamingoInCatalog = candidates.filter(
      (row) =>
        normalizeSetListArtistKey(row.artist) ===
        normalizeSetListArtistKey(flamingoPier),
    ).length;

    expect(candidates.length).toBeGreaterThan(8);
    expect(flamingoInCatalog).toBeLessThanOrEqual(
      COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX_PER_ARTIST,
    );
  });
});
