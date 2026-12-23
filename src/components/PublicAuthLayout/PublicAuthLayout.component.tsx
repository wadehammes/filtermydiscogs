"use client";

import classNames from "classnames";
import type { ReactNode } from "react";
import { MarketingLoginPreviewCleanup } from "src/components/PublicAuthLayout/MarketingLoginPreviewCleanup.client";
import { PublicAuthHeader } from "src/components/PublicAuthLayout/PublicAuthHeader.component";
import publicShellTypeScale from "src/styles/modules/public-shell-type-scale.module.css";
import styles from "./PublicAuthLayout.module.css";

type PublicAuthLayoutProps = {
  authenticatedNavPage?: "about" | "contact" | "faq" | "legal";
  centerMain?: boolean;
  children: ReactNode;
  currentPage?: "home" | "about" | "contact" | "faq" | "for-agents" | "legal";
  footer?: ReactNode;
  header?: ReactNode;
  mainAriaLabel?: string;
  omitMainLandmark?: boolean;
};

export const PublicAuthLayout = ({
  authenticatedNavPage,
  centerMain = false,
  children,
  currentPage = "home",
  footer,
  header,
  mainAriaLabel,
  omitMainLandmark = false,
}: PublicAuthLayoutProps) => {
  const MainTag = omitMainLandmark ? "div" : "main";

  return (
    <div
      className={classNames(
        styles.container,
        publicShellTypeScale.publicShellTypeScale,
      )}
      data-testid="fmdPublicAuthLayout"
    >
      {header ?? (
        <PublicAuthHeader
          currentPage={currentPage}
          {...(authenticatedNavPage ? { authenticatedNavPage } : {})}
        />
      )}
      <MainTag
        className={classNames(styles.main, {
          [styles.mainCentered]: centerMain,
        })}
        {...(mainAriaLabel != null && !omitMainLandmark
          ? { "aria-label": mainAriaLabel }
          : {})}
      >
        {currentPage !== "home" ? <MarketingLoginPreviewCleanup /> : null}
        {children}
      </MainTag>
      {footer}
    </div>
  );
};
