import { describe, expect, it } from "@jest/globals";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  formatDiscogsArtistsForSetListCatalog,
  mapDiscogsReleaseToSetListCatalogRow,
} from "src/utils/mapDiscogsReleaseToSetListCatalogRow";

describe("mapDiscogsReleaseToSetListCatalogRow", () => {
  it("when release has collection metadata, maps all catalog fields", () => {
    const release = releaseFactory.build({
      id: 9001,
      rating: 5,
      date_added: "2022-11-03T12:00:00Z",
      basic_information: {
        ...releaseFactory.build().basic_information,
        title: "Test EP",
        year: 2020,
        artists: [
          artistFactory.build({ name: "Artist A" }),
          artistFactory.build({ name: "Artist B" }),
        ],
        styles: ["Disco"],
        genres: ["Electronic"],
        formats: [{ name: "Vinyl", descriptions: ['12"', "EP"], qty: "1" }],
        labels: [{ name: "Label Co", id: 1, catno: "LC-01" }],
      },
    });

    const row = mapDiscogsReleaseToSetListCatalogRow(release);

    expect(row).toMatchObject({
      releaseId: 9001,
      artist: "Artist A / Artist B",
      title: "Test EP",
      year: 2020,
      styles: ["Disco"],
      genres: ["Electronic"],
      formats: ['Vinyl [12", EP]'],
      labels: ["Label Co (LC-01)"],
      rating: 5,
      dateAdded: "2022-11-03",
    });
  });

  it("when artists are missing, uses unknown artist label", () => {
    expect(formatDiscogsArtistsForSetListCatalog([])).toBe("Unknown artist");
  });
});
