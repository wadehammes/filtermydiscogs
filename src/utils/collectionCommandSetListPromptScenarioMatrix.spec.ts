import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { collectionCommandSetListGenerationFactory } from "src/tests/factories/CollectionCommandSetListGeneration.factory";
import { collectionCommandSetListPickFactory } from "src/tests/factories/CollectionCommandSetListPick.factory";
import {
  COLLECTION_COMMAND_SET_LIST_PARSE_SCENARIOS,
  COLLECTION_COMMAND_SET_LIST_STYLE_PROMPT_SCENARIOS,
} from "src/utils/collectionCommandSetListPromptScenarioMatrix";
import {
  formatSetListStyleConstraintsForPrompt,
  parseCollectionCommandSetListFromLlm,
} from "src/utils/collectionCommandSetListRecommendation";
import { buildCollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";

describe("collectionCommandSetListPromptScenarioMatrix", () => {
  for (const scenario of COLLECTION_COMMAND_SET_LIST_PARSE_SCENARIOS) {
    it(`[${scenario.category}] ${scenario.id}`, () => {
      const catalogForModel = collectionCommandSetListCandidateFactory.catalog(
        scenario.catalogSize,
      );
      const llmGeneration = collectionCommandSetListGenerationFactory.build({
        picks: collectionCommandSetListPickFactory.orderedForReleaseIds(
          scenario.pickReleaseIds,
        ),
      });

      const parsed = parseCollectionCommandSetListFromLlm({
        output: llmGeneration,
        candidates: catalogForModel,
        pickMin: scenario.pickMin,
        pickMax: scenario.pickMin,
      });

      if (scenario.expectAccepted) {
        expect(parsed).not.toBeNull();
        expect(parsed?.picks).toHaveLength(scenario.pickMin);
      } else {
        expect(parsed).toBeNull();
      }
    });
  }

  for (const scenario of COLLECTION_COMMAND_SET_LIST_STYLE_PROMPT_SCENARIOS) {
    it(`[${scenario.category}] ${scenario.id}`, () => {
      const candidates = collectionCommandSetListCandidateFactory.catalog(12, {
        styles: scenario.collectionStyleTags.slice(0, 1),
        genres: ["Electronic"],
      });
      const constraints = buildCollectionCommandSetListStyleConstraints({
        prompt: scenario.prompt,
        candidates,
        facetStyleTags: scenario.collectionStyleTags,
      });
      const styleRules = formatSetListStyleConstraintsForPrompt(constraints);

      expect(styleRules).toContain(scenario.requiredSnippet);
      if (scenario.forbiddenSnippet) {
        expect(styleRules).not.toContain(scenario.forbiddenSnippet);
      }
    });
  }
});
