import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type {
  AdminWelcomeEmailPendingResponse,
  AdminWelcomeEmailPendingUser,
} from "src/types/adminWelcomeEmail.types";
import type { KeysMatch } from "src/types/KeysMatch";

type AdminWelcomeEmailPendingResponseFactoryOptions = Record<string, never>;

class AdminWelcomeEmailPendingResponseFactory extends BaseFactory<
  AdminWelcomeEmailPendingResponse,
  AdminWelcomeEmailPendingResponseFactoryOptions
> {
  build(
    attributes?: Partial<AdminWelcomeEmailPendingResponse>,
    _options?: AdminWelcomeEmailPendingResponseFactoryOptions,
  ): AdminWelcomeEmailPendingResponse {
    const user: AdminWelcomeEmailPendingUser = {
      discogsUserId: faker.number.int({ min: 1, max: 99_999 }),
      username: faker.internet.username(),
      email: faker.internet.email(),
      createdAt: faker.date.past().toISOString(),
      loginCount: faker.number.int({ min: 1, max: 10 }),
    };

    const instance: AdminWelcomeEmailPendingResponse = {
      users: [user],
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      AdminWelcomeEmailPendingResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  empty(): AdminWelcomeEmailPendingResponse {
    return this.build({ users: [] });
  }
}

export const adminWelcomeEmailPendingResponseFactory =
  new AdminWelcomeEmailPendingResponseFactory();
