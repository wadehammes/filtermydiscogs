"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import classNames from "classnames";
import type { ReactNode } from "react";
import { ExpandChevronThinIcon } from "src/styles/icons/ExpandChevronThinIcon.component";
import { definedProps } from "src/utils/definedProps";
import styles from "./CollapsibleDisclosure.module.css";

export type CollapsibleDisclosureProps = {
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
  headingId: string;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  panelId?: string;
  title: string;
  triggerTypography?: "mono" | "sans";
};

export const CollapsibleDisclosure = ({
  children,
  className,
  defaultOpen = false,
  headingId,
  onOpenChange,
  open,
  panelId,
  title,
  triggerTypography = "mono",
}: CollapsibleDisclosureProps) => {
  const isControlled = open !== undefined;
  let openStateProps: {
    defaultOpen?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
  } = {};
  if (isControlled) {
    openStateProps = definedProps({ open, onOpenChange });
  } else if (defaultOpen) {
    openStateProps = { defaultOpen: true };
  }

  return (
    <Collapsible.Root
      className={classNames(styles.root, className, {
        [styles.sansTypography]: triggerTypography === "sans",
      })}
      data-testid="fmdCollapsibleDisclosure"
      {...openStateProps}
    >
      <h2 className={styles.heading}>
        <Collapsible.Trigger
          className={styles.trigger}
          id={headingId}
          {...(panelId != null ? { "aria-controls": panelId } : {})}
        >
          <span className={styles.triggerLabel}>{title}</span>
          <span className={styles.chevronIcon} aria-hidden>
            <ExpandChevronThinIcon />
          </span>
        </Collapsible.Trigger>
      </h2>
      <Collapsible.Panel
        className={styles.panel}
        keepMounted
        {...(panelId != null
          ? { id: panelId, "aria-labelledby": headingId }
          : {})}
      >
        {children}
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
