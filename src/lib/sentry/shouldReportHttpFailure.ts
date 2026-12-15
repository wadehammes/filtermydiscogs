export type ShouldReportHttpFailureOptions = {
  alsoReportStatuses?: readonly number[];
};

export const shouldReportHttpFailure = (
  status?: number,
  options?: ShouldReportHttpFailureOptions,
): boolean => {
  if (status === undefined) {
    return false;
  }

  if (options?.alsoReportStatuses?.includes(status)) {
    return true;
  }

  return status >= 500;
};
