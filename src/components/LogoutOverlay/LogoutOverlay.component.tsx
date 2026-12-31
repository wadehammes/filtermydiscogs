import classNames from "classnames";
import dialogBackdropStyles from "src/ui/AppDialog/dialog-backdrop.module.css";
import { Spinner } from "src/ui/Spinner/Spinner.component";
import styles from "./LogoutOverlay.module.css";

interface LogoutOverlayProps {
  isVisible: boolean;
}

export const LogoutOverlay = ({ isVisible }: LogoutOverlayProps) => {
  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={classNames(dialogBackdropStyles.scrim, styles.overlay)}
      data-testid="fmdLogoutOverlay"
    >
      <div className={styles.content}>
        <Spinner
          size="xl"
          className={styles.spinner}
          aria-label="Logging out"
        />
        <h2 className={styles.title}>Logging Out of Discogs</h2>
        <p className={styles.subtitle}>Please wait while we log you out...</p>
      </div>
    </div>
  );
};
