import "server-only";

import { isTransientDatabaseConnectionFailure } from "src/lib/databaseConnectionErrorMessage";
import {
  isResendSenderConfigurationError,
  isTransientResendDeliveryFailure,
} from "src/lib/resend.server";
import { reportTaggedAppError } from "src/lib/sentry/reportTaggedAppError.server";
import { sentryUserVisibleTag } from "src/lib/sentry/sentryUserVisibleTag";
import { shouldReportHttpFailure } from "src/lib/sentry/shouldReportHttpFailure";

const sentryHttpStatusCapture = (status: number) => ({
  tags: { httpStatus: String(status) },
  extra: { httpStatus: status },
});

export const reportApiRouteFailure = (
  route: string,
  error: unknown,
  context?: {
    status?: number;
    extra?: Record<string, unknown>;
    alsoReportStatuses?: readonly number[];
  },
) => {
  const shouldReportOptions =
    context?.alsoReportStatuses !== undefined
      ? { alsoReportStatuses: context.alsoReportStatuses }
      : undefined;

  if (!shouldReportHttpFailure(context?.status, shouldReportOptions)) {
    return;
  }

  if (context?.status === 503 && isTransientDatabaseConnectionFailure(error)) {
    return;
  }

  if (isResendSenderConfigurationError(error)) {
    return;
  }

  if (error instanceof Error && isTransientResendDeliveryFailure(error)) {
    return;
  }

  const httpStatusCapture =
    context?.status !== undefined
      ? sentryHttpStatusCapture(context.status)
      : undefined;

  reportTaggedAppError(
    {
      "api.route": route,
      ...sentryUserVisibleTag(false),
      ...httpStatusCapture?.tags,
    },
    error,
    {
      extra: {
        ...context?.extra,
        ...httpStatusCapture?.extra,
      },
    },
  );
};
