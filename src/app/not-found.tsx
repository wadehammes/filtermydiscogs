import classNames from "classnames";
import type { Metadata } from "next";
import Link from "next/link";
import { PRIVATE_PAGE_ROBOTS } from "src/constants/siteMetadata";
import styles from "src/styles/modules/error-boundary.module.css";
import buttonStyles from "src/ui/Button/Button.module.css";
import { cardClasses } from "src/ui/Card/cardClasses";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you requested does not exist.",
  robots: PRIVATE_PAGE_ROBOTS,
};

export default function NotFound() {
  return (
    <div className={styles.shell}>
      <main className={styles.inner}>
        <div className={cardClasses("elevated", styles.fallbackCard)}>
          <h1 className={styles.titlePage}>Page not found</h1>
          <p className={styles.message}>
            That URL is not part of FilterMyDisco.gs. Check the address or head
            back to the home page.
          </p>
          <div className={styles.actions}>
            <Link
              className={classNames(
                buttonStyles.button,
                buttonStyles.primary,
                buttonStyles.md,
              )}
              href="/"
            >
              Go home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
