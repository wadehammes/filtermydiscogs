import { faker } from "@faker-js/faker";
import { type JsonValue, ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { userPreferencesFactory } from "src/tests/factories/UserPreferences.factory";
import type { KeysMatch } from "src/types/KeysMatch";
import { toPrismaJsonValue } from "src/utils/toPrismaJsonValue";

export type PrismaUser = Pick<
  Models.public_Users,
  | "discogsUserId"
  | "username"
  | "preferences"
  | "loginCount"
  | "supportToastDismissed"
  | "supportToastPending"
  | "email"
  | "emailVerifiedAt"
  | "emailPending"
  | "emailVerificationTokenHash"
  | "emailVerificationExpiresAt"
  | "marketingEmailsOptIn"
  | "welcomeEmailSent"
  | "lastSeenAt"
  | "createdAt"
  | "updatedAt"
>;

type PrismaUserFactoryOptions = {
  userId?: number;
  username?: string;
};

class PrismaUserFactory extends BaseFactory<
  PrismaUser,
  PrismaUserFactoryOptions
> {
  build(
    attributes?: Partial<PrismaUser>,
    options?: PrismaUserFactoryOptions,
  ): PrismaUser {
    const discogsUserId =
      options?.userId ?? faker.number.int({ min: 1, max: 999_999 });
    const username = options?.username ?? faker.internet.username();

    const instance = {
      discogsUserId,
      username,
      preferences: toPrismaJsonValue(
        userPreferencesFactory.defaults(),
      ) as JsonValue as Models.public_Users["preferences"],
      loginCount: 0,
      supportToastDismissed: false,
      supportToastPending: false,
      email: null,
      emailVerifiedAt: null,
      emailPending: null,
      emailVerificationTokenHash: null,
      emailVerificationExpiresAt: null,
      marketingEmailsOptIn: false,
      welcomeEmailSent: false,
      lastSeenAt: null,
      createdAt: ormTimestamp(faker.date.past()),
      updatedAt: ormTimestamp(faker.date.recent()),
    } satisfies PrismaUser;

    const factoryBuilt: PrismaUser = {
      ...instance,
      ...(attributes ?? {}),
    };

    const _allKeysMustBeInTheInstance: KeysMatch<PrismaUser, typeof instance> =
      undefined;

    return factoryBuilt;
  }
}

export const prismaUserFactory = new PrismaUserFactory();
