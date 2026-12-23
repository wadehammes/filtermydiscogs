import classNames from "classnames";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { PageFooterStatsClient } from "src/components/Page/PageFooterStats.client";
import { PageFooterStats } from "src/components/Page/PageFooterStats.server";
import { SupportProjectNavLink } from "src/components/SupportProjectNavLink/SupportProjectNavLink.component";
import {
  PAGE_FOOTER_CONTRIBUTE_ARIA_LABEL,
  PAGE_FOOTER_CONTRIBUTE_LABEL,
  PAGE_FOOTER_NAV_ITEMS,
} from "src/constants/pageFooterNav.constants";
import { SUPPORT_PROJECT_ABOUT_PATH } from "src/constants/supportProjectToast.constants";
import Heart from "src/styles/icons/heart-thin.svg";
import { definedProps } from "src/utils/definedProps";
import styles from "./Page.module.css";

type PageFooterProps = {
  variant?: "default" | "gradient";
  communityStats?: "server" | "client";
};
const getCopyrightYear = async () => {
  "use cache";

  cacheLife("max");
  return await Promise.resolve(new Date().getFullYear());
};
export const PageFooter = async ({
  variant = "default",
  communityStats = "server",
}: PageFooterProps) => {
  const currentYear = await getCopyrightYear();
  return (
    <footer
      className={classNames(styles.footerShell, {
        [styles.footerShellGradient]: variant === "gradient",
      })}
    >
      {communityStats === "client" ? (
        <PageFooterStatsClient variant={variant} />
      ) : (
        <Suspense fallback={null}>
          <PageFooterStats variant={variant} />
        </Suspense>
      )}
      <div
        className={classNames(styles.footer, {
          [styles.footerGradient]: variant === "gradient",
        })}
      >
        <p>
          <Heart /> made with love by{" "}
          <a
            href="https://wadehammes.com"
            target="_blank"
            rel="noreferrer"
            className={classNames({
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            Wade Hammes
          </a>
        </p>
        <div className={styles.footerMeta}>
          <nav className={styles.footerNav} aria-label="Footer">
            {PAGE_FOOTER_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={classNames(styles.footerNavLink, {
                  [styles.onGradientMuted]: variant === "gradient",
                })}
                {...definedProps(
                  item.ariaLabel ? { "aria-label": item.ariaLabel } : {},
                )}
              >
                {item.label}
              </Link>
            ))}
            <SupportProjectNavLink
              donatePath={SUPPORT_PROJECT_ABOUT_PATH}
              className={classNames(styles.footerNavLink, {
                [styles.onGradientMuted]: variant === "gradient",
              })}
              aria-label={PAGE_FOOTER_CONTRIBUTE_ARIA_LABEL}
            >
              {PAGE_FOOTER_CONTRIBUTE_LABEL}
            </SupportProjectNavLink>
          </nav>
          <p
            className={classNames(styles.footerCopyright, {
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            &copy; {currentYear}
          </p>
        </div>
      </div>
    </footer>
  );
};
