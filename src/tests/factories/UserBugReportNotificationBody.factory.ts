import { faker } from "@faker-js/faker";
import { SENTRY_USER_FEEDBACK_SOURCE_TAG } from "src/constants/sentryUserFeedbackForm.constants";
import type { UserBugReportNotificationBody } from "src/lib/validation/userBugReportNotification.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type UserBugReportNotificationBodyFactoryOptions = Record<string, never>;

class UserBugReportNotificationBodyFactory extends BaseFactory<
  UserBugReportNotificationBody,
  UserBugReportNotificationBodyFactoryOptions
> {
  build(
    attributes?: Partial<UserBugReportNotificationBody>,
    _options?: UserBugReportNotificationBodyFactoryOptions,
  ): UserBugReportNotificationBody {
    const instance: UserBugReportNotificationBody = {
      message: faker.lorem.sentence(),
      feedbackSourceTag: SENTRY_USER_FEEDBACK_SOURCE_TAG,
      email: faker.helpers.maybe(() => faker.internet.email()),
      name: faker.helpers.maybe(() => faker.person.fullName()),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      UserBugReportNotificationBody,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  fromUserMenu(
    attributes?: Partial<UserBugReportNotificationBody>,
  ): UserBugReportNotificationBody {
    return this.build({
      feedbackSourceTag: SENTRY_USER_FEEDBACK_SOURCE_TAG,
      ...attributes,
    });
  }
}

export const userBugReportNotificationBodyFactory =
  new UserBugReportNotificationBodyFactory();
