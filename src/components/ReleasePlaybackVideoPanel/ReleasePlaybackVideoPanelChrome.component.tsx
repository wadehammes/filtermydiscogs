"use client";

import classNames from "classnames";
import type { PointerEvent } from "react";
import { ReleasePlaybackVideoPanelResizeHandle } from "src/components/ReleasePlaybackVideoPanel/ReleasePlaybackVideoPanelResizeHandle.component";
import { RestorePanelLayoutThinIcon } from "src/styles/icons/RestorePanelLayoutThinIcon.component";
import XIcon from "src/styles/icons/x-thin.svg";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { IconButton } from "src/ui/IconButton/IconButton.component";
import type { VideoPanelResizeCorner } from "src/utils/videoPanelCornerResize";
import styles from "./ReleasePlaybackVideoPanel.module.css";

interface ReleasePlaybackVideoPanelChromeProps {
  useFloatingLayout: boolean;
  onClose?: () => void;
  onDragPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onResetLayout: () => void;
  onResizePointerDown: (
    corner: VideoPanelResizeCorner,
  ) => (event: PointerEvent<HTMLButtonElement>) => void;
}

export const ReleasePlaybackVideoPanelChrome = ({
  useFloatingLayout,
  onClose,
  onDragPointerDown,
  onResetLayout,
  onResizePointerDown,
}: ReleasePlaybackVideoPanelChromeProps) => (
  <div
    className={classNames(styles.panelChrome, {
      [styles.panelChromeMobile]: !useFloatingLayout,
      [styles.panelChromeDraggable]: useFloatingLayout,
    })}
    {...(useFloatingLayout
      ? {
          onPointerDown: onDragPointerDown,
          onDoubleClick: onResetLayout,
          "aria-label":
            "Drag video panel. Double-click or use Reset to restore default position and size.",
          "data-testid": "fmdReleasePlaybackVideoPanelHandle",
        }
      : {})}
  >
    {useFloatingLayout ? (
      <ReleasePlaybackVideoPanelResizeHandle
        corner="nw"
        placement="chrome"
        onResizePointerDown={onResizePointerDown}
      />
    ) : null}
    {useFloatingLayout ? (
      <span className={styles.dragHandleGrip} aria-hidden />
    ) : null}
    {useFloatingLayout || onClose ? (
      <div className={styles.panelChromeActions}>
        {useFloatingLayout ? (
          <IconButton
            className={classNames(
              focusRingStyles.focusring,
              styles.panelChromeButton,
            )}
            onClick={onResetLayout}
            aria-label="Reset video panel position and size"
            data-testid="fmdReleasePlaybackVideoPanelResetButton"
          >
            <RestorePanelLayoutThinIcon />
          </IconButton>
        ) : null}
        {onClose ? (
          <IconButton
            variant="close"
            className={classNames(
              focusRingStyles.focusring,
              styles.panelChromeButton,
            )}
            onClick={onClose}
            aria-label="Close video panel"
            data-testid="fmdReleasePlaybackVideoPanelCloseButton"
          >
            <XIcon />
          </IconButton>
        ) : null}
      </div>
    ) : null}
  </div>
);
