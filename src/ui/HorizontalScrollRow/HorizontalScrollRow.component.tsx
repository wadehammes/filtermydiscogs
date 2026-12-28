"use client";

import classNames from "classnames";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { HORIZONTAL_SCROLL_ROW_ARIA_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  applyHorizontalScrollRowKeyAction,
  resolveHorizontalScrollRowKeyAction,
} from "src/utils/horizontalScrollRowKeyboard";
import { resolveHorizontalScrollWheel } from "src/utils/horizontalScrollRowWheel";
import styles from "./HorizontalScrollRow.module.css";

const supportsScrollTimeline =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("animation-timeline", "scroll()");

interface HorizontalScrollRowProps {
  children: ReactNode;
  className?: string | undefined;
  "data-testid"?: string;
  scrollAriaLabel?: string;
}

export const HorizontalScrollRow = ({
  children,
  className,
  "data-testid": dataTestId,
  scrollAriaLabel = HORIZONTAL_SCROLL_ROW_ARIA_LABEL,
}: HorizontalScrollRowProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);
  const [atEnd, setAtEnd] = useState(true);

  const updateEndShadow = useCallback(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }

    const overflow = element.scrollWidth > element.clientWidth + 1;
    const end =
      element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;

    setCanScroll(overflow);
    setAtEnd(end);
  }, []);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }

    updateEndShadow();

    const resizeObserver = new ResizeObserver(updateEndShadow);
    resizeObserver.observe(element);

    const content = contentRef.current;
    if (content) {
      resizeObserver.observe(content);
    }

    const handleWheel = (event: WheelEvent) => {
      const wheelAction = resolveHorizontalScrollWheel({
        clientWidth: element.clientWidth,
        deltaX: event.deltaX,
        deltaY: event.deltaY,
        scrollLeft: element.scrollLeft,
        scrollWidth: element.scrollWidth,
        shiftKey: event.shiftKey,
      });

      if (!wheelAction) {
        return;
      }

      element.scrollLeft = wheelAction.nextScrollLeft;
      event.preventDefault();
    };

    element.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      resizeObserver.disconnect();
      element.removeEventListener("wheel", handleWheel);
    };
  }, [updateEndShadow]);

  useLayoutEffect(() => {
    updateEndShadow();
  });

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (!canScroll) {
        return;
      }

      const action = resolveHorizontalScrollRowKeyAction(event.key);

      if (!action) {
        return;
      }

      const element = scrollRef.current;

      if (!element) {
        return;
      }

      applyHorizontalScrollRowKeyAction(element, action);
      event.preventDefault();
      updateEndShadow();
    },
    [canScroll, updateEndShadow],
  );

  return (
    <div
      className={classNames(styles.wrapper, {
        [styles.wrapperFadeEnd]: canScroll && !supportsScrollTimeline && !atEnd,
        [styles.wrapperScrollOverflow]: canScroll && supportsScrollTimeline,
      })}
      data-testid={dataTestId}
    >
      <div
        ref={scrollRef}
        className={classNames(styles.scroll, className, {
          [styles.scrollTimeline]: canScroll && supportsScrollTimeline,
        })}
        onScroll={updateEndShadow}
        {...(canScroll
          ? {
              "aria-label": scrollAriaLabel,
              onKeyDown: handleKeyDown,
              role: "region",
              tabIndex: 0,
            }
          : {})}
      >
        <div ref={contentRef} className={styles.contentTrack}>
          {children}
        </div>
      </div>
    </div>
  );
};
