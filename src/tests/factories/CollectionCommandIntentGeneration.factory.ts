import { SortSecondaryValues, SortValues } from "src/constants/sortValues";
import type { collectionCommandIntentGenerationSchema } from "src/lib/validation/collectionCommand.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import type { z } from "zod";

export type CollectionCommandIntentGeneration = z.infer<
  typeof collectionCommandIntentGenerationSchema
>;

type CollectionCommandIntentGenerationFactoryOptions = Record<string, never>;

class CollectionCommandIntentGenerationFactory extends BaseFactory<
  CollectionCommandIntentGeneration,
  CollectionCommandIntentGenerationFactoryOptions
> {
  build(
    attributes?: Partial<CollectionCommandIntentGeneration>,
    _options?: CollectionCommandIntentGenerationFactoryOptions,
  ): CollectionCommandIntentGeneration {
    return {
      searchQuery: "",
      selectedStyles: [],
      excludedStyles: [],
      selectedYears: [],
      selectedFormats: [],
      styleOperator: "OR",
      formatOperator: "OR",
      yearOperator: "OR",
      selectedSort: SortValues.DateAddedNew,
      selectedSortSecondary: SortSecondaryValues.None,
      suggestedViewName: "",
      confidenceNotes: "",
      yearStartInclusive: 0,
      yearEndExclusive: 0,
      ...attributes,
    };
  }

  withStyles(
    selectedStyles: string[],
    attributes?: Partial<CollectionCommandIntentGeneration>,
  ): CollectionCommandIntentGeneration {
    return this.build({ selectedStyles, ...attributes });
  }
}

export const collectionCommandIntentGenerationFactory =
  new CollectionCommandIntentGenerationFactory();
