import { isTransientDatabaseConnectionFailure } from "src/lib/databaseConnectionErrorMessage";
import type { InfrastructureFailureArea } from "src/lib/sentry/reportInfrastructureFailure";

export const shouldCaptureInfrastructureFailure = (
  area: InfrastructureFailureArea,
  error: unknown,
  extra?: Record<string, unknown>,
): boolean => {
  if (
    area === "database" &&
    extra?.source === "pool" &&
    isTransientDatabaseConnectionFailure(error)
  ) {
    return false;
  }

  return true;
};
