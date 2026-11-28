import type { collectionCommandModeGenerationSchema } from "src/lib/validation/collectionCommandMode.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import type { z } from "zod";

type CollectionCommandModeGeneration = z.infer<
  typeof collectionCommandModeGenerationSchema
>;

type CollectionCommandModeGenerationFactoryOptions = Record<string, never>;

class CollectionCommandModeGenerationFactory extends BaseFactory<
  CollectionCommandModeGeneration,
  CollectionCommandModeGenerationFactoryOptions
> {
  build(
    attributes?: Partial<CollectionCommandModeGeneration>,
    _options?: CollectionCommandModeGenerationFactoryOptions,
  ): CollectionCommandModeGeneration {
    return {
      mode: "setList",
      confidenceNotes: "",
      ...attributes,
    };
  }

  asFilter(
    attributes?: Partial<CollectionCommandModeGeneration>,
  ): CollectionCommandModeGeneration {
    return this.build({ mode: "filter", ...attributes });
  }

  asSetList(
    attributes?: Partial<CollectionCommandModeGeneration>,
  ): CollectionCommandModeGeneration {
    return this.build({ mode: "setList", ...attributes });
  }
}

export const collectionCommandModeGenerationFactory =
  new CollectionCommandModeGenerationFactory();
