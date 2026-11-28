import { describe, expect, it } from "@jest/globals";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { pickLargerDiscogsReleaseCatalog } from "src/utils/collectionCommandSetListCatalogSource";

describe("collectionCommandSetListCatalogSource", () => {
  it("pickLargerDiscogsReleaseCatalog returns the longer list", () => {
    const inMemory = releaseFactory.buildList(5);
    const persisted = releaseFactory.buildList(12);

    expect(
      pickLargerDiscogsReleaseCatalog({
        inMemoryReleases: inMemory,
        persistedReleases: persisted,
      }),
    ).toHaveLength(12);

    expect(
      pickLargerDiscogsReleaseCatalog({
        inMemoryReleases: persisted,
        persistedReleases: inMemory,
      }),
    ).toHaveLength(persisted.length);
  });
});
