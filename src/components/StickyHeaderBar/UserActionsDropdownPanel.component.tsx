import { Menu } from "@base-ui/react/menu";
import classNames from "classnames";
import Link from "next/link";
import { SupportProjectNavLink } from "src/components/SupportProjectNavLink/SupportProjectNavLink.component";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import { SUPPORT_PROJECT_NAV_LABEL } from "src/constants/supportProjectToast.constants";
import { WHATS_NEW_NAV_LABEL } from "src/constants/whatsNew.constants";
import { runSubmitBugReport } from "src/lib/sentry/runSubmitBugReport.client";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import {
  InlinePopoverMenu,
  inlinePopoverMenuStyles,
} from "src/ui/InlinePopoverMenu/InlinePopoverMenu.component";
import { ThemeSwitcher } from "src/ui/ThemeSwitcher/ThemeSwitcher.component";
import { openWhatsNewDialog } from "src/utils/whatsNewDialogBridge";
import styles from "./UserActions.module.css";

export interface UserActionsDropdownPanelProps {
  onMenuNavigation: () => void;
  onLogout: () => void;
  onSubmitBugReport?: () => void;
  showSubmitBugReport: boolean;
}

export const UserActionsDropdownPanel = ({
  onMenuNavigation,
  onLogout,
  onSubmitBugReport,
  showSubmitBugReport,
}: UserActionsDropdownPanelProps) => (
  <InlinePopoverMenu.Panel
    align="end"
    popupClassName={styles.menuPopup}
    portaled={false}
    useOverlayStack={false}
  >
    <InlinePopoverMenu.List>
      <Menu.LinkItem
        closeOnClick
        render={
          <Link href="/settings" className={inlinePopoverMenuStyles.linkRow} />
        }
        className={inlinePopoverMenuStyles.item}
        onClick={onMenuNavigation}
      >
        Settings
      </Menu.LinkItem>
      <Menu.LinkItem
        closeOnClick
        render={
          <Link href="/about" className={inlinePopoverMenuStyles.linkRow} />
        }
        className={inlinePopoverMenuStyles.item}
        onClick={onMenuNavigation}
      >
        About
      </Menu.LinkItem>
      <Menu.LinkItem
        closeOnClick
        render={
          <Link href="/contact" className={inlinePopoverMenuStyles.linkRow} />
        }
        className={inlinePopoverMenuStyles.item}
        onClick={onMenuNavigation}
      >
        {CONTACT_NAV_LABEL}
      </Menu.LinkItem>
      <Menu.Item
        className={inlinePopoverMenuStyles.item}
        onClick={() => {
          onMenuNavigation();
          openWhatsNewDialog();
        }}
      >
        {WHATS_NEW_NAV_LABEL}
      </Menu.Item>
      {showSubmitBugReport ? (
        <Menu.Item
          className={inlinePopoverMenuStyles.item}
          onClick={() => {
            onMenuNavigation();
            runSubmitBugReport(onSubmitBugReport);
          }}
        >
          {SUBMIT_BUG_REPORT_NAV_LABEL}
        </Menu.Item>
      ) : null}
      <Menu.LinkItem
        closeOnClick
        render={
          <SupportProjectNavLink
            className={inlinePopoverMenuStyles.linkRow}
            onClick={onMenuNavigation}
          />
        }
        className={inlinePopoverMenuStyles.item}
      >
        {SUPPORT_PROJECT_NAV_LABEL}
      </Menu.LinkItem>
    </InlinePopoverMenu.List>
    <InlinePopoverMenu.Footer className={styles.menuFooterStretch}>
      <ThemeSwitcher variant="menu" />
    </InlinePopoverMenu.Footer>
    <InlinePopoverMenu.Footer>
      <Menu.Item
        className={classNames(focusRingStyles.focusring, styles.logoutItem)}
        onClick={() => {
          void onLogout();
        }}
      >
        Logout
      </Menu.Item>
    </InlinePopoverMenu.Footer>
  </InlinePopoverMenu.Panel>
);
