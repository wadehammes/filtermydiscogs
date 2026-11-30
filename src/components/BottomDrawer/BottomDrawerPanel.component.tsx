"use client";

import classNames from "classnames";
import type { ReactNode } from "react";
import { BottomDrawerCloseButton } from "src/components/BottomDrawer/BottomDrawerCloseButton.component";
import { OverlayStack } from "src/components/OverlayStack/OverlayStack.component";
import { definedProps } from "src/utils/definedProps";
import styles from "./BottomDrawer.module.css";

interface BottomDrawerPanelProps {
  chrome: boolean;
  drawerClassName?: string;
  hasHeader: boolean;
  headerClassName?: string;
  title?: string;
  titleId?: string;
  headerContent?: ReactNode;
  closePlacement: "floating" | "header";
  closeButtonAriaLabel: string;
  contentClassName?: string;
  contentFlush: boolean;
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

export const BottomDrawerPanel = ({
  chrome,
  drawerClassName,
  hasHeader,
  headerClassName,
  title,
  titleId,
  headerContent,
  closePlacement,
  closeButtonAriaLabel,
  contentClassName,
  contentFlush,
  footer,
  onClose,
  children,
}: BottomDrawerPanelProps) => (
  <div
    className={classNames(styles.drawer, drawerClassName, {
      [styles.drawerChrome]: chrome,
    })}
  >
    <OverlayStack
      className={styles.overlayStack}
      escapeStackingContext
      popoverZIndex="calc(var(--z-10-bottom-drawer) + 1)"
    >
      {hasHeader ? (
        <div
          className={classNames(
            classNames({
              [styles.headerChrome]: chrome,
              [styles.header]: !chrome,
            }),
            headerClassName,
          )}
        >
          <div className={styles.headerContent}>
            {title ? (
              <h2
                className={classNames({
                  [styles.titleChrome]: chrome,
                  [styles.title]: !chrome,
                })}
                {...definedProps({ id: titleId })}
              >
                {title}
              </h2>
            ) : null}
            {headerContent}
          </div>
          {closePlacement === "header" ? (
            <BottomDrawerCloseButton
              placement="header"
              ariaLabel={closeButtonAriaLabel}
              onClose={onClose}
            />
          ) : null}
        </div>
      ) : null}
      <div
        className={classNames(styles.content, contentClassName, {
          [styles.contentFlush]: chrome && contentFlush,
          [styles.contentAboveFooter]: Boolean(footer),
        })}
      >
        {children}
      </div>
      {footer ? (
        <div className={styles.footer} data-bottom-drawer-footer>
          {footer}
        </div>
      ) : null}
    </OverlayStack>
  </div>
);
