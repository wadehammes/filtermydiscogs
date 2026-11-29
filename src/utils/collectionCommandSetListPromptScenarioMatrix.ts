export type CollectionCommandSetListParseScenario = {
  id: string;
  category: "catalog-validation" | "sanitize-regression";
  catalogSize: number;
  pickReleaseIds: number[];
  pickMin: number;
  expectAccepted: boolean;
};

export type CollectionCommandSetListStylePromptScenario = {
  id: string;
  category: "listening-brief" | "electronic-brief";
  prompt: string;
  collectionStyleTags: string[];
  requiredSnippet: string;
  forbiddenSnippet?: string;
};

export const COLLECTION_COMMAND_SET_LIST_PARSE_SCENARIOS: CollectionCommandSetListParseScenario[] =
  [
    {
      id: "reject-pick-ids-outside-catalog-listing",
      category: "catalog-validation",
      catalogSize: 4,
      pickReleaseIds: [5, 6, 7, 8],
      pickMin: 4,
      expectAccepted: false,
    },
    {
      id: "accept-picks-only-from-catalog-listing",
      category: "catalog-validation",
      catalogSize: 8,
      pickReleaseIds: [1, 2, 3, 4, 5, 6, 7, 8],
      pickMin: 8,
      expectAccepted: true,
    },
  ];

export const COLLECTION_COMMAND_SET_LIST_STYLE_PROMPT_SCENARIOS: CollectionCommandSetListStylePromptScenario[] =
  [
    {
      id: "ambient-cocktail-listening",
      category: "listening-brief",
      prompt:
        "Ambient vinyl for cocktail hour — soft, no bangers, chronological vibe",
      collectionStyleTags: ["Ambient", "Downtempo", "Jazz"],
      requiredSnippet: "Listening or background set — prioritize mood and tags",
    },
    {
      id: "club-deep-house-electronic",
      category: "electronic-brief",
      prompt: "DJing a club, deep and groovy, peak at hour two",
      collectionStyleTags: ["Deep House", "House", "Disco"],
      requiredSnippet: "DJ/electronic set",
      forbiddenSnippet:
        "Listening or background set — prioritize mood and tags",
    },
  ];
