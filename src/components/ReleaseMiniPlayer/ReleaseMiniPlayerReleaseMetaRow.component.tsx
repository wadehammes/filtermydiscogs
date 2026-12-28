import classNames from "classnames";
import type { ReactNode } from "react";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { definedProps } from "src/utils/definedProps";
import styles from "./ReleaseMiniPlayer.module.css";

export const ReleaseMiniPlayerReleaseMetaRow = ({
  onReleaseClick,
  openRelease,
  prefetchPointerProps,
  cover,
  metaLines,
}: {
  onReleaseClick?: (instanceId: string) => void;
  openRelease: () => void;
  prefetchPointerProps?: Record<string, unknown>;
  cover: ReactNode;
  metaLines: ReactNode;
}) => {
  if (onReleaseClick) {
    return (
      <button
        type="button"
        className={classNames(
          focusRingStyles.focusring,
          styles.openReleaseButton,
        )}
        onClick={openRelease}
        title="Open release details"
        {...definedProps(prefetchPointerProps ?? {})}
      >
        {cover}
        <div className={styles.metaLines}>{metaLines}</div>
      </button>
    );
  }

  return (
    <div className={styles.releaseInfo}>
      {cover}
      <div className={styles.metaLines}>{metaLines}</div>
    </div>
  );
};
