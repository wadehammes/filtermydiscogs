import { faker } from "@faker-js/faker";
import type { CollectionCommandFeedbackResponse } from "src/api/endpoints/collectionCommandFeedback";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type CollectionCommandFeedbackResponseFactoryOptions = Record<string, never>;

class CollectionCommandFeedbackResponseFactory extends BaseFactory<
  CollectionCommandFeedbackResponse,
  CollectionCommandFeedbackResponseFactoryOptions
> {
  build(
    attributes?: Partial<CollectionCommandFeedbackResponse>,
    _options?: CollectionCommandFeedbackResponseFactoryOptions,
  ): CollectionCommandFeedbackResponse {
    const instance: CollectionCommandFeedbackResponse = {
      id: faker.string.uuid(),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      CollectionCommandFeedbackResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const collectionCommandFeedbackResponseFactory =
  new CollectionCommandFeedbackResponseFactory();
