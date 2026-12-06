import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

export type DiscogsReleaseBatchRequestBody = {
  ids: string[];
};

type DiscogsReleaseBatchRequestBodyFactoryOptions = Record<string, never>;

class DiscogsReleaseBatchRequestBodyFactory extends BaseFactory<
  DiscogsReleaseBatchRequestBody,
  DiscogsReleaseBatchRequestBodyFactoryOptions
> {
  build(
    attributes?: Partial<DiscogsReleaseBatchRequestBody>,
    _options?: DiscogsReleaseBatchRequestBodyFactoryOptions,
  ): DiscogsReleaseBatchRequestBody {
    const instance: DiscogsReleaseBatchRequestBody = {
      ids: ["42"],
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      DiscogsReleaseBatchRequestBody,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const discogsReleaseBatchRequestBodyFactory =
  new DiscogsReleaseBatchRequestBodyFactory();
