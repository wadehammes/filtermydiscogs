import { describe, expect, it } from "@jest/globals";
import { resolveCollectionCommandHeuristicMode } from "src/utils/collectionCommandInterpretMode";

describe("resolveCollectionCommandHeuristicMode", () => {
  it("when prompt is explicit browse language, returns filter", () => {
    expect(
      resolveCollectionCommandHeuristicMode("Show me techno from 2018"),
    ).toBe("filter");
  });

  it("when prompt is browse language but describes a timed set, returns setList", () => {
    expect(
      resolveCollectionCommandHeuristicMode(
        "Show me a 90 min set for a basement bar",
      ),
    ).toBe("setList");
  });

  it("when prompt is a house party DJ brief, returns setList", () => {
    expect(
      resolveCollectionCommandHeuristicMode(
        "Djing a house party, I want laid back deep house, peak deep and maybe some disco",
      ),
    ).toBe("setList");
  });

  it("when prompt is ambiguous curation language, returns null", () => {
    expect(
      resolveCollectionCommandHeuristicMode(
        "Soul and disco records that feel like summer",
      ),
    ).toBeNull();
  });
});
