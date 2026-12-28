"use client";

import { Menu } from "@base-ui/react/menu";
import classNames from "classnames";
import { useCallback, useState } from "react";
import { useCrateDrawerContext } from "src/components/CrateDrawer/useCrateDrawerContext.hook";
import { CrateShareControls } from "src/components/CrateShareControls/CrateShareControls.component";
import { MosaicExportMenuSubmenu } from "src/components/MosaicExportMenu/MosaicExportMenuSubmenu.component";
import EditIcon from "src/styles/icons/edit-thin.svg";
import MenuIcon from "src/styles/icons/menu-thin.svg";
import StarIcon from "src/styles/icons/star-thin.svg";
import TrashOpenIcon from "src/styles/icons/trash-open-thin.svg";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { IconButton } from "src/ui/IconButton/IconButton.component";
import { InlinePopoverMenu } from "src/ui/InlinePopoverMenu/InlinePopoverMenu.component";
import styles from "./CrateDetailActionsMenu.module.css";

interface CrateDetailActionsMenuProps {
  className?: string;
}

export const CrateDetailActionsMenu = ({
  className,
}: CrateDetailActionsMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const {
    activeCrateId,
    deleteBlockedReason,
    isDefaultCrate,
    isDeletingCrate,
    isUpdatingCrate,
    setShowDeleteDialog,
    setShowEditCrateDialog,
    setShowMakeDefaultDialog,
    selectedReleases,
    crateName,
  } = useCrateDrawerContext();

  const isBusy = isUpdatingCrate || isDeletingCrate;
  const isDeleteDisabled = isBusy || deleteBlockedReason !== null;

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  const runAction = useCallback(
    (action: () => void) => {
      closeMenu();
      action();
    },
    [closeMenu],
  );

  return (
    <div
      className={classNames(styles.menuRoot, className)}
      data-testid="fmdCrateDetailHeaderActions"
    >
      <Menu.Root open={isOpen} onOpenChange={setIsOpen} modal={false}>
        <Menu.Trigger
          render={(props) => (
            <IconButton
              {...props}
              className={classNames(
                focusRingStyles.focusring,
                styles.menuTrigger,
              )}
              iconClassName={styles.menuTriggerIcon}
              aria-label="Crate actions"
              disabled={!activeCrateId}
            >
              <MenuIcon />
            </IconButton>
          )}
        />
        <InlinePopoverMenu.Panel
          align="end"
          popupClassName={styles.menuPopup}
          useOverlayStack={false}
        >
          <InlinePopoverMenu.List>
            <InlinePopoverMenu.Item
              disabled={!activeCrateId || isBusy}
              onClick={() => {
                runAction(() => {
                  setShowEditCrateDialog(true);
                });
              }}
            >
              <span className={styles.menuItemIcon} aria-hidden="true">
                <EditIcon />
              </span>
              <span className={styles.menuItemLabel}>Edit crate</span>
            </InlinePopoverMenu.Item>
            {!isDefaultCrate ? (
              <InlinePopoverMenu.Item
                disabled={isBusy}
                onClick={() => {
                  runAction(() => {
                    setShowMakeDefaultDialog(true);
                  });
                }}
              >
                <span className={styles.menuItemIcon} aria-hidden="true">
                  <StarIcon />
                </span>
                <span className={styles.menuItemLabel}>
                  {isUpdatingCrate ? "Setting default…" : "Set as default"}
                </span>
              </InlinePopoverMenu.Item>
            ) : null}
            <MosaicExportMenuSubmenu
              releases={selectedReleases}
              disabled={isBusy}
              fileNamePrefix={crateName}
              onAfterExport={closeMenu}
            />
          </InlinePopoverMenu.List>
          <InlinePopoverMenu.Footer>
            <InlinePopoverMenu.ItemDanger
              className={classNames({
                [styles.menuItemDangerMultiline]: deleteBlockedReason !== null,
              })}
              disabled={isDeleteDisabled}
              title={deleteBlockedReason ?? undefined}
              onClick={() => {
                runAction(() => {
                  setShowDeleteDialog(true);
                });
              }}
            >
              <span className={styles.menuItemIcon} aria-hidden="true">
                <TrashOpenIcon />
              </span>
              <span className={styles.menuItemContent}>
                <span className={styles.menuItemLabel}>Delete crate</span>
                {deleteBlockedReason ? (
                  <span className={styles.menuItemHint}>
                    {deleteBlockedReason}
                  </span>
                ) : null}
              </span>
            </InlinePopoverMenu.ItemDanger>
          </InlinePopoverMenu.Footer>
          <InlinePopoverMenu.FooterInset className={styles.menuFooterInset}>
            <CrateShareControls variant="menu" onAfterCopy={closeMenu} />
          </InlinePopoverMenu.FooterInset>
        </InlinePopoverMenu.Panel>
      </Menu.Root>
    </div>
  );
};
