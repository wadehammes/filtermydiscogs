"use client";

import { Menu } from "@base-ui/react/menu";
import Link from "next/link";
import { DrawerFooterMoreMenu } from "src/components/DrawerFooterMoreMenu/DrawerFooterMoreMenu.component";
import { SupportProjectNavLink } from "src/components/SupportProjectNavLink/SupportProjectNavLink.component";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import { SUPPORT_PROJECT_NAV_LABEL } from "src/constants/supportProjectToast.constants";
import { WHATS_NEW_NAV_LABEL } from "src/constants/whatsNew.constants";
import { useInlinePopoverMenuClose } from "src/hooks/useInlinePopoverMenuClose.hook";
import { runSubmitBugReport } from "src/lib/sentry/runSubmitBugReport.client";
import { resolveSentryEnabled } from "src/lib/sentry/sentryInitOptions";
import { inlinePopoverMenuStyles } from "src/ui/InlinePopoverMenu/InlinePopoverMenu.component";
import { definedProps } from "src/utils/definedProps";
import { openWhatsNewDialog } from "src/utils/whatsNewDialogBridge";

type MobileMenuFooterMoreMenuProps = {
  onLogout: () => void;
  onNavigate: () => void;
  onSubmitBugReport?: () => void;
  showSubmitBugReport?: boolean;
  triggerClassName?: string;
  triggerIconClassName?: string;
};

export const MobileMenuFooterMoreMenu = ({
  onLogout,
  onNavigate,
  onSubmitBugReport,
  showSubmitBugReport: showSubmitBugReportProp,
  triggerClassName,
  triggerIconClassName,
}: MobileMenuFooterMoreMenuProps) => {
  const { isOpen, runAction, setIsOpen } = useInlinePopoverMenuClose();
  const showSubmitBugReport = showSubmitBugReportProp ?? resolveSentryEnabled();

  return (
    <DrawerFooterMoreMenu
      {...definedProps({
        triggerClassName,
        triggerIconClassName,
      })}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      panelTestId="fmdMobileMenuFooterMorePopup"
      testId="fmdMobileMenuFooterMoreMenu"
    >
      <Menu.LinkItem
        closeOnClick
        render={
          <Link href="/about" className={inlinePopoverMenuStyles.linkRow} />
        }
        className={inlinePopoverMenuStyles.item}
        onClick={() => {
          runAction(onNavigate);
        }}
      >
        About
      </Menu.LinkItem>
      <Menu.LinkItem
        closeOnClick
        render={
          <Link href="/contact" className={inlinePopoverMenuStyles.linkRow} />
        }
        className={inlinePopoverMenuStyles.item}
        onClick={() => {
          runAction(onNavigate);
        }}
      >
        {CONTACT_NAV_LABEL}
      </Menu.LinkItem>
      <Menu.Item
        className={inlinePopoverMenuStyles.item}
        onClick={() => {
          runAction(() => {
            openWhatsNewDialog();
          });
        }}
      >
        {WHATS_NEW_NAV_LABEL}
      </Menu.Item>
      {showSubmitBugReport ? (
        <Menu.Item
          className={inlinePopoverMenuStyles.item}
          onClick={() => {
            runAction(() => {
              onNavigate();
              runSubmitBugReport(onSubmitBugReport);
            });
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
            onClick={() => {
              runAction(onNavigate);
            }}
          />
        }
        className={inlinePopoverMenuStyles.item}
      >
        {SUPPORT_PROJECT_NAV_LABEL}
      </Menu.LinkItem>
      <Menu.Item
        className={inlinePopoverMenuStyles.itemDanger}
        onClick={() => {
          runAction(onLogout);
        }}
      >
        Logout
      </Menu.Item>
    </DrawerFooterMoreMenu>
  );
};
