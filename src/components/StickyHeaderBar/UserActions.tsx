import { Menu } from "@base-ui/react/menu";
import classNames from "classnames";
import Link from "next/link";
import { useCallback, useState } from "react";
import { UserActionsDropdownPanel } from "src/components/StickyHeaderBar/UserActionsDropdownPanel.component";
import { useAuth } from "src/context/auth.context";
import { useCloseUserMenuOnBelowDesktop } from "src/hooks/useCloseMobileDrawerOnDesktop.hook";
import { resolveSentryEnabled } from "src/lib/sentry/sentryInitOptions";
import { ExpandChevronThinIcon } from "src/styles/icons/ExpandChevronThinIcon.component";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { definedProps } from "src/utils/definedProps";
import { buildDiscogsAvatarProxyUrl } from "src/utils/discogsAvatarUrl";
import styles from "./UserActions.module.css";

interface UserActionsProps {
  variant?: "mobile" | "desktop";
  showMosaic?: boolean;
  showUsername?: boolean;
  showSubmitBugReport?: boolean;
  onSubmitBugReport?: () => void;
}

export const UserActions = ({
  variant = "desktop",
  showMosaic = true,
  showUsername = true,
  showSubmitBugReport: showSubmitBugReportProp,
  onSubmitBugReport: onSubmitBugReportProp,
}: UserActionsProps) => {
  const { logout, state: authState } = useAuth();
  const { username, avatarUrl } = authState;
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const showSubmitBugReport = showSubmitBugReportProp ?? resolveSentryEnabled();

  const handleLogout = useCallback(async () => {
    setIsDropdownOpen(false);
    await logout();
  }, [logout]);

  const handleMenuNavigation = useCallback(() => {
    setIsDropdownOpen(false);
  }, []);

  const closeUserMenu = useCallback(() => {
    setIsDropdownOpen(false);
  }, []);

  useCloseUserMenuOnBelowDesktop(closeUserMenu);

  const containerClass = classNames({
    [styles.mobileActions]: variant === "mobile",
    [styles.userSection]: variant !== "mobile",
  });

  return (
    <div className={containerClass}>
      {showMosaic ? (
        <Link
          href="/mosaic"
          className={classNames(focusRingStyles.focusring, styles.mosaicLink)}
          aria-label="View mosaic"
        >
          <span>🖼️</span>
          <span>Mosaic</span>
        </Link>
      ) : null}

      {showUsername && username != null ? (
        <Menu.Root open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
          <Menu.Trigger
            className={classNames(
              focusRingStyles.focusring,
              styles.usernameTrigger,
            )}
          >
            {avatarUrl ? (
              <img
                alt=""
                className={styles.avatar}
                src={buildDiscogsAvatarProxyUrl(avatarUrl, 24)}
                loading="eager"
                width={24}
                height={24}
              />
            ) : (
              <span aria-hidden className={styles.avatarFallback}>
                {username.charAt(0).toUpperCase()}
              </span>
            )}
            <span className={styles.username}>{username}</span>
            <span className={styles.chevronIcon} aria-hidden>
              <ExpandChevronThinIcon />
            </span>
          </Menu.Trigger>
          {isDropdownOpen ? (
            <UserActionsDropdownPanel
              onLogout={handleLogout}
              onMenuNavigation={handleMenuNavigation}
              showSubmitBugReport={showSubmitBugReport}
              {...definedProps({ onSubmitBugReport: onSubmitBugReportProp })}
            />
          ) : null}
        </Menu.Root>
      ) : null}
    </div>
  );
};
