import {
  COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS,
  extractMoodStyleAffinityHintsFromPrompt,
} from "src/utils/collectionCommandSetListMoodStyleAffinities";

describe("collectionCommandSetListMoodStyleAffinities", () => {
  it("when prompt lists minimal dark and grooves, unions PulseRoots-aligned mood hints without duplicates", () => {
    const hints = extractMoodStyleAffinityHintsFromPrompt(
      "dark, minimal grooves for late night listening",
    );

    expect(hints).toEqual(
      expect.arrayContaining([
        ...COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS.minimal,
        ...COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS.dark,
        ...COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS.grooves,
      ]),
    );
    expect(new Set(hints).size).toBe(hints.length);
    expect(hints).not.toContain("house");
  });

  it("when prompt mentions ambient and soft for a listening brief, expands chill-out and ambient tree hints", () => {
    const hints = extractMoodStyleAffinityHintsFromPrompt(
      "Ambient vinyl for cocktail hour — soft, no bangers",
    );

    expect(hints).toEqual(
      expect.arrayContaining([
        ...COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS.ambient,
        ...COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS.soft,
      ]),
    );
  });

  it("when prompt names every set-list mood keyword, yields a unique hint for each mood bucket", () => {
    const prompt = [
      ...Object.keys(COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS),
      "trip hop",
      "drum and bass",
    ].join(" ");

    const hints = extractMoodStyleAffinityHintsFromPrompt(prompt);

    expect(new Set(hints).size).toBe(hints.length);
    for (const moodHints of Object.values(
      COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS,
    )) {
      expect(hints).toEqual(expect.arrayContaining([...moodHints]));
    }
  });

  it("when prompt says electronic but not electro, does not apply electro mood hints", () => {
    const hints = extractMoodStyleAffinityHintsFromPrompt(
      "electronic listening session",
    );

    expect(hints).not.toEqual(
      expect.arrayContaining([
        ...COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS.electro,
      ]),
    );
    expect(hints).toHaveLength(0);
  });
});
