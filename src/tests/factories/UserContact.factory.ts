import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import type {
  UserContact,
  UserContactPatch,
} from "src/types/userContact.types";
import { defaultUserContact } from "src/utils/userContact.helpers";

type UserContactFactoryOptions = Record<string, never>;

class UserContactFactory extends BaseFactory<
  UserContact,
  UserContactFactoryOptions
> {
  build(
    attributes?: Partial<UserContact>,
    _options?: UserContactFactoryOptions,
  ): UserContact {
    const instance: UserContact = {
      ...defaultUserContact(),
      email: faker.helpers.maybe(() => faker.internet.email()) ?? null,
      pendingEmail: null,
      emailVerified: faker.datatype.boolean(),
      marketingEmailsOptIn: faker.datatype.boolean(),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<UserContact, typeof instance> =
      undefined;

    return factoryBuilt;
  }

  defaults(): UserContact {
    return defaultUserContact();
  }

  verifiedEmail(attributes: Partial<UserContact> = {}): UserContact {
    return this.build({
      email: faker.internet.email(),
      pendingEmail: null,
      emailVerified: true,
      ...attributes,
    });
  }

  pendingEmailChange(attributes: Partial<UserContact> = {}): UserContact {
    const pendingEmail = faker.internet.email();
    return this.build({
      email: null,
      pendingEmail,
      emailVerified: false,
      ...attributes,
    });
  }

  emailPatch(attributes: Partial<UserContactPatch> = {}): UserContactPatch {
    return {
      email: faker.internet.email(),
      ...attributes,
    };
  }
}

export const userContactFactory = new UserContactFactory();
