import type { InterpretCollectionCommandResponse } from "src/api/endpoints/collectionCommand";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";

type InterpretCollectionCommandResponseFactoryOptions = Record<string, never>;

class InterpretCollectionCommandResponseFactory extends BaseFactory<
  InterpretCollectionCommandResponse,
  InterpretCollectionCommandResponseFactoryOptions
> {
  build(): InterpretCollectionCommandResponse {
    return this.filterWithStyles(["House"]);
  }

  filterWithStyles(
    styles: string[],
  ): Extract<InterpretCollectionCommandResponse, { mode: "filter" }> {
    return {
      mode: "filter",
      intent: collectionCommandIntentFactory.withStyles(styles),
    };
  }

  setList(): Extract<InterpretCollectionCommandResponse, { mode: "setList" }> {
    return {
      mode: "setList",
      setList: collectionCommandSetListRecommendationFactory.build(),
    };
  }
}

export const interpretCollectionCommandResponseFactory =
  new InterpretCollectionCommandResponseFactory();
