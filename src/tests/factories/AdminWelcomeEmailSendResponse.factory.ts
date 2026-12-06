import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { AdminWelcomeEmailSendResponse } from "src/types/adminWelcomeEmail.types";
import type { KeysMatch } from "src/types/KeysMatch";

type AdminWelcomeEmailSendResponseFactoryOptions = Record<string, never>;

class AdminWelcomeEmailSendResponseFactory extends BaseFactory<
  AdminWelcomeEmailSendResponse,
  AdminWelcomeEmailSendResponseFactoryOptions
> {
  build(
    attributes?: Partial<AdminWelcomeEmailSendResponse>,
    _options?: AdminWelcomeEmailSendResponseFactoryOptions,
  ): AdminWelcomeEmailSendResponse {
    const instance: AdminWelcomeEmailSendResponse = {
      sent: true,
      discogsUserId: faker.number.int({ min: 1, max: 99_999 }),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      AdminWelcomeEmailSendResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  forUserId(discogsUserId: number): AdminWelcomeEmailSendResponse {
    return this.build({ sent: true, discogsUserId });
  }
}

export const adminWelcomeEmailSendResponseFactory =
  new AdminWelcomeEmailSendResponseFactory();
