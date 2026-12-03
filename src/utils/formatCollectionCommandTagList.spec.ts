import { describe, expect, it } from "@jest/globals";
import { formatCollectionCommandTagList } from "src/utils/formatCollectionCommandTagList";

describe("formatCollectionCommandTagList", () => {
  it("when there are no tags, returns an empty string", () => {
    expect(formatCollectionCommandTagList([])).toBe("");
  });

  it("when tags fit under the cap, joins them", () => {
    expect(formatCollectionCommandTagList(["House", "Techno"])).toBe(
      "House, Techno",
    );
  });

  it("when tags exceed the cap, keeps the cap and counts the rest", () => {
    const tags = Array.from({ length: 26 }, (_, index) => `Tag${index + 1}`);

    expect(formatCollectionCommandTagList(tags)).toBe(
      `${tags.slice(0, 24).join(", ")} (+2 more)`,
    );
  });
});
