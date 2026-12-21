import { CRATE_LAYOUT_UNAVAILABLE_ERROR } from "src/constants/crate";
import { getErrorHttpStatus } from "src/lib/sentry/getErrorHttpStatus";

export const shouldReportCrateLayoutMutationClientFailure = (
  error: unknown,
): boolean => {
  return !(
    getErrorHttpStatus(error) === 503 &&
    error instanceof Error &&
    error.message === CRATE_LAYOUT_UNAVAILABLE_ERROR
  );
};
