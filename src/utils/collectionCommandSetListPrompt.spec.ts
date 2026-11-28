import { describe, expect, it } from "@jest/globals";
import {
  isCollectionCommandSetListPrompt,
  promptMentionsSetList,
} from "src/utils/collectionCommandSetListPrompt";

describe("collectionCommandSetListPrompt", () => {
  it("when prompt describes a DJ set, isCollectionCommandSetListPrompt is true", () => {
    expect(
      isCollectionCommandSetListPrompt(
        "90 min basement bar set: warm-up into peak, no techno",
      ),
    ).toBe(true);
    expect(
      isCollectionCommandSetListPrompt(
        "Build a crate for a wedding crowd — soul and disco",
      ),
    ).toBe(true);
  });

  it("when prompt is a plain filter, isCollectionCommandSetListPrompt is false", () => {
    expect(isCollectionCommandSetListPrompt("Show me techno from 2018")).toBe(
      false,
    );
    expect(isCollectionCommandSetListPrompt("  ")).toBe(false);
  });

  it("when prompt mentions set or gig language, promptMentionsSetList matches isSetList", () => {
    expect(promptMentionsSetList("DJ set for a small venue")).toBe(true);
    expect(promptMentionsSetList("Show me House from the 2010s")).toBe(false);
  });

  it("when prompt describes djing a party with energy arc, routes to set list", () => {
    expect(
      isCollectionCommandSetListPrompt(
        "Djing a house party, I want laid back deep house, peak deep and maybe some disco",
      ),
    ).toBe(true);
  });
});
