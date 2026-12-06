import { faker } from "@faker-js/faker";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackBody,
  type CollectionCommandFeedbackFilterSnapshot,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type CollectionCommandFeedbackBodyFactoryOptions = Record<string, never>;

class CollectionCommandFeedbackBodyFactory extends BaseFactory<
  CollectionCommandFeedbackBody,
  CollectionCommandFeedbackBodyFactoryOptions
> {
  build(
    attributes?: Partial<CollectionCommandFeedbackBody>,
    _options?: CollectionCommandFeedbackBodyFactoryOptions,
  ): CollectionCommandFeedbackBody {
    const intent = collectionCommandIntentFactory.withStyles(["House"]);
    const outputSnapshot: CollectionCommandFeedbackFilterSnapshot = {
      version: COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
      matchCount: faker.number.int({ min: 0, max: 500 }),
      facts: [{ label: "Styles", value: "House" }],
      intent,
    };

    const instance: CollectionCommandFeedbackBody = {
      prompt: faker.lorem.words(3),
      category: "preview_wrong",
      mode: "filter",
      outputSnapshot,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      CollectionCommandFeedbackBody,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  filterPreviewWrong(
    attributes?: Partial<CollectionCommandFeedbackBody>,
  ): CollectionCommandFeedbackBody {
    return this.build({
      prompt: "house music",
      category: "preview_wrong",
      mode: "filter",
      ...attributes,
    });
  }
}

export const collectionCommandFeedbackBodyFactory =
  new CollectionCommandFeedbackBodyFactory();
