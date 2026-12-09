"use client";

import Button from "src/components/Button/Button.component";
import { EmptyState } from "src/components/EmptyState/EmptyState.component";
import styles from "./DrawerLoadRetry.module.css";

export interface DrawerLoadRetryProps {
  title: string;
  onRetry: () => void;
  isRetrying?: boolean;
  testId?: string;
}

export const DrawerLoadRetry = ({
  title,
  onRetry,
  isRetrying = false,
  testId = "fmdDrawerLoadRetry",
}: DrawerLoadRetryProps) => (
  <EmptyState
    variant="panel"
    title={title}
    description="Try again in a moment."
    className={styles.panel}
    testId={testId}
  >
    <div className={styles.actions}>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onPress={onRetry}
        isLoading={isRetrying}
        loadingText="Trying again"
      >
        Try again
      </Button>
    </div>
  </EmptyState>
);
