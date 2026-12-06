import type { DonateCheckoutBody } from "src/lib/validation/donate.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type DonateCheckoutBodyFactoryOptions = Record<string, never>;

class DonateCheckoutBodyFactory extends BaseFactory<
  DonateCheckoutBody,
  DonateCheckoutBodyFactoryOptions
> {
  build(
    attributes?: Partial<DonateCheckoutBody>,
    _options?: DonateCheckoutBodyFactoryOptions,
  ): DonateCheckoutBody {
    const instance: DonateCheckoutBody = {
      amountCents: 500,
      returnTo: "about",
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      DonateCheckoutBody,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const donateCheckoutBodyFactory = new DonateCheckoutBodyFactory();
