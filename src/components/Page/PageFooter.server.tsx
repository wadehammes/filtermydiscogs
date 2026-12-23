import classNames from "classnames";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { PageFooterStatsClient } from "src/components/Page/PageFooterStats.client";
import { PageFooterStats } from "src/components/Page/PageFooterStats.server";
import { SupportProjectNavLink } from "src/components/SupportProjectNavLink/SupportProjectNavLink.component";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import { SUPPORT_PROJECT_ABOUT_PATH } from "src/constants/supportProjectToast.constants";
import Heart from "src/styles/icons/heart-thin.svg";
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
        <p className={styles.footerCopyrightMeta}>
          <span
            className={classNames({
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            <Link href="/about">About</Link>
          </span>
          &bull;
          <span
            className={classNames({
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            <Link href="/faq">FAQ</Link>
          </span>
          &bull;
          <span
            className={classNames({
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            <Link href="/for-agents">For agents</Link>
          </span>
          &bull;
          <span
            className={classNames({
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            <Link href="/contact">{CONTACT_NAV_LABEL}</Link>
          </span>
          &bull;
          <span
            className={classNames({
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            <SupportProjectNavLink donatePath={SUPPORT_PROJECT_ABOUT_PATH}>
              Contribute to the project
            </SupportProjectNavLink>
          </span>
          <span
            className={classNames({
              [styles.onGradientMuted]: variant === "gradient",
            })}
          >
            &copy; {currentYear}
          </span>
        </p>
      </div>
    </footer>
  );
};
