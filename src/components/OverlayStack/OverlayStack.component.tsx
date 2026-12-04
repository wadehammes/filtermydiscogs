"use client";

import classNames from "classnames";
import {
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { BrowserOnly } from "src/components/BrowserOnly/BrowserOnly.component";
import { OverlayStackContext } from "src/components/OverlayStack/OverlayStack.context.state";
import { definedProps } from "src/utils/definedProps";
import styles from "./OverlayStack.module.css";

interface OverlayStackProps {
  children: ReactNode;
  className?: string;
  popoverZIndex?: string;
  escapeStackingContext?: boolean;
}

export const OverlayStack = ({
  children,
  className,
  popoverZIndex,
  escapeStackingContext = false,
}: OverlayStackProps) => {
  const portalRef = useRef<HTMLDivElement>(null);
  const [portalElement, setPortalElement] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setPortalElement(portalRef.current);
  }, []);

  const stackStyle = useMemo(
    () =>
      popoverZIndex && !escapeStackingContext
        ? ({
            "--overlay-stack-popover-z": popoverZIndex,
          } as CSSProperties)
        : undefined,
    [popoverZIndex, escapeStackingContext],
  );

  const bodyPortalStyle = useMemo(
    () =>
      popoverZIndex && escapeStackingContext
        ? ({
            "--overlay-stack-popover-z": popoverZIndex,
            zIndex: popoverZIndex,
          } as CSSProperties)
        : undefined,
    [popoverZIndex, escapeStackingContext],
  );

  const value = useMemo(
    () =>
      definedProps({
        portalElement,
        popoverZIndex,
      }),
    [portalElement, popoverZIndex],
  );

  const bodyPortal = escapeStackingContext ? (
    <BrowserOnly>
      {createPortal(
        <div
          ref={portalRef}
          className={styles.bodyPortal}
          data-overlay-stack-escape
          data-overlay-stack-portal
          style={bodyPortalStyle}
        />,
        document.body,
      )}
    </BrowserOnly>
  ) : null;

  return (
    <OverlayStackContext.Provider value={value}>
      <div
        className={classNames(styles.stackRoot, className)}
        {...(escapeStackingContext
          ? {}
          : {
              "data-overlay-stack-portal": true,
              ref: portalRef,
              style: stackStyle,
            })}
      >
        {children}
      </div>
      {bodyPortal}
    </OverlayStackContext.Provider>
  );
};
