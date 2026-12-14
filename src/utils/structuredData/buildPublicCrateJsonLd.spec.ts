import { describe, expect, it } from "@jest/globals";
import { buildPublicCrateJsonLd } from "src/utils/structuredData/buildPublicCrateJsonLd";

describe("buildPublicCrateJsonLd", () => {
  it("emits CollectionPage with release count", () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const jsonLd = buildPublicCrateJsonLd(crateId, {
      name: "Jazz picks",
      username: "crate-digger",
      releaseCount: 42,
    });

    const page = (jsonLd["@graph"] as Record<string, unknown>[])[0];
    expect(page?.["@type"]).toBe("CollectionPage");
    expect(page?.numberOfItems).toBe(42);
    expect(page?.url).toBe(`https://www.filtermydisco.gs/crate/${crateId}`);
    expect(page?.description).toBe(
      "Public crate by crate-digger on FilterMyDisco.gs",
    );
  });

  it("when username is missing, uses generic crate description copy", () => {
    const jsonLd = buildPublicCrateJsonLd(
      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      {
        name: "Anonymous crate",
        username: null,
        releaseCount: 3,
      },
    );

    const page = (jsonLd["@graph"] as Record<string, unknown>[])[0];
    expect(page?.description).toBe("Public crate on FilterMyDisco.gs");
  });
});
