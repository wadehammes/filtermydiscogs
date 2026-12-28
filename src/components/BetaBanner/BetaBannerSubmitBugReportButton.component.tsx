"use client";

import classNames from "classnames";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import { runSubmitBugReport } from "src/lib/sentry/runSubmitBugReport.client";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import styles from "./BetaBannerSubmitBugReportButton.module.css";

export type BetaBannerSubmitBugReportButtonProps = {
  onSubmitBugReport?: () => void;
  className?: string;
};

export const BetaBannerSubmitBugReportButton = ({
  onSubmitBugReport,
  className,
}: BetaBannerSubmitBugReportButtonProps) => {
  return (
    <button
      type="button"
      className={classNames(
        focusRingStyles.focusring,
        styles.feedbackButton,
        className,
      )}
      onClick={() => runSubmitBugReport(onSubmitBugReport)}
    >
      {SUBMIT_BUG_REPORT_NAV_LABEL}
    </button>
  );
};
