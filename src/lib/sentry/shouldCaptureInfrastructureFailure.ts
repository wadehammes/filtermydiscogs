import { isTransientDatabaseConnectionFailure } from "src/lib/databaseConnectionErrorMessage";
import type { InfrastructureFailureArea } from "src/lib/sentry/reportInfrastructureFailure";

export const shouldCaptureInfrastructureFailure = (
  area: InfrastructureFailureArea,
  error: unknown,
  extra?: Record<string, unknown>,
): boolean => {
  const source = extra?.source;
  const isPoolSource = source === "pool" || source === "pg_pool";

  if (
    area === "database" &&
    isPoolSource &&
    isTransientDatabaseConnectionFailure(error)
  ) {
    return false;
  }

  return true;
};
