"use client";

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import classNames from "classnames";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import styles from "./Tooltip.module.css";

type TooltipProviderProps = {
  children: ReactNode;
  closeDelay?: number;
  delay?: number;
};

export const TooltipProvider = ({
  children,
  closeDelay = 80,
  delay = 300,
}: TooltipProviderProps) => (
  <TooltipPrimitive.Provider closeDelay={closeDelay} delay={delay}>
    {children}
  </TooltipPrimitive.Provider>
);

type TooltipPositionerProps = ComponentPropsWithoutRef<
  typeof TooltipPrimitive.Positioner
> & {
  className?: string;
};

export const TooltipPositioner = ({
  className,
  ...props
}: TooltipPositionerProps) => (
  <TooltipPrimitive.Positioner
    className={classNames(styles.positioner, className)}
    {...props}
  />
);

type TooltipPopupProps = ComponentPropsWithoutRef<
  typeof TooltipPrimitive.Popup
> & {
  className?: string;
  wide?: boolean;
};

export const TooltipPopup = ({
  className,
  wide = false,
  ...props
}: TooltipPopupProps) => (
  <TooltipPrimitive.Popup
    className={classNames(className, {
      [styles.popupWide]: wide,
      [styles.popup]: !wide,
    })}
    {...props}
  />
);

export const Tooltip = {
  Provider: TooltipProvider,
  Root: TooltipPrimitive.Root,
  Trigger: TooltipPrimitive.Trigger,
  Portal: TooltipPrimitive.Portal,
  Positioner: TooltipPositioner,
  Popup: TooltipPopup,
};
