import { faker } from "@faker-js/faker";
import type { DonateCheckoutResponse } from "src/lib/validation/donate.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type DonateCheckoutResponseFactoryOptions = Record<string, never>;

class DonateCheckoutResponseFactory extends BaseFactory<
  DonateCheckoutResponse,
  DonateCheckoutResponseFactoryOptions
> {
  build(
    attributes?: Partial<DonateCheckoutResponse>,
    _options?: DonateCheckoutResponseFactoryOptions,
  ): DonateCheckoutResponse {
    const sessionId = `cs_test_${faker.string.alphanumeric(24)}`;
    const instance: DonateCheckoutResponse = {
      url: `https://checkout.stripe.com/c/pay/${sessionId}`,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      DonateCheckoutResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const donateCheckoutResponseFactory =
  new DonateCheckoutResponseFactory();
