"use client";

import { DrawerPanelBody } from "src/components/DrawerPanelBody/DrawerPanelBody.component";
import { drawerPanelBodyClassNames } from "src/components/DrawerPanelBody/drawerPanelBodyClassNames";
import { Button } from "src/ui/Button/Button.component";
import { EmptyState } from "src/ui/EmptyState/EmptyState.component";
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
  <DrawerPanelBody>
    <EmptyState
      variant="panel"
      title={title}
      description="Try again in a moment."
      className={drawerPanelBodyClassNames.emptyState}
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
  </DrawerPanelBody>
);
