import { describe, expect, it } from "@jest/globals";
import {
  extractAccentStylesFromPrompt,
  resolveSetListPrimaryStyles,
} from "src/utils/collectionCommandSetListStyleAccent";

describe("extractAccentStylesFromPrompt", () => {
  it("when brief uses sprinkle of a style, marks that tag as accent", () => {
    expect(
      extractAccentStylesFromPrompt("deep house with a sprinkle of disco", [
        "Deep House",
        "Disco",
        "Techno",
      ]),
    ).toEqual(["Disco"]);
  });

  it("when brief uses maybe some, marks accent", () => {
    expect(
      extractAccentStylesFromPrompt(
        "laid back deep house and maybe some disco",
        ["Deep House", "Disco"],
      ),
    ).toEqual(["Disco"]);
  });
});

describe("resolveSetListPrimaryStyles", () => {
  it("when accent styles exist, primary is include minus accents", () => {
    expect(
      resolveSetListPrimaryStyles({
        includeStyles: ["Deep House", "Disco"],
        accentStyles: ["Disco"],
      }),
    ).toEqual(["Deep House"]);
  });
});
