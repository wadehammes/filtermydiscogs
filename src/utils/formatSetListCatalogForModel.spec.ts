import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { formatSetListCatalogForModel } from "src/utils/formatSetListCatalogForModel";

describe("formatSetListCatalogForModel", () => {
  it("when candidates are catalog rows, includes release metadata as pipe-separated text", () => {
    const text = formatSetListCatalogForModel([
      collectionCommandSetListCandidateFactory.build({
        releaseId: 99,
        artist: "Flamingo Pier",
        title: "Sunrise",
        styles: ["Disco"],
        genres: ["Electronic"],
        formats: ['Vinyl [12", Single]'],
        labels: ["Ninja Tune (NINJA123)"],
        year: 2019,
        rating: 4,
        dateAdded: "2023-06-01",
      }),
    ]);

    expect(text).toContain("releaseId | artist - title");
    expect(text).toContain("99 | Flamingo Pier - Sunrise | 2019");
    expect(text).toContain("Disco");
    expect(text).toContain("Ninja Tune");
    expect(text).toContain("Vinyl");
    expect(text).not.toContain("2023-06-01");
    expect(text).not.toContain("NINJA123");
    expect(text).not.toContain("{");
  });

  it("when genre and style strings exceed the catalog tag cap, truncates with ellipsis", () => {
    const longTag = "A".repeat(80);
    const text = formatSetListCatalogForModel([
      collectionCommandSetListCandidateFactory.build({
        releaseId: 1,
        artist: "Artist",
        title: "Title",
        styles: [longTag, "House"],
        genres: [longTag],
        formats: ["Vinyl"],
        labels: ["Label"],
        year: 2020,
        rating: 0,
        dateAdded: "2020-01-01",
      }),
    ]);

    expect(text).toContain("…");
    expect(text).not.toContain(longTag);
  });
});
