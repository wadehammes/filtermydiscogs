import { describe, expect, it } from "@jest/globals";
import { isCollectionCommandFilterPrompt } from "src/utils/collectionCommandFilterPrompt";

describe("isCollectionCommandFilterPrompt", () => {
  it("when prompt is browse or save-view language, returns true", () => {
    expect(
      isCollectionCommandFilterPrompt("Show me House from the 2010s"),
    ).toBe(true);
    expect(
      isCollectionCommandFilterPrompt('Save a view named "Sunday spins"'),
    ).toBe(true);
    expect(
      isCollectionCommandFilterPrompt("Techno on vinyl excluding ambient"),
    ).toBe(true);
  });

  it("when prompt is a gig brief, returns false", () => {
    expect(
      isCollectionCommandFilterPrompt(
        "Djing a house party, I want laid back deep house, peak deep and maybe some disco",
      ),
    ).toBe(false);
  });
});
