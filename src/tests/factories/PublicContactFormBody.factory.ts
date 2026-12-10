import { faker } from "@faker-js/faker";
import type { PublicContactFormBody } from "src/lib/validation/contactForm.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type PublicContactFormBodyFactoryOptions = Record<string, never>;

class PublicContactFormBodyFactory extends BaseFactory<
  PublicContactFormBody,
  PublicContactFormBodyFactoryOptions
> {
  build(
    attributes?: Partial<PublicContactFormBody>,
    _options?: PublicContactFormBodyFactoryOptions,
  ): PublicContactFormBody {
    const instance: PublicContactFormBody = {
      category: "general",
      name: faker.internet.username(),
      email: faker.internet.email(),
      message: faker.lorem.paragraph(),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PublicContactFormBody,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  featureRequest(
    attributes?: Partial<PublicContactFormBody>,
  ): PublicContactFormBody {
    return this.build({
      category: "feature_request",
      ...attributes,
    });
  }

  general(attributes?: Partial<PublicContactFormBody>): PublicContactFormBody {
    return this.build({
      category: "general",
      ...attributes,
    });
  }
}

export const publicContactFormBodyFactory = new PublicContactFormBodyFactory();
