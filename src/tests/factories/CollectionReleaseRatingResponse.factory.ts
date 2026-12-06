import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

export type CollectionReleaseRatingResponse = {
  username: string;
  release_id: number;
  rating: number;
};

type CollectionReleaseRatingResponseFactoryOptions = Record<string, never>;

class CollectionReleaseRatingResponseFactory extends BaseFactory<
  CollectionReleaseRatingResponse,
  CollectionReleaseRatingResponseFactoryOptions
> {
  build(
    attributes?: Partial<CollectionReleaseRatingResponse>,
    _options?: CollectionReleaseRatingResponseFactoryOptions,
  ): CollectionReleaseRatingResponse {
    const instance: CollectionReleaseRatingResponse = {
      username: "testuser",
      release_id: 249_504,
      rating: 5,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      CollectionReleaseRatingResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const collectionReleaseRatingResponseFactory =
  new CollectionReleaseRatingResponseFactory();
