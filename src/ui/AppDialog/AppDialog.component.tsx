"use client";

import { Dialog } from "@base-ui/react/dialog";
import classNames from "classnames";
import { type ReactNode, useCallback, useLayoutEffect, useRef } from "react";
import {
  usePlaybackPageOverlayPortal,
  usePlaybackPageScrollLock,
} from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import portalStyles from "src/ui/AppDialog/base-ui-portal.module.css";
import dialogBackdropStyles from "src/ui/AppDialog/dialog-backdrop.module.css";
import { OverlayStack } from "src/ui/OverlayStack/OverlayStack.component";
import { definedProps } from "src/utils/definedProps";
import styles from "./AppDialog.module.css";

type AppDialogBackdropVariant = "default" | "modal" | "strong";

interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  testId?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  panelClassName?: string;
  backdropVariant?: AppDialogBackdropVariant;
  escapeStackingContext?: boolean;
  aboveBottomDrawer?: boolean;
  abovePlaybackDock?: boolean;
  aboveCollectionCommandPalette?: boolean;
  aboveWorkspaceOverlay?: boolean;
}

const popupClassByPlacement = ({
  aboveBottomDrawer,
  aboveCollectionCommandPalette,
  abovePlaybackDock,
  aboveWorkspaceOverlay,
  usesShellPortal,
  backdropVariant,
}: {
  aboveBottomDrawer: boolean;
  aboveCollectionCommandPalette: boolean;
  abovePlaybackDock: boolean;
  aboveWorkspaceOverlay: boolean;
  usesShellPortal: boolean;
  backdropVariant: AppDialogBackdropVariant;
}): string => {
  if (aboveWorkspaceOverlay) {
    return styles.popupAboveWorkspaceOverlay;
  }

  if (aboveBottomDrawer) {
    return classNames({
      [styles.popupAboveDrawerModal]: backdropVariant === "modal",
      [styles.popupAboveDrawer]: backdropVariant !== "modal",
    });
  }

  if (aboveCollectionCommandPalette) {
    return classNames({
      [styles.popupAboveCollectionCommandModal]: backdropVariant === "modal",
      [styles.popupAboveCollectionCommand]: backdropVariant !== "modal",
    });
  }

  if (abovePlaybackDock) {
    return classNames({
      [styles.popupAbovePlaybackDockModal]: backdropVariant === "modal",
      [styles.popupAbovePlaybackDock]: backdropVariant !== "modal",
    });
  }

  if (usesShellPortal) {
    return classNames({
      [styles.popupShell]: backdropVariant === "default",
      [styles.popupModalShell]: backdropVariant !== "default",
    });
  }

  return classNames({
    [styles.popup]: backdropVariant === "default",
    [styles.popupModal]: backdropVariant !== "default",
  });
};

const backdropClassByVariant = (
  variant: AppDialogBackdropVariant,
  usesShellPortal: boolean,
): string => {
  if (usesShellPortal) {
    if (variant === "strong") {
      return portalStyles.backdropshellstrong;
    }
    if (variant === "modal") {
      return portalStyles.backdropshellmodal;
    }
    return portalStyles.backdropshell;
  }

  if (variant === "strong") {
    return portalStyles.backdropStrong;
  }
  if (variant === "modal") {
    return portalStyles.backdropModal;
  }
  return portalStyles.backdrop;
};

export const AppDialog = ({
  open,
  onClose,
  children,
  testId,
  ariaLabelledBy,
  ariaDescribedBy,
  panelClassName,
  backdropVariant = "default",
  escapeStackingContext = false,
  aboveBottomDrawer = false,
  abovePlaybackDock = false,
  aboveCollectionCommandPalette = false,
  aboveWorkspaceOverlay = false,
}: AppDialogProps) => {
  usePlaybackPageScrollLock(open);
  const overlayPortal = usePlaybackPageOverlayPortal();
  const usesShellPortal =
    overlayPortal !== null &&
    !aboveBottomDrawer &&
    !abovePlaybackDock &&
    !aboveCollectionCommandPalette &&
    !aboveWorkspaceOverlay;
  const panelClassOnPopupForBodyPortalModal =
    (aboveCollectionCommandPalette || abovePlaybackDock) && !aboveBottomDrawer;
  const panelClassOnPopup =
    usesShellPortal || panelClassOnPopupForBodyPortalModal
      ? panelClassName
      : undefined;
  const panelClassOnInnerPanel =
    usesShellPortal || panelClassOnPopupForBodyPortalModal
      ? undefined
      : panelClassName;
  const contentRef = useRef<HTMLDivElement>(null);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        onClose();
      }
    },
    [onClose],
  );

  useLayoutEffect(() => {
    if (!open) {
      return;
    }

    contentRef.current?.focus();
  }, [open]);

  let dialogBackdropClass = backdropClassByVariant(
    backdropVariant,
    usesShellPortal,
  );
  if (aboveWorkspaceOverlay) {
    dialogBackdropClass = portalStyles.backdropAboveWorkspaceOverlay;
  } else if (aboveBottomDrawer) {
    dialogBackdropClass = portalStyles.backdropAboveDrawer;
  } else if (aboveCollectionCommandPalette) {
    dialogBackdropClass = portalStyles.backdropAboveCollectionCommand;
  } else if (abovePlaybackDock) {
    dialogBackdropClass = portalStyles.backdropAbovePlaybackDock;
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange} modal="trap-focus">
      <Dialog.Portal
        {...definedProps({
          container: usesShellPortal ? (overlayPortal ?? undefined) : undefined,
        })}
      >
        <Dialog.Backdrop
          className={classNames(
            dialogBackdropStyles.scrim,
            {
              [dialogBackdropStyles.scrimStrong]: backdropVariant === "strong",
            },
            dialogBackdropClass,
          )}
          {...definedProps({
            "data-testid": testId ? `${testId}-backdrop` : undefined,
          })}
        />

        <Dialog.Popup
          aria-modal={true}
          className={classNames(
            popupClassByPlacement({
              aboveBottomDrawer,
              aboveCollectionCommandPalette,
              abovePlaybackDock,
              aboveWorkspaceOverlay,
              usesShellPortal,
              backdropVariant,
            }),
            panelClassOnPopup,
          )}
          {...definedProps({
            "data-testid": testId,
            "aria-labelledby": ariaLabelledBy,
            "aria-describedby": ariaDescribedBy,
          })}
        >
          <div ref={contentRef} tabIndex={-1} className={styles.popupFocusRoot}>
            <div
              className={classNames(styles.dialogPanel, panelClassOnInnerPanel)}
              data-fmd-app-dialog-panel
              translate="no"
            >
              <OverlayStack
                escapeStackingContext={escapeStackingContext}
                className={styles.popupOverlayStack}
                popoverZIndex={
                  escapeStackingContext
                    ? "calc(var(--z-10-bottom-drawer) + 4)"
                    : "var(--z-7-tooltip)"
                }
              >
                {children}
              </OverlayStack>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
