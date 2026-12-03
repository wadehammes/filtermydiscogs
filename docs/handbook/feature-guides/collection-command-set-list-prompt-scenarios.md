# Collection command — set-list prompt scenarios

Offline regression for set-list **parse / Style rules** without calling AI Gateway. Source: [`collectionCommandSetListPromptScenarioMatrix.ts`](../../src/utils/collectionCommandSetListPromptScenarioMatrix.ts) (run by [`collectionCommandSetListPromptScenarioMatrix.spec.ts`](../../src/utils/collectionCommandSetListPromptScenarioMatrix.spec.ts)).

Filter-only scenarios live in [collection-command-prompt-scenarios.md](collection-command-prompt-scenarios.md).

## Parse scenarios (`catalog-validation`)

Assert **`parseCollectionCommandSetListFromLlm`** with **`candidates: catalogForModel`**:

| id | Intent |
| ---- | ------ |
| `reject-pick-ids-outside-catalog-listing` | Model returns ids not present in the listing → **null** (no silent accept from hidden pool). |
| `accept-picks-only-from-catalog-listing` | All ids in listing → accepted set. |

Add rows when users report ids hallucinated outside **`Collection:`**.

## Style prompt scenarios (`listening-brief` / `electronic-brief`)

Assert **`formatSetListStyleConstraintsForPrompt`** after **`buildCollectionCommandSetListStyleConstraints`**:

| id | Intent |
| ---- | ------ |
| `ambient-cocktail-listening` | Non-DJ brief includes **listening / mood-first** copy. |
| `club-deep-house-electronic` | DJ brief includes **electronic-only** copy, not listening copy. |

## Pairing with util specs

**`formatSetListStyleConstraintsForPrompt`** listening vs DJ copy: primary paired spec is [`collectionCommandSetListRecommendation.spec.ts`](../../src/utils/collectionCommandSetListRecommendation.spec.ts) (same flat **`describe("collectionCommandSetListRecommendation")`** as sanitize tests — see [conventions.md → Where to start the failing test](../conventions.md#test-driven-development-tdd)). This matrix covers catalog-validation parse rows and Style-rules smoke rows; avoid duplicating the same string assertions in both places when extending copy.

**Mood/style constraints:** PulseRoots-aligned mood hints and server-only catalog narrowing are covered in [`collectionCommandSetListMoodStyleAffinities.spec.ts`](../../src/utils/collectionCommandSetListMoodStyleAffinities.spec.ts) (hint extraction) and [`collectionCommandSetListStyleConstraints.spec.ts`](../../src/utils/collectionCommandSetListStyleConstraints.spec.ts) (include/exclude + listening club excludes). Keep scenario-matrix strings here; keep tag-matching behavior in those util specs.

## Related

Gateway decisions and token tradeoffs: [collection-command-palette.md → Set-list AI gateway](collection-command-palette.md#set-list-ai-gateway-prompts-catalog-validation).