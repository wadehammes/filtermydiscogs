"use client";
import classNames from "classnames";

import { useEffect } from "react";
import styles from "src/styles/modules/error-boundary.module.css";
import { Button } from "src/ui/Button/Button.component";
import { cardClasses } from "src/ui/Card/cardClasses";

export interface ErrorFallbackViewProps {
  title: string;
  message: string;
  error: Error & { digest?: string };
  onRetry: () => void;
  logLabel: string;
  titleVariant?: "page" | "section";
}

const isLocalDevHostname = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  const { hostname } = window.location;
  return hostname === "localhost" || hostname === "127.0.0.1";
};

export const ErrorFallbackView = ({
  title,
  message,
  error,
  onRetry,
  logLabel,
  titleVariant = "page",
}: ErrorFallbackViewProps) => {
  const showErrorDetails = isLocalDevHostname();
  const TitleTag = titleVariant === "page" ? "h1" : "h2";

  useEffect(() => {
    if (showErrorDetails) {
      console.error(logLabel, error);
    }

    void import("src/lib/sentry/reportClientFailure").then(
      ({ reportClientFailure }) => {
        reportClientFailure("error_boundary", error, { logLabel });
      },
    );
  }, [error, logLabel, showErrorDetails]);

  return (
    <div className={styles.shell}>
      <div className={styles.inner}>
        <div
          className={cardClasses("elevated", styles.fallbackCard)}
          role="alert"
        >
          <TitleTag
            className={classNames({
              [styles.titlePage]: titleVariant === "page",
              [styles.titleSection]: titleVariant !== "page",
            })}
          >
            {title}
          </TitleTag>
          <p className={styles.message}>{message}</p>
          {showErrorDetails ? (
            <details className={styles.details}>
              <summary className={styles.detailsSummary}>
                Error details (development only)
              </summary>
              <pre className={styles.detailsContent}>
                {error.message}
                {error.digest ? `\n\nDigest: ${error.digest}` : ""}
              </pre>
            </details>
          ) : null}
          <div className={styles.actions}>
            <Button type="button" variant="primary" onPress={onRetry}>
              Try again
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
