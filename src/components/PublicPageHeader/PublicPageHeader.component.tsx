"use client";

import classNames from "classnames";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LoginConnectButton } from "src/components/LoginConnectButton/LoginConnectButton.component";
import { MobilePlaybackHeaderControl } from "src/components/MobilePlaybackHeaderControl/MobilePlaybackHeaderControl.component";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import { TABLET_UP_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { publicPageOAuthReturnTo } from "src/constants/oauthReturnTo.constants";
import { SITE_NAME, SITE_WORDMARK } from "src/constants/siteMetadata";
import { useAuth } from "src/context/auth.context";
import { useIsMiniPlayerVisible } from "src/context/releasePlayback.context";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import FMDIcon from "src/styles/icons/fmd-icon.svg";
import InstagramIcon from "src/styles/icons/instagram.svg";
import MenuIcon from "src/styles/icons/menu.svg";
import XIcon from "src/styles/icons/x-thin.svg";
import typography from "src/styles/modules/typography.module.css";
import { BottomDrawer } from "src/ui/BottomDrawer/BottomDrawer.component";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { definedProps } from "src/utils/definedProps";
import styles from "./PublicPageHeader.module.css";

type PublicPageHeaderProps = {
  currentPage?: "home" | "about" | "contact" | "faq" | "for-agents" | "legal";
  variant?: "default" | "gradient";
};

const PUBLIC_NAV_ITEMS = [
  { page: "home", href: "/", label: "Home" },
  { page: "about", href: "/about", label: "About" },
  { page: "faq", href: "/faq", label: "FAQ" },
  { page: "contact", href: "/contact", label: CONTACT_NAV_LABEL },
  { page: "legal", href: "/legal", label: "Legal" },
] as const;

const PUBLIC_DESKTOP_NAV_MEDIA_QUERY = TABLET_UP_MEDIA_QUERY;

const getNavLinkClassName = ({
  currentPage,
  page,
  variant,
  linkClassName,
}: {
  currentPage: PublicPageHeaderProps["currentPage"];
  page: (typeof PUBLIC_NAV_ITEMS)[number]["page"];
  variant: PublicPageHeaderProps["variant"];
  linkClassName: string;
}) => {
  const isActive = currentPage === page;
  const isGradient = variant === "gradient";

  return classNames(linkClassName, {
    [styles.navLinkActive]: isActive && !isGradient,
    [styles.navLinkGradient]: isGradient,
    [styles.navLinkGradientActive]: isActive && isGradient,
  });
};

const PublicPageHeaderNavLinks = ({
  currentPage,
  variant,
  linkClassName,
  menuItemClassName,
  onNavigate,
}: {
  currentPage: PublicPageHeaderProps["currentPage"];
  variant: PublicPageHeaderProps["variant"];
  linkClassName: string;
  menuItemClassName?: string;
  onNavigate?: () => void;
}) => {
  return (
    <>
      {PUBLIC_NAV_ITEMS.map(({ page, href, label }) => (
        <Link
          key={page}
          href={href}
          className={classNames(
            getNavLinkClassName({
              currentPage,
              page,
              variant,
              linkClassName,
            }),
            menuItemClassName,
            {
              [styles.menuItemActive]:
                Boolean(menuItemClassName) && currentPage === page,
            },
          )}
          {...definedProps({ onClick: onNavigate })}
          {...(currentPage === page ? { "aria-current": "page" as const } : {})}
        >
          {label}
        </Link>
      ))}
    </>
  );
};

export const PublicPageHeader = ({
  currentPage,
  variant = "default",
}: PublicPageHeaderProps) => {
  const isGradient = variant === "gradient";
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isDesktopNav = useMediaQuery(PUBLIC_DESKTOP_NAV_MEDIA_QUERY, false);
  const isMiniPlayerVisible = useIsMiniPlayerVisible();
  const {
    login,
    state: { isLoading, reconnectUsername },
  } = useAuth();

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  const oauthReturnTo =
    currentPage && currentPage in publicPageOAuthReturnTo
      ? publicPageOAuthReturnTo[
          currentPage as keyof typeof publicPageOAuthReturnTo
        ]
      : undefined;

  const connect = useCallback(() => {
    login(oauthReturnTo ? { returnTo: oauthReturnTo } : undefined);
  }, [login, oauthReturnTo]);

  const connectFromMenu = useCallback(() => {
    closeMenu();
    login(oauthReturnTo ? { returnTo: oauthReturnTo } : undefined);
  }, [closeMenu, login, oauthReturnTo]);

  useEffect(() => {
    if (isDesktopNav) {
      closeMenu();
    }
  }, [closeMenu, isDesktopNav]);

  return (
    <header
      className={classNames(styles.header, {
        [styles.headerGradient]: isGradient,
      })}
      data-testid="fmdPublicPageHeader"
    >
      <div className={styles.headerContent}>
        <Link href="/" className={styles.logoLink} aria-label={SITE_NAME}>
          <FMDIcon aria-hidden className={styles.logoIcon} />
          <span className={typography.siteWordmark}>{SITE_WORDMARK}</span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Public">
          <div className={styles.linkGroup}>
            <PublicPageHeaderNavLinks
              currentPage={currentPage}
              variant={variant}
              linkClassName={styles.navLink}
            />
            <LoginConnectButton
              size="sm"
              onClick={connect}
              disabled={isLoading}
              isLoading={isLoading}
              reconnectUsername={reconnectUsername}
              className={styles.desktopConnect}
            />
          </div>
          <div className={styles.navActions}>
            <a
              href="https://www.instagram.com/filtermydiscogs"
              target="_blank"
              rel="noopener noreferrer"
              className={classNames(styles.socialLink, {
                [styles.socialLinkGradient]: isGradient,
              })}
              aria-label="Follow @filtermydiscogs on Instagram"
            >
              <InstagramIcon className={styles.socialIcon} />
            </a>
          </div>
        </nav>

        <div className={styles.mobileControls}>
          <MobilePlaybackHeaderControl />
          <button
            type="button"
            className={classNames(focusRingStyles.focusring, styles.menuButton)}
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="public-mobile-menu-title"
            data-popup-open={isMenuOpen ? true : undefined}
          >
            {isMenuOpen ? (
              <XIcon className={styles.menuIcon} aria-hidden />
            ) : (
              <MenuIcon className={styles.menuIcon} aria-hidden />
            )}
          </button>
        </div>
      </div>

      <BottomDrawer
        isOpen={isMenuOpen}
        onClose={closeMenu}
        chrome
        contentFlush
        title="Menu"
        titleId="public-mobile-menu-title"
        closeButtonAriaLabel="Close menu"
        headerClassName={styles.menuDrawerHeader}
        dataAttribute="data-public-mobile-menu-open"
        aboveMiniPlayer={isMiniPlayerVisible}
      >
        <div className={styles.menuBody}>
          <nav className={styles.menuNav} aria-label="Public">
            <PublicPageHeaderNavLinks
              currentPage={currentPage}
              variant={variant}
              linkClassName={styles.navLink}
              menuItemClassName={styles.menuItem}
              onNavigate={closeMenu}
            />
            <div className={styles.menuConnect}>
              <LoginConnectButton
                size="sm"
                onClick={connectFromMenu}
                disabled={isLoading}
                isLoading={isLoading}
                reconnectUsername={reconnectUsername}
                className={styles.menuConnectButton}
              />
            </div>
          </nav>
          <div className={styles.menuFooter}>
            <a
              href="https://www.instagram.com/filtermydiscogs"
              target="_blank"
              rel="noopener noreferrer"
              className={classNames(
                focusRingStyles.focusring,
                styles.menuFooterLink,
                {
                  [styles.socialLinkGradient]: isGradient,
                },
              )}
              onClick={closeMenu}
            >
              <InstagramIcon className={styles.socialIcon} aria-hidden />
              <span>@filtermydiscogs</span>
            </a>
          </div>
        </div>
      </BottomDrawer>
    </header>
  );
};
