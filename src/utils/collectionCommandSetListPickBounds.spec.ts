import { describe, expect, it } from "@jest/globals";
import {
  parseCollectionCommandSetListDurationMinutes,
  parseCollectionCommandSetListExplicitPickCount,
  resolveCollectionCommandSetListPickBounds,
} from "src/utils/collectionCommandSetListPickBounds";

describe("resolveCollectionCommandSetListPickBounds", () => {
  it("when brief is a 90-minute party, requires at least 12 picks", () => {
    const bounds = resolveCollectionCommandSetListPickBounds(
      "Djing a house party, 90 min laid back deep house into peak",
    );

    expect(parseCollectionCommandSetListDurationMinutes("90 min set")).toBe(90);
    expect(bounds.durationMinutes).toBe(90);
    expect(bounds.partyBrief).toBe(true);
    expect(bounds.pickMin).toBe(12);
    expect(bounds.pickMax).toBe(24);
  });

  it("when brief mentions party without duration, requires at least 8 picks", () => {
    const bounds = resolveCollectionCommandSetListPickBounds(
      "Records for a block party tonight",
    );

    expect(bounds.pickMin).toBe(8);
    expect(bounds.partyBrief).toBe(true);
  });

  it("when brief is a DJ progression without party, requires at least 8 picks", () => {
    const bounds = resolveCollectionCommandSetListPickBounds(
      "Warm-up into peak for a basement bar",
    );

    expect(bounds.pickMin).toBe(8);
  });

  it("when brief uses party with energy arc, requires at least 8 picks", () => {
    const bounds = resolveCollectionCommandSetListPickBounds(
      "use party, I want laid back deep house, peak deep and maybe some disco",
    );

    expect(bounds.partyBrief).toBe(true);
    expect(bounds.pickMin).toBe(8);
  });

  it("when brief is a rooftop crate brief, still requires at least 8 picks", () => {
    const bounds = resolveCollectionCommandSetListPickBounds(
      "roof next weekend, want minimal and deep house vibes, dark and groovy",
    );

    expect(bounds.pickMin).toBe(8);
    expect(bounds.explicitPickCount).toBeNull();
  });

  it("when user explicitly asks for four records, uses exact count of 4", () => {
    expect(
      parseCollectionCommandSetListExplicitPickCount("give me four records"),
    ).toBe(4);

    const bounds = resolveCollectionCommandSetListPickBounds(
      "give me four records, minimal and deep house",
    );

    expect(bounds.explicitPickCount).toBe(4);
    expect(bounds.pickMin).toBe(4);
    expect(bounds.pickMax).toBe(4);
  });

  it("when user explicitly asks for 6 picks, uses exact count of 6", () => {
    const bounds = resolveCollectionCommandSetListPickBounds(
      "only 6 records for a quick rooftop warmup",
    );

    expect(bounds.pickMin).toBe(6);
    expect(bounds.pickMax).toBe(6);
  });
});
